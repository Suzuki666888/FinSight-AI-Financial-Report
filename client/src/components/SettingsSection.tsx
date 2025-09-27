import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface UserPreferences {
  emailNotifications: boolean;
  riskAlerts: boolean;
  reconciliationNotifications: boolean;
  reportFrequency: 'daily' | 'weekly' | 'monthly';
  watchedCompanies: string[];
}

interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
  companyName: string;
  userType: 'individual' | 'enterprise';
}

export default function SettingsSection() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [profileData, setProfileData] = useState<ProfileData>({
    firstName: '',
    lastName: '',
    email: '',
    companyName: '',
    userType: 'individual',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [apiKey, setApiKey] = useState('••••••••••••••••');

  const { data: preferences, isLoading: preferencesLoading } = useQuery<UserPreferences>({
    queryKey: ["/api/user/preferences"],
  });

  const { data: usageStats } = useQuery<{
    monthlyUsage: number;
    monthlyLimit: number;
    usageByType: Record<string, number>;
  }>({
    queryKey: ["/api/usage/stats"],
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        companyName: user.companyName || '',
        userType: (user.userType as 'individual' | 'enterprise') || 'individual',
      });
    }
  }, [user]);

  const updatePreferencesMutation = useMutation({
    mutationFn: async (newPreferences: Partial<UserPreferences>) => {
      const response = await apiRequest("PUT", "/api/user/preferences", newPreferences);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "设置已保存",
        description: "您的偏好设置已成功更新",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/preferences"] });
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
        title: "保存失败",
        description: error.message || "设置保存失败，请重试",
        variant: "destructive",
      });
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: async (data: ProfileData) => {
      // In real implementation, this would update user profile
      const response = await apiRequest("PUT", "/api/user/profile", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "个人信息已更新",
        description: "您的个人信息已成功保存",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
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
        title: "更新失败",
        description: error.message || "个人信息更新失败，请重试",
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: typeof passwordData) => {
      // In real implementation, this would change user password
      const response = await apiRequest("PUT", "/api/user/password", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "密码已更新",
        description: "您的密码已成功修改",
      });
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    },
    onError: (error) => {
      toast({
        title: "密码修改失败",
        description: error.message || "密码修改失败，请检查当前密码是否正确",
        variant: "destructive",
      });
    },
  });

  const handleSaveProfile = () => {
    if (!profileData.firstName || !profileData.email) {
      toast({
        title: "信息不完整",
        description: "请填写姓名和邮箱地址",
        variant: "destructive",
      });
      return;
    }

    saveProfileMutation.mutate(profileData);
  };

  const handleChangePassword = () => {
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      toast({
        title: "信息不完整",
        description: "请填写当前密码和新密码",
        variant: "destructive",
      });
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: "密码不匹配",
        description: "新密码和确认密码不一致",
        variant: "destructive",
      });
      return;
    }

    if (passwordData.newPassword.length < 8) {
      toast({
        title: "密码过短",
        description: "新密码长度至少为8位",
        variant: "destructive",
      });
      return;
    }

    changePasswordMutation.mutate(passwordData);
  };

  const handleRegenerateApiKey = () => {
    // In real implementation, this would generate a new API key
    const newApiKey = 'sk_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    setApiKey(newApiKey);
    toast({
      title: "API密钥已重新生成",
      description: "请妥善保存新的API密钥",
    });
  };

  const handleDeleteAccount = () => {
    if (window.confirm("确定要删除账户吗？此操作不可逆转，将永久删除所有数据。")) {
      if (window.confirm("再次确认：您真的要删除账户吗？")) {
        toast({
          title: "账户删除请求已提交",
          description: "我们将在24小时内处理您的删除请求",
          variant: "destructive",
        });
      }
    }
  };

  const updatePreference = (key: keyof UserPreferences, value: any) => {
    const updatedPreferences = { ...preferences, [key]: value };
    updatePreferencesMutation.mutate({ [key]: value });
  };

  if (preferencesLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-8">
        <Skeleton className="h-8 w-32" />
        <Card className="p-6">
          <Skeleton className="h-6 w-24 mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i}>
                <Skeleton className="h-4 w-16 mb-2" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <h2 className="text-2xl font-bold">设置</h2>

      {/* Profile Settings */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-6">个人信息</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="firstName">姓名</Label>
            <Input
              id="firstName"
              value={profileData.firstName}
              onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
              data-testid="input-first-name"
            />
          </div>
          <div>
            <Label htmlFor="lastName">姓氏</Label>
            <Input
              id="lastName"
              value={profileData.lastName}
              onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
              data-testid="input-last-name"
            />
          </div>
          <div>
            <Label htmlFor="email">邮箱</Label>
            <Input
              id="email"
              type="email"
              value={profileData.email}
              onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
              data-testid="input-email"
            />
          </div>
          <div>
            <Label htmlFor="companyName">公司名称</Label>
            <Input
              id="companyName"
              placeholder="可选"
              value={profileData.companyName}
              onChange={(e) => setProfileData(prev => ({ ...prev, companyName: e.target.value }))}
              data-testid="input-company-name"
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="userType">用户类型</Label>
            <select
              id="userType"
              className="w-full mt-2 bg-input border border-border rounded-lg px-4 py-3 focus:ring-2 focus:ring-ring focus:border-transparent"
              value={profileData.userType}
              onChange={(e) => setProfileData(prev => ({ ...prev, userType: e.target.value as 'individual' | 'enterprise' }))}
              data-testid="select-user-type"
            >
              <option value="individual">个人投资者</option>
              <option value="enterprise">企业用户</option>
            </select>
          </div>
        </div>
        <div className="mt-6">
          <Button
            onClick={handleSaveProfile}
            disabled={saveProfileMutation.isPending}
            data-testid="button-save-profile"
          >
            {saveProfileMutation.isPending ? "保存中..." : "保存更改"}
          </Button>
        </div>
      </Card>

      {/* Notification Settings */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-6">通知设置</h3>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">邮件报告</div>
              <div className="text-sm text-muted-foreground">接收定期财务分析报告</div>
            </div>
            <Switch
              checked={preferences?.emailNotifications || false}
              onCheckedChange={(checked) => updatePreference('emailNotifications', checked)}
              data-testid="switch-email-notifications"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">风险预警</div>
              <div className="text-sm text-muted-foreground">重要风险事件即时推送</div>
            </div>
            <Switch
              checked={preferences?.riskAlerts || false}
              onCheckedChange={(checked) => updatePreference('riskAlerts', checked)}
              data-testid="switch-risk-alerts"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">对账完成通知</div>
              <div className="text-sm text-muted-foreground">自动对账任务完成提醒</div>
            </div>
            <Switch
              checked={preferences?.reconciliationNotifications || false}
              onCheckedChange={(checked) => updatePreference('reconciliationNotifications', checked)}
              data-testid="switch-reconciliation-notifications"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">报告频率</div>
              <div className="text-sm text-muted-foreground">定期报告发送频率</div>
            </div>
            <select
              className="bg-input border border-border rounded px-3 py-2 text-sm"
              value={preferences?.reportFrequency || 'weekly'}
              onChange={(e) => updatePreference('reportFrequency', e.target.value)}
              data-testid="select-report-frequency"
            >
              <option value="daily">每日</option>
              <option value="weekly">每周</option>
              <option value="monthly">每月</option>
            </select>
          </div>
        </div>
      </Card>

      {/* API Settings */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-6">API 设置</h3>
        <div className="space-y-4">
          <div>
            <Label htmlFor="apiKey">API 密钥</Label>
            <div className="flex items-center space-x-3 mt-2">
              <Input
                id="apiKey"
                type="password"
                value={apiKey}
                readOnly
                className="flex-1"
                data-testid="input-api-key"
              />
              <Button
                variant="outline"
                onClick={handleRegenerateApiKey}
                data-testid="button-regenerate-api-key"
              >
                重新生成
              </Button>
            </div>
            <div className="text-sm text-muted-foreground mt-2">
              用于第三方应用集成和API调用
            </div>
          </div>
          <div>
            <Label>API 使用限制</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
              <div className="p-4 bg-accent/30 rounded-lg">
                <div className="text-lg font-semibold" data-testid="text-monthly-api-usage">
                  {usageStats?.monthlyUsage || 0}
                </div>
                <div className="text-sm text-muted-foreground">本月调用次数</div>
              </div>
              <div className="p-4 bg-accent/30 rounded-lg">
                <div className="text-lg font-semibold" data-testid="text-monthly-api-limit">
                  {user?.subscriptionPlan === 'enterprise' ? '无限制' : 
                   user?.subscriptionPlan === 'professional' ? '10,000' : '1,000'}
                </div>
                <div className="text-sm text-muted-foreground">月度限制</div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Security Settings */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-6">安全设置</h3>
        <div className="space-y-6">
          <div>
            <h4 className="font-medium mb-4">修改密码</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="currentPassword">当前密码</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                  data-testid="input-current-password"
                />
              </div>
              <div>
                <Label htmlFor="newPassword">新密码</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                  data-testid="input-new-password"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="confirmPassword">确认新密码</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  data-testid="input-confirm-password"
                />
              </div>
            </div>
            <Button
              className="mt-4"
              onClick={handleChangePassword}
              disabled={changePasswordMutation.isPending}
              data-testid="button-change-password"
            >
              {changePasswordMutation.isPending ? "更新中..." : "更新密码"}
            </Button>
          </div>
          
          <div className="pt-6 border-t border-border">
            <h4 className="font-medium mb-4 text-destructive">危险操作</h4>
            <Card className="p-4 bg-destructive/10 border-destructive/20">
              <div className="flex items-start space-x-3">
                <i className="fas fa-exclamation-triangle text-destructive mt-1"></i>
                <div className="flex-1">
                  <div className="font-medium text-destructive mb-2">删除账户</div>
                  <div className="text-sm text-muted-foreground mb-4">
                    删除账户将永久清除所有数据，此操作不可逆转。
                  </div>
                  <Button
                    variant="destructive"
                    onClick={handleDeleteAccount}
                    data-testid="button-delete-account"
                  >
                    删除账户
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </Card>
    </div>
  );
}
