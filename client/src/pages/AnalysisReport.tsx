import { useState, useEffect } from 'react';
import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface AnalysisReport {
  id: string;
  fileName: string;
  companyName: string;
  reportType: string;
  reportPeriod: string;
  processingStatus: 'processing' | 'completed' | 'failed';
  aiSummary?: string;
  keyMetrics?: any;
  riskScore?: number;
  createdAt: string;
  updatedAt: string;
}

export default function AnalysisReport() {
  const [match, params] = useRoute('/analysis/:reportId');
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  // ✅ 所有hooks都在条件检查之前调用
  const { data: report, isLoading, error } = useQuery<AnalysisReport>({
    queryKey: ['/api/financial-reports', params?.reportId],
    queryFn: async () => {
      if (!params?.reportId) {
        throw new Error('No report ID provided');
      }
      const response = await fetch(`/api/financial-reports/${params.reportId}`, {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error('Failed to fetch report');
      }
      return response.json();
    },
    enabled: !!match && !!params?.reportId, // 只在有效条件下启用查询
    refetchInterval: (query) => {
      // 如果还在处理中，每3秒刷新一次
      return query.state.data?.processingStatus === 'processing' ? 3000 : false;
    },
  });

  const exportToPDF = async () => {
    if (!report || report.processingStatus !== 'completed') return;
    
    setIsExportingPDF(true);
    try {
      // 创建PDF内容
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      // 设置中文字体支持
      doc.addFont('/fonts/NotoSansCJK-Regular.ttf', 'NotoSansCJK', 'normal');
      doc.setFont('NotoSansCJK');
      
      let yPosition = 20;
      const pageWidth = doc.internal.pageSize.width;
      const margin = 20;
      const textWidth = pageWidth - 2 * margin;

      // 标题
      doc.setFontSize(20);
      doc.text('财务分析报告', margin, yPosition);
      yPosition += 15;

      // 基本信息
      doc.setFontSize(12);
      doc.text(`公司名称: ${report.companyName || '未指定'}`, margin, yPosition);
      yPosition += 8;
      doc.text(`报告类型: ${report.reportType}`, margin, yPosition);
      yPosition += 8;
      doc.text(`报告期间: ${report.reportPeriod || '未指定'}`, margin, yPosition);
      yPosition += 8;
      doc.text(`分析时间: ${new Date(report.createdAt).toLocaleString('zh-CN')}`, margin, yPosition);
      yPosition += 15;

      // 风险评分
      if (report.riskScore) {
        doc.setFontSize(14);
        doc.text('风险评分', margin, yPosition);
        yPosition += 10;
        doc.setFontSize(12);
        doc.text(`综合风险评分: ${report.riskScore}/100`, margin, yPosition);
        yPosition += 15;
      }

      // AI分析摘要
      if (report.aiSummary) {
        doc.setFontSize(14);
        doc.text('AI智能分析', margin, yPosition);
        yPosition += 10;
        
        doc.setFontSize(10);
        const summaryLines = doc.splitTextToSize(report.aiSummary, textWidth);
        summaryLines.forEach((line: string) => {
          if (yPosition > 270) { // 接近页面底部时新建页面
            doc.addPage();
            yPosition = 20;
          }
          doc.text(line, margin, yPosition);
          yPosition += 6;
        });
      }

      // 关键指标
      if (report.keyMetrics) {
        yPosition += 10;
        doc.setFontSize(14);
        doc.text('关键财务指标', margin, yPosition);
        yPosition += 10;
        
        doc.setFontSize(10);
        const metrics = typeof report.keyMetrics === 'string' 
          ? report.keyMetrics 
          : JSON.stringify(report.keyMetrics, null, 2);
        
        const metricsLines = doc.splitTextToSize(metrics, textWidth);
        metricsLines.forEach((line: string) => {
          if (yPosition > 270) {
            doc.addPage();
            yPosition = 20;
          }
          doc.text(line, margin, yPosition);
          yPosition += 6;
        });
      }

      // 保存PDF
      const fileName = `财务分析报告_${report.companyName || report.fileName}_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);

      toast({
        title: "导出成功",
        description: "PDF报告已成功下载",
      });
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "导出失败",
        description: "PDF导出失败，请重试",
        variant: "destructive",
      });
    } finally {
      setIsExportingPDF(false);
    }
  };

  // ✅ 条件渲染 - 现在在所有hooks调用之后
  if (!match || !params?.reportId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-xl font-semibold mb-4">报告不存在</h2>
          <p className="text-muted-foreground mb-4">无法找到指定的分析报告</p>
          <Button onClick={() => window.history.back()} data-testid="button-back">返回</Button>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-xl font-semibold mb-4">需要登录</h2>
          <p className="text-muted-foreground mb-4">请先登录以查看分析报告</p>
          <Button onClick={() => window.location.href = '/api/login'}>立即登录</Button>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <Card className="p-6">
                  <div className="h-6 bg-muted rounded w-1/4 mb-4"></div>
                  <div className="space-y-3">
                    <div className="h-4 bg-muted rounded"></div>
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-4 bg-muted rounded w-1/2"></div>
                  </div>
                </Card>
              </div>
              <div className="space-y-6">
                <Card className="p-6">
                  <div className="h-6 bg-muted rounded w-1/2 mb-4"></div>
                  <div className="h-4 bg-muted rounded"></div>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <div className="text-destructive mb-4">
            <i className="fas fa-exclamation-triangle text-4xl"></i>
          </div>
          <h2 className="text-xl font-semibold mb-4">加载失败</h2>
          <p className="text-muted-foreground mb-4">无法加载分析报告，请检查网络连接或重试</p>
          <Button onClick={() => window.location.reload()}>重新加载</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                财务分析报告
              </h1>
              <p className="text-muted-foreground mt-2">
                基于AI技术的专业财务报告分析
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                onClick={() => window.history.back()}
                data-testid="button-back"
              >
                <i className="fas fa-arrow-left mr-2"></i>
                返回
              </Button>
              {report.processingStatus === 'completed' && (
                <Button 
                  onClick={exportToPDF}
                  disabled={isExportingPDF}
                  data-testid="button-export-pdf"
                >
                  {isExportingPDF ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      导出中...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-file-pdf mr-2"></i>
                      导出PDF
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Processing Status */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">处理状态</h3>
                <Badge 
                  variant={
                    report.processingStatus === 'completed' ? 'default' :
                    report.processingStatus === 'processing' ? 'secondary' :
                    'destructive'
                  }
                  className="text-sm"
                  data-testid={`status-${report.processingStatus}`}
                >
                  {report.processingStatus === 'completed' ? '分析完成' :
                   report.processingStatus === 'processing' ? '分析中' :
                   '分析失败'}
                </Badge>
              </div>
              
              {report.processingStatus === 'processing' && (
                <div className="space-y-3">
                  <Progress value={undefined} className="w-full" />
                  <p className="text-sm text-muted-foreground">
                    正在使用AI技术分析您的财务报告，请稍候...
                  </p>
                </div>
              )}
              
              {report.processingStatus === 'failed' && (
                <div className="text-center py-8">
                  <div className="text-destructive mb-4">
                    <i className="fas fa-times-circle text-4xl"></i>
                  </div>
                  <h4 className="text-lg font-medium mb-2">分析失败</h4>
                  <p className="text-muted-foreground">
                    文件处理过程中出现错误，请检查文件格式或联系技术支持
                  </p>
                </div>
              )}
            </Card>

            {/* AI Analysis Summary */}
            {report.processingStatus === 'completed' && report.aiSummary && (
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <i className="fas fa-brain text-primary mr-2"></i>
                  AI智能分析
                </h3>
                <div className="prose prose-sm max-w-none" data-testid="ai-summary">
                  <div className="bg-gradient-to-r from-primary/5 to-accent/5 p-4 rounded-lg border border-primary/10">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {report.aiSummary}
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* Key Metrics */}
            {report.processingStatus === 'completed' && report.keyMetrics && (
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <i className="fas fa-chart-bar text-accent mr-2"></i>
                  关键财务指标
                </h3>
                <div className="bg-muted/30 p-4 rounded-lg" data-testid="key-metrics">
                  <pre className="text-sm whitespace-pre-wrap overflow-x-auto">
                    {typeof report.keyMetrics === 'string' 
                      ? report.keyMetrics 
                      : JSON.stringify(report.keyMetrics, null, 2)}
                  </pre>
                </div>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Report Details */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">报告信息</h3>
              <div className="space-y-3">
                <div>
                  <div className="text-sm text-muted-foreground">文件名</div>
                  <div className="font-medium" data-testid="file-name">
                    {report.fileName}
                  </div>
                </div>
                
                {report.companyName && (
                  <div>
                    <div className="text-sm text-muted-foreground">公司名称</div>
                    <div className="font-medium" data-testid="company-name">
                      {report.companyName}
                    </div>
                  </div>
                )}
                
                <div>
                  <div className="text-sm text-muted-foreground">报告类型</div>
                  <div className="font-medium" data-testid="report-type">
                    {report.reportType === 'annual' ? '年度报告' :
                     report.reportType === 'quarterly' ? '季度报告' :
                     report.reportType === 'monthly' ? '月度报告' :
                     report.reportType}
                  </div>
                </div>
                
                {report.reportPeriod && (
                  <div>
                    <div className="text-sm text-muted-foreground">报告期间</div>
                    <div className="font-medium" data-testid="report-period">
                      {report.reportPeriod}
                    </div>
                  </div>
                )}
                
                <Separator />
                
                <div>
                  <div className="text-sm text-muted-foreground">上传时间</div>
                  <div className="font-medium">
                    {new Date(report.createdAt).toLocaleString('zh-CN')}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-muted-foreground">更新时间</div>
                  <div className="font-medium">
                    {new Date(report.updatedAt).toLocaleString('zh-CN')}
                  </div>
                </div>
              </div>
            </Card>

            {/* Risk Score */}
            {report.processingStatus === 'completed' && report.riskScore !== undefined && (
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <i className="fas fa-shield-alt text-warning mr-2"></i>
                  风险评估
                </h3>
                <div className="text-center">
                  <div className="relative w-32 h-32 mx-auto mb-4">
                    <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 128 128">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="none"
                        className="text-muted opacity-20"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="none"
                        strokeLinecap="round"
                        className={cn(
                          report.riskScore <= 30 ? "text-accent" :
                          report.riskScore <= 60 ? "text-warning" :
                          "text-destructive"
                        )}
                        strokeDasharray={`${(report.riskScore / 100) * 351.86} 351.86`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-2xl font-bold" data-testid="risk-score">
                          {report.riskScore}
                        </div>
                        <div className="text-xs text-muted-foreground">风险评分</div>
                      </div>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {report.riskScore <= 30 ? '低风险' :
                     report.riskScore <= 60 ? '中等风险' :
                     '高风险'}
                  </div>
                </div>
              </Card>
            )}

            {/* Actions */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">操作</h3>
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.location.href = '/'}
                >
                  <i className="fas fa-home mr-2"></i>
                  返回首页
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.location.href = '/?section=upload'}
                >
                  <i className="fas fa-upload mr-2"></i>
                  上传新报告
                </Button>
                {report.processingStatus === 'completed' && (
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={exportToPDF}
                    disabled={isExportingPDF}
                  >
                    <i className="fas fa-share mr-2"></i>
                    分享报告
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}