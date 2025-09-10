from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict
from datetime import datetime, timedelta
from ..core.database import get_db
from ..models.user import User
from ..models.financial import Transaction, Account
from ..services.ai_service import ai_service
from pydantic import BaseModel

router = APIRouter(prefix="/ai", tags=["ai-insights"])


class SpendingAnalysisResponse(BaseModel):
    insights: List[Dict]
    recommendations: List[Dict]
    summary: Dict


class FinancialAdviceResponse(BaseModel):
    advice: List[Dict]


class AnomalyDetectionResponse(BaseModel):
    anomalies: List[Dict]


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """Get current authenticated user."""
    from ..api.auth import get_current_user as auth_get_current_user
    return auth_get_current_user(token, db)


@router.get("/spending-analysis", response_model=SpendingAnalysisResponse)
async def get_spending_analysis(
    days: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get AI-powered spending analysis and insights."""
    try:
        # Get transactions for the specified period
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        transactions = db.query(Transaction).filter(
            Transaction.user_id == current_user.id,
            Transaction.date >= start_date,
            Transaction.date <= end_date
        ).all()
        
        # Analyze spending patterns
        analysis = await ai_service.analyze_spending_patterns(transactions)
        
        return SpendingAnalysisResponse(
            insights=analysis["insights"],
            recommendations=analysis["recommendations"],
            summary=analysis["summary"]
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to analyze spending: {str(e)}"
        )


@router.get("/financial-advice", response_model=FinancialAdviceResponse)
async def get_financial_advice(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get personalized financial advice based on user's financial data."""
    try:
        # Get user's financial data
        accounts = db.query(Account).filter(
            Account.user_id == current_user.id,
            Account.is_active == True
        ).all()
        
        # Calculate total balance
        total_balance = sum(
            db.query(AccountBalance).filter(
                AccountBalance.account_id == account.id
            ).order_by(AccountBalance.balance_date.desc()).first().current_balance
            for account in accounts
        ) if accounts else 0
        
        # Calculate monthly spending
        end_date = datetime.now()
        start_date = end_date - timedelta(days=30)
        
        monthly_transactions = db.query(Transaction).filter(
            Transaction.user_id == current_user.id,
            Transaction.date >= start_date,
            Transaction.date <= end_date,
            Transaction.amount < 0  # Only expenses
        ).all()
        
        monthly_spending = sum(abs(float(t.amount)) for t in monthly_transactions)
        
        # Prepare user data
        user_data = {
            "total_balance": float(total_balance),
            "monthly_spending": monthly_spending,
            "referral_credits": current_user.referral_credits,
            "account_count": len(accounts)
        }
        
        # Generate advice
        advice = await ai_service.generate_financial_advice(user_data)
        
        return FinancialAdviceResponse(advice=advice)
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate advice: {str(e)}"
        )


@router.get("/anomaly-detection", response_model=AnomalyDetectionResponse)
async def detect_anomalies(
    days: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Detect unusual spending patterns or potential fraud."""
    try:
        # Get transactions for the specified period
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        transactions = db.query(Transaction).filter(
            Transaction.user_id == current_user.id,
            Transaction.date >= start_date,
            Transaction.date <= end_date
        ).all()
        
        # Detect anomalies
        anomalies = await ai_service.detect_anomalies(transactions)
        
        return AnomalyDetectionResponse(anomalies=anomalies)
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to detect anomalies: {str(e)}"
        )


@router.post("/categorize-transaction")
async def categorize_transaction(
    description: str,
    amount: float,
    current_user: User = Depends(get_current_user)
):
    """Use AI to categorize a transaction."""
    try:
        category = await ai_service.categorize_transaction(description, amount)
        return {"category": category}
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to categorize transaction: {str(e)}"
        )
