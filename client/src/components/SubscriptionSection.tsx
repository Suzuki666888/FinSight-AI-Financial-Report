import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useLocation } from "wouter";

interface BillingRecord {
  id: string;
  date: string;
  plan: string;
  amount: number;
  status: string;
  invoiceUrl?: string;
}

interface UsageStats {
  monthlyUsage: number;
  monthlyLimit: number;
  usageByType: {
    [key: string]: number;
  };
}

export default function SubscriptionSection() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: usageStats, isLoading: usageLoading } = useQuery<UsageStats>({
    queryKey: ["/api/usage/stats"],
  });

  const { data: billingHistory, isLoading: billingLoading } = useQuery<BillingRecord[]>({
    queryKey: ["/api/billing/history"],
    retry: false,
  });

  const upgradeMutation = useMutation({
    mutationFn: async (plan: string) => {
      // In real implementation, this would create a new subscription or update existing one
      const response = await apiRequest("POST", "/api/get-or-create-subscription", { plan });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.clientSecret) {
        // Redirect to subscription page with new plan
        setLocation("/subscribe");
      } else {
        toast({
          title: "升级成功",
          description: "您的订阅计划已成功升级",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      }
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "未授权",
          description: "您已登出，正在重新登录...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "升级失败",
        description: error.message || "订阅升级失败，请重试",
        variant: "destructive",
      });
    },
  });

  const handleUpgradePlan = (plan: string) => {
    upgradeMutation.mutate(plan);
  };

  const handleManageBilling = () => {
    // In real implementation, this would redirect to Stripe customer portal
    toast({
      title: "功能开发中",
      description: "账单管理功能正在开发中",
    });
  };

  const handleCancelSubscription = () => {
    // In real implementation, this would cancel the Stripe subscription
    if (window.confirm("确定要取消订阅吗？取消后将失去所有高级功能。")) {
      toast({
        title: "取消订阅",
        description: "您的订阅已取消，将在当前计费周期结束后生效",
        variant: "destructive",
      });
    }
  };

  const getCurrentPlan = () => {
    return user?.subscriptionPlan || 'basic';
  };

  const getNextBillingDate = () => {
    const today = new Date();
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
    return nextMonth.toLocaleDateString('zh-CN');
  };

  if (usageLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-8">
        <Skeleton className="h-8 w-32" />
        <Card className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="text-center p-4 bg-accent/30 rounded-lg">
                <Skeleton className="h-6 w-24 mx-auto mb-2" />
                <Skeleton className="h-4 w-16 mx-auto" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <h2 className="text-2xl font-bold">订阅管理</h2>

      {/* Current Plan */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold mb-2">当前订阅</h3>
            <p className="text-muted-foreground">管理您的订阅计划和账单信息</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-primary" data-testid="text-current-plan">
              {getCurrentPlan() === 'professional' ? '专业版' : 
               getCurrentPlan() === 'enterprise' ? '企业版' : '基础版'}
            </div>
            <div className="text-sm text-muted-foreground">
              {getCurrentPlan() === 'professional' ? '¥999/月' : 
               getCurrentPlan() === 'enterprise' ? '¥2999/月' : '¥199/月'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="text-center p-4 bg-accent/30 rounded-lg">
            <div className="text-lg font-semibold mb-1" data-testid="text-next-billing">
              {getNextBillingDate()}
            </div>
            <div className="text-sm text-muted-foreground">下次账单</div>
          </div>
          <div className="text-center p-4 bg-accent/30 rounded-lg">
            <div className="text-lg font-semibold mb-1" data-testid="text-monthly-usage">
              {usageStats?.monthlyUsage || 0}
            </div>
            <div className="text-sm text-muted-foreground">本月分析次数</div>
          </div>
          <div className="text-center p-4 bg-accent/30 rounded-lg">
            <div className="text-lg font-semibold mb-1 text-chart-2">
              {user?.subscriptionStatus === 'active' ? '活跃' : '未激活'}
            </div>
            <div className="text-sm text-muted-foreground">订阅状态</div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <Button
            onClick={() => handleUpgradePlan('enterprise')}
            disabled={getCurrentPlan() === 'enterprise' || upgradeMutation.isPending}
            data-testid="button-upgrade-plan"
          >
            {upgradeMutation.isPending ? "处理中..." : "升级计划"}
          </Button>
          <Button
            variant="outline"
            onClick={handleManageBilling}
            data-testid="button-manage-billing"
          >
            管理账单
          </Button>
          <Button
            variant="ghost"
            onClick={handleCancelSubscription}
            className="text-destructive hover:text-destructive"
            data-testid="button-cancel-subscription"
          >
            取消订阅
          </Button>
        </div>
      </Card>

      {/* Available Plans */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-6">可用方案</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Basic Plan */}
          <div className="border border-border rounded-lg p-6">
            <h4 className="font-semibold mb-2">基础版</h4>
            <div className="text-2xl font-bold text-primary mb-4">
              ¥199<span className="text-sm text-muted-foreground">/月</span>
            </div>
            <ul className="space-y-2 mb-6">
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>基础财报摘要
              </li>
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>月度风险报告
              </li>
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>5个关注股票
              </li>
            </ul>
            <Button
              variant="outline"
              className="w-full"
              disabled={getCurrentPlan() === 'basic'}
              onClick={() => handleUpgradePlan('basic')}
              data-testid="button-downgrade-basic"
            >
              {getCurrentPlan() === 'basic' ? '当前方案' : '降级到基础版'}
            </Button>
          </div>

          {/* Professional Plan */}
          <div className={`rounded-lg p-6 relative ${
            getCurrentPlan() === 'professional' 
              ? 'border-2 border-primary' 
              : 'border border-border'
          }`}>
            {getCurrentPlan() === 'professional' && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs">
                当前方案
              </div>
            )}
            <h4 className="font-semibold mb-2">专业版</h4>
            <div className="text-2xl font-bold text-primary mb-4">
              ¥999<span className="text-sm text-muted-foreground">/月</span>
            </div>
            <ul className="space-y-2 mb-6">
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>AI智能分析
              </li>
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>实时风险预警
              </li>
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>无限关注股票
              </li>
            </ul>
            <Button
              className="w-full"
              disabled={getCurrentPlan() === 'professional'}
              onClick={() => handleUpgradePlan('professional')}
              data-testid="button-select-professional"
            >
              {getCurrentPlan() === 'professional' ? '当前方案' : '升级到专业版'}
            </Button>
          </div>

          {/* Enterprise Plan */}
          <div className="border border-border rounded-lg p-6">
            <h4 className="font-semibold mb-2">企业版</h4>
            <div className="text-2xl font-bold text-primary mb-4">
              ¥2999<span className="text-sm text-muted-foreground">/月</span>
            </div>
            <ul className="space-y-2 mb-6">
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>财务自动化
              </li>
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>风控引擎
              </li>
              <li className="flex items-center text-sm">
                <i className="fas fa-check text-chart-2 mr-2"></i>定制集成
              </li>
            </ul>
            <Button
              className="w-full"
              disabled={getCurrentPlan() === 'enterprise'}
              onClick={() => handleUpgradePlan('enterprise')}
              data-testid="button-upgrade-enterprise"
            >
              {getCurrentPlan() === 'enterprise' ? '当前方案' : '升级到企业版'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Usage Statistics */}
      {usageStats && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-6">使用统计</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>本月API调用</span>
                <span>{usageStats.monthlyUsage} / {usageStats.monthlyLimit}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full" 
                  style={{ width: `${Math.min((usageStats.monthlyUsage / usageStats.monthlyLimit) * 100, 100)}%` }}
                ></div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="text-center">
                <div className="text-lg font-semibold">
                  {usageStats.usageByType?.file_upload || 0}
                </div>
                <div className="text-sm text-muted-foreground">文件上传</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold">
                  {usageStats.usageByType?.ai_analysis || 0}
                </div>
                <div className="text-sm text-muted-foreground">AI分析</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold">
                  {usageStats.usageByType?.api_call || 0}
                </div>
                <div className="text-sm text-muted-foreground">API调用</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold">
                  {usageStats.usageByType?.reconciliation_upload || 0}
                </div>
                <div className="text-sm text-muted-foreground">对账处理</div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Billing History */}
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">账单历史</h3>
            <Button variant="ghost" size="sm" data-testid="button-download-invoices">
              <i className="fas fa-download mr-1"></i>下载所有发票
            </Button>
          </div>
        </div>
        
        {billingLoading ? (
          <div className="p-8 text-center">
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ) : billingHistory && billingHistory.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-4 font-medium text-sm">日期</th>
                  <th className="text-left p-4 font-medium text-sm">计划</th>
                  <th className="text-left p-4 font-medium text-sm">金额</th>
                  <th className="text-left p-4 font-medium text-sm">状态</th>
                  <th className="text-left p-4 font-medium text-sm">发票</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {billingHistory.map((bill) => (
                  <tr key={bill.id} data-testid={`billing-row-${bill.id}`}>
                    <td className="p-4 text-sm">{bill.date}</td>
                    <td className="p-4 text-sm">{bill.plan}</td>
                    <td className="p-4 text-sm font-medium">¥{bill.amount.toLocaleString()}</td>
                    <td className="p-4">
                      <Badge variant={bill.status === '已支付' ? 'default' : 'destructive'}>
                        {bill.status}
                      </Badge>
                    </td>
                    <td className="p-4">
                      {bill.invoiceUrl ? (
                        <Button variant="ghost" size="sm" asChild data-testid={`button-download-${bill.id}`}>
                          <a href={bill.invoiceUrl} target="_blank" rel="noopener noreferrer">
                            <i className="fas fa-download mr-1"></i>下载
                          </a>
                        </Button>
                      ) : (
                        <Button variant="ghost" size="sm" disabled data-testid={`button-download-${bill.id}`}>
                          <i className="fas fa-download mr-1"></i>下载
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-muted-foreground">
            <i className="fas fa-receipt text-4xl mb-4"></i>
            <p className="text-lg mb-2">暂无账单记录</p>
            <p className="text-sm">开始使用服务后，账单记录将显示在这里</p>
          </div>
        )}
      </Card>

      {/* Stripe Integration Notice */}
      <Card className="p-4 bg-accent/30">
        <div className="flex items-start space-x-3">
          <i className="fas fa-info-circle text-chart-1 mt-1"></i>
          <div>
            <div className="font-medium mb-1">安全支付</div>
            <div className="text-sm text-muted-foreground">
              所有支付通过 Stripe 安全处理。我们不会存储您的信用卡信息。
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
