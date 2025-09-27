import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import FinancialMetrics from "@/components/FinancialMetrics";
import ReportsSection from "@/components/ReportsSection";
import ReconciliationSection from "@/components/ReconciliationSection";
import SubscriptionSection from "@/components/SubscriptionSection";
import MarketDataSection from "@/components/MarketDataSection";
import NewsSection from "@/components/NewsSection";
import SettingsSection from "@/components/SettingsSection";
import FileUpload from "@/components/FileUpload";
import { isUnauthorizedError } from "@/lib/authUtils";

type DashboardSection = 'overview' | 'reports' | 'market' | 'news' | 'upload' | 'reconciliation' | 'subscription' | 'settings';

export default function Dashboard() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const navigationItems = [
    { id: 'overview', label: '概览', icon: 'fas fa-chart-pie' },
    { id: 'reports', label: '财报分析', icon: 'fas fa-file-alt' },
    { id: 'market', label: '市场数据', icon: 'fas fa-chart-line' },
    { id: 'news', label: '财经新闻', icon: 'fas fa-newspaper' },
    { id: 'upload', label: '上传文件', icon: 'fas fa-upload' },
    { id: 'reconciliation', label: '自动对账', icon: 'fas fa-balance-scale' },
    { id: 'subscription', label: '订阅管理', icon: 'fas fa-credit-card' },
    { id: 'settings', label: '设置', icon: 'fas fa-cog' },
  ] as const;

  const sectionTitles = {
    overview: '财务概览',
    reports: '财报分析',
    market: '市场数据',
    news: '财经新闻',
    upload: '文件上传',
    reconciliation: '自动对账',
    subscription: '订阅管理',
    settings: '设置',
  };

  const renderActiveSection = () => {
    switch (activeSection) {
      case 'overview':
        return <FinancialMetrics />;
      case 'reports':
        return <ReportsSection />;
      case 'market':
        return <MarketDataSection />;
      case 'news':
        return <NewsSection />;
      case 'upload':
        return <FileUpload />;
      case 'reconciliation':
        return <ReconciliationSection />;
      case 'subscription':
        return <SubscriptionSection />;
      case 'settings':
        return <SettingsSection />;
      default:
        return <FinancialMetrics />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar Navigation */}
      <div className="fixed inset-y-0 left-0 w-64 bg-sidebar border-r border-sidebar-border">
        <div className="flex items-center space-x-3 p-6 border-b border-sidebar-border">
          <div className="w-8 h-8 bg-sidebar-primary rounded-lg flex items-center justify-center">
            <i className="fas fa-chart-line text-sidebar-primary-foreground text-sm"></i>
          </div>
          <span className="text-xl font-bold text-sidebar-foreground">FinAI</span>
        </div>

        <nav className="p-4 space-y-2">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id as DashboardSection)}
              data-testid={`nav-${item.id}`}
              className={cn(
                "w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-left",
                activeSection === item.id
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <i className={item.icon}></i>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-sidebar-border">
          <div className="flex items-center space-x-3 p-3 bg-sidebar-accent rounded-lg">
            <div className="w-8 h-8 bg-sidebar-primary rounded-full flex items-center justify-center">
              <span className="text-sidebar-primary-foreground text-sm font-medium">
                {user?.firstName?.[0] || user?.email?.[0] || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-sidebar-accent-foreground truncate">
                {user?.firstName && user?.lastName 
                  ? `${user.firstName} ${user.lastName}`
                  : user?.email
                }
              </div>
              <div className="text-xs text-sidebar-foreground/60 truncate">
                {user?.email}
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              data-testid="button-logout"
              className="p-2 h-auto text-sidebar-foreground/60 hover:text-sidebar-foreground"
            >
              <i className="fas fa-sign-out-alt"></i>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64">
        {/* Header */}
        <header className="bg-card/50 backdrop-blur-sm border-b border-border p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold" data-testid={`title-${activeSection}`}>
                {sectionTitles[activeSection]}
              </h1>
              <p className="text-muted-foreground">
                {activeSection === 'overview' && "欢迎回来，查看您的财务分析报告"}
                {activeSection === 'reports' && "查看和管理您的财务报告分析"}
                {activeSection === 'market' && "实时股票行情、技术指标和市场分析"}
                {activeSection === 'news' && "实时财经资讯，助您把握市场脉搏"}
                {activeSection === 'upload' && "上传财务文件进行AI智能分析"}
                {activeSection === 'reconciliation' && "自动化财务对账和交易匙配"}
                {activeSection === 'subscription' && "管理您的订阅计划和账单"}
                {activeSection === 'settings' && "配置您的账户设置和偏好"}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                className="relative p-2"
                data-testid="button-notifications"
              >
                <i className="fas fa-bell"></i>
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full"></span>
              </Button>
              <Button
                onClick={() => setActiveSection('upload')}
                data-testid="button-upload-header"
              >
                <i className="fas fa-plus mr-2"></i>上传财报
              </Button>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="p-6">
          {renderActiveSection()}
        </main>
      </div>
    </div>
  );
}
