import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function FinancialMetrics() {
  const { data: reports, isLoading: reportsLoading } = useQuery({
    queryKey: ["/api/financial-reports"],
  });

  const { data: reconciliationStats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/reconciliation/stats"],
  });

  const { data: usageStats, isLoading: usageLoading } = useQuery({
    queryKey: ["/api/usage/stats"],
  });

  const recentReports = Array.isArray(reports) ? reports.slice(0, 3) : [];

  if (reportsLoading && statsLoading && usageLoading) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-4 w-16 mb-4" />
              <Skeleton className="h-8 w-24 mb-2" />
              <Skeleton className="h-4 w-20" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-chart-1 rounded-lg flex items-center justify-center">
              <i className="fas fa-file-alt text-white"></i>
            </div>
            <span className="text-chart-2 text-sm font-medium">
              +{reports?.length || 0}
            </span>
          </div>
          <div className="text-2xl font-bold mb-1" data-testid="text-total-reports">
            {reports?.length || 0}
          </div>
          <div className="text-muted-foreground text-sm">已分析报告</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-chart-3 rounded-lg flex items-center justify-center">
              <i className="fas fa-chart-line text-white"></i>
            </div>
            <span className="text-chart-2 text-sm font-medium">AI分析</span>
          </div>
          <div className="text-2xl font-bold mb-1" data-testid="text-ai-analyses">
            {Array.isArray(usageStats) ? usageStats.filter(u => u.usageType === 'ai_analysis').length : 0}
          </div>
          <div className="text-muted-foreground text-sm">本月AI分析</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-chart-2 rounded-lg flex items-center justify-center">
              <i className="fas fa-balance-scale text-white"></i>
            </div>
            <span className="text-chart-2 text-sm font-medium">
              {reconciliationStats?.accuracy || 0}%
            </span>
          </div>
          <div className="text-2xl font-bold mb-1" data-testid="text-matched-transactions">
            {reconciliationStats?.matched || 0}
          </div>
          <div className="text-muted-foreground text-sm">已匹配交易</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-chart-5 rounded-lg flex items-center justify-center">
              <i className="fas fa-shield-alt text-white"></i>
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-chart-2 rounded-full mr-2"></div>
              <span className="text-chart-2 text-sm font-medium">良好</span>
            </div>
          </div>
          <div className="text-2xl font-bold mb-1" data-testid="text-risk-score">
            {Array.isArray(reports) && reports.length > 0 
              ? Math.round(reports.reduce((acc, r) => acc + (r.riskScore || 0), 0) / reports.length)
              : 75
            }
          </div>
          <div className="text-muted-foreground text-sm">平均风险评分</div>
        </Card>
      </div>

      {/* Charts and Analysis Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Analysis Summary */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">AI智能分析摘要</h3>
          {reportsLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : reports && reports.length > 0 ? (
            <div className="bg-accent/30 p-4 rounded-lg">
              <p className="text-sm leading-relaxed" data-testid="text-ai-summary">
                {reports[0]?.aiSummary || "暂无AI分析摘要"}
              </p>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <i className="fas fa-file-alt text-4xl mb-4"></i>
              <p>暂无财务报告</p>
              <p className="text-sm">上传财务文件开始分析</p>
            </div>
          )}
        </Card>

        {/* Risk Analysis */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">风险分析</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">流动性风险</span>
              <div className="flex items-center">
                <div className="w-24 h-2 bg-muted rounded-full mr-2">
                  <div className="w-3/4 h-2 bg-chart-2 rounded-full"></div>
                </div>
                <span className="text-sm text-chart-2">低</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">偿债风险</span>
              <div className="flex items-center">
                <div className="w-24 h-2 bg-muted rounded-full mr-2">
                  <div className="w-1/2 h-2 bg-chart-3 rounded-full"></div>
                </div>
                <span className="text-sm text-chart-3">中</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">营运风险</span>
              <div className="flex items-center">
                <div className="w-24 h-2 bg-muted rounded-full mr-2">
                  <div className="w-1/4 h-2 bg-destructive rounded-full"></div>
                </div>
                <span className="text-sm text-destructive">高</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Reports */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">最近报告</h3>
          <Button variant="ghost" size="sm" data-testid="button-view-all-reports">
            查看全部
          </Button>
        </div>
        {reportsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-accent/50 rounded-lg">
                <div className="flex items-center space-x-4">
                  <Skeleton className="w-10 h-10 rounded-lg" />
                  <div>
                    <Skeleton className="h-4 w-32 mb-2" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="h-6 w-16" />
              </div>
            ))}
          </div>
        ) : recentReports.length > 0 ? (
          <div className="space-y-4">
            {recentReports.map((report) => (
              <div
                key={report.id}
                className="flex items-center justify-between p-4 bg-accent/50 rounded-lg"
                data-testid={`report-item-${report.id}`}
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-chart-1 rounded-lg flex items-center justify-center">
                    <i className="fas fa-file-alt text-white text-sm"></i>
                  </div>
                  <div>
                    <div className="font-medium">{report.fileName}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(report.createdAt).toLocaleDateString('zh-CN')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span
                    className={`px-2 py-1 text-xs rounded-full text-white ${
                      report.processingStatus === 'completed'
                        ? 'bg-chart-2'
                        : report.processingStatus === 'processing'
                        ? 'bg-chart-3'
                        : 'bg-destructive'
                    }`}
                  >
                    {report.processingStatus === 'completed'
                      ? '已完成'
                      : report.processingStatus === 'processing'
                      ? '处理中'
                      : '失败'}
                  </span>
                  <Button variant="ghost" size="sm">
                    <i className="fas fa-eye"></i>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <i className="fas fa-file-alt text-4xl mb-4"></i>
            <p>暂无财务报告</p>
            <p className="text-sm">上传您的第一个财务文件开始分析</p>
          </div>
        )}
      </Card>
    </div>
  );
}
