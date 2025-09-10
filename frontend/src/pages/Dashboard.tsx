import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useQuery } from 'react-query';
import { 
  CreditCard, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Plus,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import Card, { CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { financialAPI, referralAPI } from '../services/api';
import { formatCurrency } from '../utils/format';

interface Account {
  id: number;
  account_name: string;
  institution_name: string;
  account_type: string;
  current_balance: number;
  available_balance?: number;
  is_active: boolean;
  last_synced?: string;
}

interface Transaction {
  id: number;
  amount: number;
  date: string;
  description: string;
  merchant_name?: string;
  category?: string;
  is_pending: boolean;
}

interface ReferralStats {
  referral_code: string;
  successful_referrals: number;
  pending_rewards: number;
  total_earnings: number;
  referral_credits: number;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [selectedTimeRange, setSelectedTimeRange] = useState('30d');

  // Fetch accounts
  const { data: accounts, isLoading: accountsLoading, refetch: refetchAccounts } = useQuery(
    'accounts',
    () => financialAPI.getAccounts().then(res => res.data),
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );

  // Fetch transactions
  const { data: transactions, isLoading: transactionsLoading } = useQuery(
    ['transactions', selectedTimeRange],
    () => {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - (selectedTimeRange === '7d' ? 7 : selectedTimeRange === '30d' ? 30 : 90));
      
      return financialAPI.getTransactions({
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
      }).then(res => res.data);
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );

  // Fetch referral stats
  const { data: referralStats, isLoading: referralStatsLoading } = useQuery(
    'referralStats',
    () => referralAPI.getStats().then(res => res.data),
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );

  // Calculate totals
  const totalBalance = accounts?.reduce((sum, account) => sum + account.current_balance, 0) || 0;
  const totalTransactions = transactions?.length || 0;
  const totalSpent = transactions?.reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0) || 0;

  // Recent transactions
  const recentTransactions = transactions?.slice(0, 5) || [];

  const handleConnectAccount = () => {
    // This would open Plaid Link
    console.log('Connect account clicked');
  };

  const handleSyncAccounts = async () => {
    try {
      await refetchAccounts();
    } catch (error) {
      console.error('Failed to sync accounts:', error);
    }
  };

  if (accountsLoading || transactionsLoading || referralStatsLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading your dashboard..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.full_name}!
          </h1>
          <p className="mt-2 text-gray-600">
            Here's an overview of your financial accounts and activity.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="flex items-center">
              <div className="p-2 bg-primary-100 rounded-lg">
                <DollarSign className="w-6 h-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Balance</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(totalBalance)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center">
              <div className="p-2 bg-success-100 rounded-lg">
                <CreditCard className="w-6 h-6 text-success-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Connected Accounts</p>
                <p className="text-2xl font-bold text-gray-900">
                  {accounts?.length || 0}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center">
              <div className="p-2 bg-warning-100 rounded-lg">
                <TrendingDown className="w-6 h-6 text-warning-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Spent</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(totalSpent)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Referral Credits</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency((referralStats?.referral_credits || 0) / 100)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Accounts Section */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Your Accounts</CardTitle>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSyncAccounts}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Sync
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleConnectAccount}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Connect Account
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {accounts && accounts.length > 0 ? (
                  <div className="space-y-4">
                    {accounts.map((account) => (
                      <div
                        key={account.id}
                        className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                            <CreditCard className="w-5 h-5 text-primary-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {account.account_name}
                            </p>
                            <p className="text-sm text-gray-500">
                              {account.institution_name} • {account.account_type}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            {formatCurrency(account.current_balance)}
                          </p>
                          {account.available_balance && (
                            <p className="text-sm text-gray-500">
                              Available: {formatCurrency(account.available_balance)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No accounts connected
                    </h3>
                    <p className="text-gray-500 mb-4">
                      Connect your first account to get started with tracking your finances.
                    </p>
                    <Button onClick={handleConnectAccount}>
                      <Plus className="w-4 h-4 mr-2" />
                      Connect Account
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Transactions */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                {recentTransactions.length > 0 ? (
                  <div className="space-y-3">
                    {recentTransactions.map((transaction) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between py-2"
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-2 h-2 rounded-full ${
                            transaction.amount < 0 ? 'bg-danger-500' : 'bg-success-500'
                          }`} />
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {transaction.merchant_name || transaction.description}
                            </p>
                            <p className="text-xs text-gray-500">
                              {new Date(transaction.date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-medium ${
                            transaction.amount < 0 ? 'text-danger-600' : 'text-success-600'
                          }`}>
                            {transaction.amount < 0 ? '-' : '+'}
                            {formatCurrency(Math.abs(transaction.amount))}
                          </p>
                          {transaction.is_pending && (
                            <p className="text-xs text-warning-600">Pending</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No recent transactions</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
