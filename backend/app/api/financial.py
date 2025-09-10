from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
from ..core.database import get_db
from ..models.user import User
from ..models.financial import Account, Transaction, AccountBalance
from ..services.plaid_service import plaid_service
from ..core.security import encrypt_sensitive_data, decrypt_sensitive_data
from pydantic import BaseModel

router = APIRouter(prefix="/financial", tags=["financial"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")



class LinkTokenResponse(BaseModel):
    link_token: str


class AccountResponse(BaseModel):
    id: int
    account_name: str
    institution_name: str
    account_type: str
    current_balance: float
    available_balance: Optional[float]
    is_active: bool
    last_synced: Optional[datetime]

    class Config:
        from_attributes = True


class TransactionResponse(BaseModel):
    id: int
    amount: float
    date: datetime
    description: str
    merchant_name: Optional[str]
    category: Optional[str]
    is_pending: bool

    class Config:
        from_attributes = True


class PublicTokenRequest(BaseModel):
    public_token: str
    institution_id: str
    institution_name: str


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """Get current authenticated user."""
    from ..api.auth import get_current_user as auth_get_current_user
    return auth_get_current_user(token, db)


@router.post("/link-token", response_model=LinkTokenResponse)
async def create_link_token(current_user: User = Depends(get_current_user)):
    """Create a Plaid link token for account connection."""
    try:
        link_token = await plaid_service.create_link_token(str(current_user.id))
        return LinkTokenResponse(link_token=link_token)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create link token: {str(e)}"
        )


@router.post("/accounts/connect")
async def connect_account(
    request: PublicTokenRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Connect a new account using Plaid public token."""
    try:
        # Exchange public token for access token
        access_token = await plaid_service.exchange_public_token(request.public_token)
        
        # Get account information from Plaid
        plaid_accounts = await plaid_service.get_accounts(access_token)
        
        connected_accounts = []
        
        for plaid_account in plaid_accounts:
            # Check if account already exists
            existing_account = db.query(Account).filter(
                Account.plaid_account_id == plaid_account['account_id'],
                Account.user_id == current_user.id
            ).first()
            
            if existing_account:
                continue
            
            # Create new account
            account = Account(
                user_id=current_user.id,
                plaid_account_id=plaid_account['account_id'],
                institution_id=request.institution_id,
                institution_name=request.institution_name,
                account_name=plaid_account['name'],
                account_type=plaid_account['type'],
                account_subtype=plaid_account.get('subtype'),
                last_synced=datetime.utcnow()
            )
            
            db.add(account)
            db.flush()  # Get account ID
            
            # Create account balance record
            balance = AccountBalance(
                account_id=account.id,
                current_balance=plaid_account['balances']['current'],
                available_balance=plaid_account['balances'].get('available'),
                limit_balance=plaid_account['balances'].get('limit')
            )
            db.add(balance)
            
            connected_accounts.append({
                "account_id": account.id,
                "account_name": account.account_name,
                "institution_name": account.institution_name,
                "account_type": account.account_type
            })
        
        db.commit()
        
        return {
            "message": f"Successfully connected {len(connected_accounts)} accounts",
            "accounts": connected_accounts
        }
    
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to connect account: {str(e)}"
        )


@router.get("/accounts", response_model=List[AccountResponse])
async def get_accounts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all connected accounts for the current user."""
    accounts = db.query(Account).filter(
        Account.user_id == current_user.id,
        Account.is_active == True
    ).all()
    
    account_responses = []
    for account in accounts:
        # Get latest balance
        latest_balance = db.query(AccountBalance).filter(
            AccountBalance.account_id == account.id
        ).order_by(AccountBalance.balance_date.desc()).first()
        
        account_responses.append(AccountResponse(
            id=account.id,
            account_name=account.account_name,
            institution_name=account.institution_name,
            account_type=account.account_type,
            current_balance=float(latest_balance.current_balance) if latest_balance else 0.0,
            available_balance=float(latest_balance.available_balance) if latest_balance and latest_balance.available_balance else None,
            is_active=account.is_active,
            last_synced=account.last_synced
        ))
    
    return account_responses


@router.get("/transactions", response_model=List[TransactionResponse])
async def get_transactions(
    account_id: Optional[int] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get transactions for the current user."""
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    
    if account_id:
        query = query.filter(Transaction.account_id == account_id)
    
    if start_date:
        query = query.filter(Transaction.date >= start_date)
    
    if end_date:
        query = query.filter(Transaction.date <= end_date)
    
    transactions = query.order_by(Transaction.date.desc()).limit(100).all()
    
    return [
        TransactionResponse(
            id=transaction.id,
            amount=float(transaction.amount),
            date=transaction.date,
            description=transaction.description or "",
            merchant_name=transaction.merchant_name,
            category=transaction.category,
            is_pending=transaction.is_pending
        )
        for transaction in transactions
    ]


@router.post("/accounts/{account_id}/sync")
async def sync_account(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sync account data from Plaid."""
    account = db.query(Account).filter(
        Account.id == account_id,
        Account.user_id == current_user.id
    ).first()
    
    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found"
        )
    
    try:
        # Note: In a real implementation, you would store the access token securely
        # and retrieve it here. For this example, we'll simulate the sync.
        
        # Update last synced timestamp
        account.last_synced = datetime.utcnow()
        db.commit()
        
        return {"message": "Account synced successfully"}
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to sync account: {str(e)}"
        )
