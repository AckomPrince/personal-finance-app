import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { 
  Users, 
  Copy, 
  Share2, 
  Gift, 
  TrendingUp, 
  CheckCircle,
  Clock,
  DollarSign
} from 'lucide-react';
import Card, { CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { referralAPI } from '../services/api';
import { formatCurrency } from '../utils/format';
import toast from 'react-hot-toast';

interface ReferralStats {
  referral_code: string;
  successful_referrals: number;
  pending_rewards: number;
  total_earnings: number;
  referral_credits: number;
}

interface ReferralHistoryItem {
  referred_user_name: string;
  referred_user_email: string;
  reward_amount: number;
  status: string;
  created_at: string;
}

const Referrals: React.FC = () => {
  const [shareLink, setShareLink] = useState('');

  // Fetch referral stats
  const { data: stats, isLoading: statsLoading } = useQuery(
    'referralStats',
    () => referralAPI.getStats().then(res => res.data),
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );

  // Fetch referral history
  const { data: history, isLoading: historyLoading } = useQuery(
    'referralHistory',
    () => referralAPI.getHistory().then(res => res.data),
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );

  // Fetch share link
  const { data: shareData } = useQuery(
    'shareLink',
    () => referralAPI.getShareLink().then(res => res.data),
    {
      retry: 1,
      refetchOnWindowFocus: false,
      onSuccess: (data) => {
        setShareLink(data.share_link);
      },
    }
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
      toast.success('Referral link copied to clipboard!');
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on FinanceApp',
          text: 'I\'m using FinanceApp to manage my finances. Join me and earn $5!',
          url: shareLink,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      handleCopyLink();
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4 text-success-600" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-warning-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'text-success-600 bg-success-50';
      case 'pending':
        return 'text-warning-600 bg-warning-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  if (statsLoading || historyLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading referral data..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Referral Program</h1>
          <p className="mt-2 text-gray-600">
            Invite friends and earn rewards when they join FinanceApp.
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="flex items-center">
              <div className="p-2 bg-primary-100 rounded-lg">
                <Users className="w-6 h-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Successful Referrals</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats?.successful_referrals || 0}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center">
              <div className="p-2 bg-success-100 rounded-lg">
                <DollarSign className="w-6 h-6 text-success-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Earnings</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency((stats?.total_earnings || 0) / 100)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center">
              <div className="p-2 bg-warning-100 rounded-lg">
                <Clock className="w-6 h-6 text-warning-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Rewards</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats?.pending_rewards || 0}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Gift className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Referral Credits</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency((stats?.referral_credits || 0) / 100)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Share Your Link */}
          <Card>
            <CardHeader>
              <CardTitle>Share Your Referral Link</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Referral Code
                  </label>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 p-3 bg-gray-50 border border-gray-300 rounded-lg font-mono text-sm">
                      {stats?.referral_code}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(stats?.referral_code || '');
                        toast.success('Referral code copied!');
                      }}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Share Link
                  </label>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 p-3 bg-gray-50 border border-gray-300 rounded-lg text-sm break-all">
                      {shareLink}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopyLink}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <Button
                    variant="primary"
                    onClick={handleShare}
                    className="flex-1"
                  >
                    <Share2 className="w-4 h-4 mr-2" />
                    Share
                  </Button>
                </div>

                <div className="p-4 bg-primary-50 rounded-lg">
                  <h4 className="font-medium text-primary-900 mb-2">How it works:</h4>
                  <ul className="text-sm text-primary-700 space-y-1">
                    <li>• Share your referral link with friends</li>
                    <li>• They sign up using your link</li>
                    <li>• You both earn $5 when they complete their first transaction</li>
                    <li>• Earn additional credits for each successful referral</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Referral History */}
          <Card>
            <CardHeader>
              <CardTitle>Referral History</CardTitle>
            </CardHeader>
            <CardContent>
              {history?.history && history.history.length > 0 ? (
                <div className="space-y-4">
                  {history.history.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <Users className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {item.referred_user_name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {item.referred_user_email}
                          </p>
                          <p className="text-xs text-gray-400">
                            {new Date(item.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(item.status)}
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                            {item.status}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-gray-900 mt-1">
                          {formatCurrency(item.reward_amount / 100)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No referrals yet
                  </h3>
                  <p className="text-gray-500">
                    Start sharing your referral link to earn rewards!
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Referrals;
