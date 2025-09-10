import plaid
from plaid.api import plaid_api
from plaid.model.transactions_get_request import TransactionsGetRequest
from plaid.model.accounts_get_request import AccountsGetRequest
from plaid.model.item_public_token_exchange_request import ItemPublicTokenExchangeRequest
from plaid.model.link_token_create_request import LinkTokenCreateRequest
from plaid.model.link_token_create_request_user import LinkTokenCreateRequestUser
from plaid.model.products import Products
from plaid.model.country_code import CountryCode
from typing import List, Dict, Optional
from datetime import datetime, timedelta
import httpx
from ..core.config import settings
from ..core.security import encrypt_sensitive_data, decrypt_sensitive_data
from plaid import Environment



class PlaidService:
    def __init__(self):
        configuration = plaid.Configuration(
            host = getattr(Environment, settings.PLAID_ENV.capitalize()),
            api_key={
                'clientId': settings.PLAID_CLIENT_ID,
                'secret': settings.PLAID_SECRET,
            }
        )
        api_client = plaid.ApiClient(configuration)
        self.client = plaid_api.PlaidApi(api_client)
    
    async def create_link_token(self, user_id: str) -> str:
        """Create a link token for Plaid Link initialization."""
        request = LinkTokenCreateRequest(
            products=[Products('transactions'), Products('auth')],
            client_name="Personal Finance App",
            country_codes=[CountryCode('US')],
            language='en',
            user=LinkTokenCreateRequestUser(client_user_id=user_id)
        )
        
        response = self.client.link_token_create(request)
        return response['link_token']
    
    async def exchange_public_token(self, public_token: str) -> str:
        """Exchange public token for access token."""
        request = ItemPublicTokenExchangeRequest(public_token=public_token)
        response = self.client.item_public_token_exchange(request)
        return response['access_token']
    
    async def get_accounts(self, access_token: str) -> List[Dict]:
        """Get all accounts for a user."""
        request = AccountsGetRequest(access_token=access_token)
        response = self.client.accounts_get(request)
        
        accounts = []
        for account in response['accounts']:
            account_data = {
                'account_id': account['account_id'],
                'name': account['name'],
                'type': account['type'],
                'subtype': account.get('subtype'),
                'institution_id': account.get('institution_id'),
                'balances': {
                    'current': account['balances']['current'],
                    'available': account['balances'].get('available'),
                    'limit': account['balances'].get('limit')
                }
            }
            accounts.append(account_data)
        
        return accounts
    
    async def get_transactions(
        self, 
        access_token: str, 
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> List[Dict]:
        """Get transactions for a user."""
        if not start_date:
            start_date = datetime.now() - timedelta(days=30)
        if not end_date:
            end_date = datetime.now()
        
        request = TransactionsGetRequest(
            access_token=access_token,
            start_date=start_date.date(),
            end_date=end_date.date()
        )
        
        response = self.client.transactions_get(request)
        
        transactions = []
        for transaction in response['transactions']:
            transaction_data = {
                'transaction_id': transaction['transaction_id'],
                'account_id': transaction['account_id'],
                'amount': float(transaction['amount']),
                'date': transaction['date'],
                'name': transaction['name'],
                'merchant_name': transaction.get('merchant_name'),
                'category': transaction.get('category'),
                'subcategory': transaction.get('subcategory'),
                'pending': transaction['pending']
            }
            transactions.append(transaction_data)
        
        return transactions
    
    async def get_account_balances(self, access_token: str) -> List[Dict]:
        """Get current account balances."""
        request = AccountsGetRequest(access_token=access_token)
        response = self.client.accounts_get(request)
        
        balances = []
        for account in response['accounts']:
            balance_data = {
                'account_id': account['account_id'],
                'current_balance': float(account['balances']['current']),
                'available_balance': float(account['balances'].get('available', 0)),
                'limit_balance': float(account['balances'].get('limit', 0))
            }
            balances.append(balance_data)
        
        return balances


# Global instance
plaid_service = PlaidService()
