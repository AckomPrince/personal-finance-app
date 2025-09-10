import React from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Lightbulb, 
  Target,
  DollarSign,
  Calendar
} from 'lucide-react';
import Card, { CardHeader, CardTitle, CardContent } from '../ui/Card';
import { formatCurrency } from '../../utils/format';

interface Insight {
  type: string;
  title: string;
  description: string;
  value?: number;
}

interface Recommendation {
  type: string;
  title: string;
  description: string;
}

interface InsightsPanelProps {
  insights: Insight[];
  recommendations: Recommendation[];
  summary: {
    total_categories: number;
    total_transactions: number;
    top_categories: string[];
  };
  loading?: boolean;
}

const InsightsPanel: React.FC<InsightsPanelProps> = ({
  insights,
  recommendations,
  summary,
  loading = false
}) => {
  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'top_category':
        return <Target className="w-5 h-5 text-primary-600" />;
      case 'spending_increase':
        return <TrendingUp className="w-5 h-5 text-danger-600" />;
      case 'spending_decrease':
        return <TrendingDown className="w-5 h-5 text-success-600" />;
      default:
        return <Lightbulb className="w-5 h-5 text-warning-600" />;
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'top_category':
        return 'border-primary-200 bg-primary-50';
      case 'spending_increase':
        return 'border-danger-200 bg-danger-50';
      case 'spending_decrease':
        return 'border-success-200 bg-success-50';
      default:
        return 'border-warning-200 bg-warning-50';
    }
  };

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'budget_review':
        return <DollarSign className="w-4 h-4 text-primary-600" />;
      case 'category_focus':
        return <Target className="w-4 h-4 text-warning-600" />;
      default:
        return <Lightbulb className="w-4 h-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-primary-600" />
            Spending Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">
                {summary.total_transactions}
              </p>
              <p className="text-sm text-gray-600">Transactions</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">
                {summary.total_categories}
              </p>
              <p className="text-sm text-gray-600">Categories</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold text-gray-900">
                {summary.top_categories.slice(0, 2).join(', ')}
              </p>
              <p className="text-sm text-gray-600">Top Categories</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      {insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Lightbulb className="w-5 h-5 mr-2 text-warning-600" />
              Key Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {insights.map((insight, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg border ${getInsightColor(insight.type)}`}
                >
                  <div className="flex items-start space-x-3">
                    {getInsightIcon(insight.type)}
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">
                        {insight.title}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {insight.description}
                      </p>
                      {insight.value !== undefined && (
                        <p className="text-sm font-semibold text-gray-900 mt-2">
                          {insight.type.includes('percent') 
                            ? `${insight.value.toFixed(1)}%`
                            : formatCurrency(insight.value)
                          }
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Target className="w-5 h-5 mr-2 text-primary-600" />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.map((recommendation, index) => (
                <div
                  key={index}
                  className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg"
                >
                  {getRecommendationIcon(recommendation.type)}
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">
                      {recommendation.title}
                    </h4>
                    <p className="text-sm text-gray-600 mt-1">
                      {recommendation.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* No insights message */}
      {insights.length === 0 && recommendations.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Lightbulb className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No insights available
            </h3>
            <p className="text-gray-500">
              Add more transactions to get personalized insights and recommendations.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default InsightsPanel;
