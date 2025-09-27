import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import EnterpriseKPICard from "@/components/EnterpriseKPICard";
import EnterpriseChart from "@/components/EnterpriseChart";

export default function FinancialMetrics() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  
  // Fetch data with proper typing
  const { data: reports, isLoading: reportsLoading } = useQuery<any[]>({
    queryKey: ["/api/financial-reports"],
    retry: false,
  });

  const { data: reconciliationStats, isLoading: statsLoading } = useQuery<{
    matched?: number;
    accuracy?: number;
    total?: number;
  }>({
    queryKey: ["/api/reconciliation/stats"],
    retry: false,
  });

  const { data: usageStats, isLoading: usageLoading } = useQuery<any[]>({
    queryKey: ["/api/usage/stats"],
    retry: false,
  });

  // Generate sample data for demonstration
  const generateSampleData = () => {
    const data = [];
    const baseValue = 10000;
    for (let i = 0; i < 30; i++) {
      data.push({
        date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString(),
        value: baseValue + Math.random() * 2000 - 1000,
        volume: Math.floor(Math.random() * 1000000) + 500000
      });
    }
    return data;
  };
  
  const sampleChartData = generateSampleData();

  // Sample financial data for enterprise display
  const totalAssets = 1500000;
  const monthlyIncome = 18500;
  const monthlyExpenses = 7500;
  const roi = 7.8;

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center">
        <div className="space-y-4">
          <div className="text-muted-foreground">
            <i className="fas fa-lock text-4xl mb-4"></i>
            <h3 className="text-lg font-semibold">需要登录</h3>
            <p>请先登录以查看您的财务指标</p>
          </div>
          <Button onClick={() => window.location.href = "/api/login"}>
            <i className="fas fa-sign-in-alt mr-2"></i>
            立即登录
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {/* Enterprise KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <EnterpriseKPICard
          title="财报分析"
          value={Array.isArray(reports) ? reports.length : 0}
          change={15.3}
          changeLabel="本月新增"
          icon="fas fa-file-chart-line"
          trend="up"
          description="AI智能分析完成"
          color="primary"
          sparklineData={[3, 5, 4, 8, 6, 9, Array.isArray(reports) ? reports.length : 0]}
        />
        
        <EnterpriseKPICard
          title="AI分析次数"
          value={Array.isArray(usageStats) ? usageStats.filter(u => u.usageType === 'ai_analysis').length : 0}
          change={8.7}
          changeLabel="本月增长"
          icon="fas fa-brain"
          trend="up"
          description="智能分析服务调用"
          color="accent"
          sparklineData={[12, 15, 18, 22, 19, 25, Array.isArray(usageStats) ? usageStats.filter(u => u.usageType === 'ai_analysis').length : 0]}
        />
        
        <EnterpriseKPICard
          title="交易匹配"
          value={reconciliationStats?.matched || 0}
          change={-2.1}
          changeLabel="准确率变化"
          icon="fas fa-scale-balanced"
          trend="neutral"
          description="自动对账匹配成功"
          color="warning"
          sparklineData={[95, 97, 94, 96, 93, 95, reconciliationStats?.matched || 0]}
        />
        
        <EnterpriseKPICard
          title="风险评分"
          value={Array.isArray(reports) && reports.length > 0 
            ? Math.round(reports.reduce((acc, r) => acc + (r.riskScore || 75), 0) / reports.length)
            : 75
          }
          change={3.2}
          changeLabel="风险水平"
          icon="fas fa-shield-check"
          trend="up"
          description="综合风险评估"
          percentage={false}
          color="primary"
          sparklineData={[72, 74, 71, 73, 76, 78, Array.isArray(reports) && reports.length > 0 
            ? Math.round(reports.reduce((acc, r) => acc + (r.riskScore || 75), 0) / reports.length)
            : 75]}
        />
      </div>

      {/* Enterprise Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <EnterpriseChart
          title="财务报告趋势"
          subtitle="月度报告处理情况"
          data={sampleChartData}
          type="line"
          height={320}
          showVolume={false}
          showGrid
        />
        
        <EnterpriseChart
          title="AI分析性能"
          subtitle="分析准确率和响应时间"
          data={sampleChartData.map(d => ({ ...d, value: d.value * 0.8 + 2000 }))}
          type="area"
          height={320}
          showVolume={true}
          showGrid
        />
      </div>

      {/* Analysis and Reports Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Analysis Summary - Enhanced */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">AI智能分析摘要</h3>
            <Badge variant="outline" className="text-xs">
              <i className="fas fa-sparkles mr-1"></i>
              实时更新
            </Badge>
          </div>
          
          {reportsLoading ? (
            <div className="space-y-3">
              <div className="animate-pulse bg-muted rounded-lg h-4 w-full"></div>
              <div className="animate-pulse bg-muted rounded-lg h-4 w-3/4"></div>
              <div className="animate-pulse bg-muted rounded-lg h-4 w-1/2"></div>
            </div>
          ) : Array.isArray(reports) && reports.length > 0 ? (
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-primary/10 to-accent/10 p-4 rounded-lg border border-primary/20">
                <p className="text-sm leading-relaxed" data-testid="text-ai-summary">
                  {reports[0]?.aiSummary || "基于最新财务数据，公司整体财务状况良好，现金流稳定，建议继续关注市场风险变化。"}
                </p>
              </div>
              
              {/* Key Insights */}
              <div className="space-y-3">
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  关键洞察
                </div>
                {[
                  { icon: 'fas fa-arrow-trend-up', text: '营收增长率达到 15.3%，超过行业平均水平', type: 'positive' },
                  { icon: 'fas fa-exclamation-triangle', text: '应收账款周转天数略有增加，需关注', type: 'warning' },
                  { icon: 'fas fa-check-circle', text: '现金流状况良好，流动性充足', type: 'positive' },
                ].map((insight, index) => (
                  <div key={index} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-accent/5 transition-colors">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                      insight.type === 'positive' ? 'bg-accent/20 text-accent' :
                      insight.type === 'warning' ? 'bg-warning/20 text-warning' :
                      'bg-muted'
                    }`}>
                      <i className={insight.icon}></i>
                    </div>
                    <p className="text-sm leading-relaxed">{insight.text}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-file-chart-line text-2xl"></i>
              </div>
              <p className="font-medium">暂无财务报告</p>
              <p className="text-sm">上传财务文件开始AI智能分析</p>
            </div>
          )}
        </Card>

        {/* Risk Analysis - Enhanced */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">风险分析矩阵</h3>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-accent rounded-full"></div>
              <span className="text-sm text-muted-foreground">实时监控</span>
            </div>
          </div>
          
          <div className="space-y-4">
            {[
              { 
                type: '流动性风险', 
                level: 25, 
                status: '低', 
                color: 'bg-accent', 
                description: '现金充足，短期偿债能力强'
              },
              { 
                type: '偿债风险', 
                level: 45, 
                status: '中', 
                color: 'bg-warning', 
                description: '负债结构合理，需持续监控'
              },
              { 
                type: '营运风险', 
                level: 70, 
                status: '高', 
                color: 'bg-destructive', 
                description: '应收账款回收期延长'
              },
              { 
                type: '市场风险', 
                level: 35, 
                status: '中', 
                color: 'bg-chart-3', 
                description: '外部环境变化影响有限'
              },
            ].map((risk, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{risk.type}</span>
                  <span className={`text-xs px-2 py-1 rounded-full text-white ${risk.color}`}>
                    {risk.status}
                  </span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className={`h-full ${risk.color} transition-all duration-500 ease-out`}
                    style={{ width: `${risk.level}%` }}
                  ></div>
                </div>
                <p className="text-xs text-muted-foreground">{risk.description}</p>
              </div>
            ))}
          </div>

          {/* Risk Summary */}
          <div className="pt-4 border-t border-border/50">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">综合风险评级</span>
              <div className="flex items-center space-x-2">
                <div className="text-lg font-bold text-warning">B+</div>
                <div className="text-xs text-muted-foreground">中等偏低</div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Reports - Enhanced */}
      <Card className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">最近报告</h3>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" data-testid="button-view-all-reports">
              <i className="fas fa-eye mr-2 text-xs"></i>
              查看全部
            </Button>
            <Button size="sm">
              <i className="fas fa-plus mr-2 text-xs"></i>
              新建分析
            </Button>
          </div>
        </div>
        
        {reportsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="animate-pulse bg-muted rounded-lg w-12 h-12"></div>
                  <div className="space-y-2">
                    <div className="animate-pulse bg-muted rounded h-4 w-32"></div>
                    <div className="animate-pulse bg-muted rounded h-3 w-20"></div>
                  </div>
                </div>
                <div className="animate-pulse bg-muted rounded h-6 w-16"></div>
              </div>
            ))}
          </div>
        ) : Array.isArray(reports) && reports.length > 0 ? (
          <div className="space-y-3">
            {reports.slice(0, 3).map((report) => (
              <div
                key={report.id}
                className="group flex items-center justify-between p-4 border rounded-lg hover:bg-accent/5 hover:border-primary/30 transition-all duration-200 cursor-pointer"
                data-testid={`report-item-${report.id}`}
              >
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <div className="w-12 h-12 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow">
                      <i className="fas fa-file-chart-line text-white"></i>
                    </div>
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full border-2 border-card"></div>
                  </div>
                  <div className="space-y-1">
                    <div className="font-medium group-hover:text-primary transition-colors">
                      {report.fileName}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(report.createdAt).toLocaleDateString('zh-CN')}
                    </div>
                    {report.aiSummary && (
                      <div className="text-xs text-muted-foreground max-w-md truncate">
                        {report.aiSummary}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <span
                    className={`px-3 py-1 text-xs rounded-full font-medium ${
                      report.processingStatus === 'completed'
                        ? 'bg-accent/20 text-accent'
                        : report.processingStatus === 'processing'
                        ? 'bg-warning/20 text-warning'
                        : 'bg-destructive/20 text-destructive'
                    }`}
                  >
                    {report.processingStatus === 'completed'
                      ? '已完成'
                      : report.processingStatus === 'processing'
                      ? '处理中'
                      : '失败'}
                  </span>
                  <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <i className="fas fa-external-link-alt text-xs"></i>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="fas fa-file-plus text-3xl"></i>
            </div>
            <p className="text-lg font-medium mb-2">开始您的财务分析之旅</p>
            <p className="text-sm mb-6 max-w-sm mx-auto">
              上传您的第一个财务文件，让AI为您提供专业的财务洞察和风险分析
            </p>
            <Button>
              <i className="fas fa-upload mr-2"></i>
              上传财务文件
            </Button>
          </div>
        )}
      </Card>

      {/* Performance Summary */}
      <Card className="p-6 bg-gradient-to-r from-primary/10 via-accent/5 to-primary/5 border-primary/20">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">FinAI 智能分析平台</h3>
            <p className="text-muted-foreground max-w-lg">
              基于最先进的AI技术，为您提供专业的财务分析、风险评估和投资建议，助力企业财务决策智能化。
            </p>
          </div>
          <div className="flex items-center space-x-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {Array.isArray(reports) ? reports.length : 0}
              </div>
              <div className="text-xs text-muted-foreground">分析报告</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-accent">
                {reconciliationStats?.accuracy || 95}%
              </div>
              <div className="text-xs text-muted-foreground">准确率</div>
            </div>
            <div className="w-16 h-16 relative">
              <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="none" className="text-muted opacity-20"/>
                <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" 
                  className="text-primary" strokeDasharray={`${85 * 1.76} 176`}/>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <i className="fas fa-chart-line text-primary"></i>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}