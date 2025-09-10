import React from 'react';
import { 
  AlertCircle, 
  CheckCircle, 
  Info, 
  TrendingUp,
  DollarSign,
  Target,
  Shield
} from 'lucide-react';
import Card, { CardHeader, CardTitle, CardContent } from '../ui/Card';
import Button from '../ui/Button';

interface Advice {
  type: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  action: string;
}

interface FinancialAdviceProps {
  advice: Advice[];
  loading?: boolean;
}

const FinancialAdvice: React.FC<FinancialAdviceProps> = ({
  advice,
  loading = false
}) => {
  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high':
        return <AlertCircle className="w-5 h-5 text-danger-600" />;
      case 'medium':
        return <Info className="w-5 h-5 text-warning-600" />;
      case 'low':
        return <CheckCircle className="w-5 h-5 text-success-600" />;
      default:
        return <Info className="w-5 h-5 text-gray-600" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'border-danger-200 bg-danger-50';
      case 'medium':
        return 'border-warning-200 bg-warning-50';
      case 'low':
        return 'border-success-200 bg-success-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  const getAdviceIcon = (type: string) => {
    switch (type) {
      case 'emergency_fund':
        return <Shield className="w-4 h-4 text-primary-600" />;
      case 'investment':
        return <TrendingUp className="w-4 h-4 text-success-600" />;
      case 'spending_reduction':
        return <Target className="w-4 h-4 text-warning-600" />;
      case 'referral_rewards':
        return <DollarSign className="w-4 h-4 text-purple-600" />;
      default:
        return <Info className="w-4 h-4 text-gray-600" />;
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'High Priority';
      case 'medium':
        return 'Medium Priority';
      case 'low':
        return 'Low Priority';
      default:
        return 'Priority';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Financial Advice</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (advice.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <CheckCircle className="w-12 h-12 text-success-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Great financial health!
          </h3>
          <p className="text-gray-500">
            Your financial situation looks good. Keep up the great work!
          </p>
        </CardContent>
      </Card>
    );
  }

  // Sort advice by priority
  const sortedAdvice = [...advice].sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Target className="w-5 h-5 mr-2 text-primary-600" />
          Personalized Financial Advice
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sortedAdvice.map((item, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg border ${getPriorityColor(item.priority)}`}
            >
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  {getAdviceIcon(item.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900">
                      {item.title}
                    </h4>
                    <div className="flex items-center space-x-2">
                      {getPriorityIcon(item.priority)}
                      <span className="text-xs font-medium text-gray-600">
                        {getPriorityLabel(item.priority)}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    {item.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-700">
                      💡 {item.action}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // In a real app, this would trigger specific actions
                        console.log(`Action for ${item.type}: ${item.action}`);
                      }}
                    >
                      Learn More
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-6 p-4 bg-primary-50 rounded-lg">
          <div className="flex items-start space-x-3">
            <Info className="w-5 h-5 text-primary-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-primary-900 mb-1">
                AI-Powered Insights
              </h4>
              <p className="text-sm text-primary-700">
                This advice is generated using AI analysis of your financial data. 
                Always consult with a financial advisor for major decisions.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default FinancialAdvice;
