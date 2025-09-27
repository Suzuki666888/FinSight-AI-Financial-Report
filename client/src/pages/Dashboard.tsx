import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import EnterpriseAppShell from "@/components/EnterpriseAppShell";
import FinancialMetrics from "@/components/FinancialMetrics";
import ReportsSection from "@/components/ReportsSection";
import ReconciliationSection from "@/components/ReconciliationSection";
import SubscriptionSection from "@/components/SubscriptionSection";
import MarketDataSection from "@/components/MarketDataSection";
import NewsSection from "@/components/NewsSection";
import SettingsSection from "@/components/SettingsSection";
import FileUpload from "@/components/FileUpload";
import FinSightAnalysis from "@/components/FinSightAnalysis";
import { isUnauthorizedError } from "@/lib/authUtils";

type DashboardSection = 'overview' | 'finsight' | 'reports' | 'market' | 'news' | 'upload' | 'reconciliation' | 'subscription' | 'settings';

export default function Dashboard() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<DashboardSection>('finsight');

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


  const renderActiveSection = () => {
    switch (activeSection) {
      case 'overview':
        return <FinancialMetrics />;
      case 'finsight':
        return <FinSightAnalysis />;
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
        return <FinSightAnalysis />; // 默认显示FinSight AI
    }
  };

  return (
    <EnterpriseAppShell 
      activeSection={activeSection} 
      onSectionChange={setActiveSection}
    >
      {renderActiveSection()}
    </EnterpriseAppShell>
  );
}
