import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function ReportsSection() {
  const { data: reports, isLoading } = useQuery({
    queryKey: ["/api/financial-reports"],
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <div className="flex gap-4">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        <Card className="p-6">
          <Skeleton className="h-6 w-40 mb-4" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </Card>
      </div>
    );
  }

  const completedReports = Array.isArray(reports) ? reports.filter(r => r.processingStatus === 'completed') : [];
  const latestReport = completedReports[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">财报分析</h2>
        <div className="flex items-center space-x-4">
          <select
            className="bg-input border border-border rounded-lg px-4 py-2 focus:ring-2 focus:ring-ring"
            data-testid="select-company-filter"
          >
            <option>全部公司</option>
            {Array.isArray(reports) ? [...new Set(reports.map(r => r.companyName).filter(Boolean))].map(company => (
              <option key={company} value={company}>{company}</option>
            )) : null}
          </select>
          <select
            className="bg-input border border-border rounded-lg px-4 py-2 focus:ring-2 focus:ring-ring"
            data-testid="select-period-filter"
          >
            <option>最近6个月</option>
            <option>最近1年</option>
            <option>最近2年</option>
          </select>
        </div>
      </div>

      {/* AI Summary Card */}
      {latestReport && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">AI智能摘要</h3>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-chart-2 rounded-full"></div>
              <span className="text-sm text-chart-2">最新分析</span>
            </div>
          </div>
          <div className="bg-accent/30 p-4 rounded-lg mb-4">
            <p className="text-sm leading-relaxed" data-testid="text-latest-summary">
              {latestReport.aiSummary || "正在生成AI分析摘要..."}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" data-testid="button-download-report">
              <i className="fas fa-download mr-1"></i>下载完整报告
            </Button>
            <Button variant="ghost" size="sm" data-testid="button-share-summary">
              <i className="fas fa-share mr-1"></i>分享摘要
            </Button>
            <Button variant="ghost" size="sm" data-testid="button-email-report">
              <i className="fas fa-envelope mr-1"></i>邮件发送
            </Button>
          </div>
        </Card>
      )}

      {/* Financial Metrics Grid */}
      {latestReport?.keyMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="p-6">
            <h4 className="font-semibold mb-4 text-chart-1">收入指标</h4>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">营业收入</span>
                <span className="font-medium" data-testid="text-revenue">
                  ¥{(latestReport.keyMetrics.revenue || 0).toLocaleString()}万
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">收入增长率</span>
                <span className="font-medium text-chart-2">计算中</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">毛利率</span>
                <span className="font-medium">计算中</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h4 className="font-semibold mb-4 text-chart-2">盈利能力</h4>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">净利润</span>
                <span className="font-medium" data-testid="text-net-profit">
                  ¥{(latestReport.keyMetrics.netProfit || 0).toLocaleString()}万
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">净利润率</span>
                <span className="font-medium">
                  {latestReport.keyMetrics.revenue > 0 
                    ? ((latestReport.keyMetrics.netProfit / latestReport.keyMetrics.revenue) * 100).toFixed(1)
                    : 0}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">ROE</span>
                <span className="font-medium">
                  {latestReport.keyMetrics.roeRatio || 0}%
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h4 className="font-semibold mb-4 text-chart-3">偿债能力</h4>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">流动比率</span>
                <span className="font-medium">
                  {latestReport.keyMetrics.currentRatio || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">资产负债率</span>
                <span className="font-medium">
                  {latestReport.keyMetrics.debtRatio || 0}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">现金流</span>
                <span className="font-medium" data-testid="text-cash-flow">
                  ¥{(latestReport.keyMetrics.cashFlow || 0).toLocaleString()}万
                </span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Reports List */}
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">财务报告列表</h3>
            <Button variant="ghost" size="sm" data-testid="button-export-all">
              <i className="fas fa-download mr-1"></i>导出全部
            </Button>
          </div>
        </div>
        
        {reports && reports.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-4 font-medium text-sm">文件名</th>
                  <th className="text-left p-4 font-medium text-sm">公司</th>
                  <th className="text-left p-4 font-medium text-sm">类型</th>
                  <th className="text-left p-4 font-medium text-sm">期间</th>
                  <th className="text-left p-4 font-medium text-sm">风险评分</th>
                  <th className="text-left p-4 font-medium text-sm">状态</th>
                  <th className="text-left p-4 font-medium text-sm">上传时间</th>
                  <th className="text-left p-4 font-medium text-sm">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reports.map((report) => (
                  <tr key={report.id} data-testid={`report-row-${report.id}`}>
                    <td className="p-4 text-sm font-medium max-w-xs truncate">
                      {report.fileName}
                    </td>
                    <td className="p-4 text-sm">
                      {report.companyName || '未指定'}
                    </td>
                    <td className="p-4 text-sm">
                      {report.reportType === 'annual' ? '年报' : 
                       report.reportType === 'quarterly' ? '季报' : 
                       report.reportType === 'monthly' ? '月报' : '其他'}
                    </td>
                    <td className="p-4 text-sm">
                      {report.reportPeriod || '-'}
                    </td>
                    <td className="p-4 text-sm">
                      {report.riskScore ? (
                        <span className={`font-medium ${
                          report.riskScore < 30 ? 'text-chart-2' :
                          report.riskScore < 70 ? 'text-chart-3' : 'text-destructive'
                        }`}>
                          {report.riskScore}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="p-4">
                      <Badge
                        variant={
                          report.processingStatus === 'completed' ? 'default' :
                          report.processingStatus === 'processing' ? 'secondary' : 'destructive'
                        }
                      >
                        {report.processingStatus === 'completed' ? '已完成' :
                         report.processingStatus === 'processing' ? '处理中' : '失败'}
                      </Badge>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {new Date(report.createdAt).toLocaleDateString('zh-CN')}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" data-testid={`button-view-${report.id}`}>
                          <i className="fas fa-eye"></i>
                        </Button>
                        {report.processingStatus === 'completed' && (
                          <Button variant="ghost" size="sm" data-testid={`button-download-${report.id}`}>
                            <i className="fas fa-download"></i>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <i className="fas fa-file-alt text-4xl mb-4"></i>
            <p className="text-lg mb-2">暂无财务报告</p>
            <p className="text-sm">上传您的第一个财务文件开始分析</p>
          </div>
        )}
      </Card>
    </div>
  );
}
