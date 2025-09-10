import secrets
import string
from typing import Optional, Dict, List
from sqlalchemy.orm import Session
from ..models.user import User, ReferralReward
from ..core.security import get_password_hash
from datetime import datetime, timedelta


class ReferralService:
    def __init__(self, db: Session):
        self.db = db
    
    def generate_referral_code(self, user_id: int) -> str:
        """Generate a unique referral code for a user."""
        # Create a 8-character alphanumeric code
        code = ''.join(secrets.choices(string.ascii_uppercase + string.digits, k=8))
        
        # Ensure uniqueness
        while self.db.query(User).filter(User.referral_code == code).first():
            code = ''.join(secrets.choices(string.ascii_uppercase + string.digits, k=8))
        
        return code
    
    def create_user_with_referral(
        self, 
        email: str, 
        password: str, 
        full_name: str, 
        referral_code: Optional[str] = None
    ) -> Dict:
        """Create a new user, optionally with referral tracking."""
        # Check if referral code is valid
        referrer = None
        if referral_code:
            referrer = self.db.query(User).filter(User.referral_code == referral_code).first()
            if not referrer:
                raise ValueError("Invalid referral code")
        
        # Create new user
        hashed_password = get_password_hash(password)
        user_referral_code = self.generate_referral_code(0)  # Will be updated after user creation
        
        new_user = User(
            email=email,
            hashed_password=hashed_password,
            full_name=full_name,
            referral_code=user_referral_code,
            referred_by=referral_code
        )
        
        self.db.add(new_user)
        self.db.flush()  # Get the user ID
        
        # Update referral code with user ID
        new_user.referral_code = self.generate_referral_code(new_user.id)
        
        # Create referral reward if applicable
        if referrer:
            reward = ReferralReward(
                user_id=new_user.id,
                referrer_id=referrer.id,
                amount=500,  # $5.00 reward
                status="pending"
            )
            self.db.add(reward)
            
            # Add referral credits to referrer
            referrer.referral_credits += 1000  # $10.00 in credits
        
        self.db.commit()
        
        return {
            "user_id": new_user.id,
            "referral_code": new_user.referral_code,
            "referral_reward": reward.amount if referrer else 0
        }
    
    def get_referral_stats(self, user_id: int) -> Dict:
        """Get referral statistics for a user."""
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            raise ValueError("User not found")
        
        # Count successful referrals
        successful_referrals = self.db.query(ReferralReward).filter(
            ReferralReward.referrer_id == user_id,
            ReferralReward.status == "paid"
        ).count()
        
        # Get pending rewards
        pending_rewards = self.db.query(ReferralReward).filter(
            ReferralReward.referrer_id == user_id,
            ReferralReward.status == "pending"
        ).count()
        
        # Get total earnings
        total_earnings = self.db.query(ReferralReward).filter(
            ReferralReward.referrer_id == user_id,
            ReferralReward.status == "paid"
        ).with_entities(ReferralReward.amount).all()
        
        total_earnings_amount = sum([reward.amount for reward in total_earnings])
        
        return {
            "referral_code": user.referral_code,
            "successful_referrals": successful_referrals,
            "pending_rewards": pending_rewards,
            "total_earnings": total_earnings_amount,
            "referral_credits": user.referral_credits
        }
    
    def get_referral_history(self, user_id: int) -> List[Dict]:
        """Get detailed referral history for a user."""
        referrals = self.db.query(ReferralReward).filter(
            ReferralReward.referrer_id == user_id
        ).all()
        
        history = []
        for referral in referrals:
            referred_user = self.db.query(User).filter(User.id == referral.user_id).first()
            history.append({
                "referred_user_name": referred_user.full_name if referred_user else "Unknown",
                "referred_user_email": referred_user.email if referred_user else "Unknown",
                "reward_amount": referral.amount,
                "status": referral.status,
                "created_at": referral.created_at
            })
        
        return history
    
    def process_referral_reward(self, user_id: int, reward_id: int) -> bool:
        """Process a referral reward payment."""
        reward = self.db.query(ReferralReward).filter(
            ReferralReward.id == reward_id,
            ReferralReward.referrer_id == user_id,
            ReferralReward.status == "pending"
        ).first()
        
        if not reward:
            return False
        
        # Update reward status
        reward.status = "paid"
        
        # Add credits to user account
        user = self.db.query(User).filter(User.id == user_id).first()
        if user:
            user.referral_credits += reward.amount
        
        self.db.commit()
        return True
