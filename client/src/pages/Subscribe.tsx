import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useLocation } from "wouter";

const PlanCard = ({ 
  title, 
  price, 
  period, 
  features, 
  planKey, 
  isPopular, 
  onSelect, 
  isLoading,
  currentPlan 
}: {
  title: string;
  price: string;
  period: string;
  features: string[];
  planKey: string;
  isPopular?: boolean;
  onSelect: (plan: string) => void;
  isLoading: boolean;
  currentPlan?: string;
}) => {
  const isCurrent = currentPlan === planKey;
  
  return (
    <Card className={`relative p-6 ${isPopular ? 'border-2 border-primary' : ''}`}>
      {isPopular && (
        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs">
          推荐方案
        </div>
      )}
      {isCurrent && (
        <div className="absolute -top-3 right-4 bg-chart-2 text-white px-3 py-1 rounded-full text-xs">
          当前方案
        </div>
      )}
      
      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold mb-2">{title}</h3>
        <div className="text-3xl font-bold text-primary mb-1">
          {price}<span className="text-base text-muted-foreground">/{period}</span>
        </div>
      </div>
      
      <ul className="space-y-3 mb-6">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center">
            <i className="fas fa-check text-chart-2 mr-3"></i>
            <span className="text-sm">{feature}</span>
          </li>
        ))}
      </ul>
      
      <Button
        className="w-full"
        disabled={isCurrent || isLoading}
        onClick={() => onSelect(planKey)}
        variant={isPopular ? "default" : "outline"}
        data-testid={`button-select-${planKey}`}
      >
        {isCurrent ? '当前方案' : isLoading ? '处理中...' : '选择方案'}
      </Button>
    </Card>
  );
};

export default function Subscribe() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [invitationCode, setInvitationCode] = useState('');
  const [showInvitationForm, setShowInvitationForm] = useState(false);

  const upgradeMutation = useMutation({
    mutationFn: async (plan: string) => {
      const response = await apiRequest("POST", "/api/get-or-create-subscription", { plan });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "升级成功",
        description: data.message || "您的订阅计划已成功升级",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setTimeout(() => {
        setLocation("/dashboard");
      }, 1500);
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
        description: "订阅升级失败，请重试",
        variant: "destructive",
      });
    },
  });

  const activationMutation = useMutation({
    mutationFn: async (invCode: string) => {
      const response = await apiRequest("POST", "/api/activate-subscription", { 
        invitationCode: invCode,
        plan: 'professional'
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "激活成功",
        description: data.message || "邀请码验证成功",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setInvitationCode('');
      setShowInvitationForm(false);
      setTimeout(() => {
        setLocation("/dashboard");
      }, 1500);
    },
    onError: (error: any) => {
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
        title: "激活失败",
        description: error.message || "邀请码无效或已过期",
        variant: "destructive",
      });
    },
  });

  const handlePlanSelect = (plan: string) => {
    upgradeMutation.mutate(plan);
  };

  const handleInvitationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (invitationCode.trim()) {
      activationMutation.mutate(invitationCode.trim());
    }
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-6 sm:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-chart-line text-primary-foreground text-sm"></i>
            </div>
            <span className="text-xl font-bold">FinAI</span>
          </div>
          <h1 className="text-3xl font-bold mb-4">选择适合您的方案</h1>
          <p className="text-muted-foreground text-lg">解锁 AI 智能财务分析的强大功能</p>
          
          {user?.subscriptionStatus === 'active' && (
            <div className="mt-4">
              <Badge variant="default" className="text-sm px-3 py-1">
                当前方案：{user?.subscriptionPlan === 'enterprise' ? '企业版' : 
                         user?.subscriptionPlan === 'professional' ? '专业版' : '基础版'}
              </Badge>
            </div>
          )}
        </div>

        {/* Invitation Code Section */}
        <Card className="p-6 mb-8 bg-accent/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <i className="fas fa-ticket-alt text-primary text-xl"></i>
              <div>
                <h3 className="font-semibold">有邀请码？</h3>
                <p className="text-sm text-muted-foreground">使用邀请码可以获得特殊优惠或试用权限</p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowInvitationForm(!showInvitationForm)}
              data-testid="button-toggle-invitation"
            >
              {showInvitationForm ? '隐藏' : '使用邀请码'}
            </Button>
          </div>
          
          {showInvitationForm && (
            <form onSubmit={handleInvitationSubmit} className="mt-4 flex space-x-2">
              <div className="flex-1">
                <Label htmlFor="invitation-code" className="sr-only">邀请码</Label>
                <Input
                  id="invitation-code"
                  type="text"
                  placeholder="请输入邀请码"
                  value={invitationCode}
                  onChange={(e) => setInvitationCode(e.target.value)}
                  data-testid="input-invitation-code"
                />
              </div>
              <Button
                type="submit"
                disabled={!invitationCode.trim() || activationMutation.isPending}
                data-testid="button-activate-invitation"
              >
                {activationMutation.isPending ? '验证中...' : '激活'}
              </Button>
            </form>
          )}
        </Card>

        {/* Demo Invitation Codes */}
        <Card className="p-4 mb-8 bg-chart-1/10">
          <h4 className="font-medium mb-2 flex items-center">
            <i className="fas fa-info-circle text-chart-1 mr-2"></i>
            演示邀请码（仅用于测试）
          </h4>
          <div className="text-sm text-muted-foreground grid grid-cols-1 md:grid-cols-2 gap-2">
            <div><code className="bg-muted px-2 py-1 rounded">DEMO123</code> - 专业版</div>
            <div><code className="bg-muted px-2 py-1 rounded">FINAI2024PRO</code> - 专业版</div>
            <div><code className="bg-muted px-2 py-1 rounded">FINAI2024ENT</code> - 企业版</div>
            <div><code className="bg-muted px-2 py-1 rounded">FINAI2024BASIC</code> - 基础版</div>
          </div>
        </Card>

        {/* Pricing Plans */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          <PlanCard
            title="基础版"
            price="¥199"
            period="月"
            planKey="basic"
            currentPlan={user?.subscriptionPlan || undefined}
            features={[
              "基础财报摘要",
              "月度风险报告", 
              "5个关注股票",
              "标准客服支持",
              "基础数据导出"
            ]}
            onSelect={handlePlanSelect}
            isLoading={upgradeMutation.isPending}
          />
          
          <PlanCard
            title="专业版"
            price="¥999"
            period="月"
            planKey="professional"
            currentPlan={user?.subscriptionPlan || undefined}
            isPopular={true}
            features={[
              "AI智能财报分析",
              "实时风险预警",
              "无限关注股票",
              "自定义报告生成",
              "API接口访问",
              "邮件报告推送",
              "优先客服支持"
            ]}
            onSelect={handlePlanSelect}
            isLoading={upgradeMutation.isPending}
          />
          
          <PlanCard
            title="企业版"
            price="¥2999"
            period="月"
            planKey="enterprise"
            currentPlan={user?.subscriptionPlan || undefined}
            features={[
              "财务自动化流程",
              "风控引擎定制",
              "多账户管理",
              "定制集成服务",
              "专属客户经理",
              "SLA保障",
              "私有化部署选项"
            ]}
            onSelect={handlePlanSelect}
            isLoading={upgradeMutation.isPending}
          />
        </div>

        {/* Features Comparison */}
        <Card className="p-6 mb-8">
          <h3 className="text-xl font-semibold mb-6 text-center">功能对比</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">功能</th>
                  <th className="text-center p-3">基础版</th>
                  <th className="text-center p-3">专业版</th>
                  <th className="text-center p-3">企业版</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <td className="p-3">AI财务分析</td>
                  <td className="text-center p-3">基础</td>
                  <td className="text-center p-3"><i className="fas fa-check text-chart-2"></i></td>
                  <td className="text-center p-3"><i className="fas fa-check text-chart-2"></i></td>
                </tr>
                <tr>
                  <td className="p-3">文件上传数量</td>
                  <td className="text-center p-3">10/月</td>
                  <td className="text-center p-3">无限制</td>
                  <td className="text-center p-3">无限制</td>
                </tr>
                <tr>
                  <td className="p-3">API调用次数</td>
                  <td className="text-center p-3">500/月</td>
                  <td className="text-center p-3">2000/月</td>
                  <td className="text-center p-3">10000/月</td>
                </tr>
                <tr>
                  <td className="p-3">实时风险预警</td>
                  <td className="text-center p-3">-</td>
                  <td className="text-center p-3"><i className="fas fa-check text-chart-2"></i></td>
                  <td className="text-center p-3"><i className="fas fa-check text-chart-2"></i></td>
                </tr>
                <tr>
                  <td className="p-3">定制化服务</td>
                  <td className="text-center p-3">-</td>
                  <td className="text-center p-3">-</td>
                  <td className="text-center p-3"><i className="fas fa-check text-chart-2"></i></td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        {/* Contact Information */}
        <Card className="p-6 text-center">
          <h3 className="text-lg font-semibold mb-2">需要帮助？</h3>
          <p className="text-muted-foreground mb-4">
            我们的销售团队随时为您提供方案咨询和定制化服务
          </p>
          <div className="flex items-center justify-center space-x-6 text-sm">
            <div className="flex items-center space-x-2">
              <i className="fas fa-envelope text-primary"></i>
              <span>sales@finai.com</span>
            </div>
            <div className="flex items-center space-x-2">
              <i className="fas fa-phone text-primary"></i>
              <span>400-888-0000</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}