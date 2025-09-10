from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from typing import List
from ..core.database import get_db
from ..models.user import User
from ..services.referral_service import ReferralService
from pydantic import BaseModel

router = APIRouter(prefix="/referral", tags=["referral"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")



class ReferralStatsResponse(BaseModel):
    referral_code: str
    successful_referrals: int
    pending_rewards: int
    total_earnings: int
    referral_credits: int


class ReferralHistoryItem(BaseModel):
    referred_user_name: str
    referred_user_email: str
    reward_amount: int
    status: str
    created_at: str


class ReferralHistoryResponse(BaseModel):
    history: List[ReferralHistoryItem]


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """Get current authenticated user."""
    from ..api.auth import get_current_user as auth_get_current_user
    return auth_get_current_user(token, db)


@router.get("/stats", response_model=ReferralStatsResponse)
async def get_referral_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get referral statistics for the current user."""
    try:
        referral_service = ReferralService(db)
        stats = referral_service.get_referral_stats(current_user.id)
        
        return ReferralStatsResponse(
            referral_code=stats["referral_code"],
            successful_referrals=stats["successful_referrals"],
            pending_rewards=stats["pending_rewards"],
            total_earnings=stats["total_earnings"],
            referral_credits=stats["referral_credits"]
        )
    
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )


@router.get("/history", response_model=ReferralHistoryResponse)
async def get_referral_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get detailed referral history for the current user."""
    try:
        referral_service = ReferralService(db)
        history = referral_service.get_referral_history(current_user.id)
        
        history_items = [
            ReferralHistoryItem(
                referred_user_name=item["referred_user_name"],
                referred_user_email=item["referred_user_email"],
                reward_amount=item["reward_amount"],
                status=item["status"],
                created_at=item["created_at"].isoformat()
            )
            for item in history
        ]
        
        return ReferralHistoryResponse(history=history_items)
    
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )


@router.post("/process-reward/{reward_id}")
async def process_referral_reward(
    reward_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Process a referral reward payment."""
    try:
        referral_service = ReferralService(db)
        success = referral_service.process_referral_reward(current_user.id, reward_id)
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Reward not found or already processed"
            )
        
        return {"message": "Reward processed successfully"}
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process reward: {str(e)}"
        )


@router.get("/share-link")
async def get_share_link(current_user: User = Depends(get_current_user)):
    """Get the referral share link for the current user."""
    base_url = "http://localhost:3000"  # Frontend URL
    share_link = f"{base_url}/signup?ref={current_user.referral_code}"
    
    return {
        "share_link": share_link,
        "referral_code": current_user.referral_code
    }
