import openai
from typing import List, Dict, Optional
import json
from datetime import datetime, timedelta
from ..core.config import settings
from ..models.financial import Transaction, Account
from sqlalchemy.orm import Session


class AIService:
    def __init__(self):
        # Initialize OpenAI client
        # Note: In production, you would set this via environment variable
        self.client = None  # openai.OpenAI(api_key=settings.OPENAI_API_KEY)
    
    async def analyze_spending_patterns(self, transactions: List[Transaction]) -> Dict:
        """Analyze spending patterns and provide insights."""
        if not transactions:
            return {"insights": [], "recommendations": []}
        
        # Group transactions by category
        category_spending = {}
        monthly_spending = {}
        
        for transaction in transactions:
            category = transaction.category or "Other"
            amount = float(transaction.amount)
            
            # Category analysis
            if category not in category_spending:
                category_spending[category] = {"total": 0, "count": 0}
            category_spending[category]["total"] += abs(amount)
            category_spending[category]["count"] += 1
            
            # Monthly analysis
            month_key = transaction.date.strftime("%Y-%m")
            if month_key not in monthly_spending:
                monthly_spending[month_key] = 0
            monthly_spending[month_key] += abs(amount)
        
        # Find top spending categories
        top_categories = sorted(
            category_spending.items(),
            key=lambda x: x[1]["total"],
            reverse=True
        )[:5]
        
        # Calculate insights
        insights = []
        recommendations = []
        
        # Top spending category insight
        if top_categories:
            top_category = top_categories[0]
            insights.append({
                "type": "top_category",
                "title": f"Highest spending category: {top_category[0]}",
                "description": f"You spent ${top_category[1]['total']:.2f} on {top_category[0].lower()} this month",
                "value": top_category[1]["total"]
            })
        
        # Monthly trend analysis
        if len(monthly_spending) >= 2:
            months = sorted(monthly_spending.keys())
            current_month = months[-1]
            previous_month = months[-2]
            
            current_spending = monthly_spending[current_month]
            previous_spending = monthly_spending[previous_month]
            
            change_percent = ((current_spending - previous_spending) / previous_spending) * 100
            
            if change_percent > 10:
                insights.append({
                    "type": "spending_increase",
                    "title": "Spending increased significantly",
                    "description": f"Your spending increased by {change_percent:.1f}% compared to last month",
                    "value": change_percent
                })
                recommendations.append({
                    "type": "budget_review",
                    "title": "Review your budget",
                    "description": "Consider reviewing your budget categories and spending limits"
                })
            elif change_percent < -10:
                insights.append({
                    "type": "spending_decrease",
                    "title": "Great job reducing spending!",
                    "description": f"Your spending decreased by {abs(change_percent):.1f}% compared to last month",
                    "value": change_percent
                })
        
        # Budget recommendations
        if category_spending:
            avg_spending = sum(cat["total"] for cat in category_spending.values()) / len(category_spending)
            high_spending_categories = [
                cat for cat, data in category_spending.items()
                if data["total"] > avg_spending * 1.5
            ]
            
            if high_spending_categories:
                recommendations.append({
                    "type": "category_focus",
                    "title": "Focus on high-spending categories",
                    "description": f"Consider setting specific budgets for: {', '.join(high_spending_categories)}"
                })
        
        return {
            "insights": insights,
            "recommendations": recommendations,
            "summary": {
                "total_categories": len(category_spending),
                "total_transactions": len(transactions),
                "top_categories": [cat[0] for cat in top_categories[:3]]
            }
        }
    
    async def generate_financial_advice(self, user_data: Dict) -> List[Dict]:
        """Generate personalized financial advice based on user data."""
        advice = []
        
        # Account balance advice
        total_balance = user_data.get("total_balance", 0)
        if total_balance < 1000:
            advice.append({
                "type": "emergency_fund",
                "priority": "high",
                "title": "Build an emergency fund",
                "description": "Consider building an emergency fund with 3-6 months of expenses",
                "action": "Set up automatic transfers to a savings account"
            })
        elif total_balance > 10000:
            advice.append({
                "type": "investment",
                "priority": "medium",
                "title": "Consider investing",
                "description": "You have a good amount saved. Consider investing for long-term growth",
                "action": "Research low-cost index funds or consult a financial advisor"
            })
        
        # Spending pattern advice
        monthly_spending = user_data.get("monthly_spending", 0)
        if monthly_spending > total_balance * 0.5:
            advice.append({
                "type": "spending_reduction",
                "priority": "high",
                "title": "Reduce monthly spending",
                "description": "Your monthly spending is high relative to your balance",
                "action": "Review and reduce discretionary expenses"
            })
        
        # Referral program advice
        referral_credits = user_data.get("referral_credits", 0)
        if referral_credits > 0:
            advice.append({
                "type": "referral_rewards",
                "priority": "low",
                "title": "Use your referral credits",
                "description": f"You have ${referral_credits/100:.2f} in referral credits to use",
                "action": "Consider using credits for bill payments or transfers"
            })
        
        return advice
    
    async def categorize_transaction(self, description: str, amount: float) -> str:
        """Use AI to categorize a transaction based on description and amount."""
        # Simple rule-based categorization (in production, you'd use OpenAI API)
        description_lower = description.lower()
        
        # Food and dining
        if any(word in description_lower for word in ['restaurant', 'food', 'dining', 'cafe', 'coffee', 'pizza', 'burger']):
            return 'Food & Dining'
        
        # Transportation
        if any(word in description_lower for word in ['gas', 'fuel', 'uber', 'lyft', 'taxi', 'parking', 'toll']):
            return 'Transportation'
        
        # Shopping
        if any(word in description_lower for word in ['amazon', 'store', 'shop', 'retail', 'purchase']):
            return 'Shopping'
        
        # Entertainment
        if any(word in description_lower for word in ['movie', 'theater', 'netflix', 'spotify', 'entertainment']):
            return 'Entertainment'
        
        # Utilities
        if any(word in description_lower for word in ['electric', 'water', 'internet', 'phone', 'utility']):
            return 'Utilities'
        
        # Healthcare
        if any(word in description_lower for word in ['doctor', 'hospital', 'pharmacy', 'medical', 'health']):
            return 'Healthcare'
        
        # Income
        if amount > 0:
            return 'Income'
        
        # Default
        return 'Other'
    
    async def detect_anomalies(self, transactions: List[Transaction]) -> List[Dict]:
        """Detect unusual spending patterns or potential fraud."""
        anomalies = []
        
        if not transactions:
            return anomalies
        
        # Calculate average transaction amount
        amounts = [abs(float(t.amount)) for t in transactions if t.amount != 0]
        if not amounts:
            return anomalies
        
        avg_amount = sum(amounts) / len(amounts)
        std_dev = (sum((x - avg_amount) ** 2 for x in amounts) / len(amounts)) ** 0.5
        
        # Detect high-value transactions
        threshold = avg_amount + (2 * std_dev)
        high_value_transactions = [
            t for t in transactions
            if abs(float(t.amount)) > threshold
        ]
        
        for transaction in high_value_transactions:
            anomalies.append({
                "type": "high_value",
                "transaction_id": transaction.id,
                "amount": float(transaction.amount),
                "description": transaction.description,
                "date": transaction.date.isoformat(),
                "severity": "medium",
                "message": f"Unusually high transaction: ${abs(float(transaction.amount)):.2f}"
            })
        
        # Detect frequent small transactions (potential subscription)
        recent_transactions = [
            t for t in transactions
            if t.date >= datetime.now() - timedelta(days=30)
        ]
        
        if len(recent_transactions) > 20:
            anomalies.append({
                "type": "frequent_transactions",
                "count": len(recent_transactions),
                "severity": "low",
                "message": f"High transaction frequency: {len(recent_transactions)} transactions in 30 days"
            })
        
        return anomalies


# Global instance
ai_service = AIService()
