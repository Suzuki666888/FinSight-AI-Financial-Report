import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface ReconciliationRecord {
  id: string;
  transactionDate: string;
  transactionType: string;
  amount: number;
  description: string;
  counterparty: string;
  sourceType: string;
  matchStatus: 'matched' | 'pending' | 'unmatched' | 'exception';
  matchConfidence?: number;
  createdAt: string;
}

interface ReconciliationStats {
  matched: number;
  pending: number;
  unmatched: number;
  accuracy: number;
}

export default function ReconciliationSection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedSourceType, setSelectedSourceType] = useState<string>('bank');
  const [uploadingFile, setUploadingFile] = useState<File | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: stats, isLoading: statsLoading } = useQuery<ReconciliationStats>({
    queryKey: ["/api/reconciliation/stats"],
  });

  const { data: records, isLoading: recordsLoading } = useQuery<ReconciliationRecord[]>({
    queryKey: ["/api/reconciliation/records"],
  });

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await apiRequest("POST", "/api/reconciliation/upload", formData);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "上传成功",
        description: data.message || "对账文件上传成功，正在处理中...",
      });
      setUploadingFile(null);
      queryClient.invalidateQueries({ queryKey: ["/api/reconciliation/records"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reconciliation/stats"] });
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
        title: "上传失败",
        description: error.message || "对账文件上传失败，请重试",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = (file: File) => {
    if (!file) return;

    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ];

    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "文件格式不支持",
        description: "请上传 Excel 或 CSV 格式的文件",
        variant: "destructive",
      });
      return;
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      toast({
        title: "文件过大",
        description: "文件大小不能超过 10MB",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('sourceType', selectedSourceType);

    setUploadingFile(file);
    uploadMutation.mutate(formData);
  };

  const handleStartReconciliation = () => {
    toast({
      title: "开始对账",
      description: "自动对账任务已启动，请稍后查看结果",
    });
    // In a real implementation, this would trigger the reconciliation process
  };

  const filteredRecords = records?.filter(record => {
    if (statusFilter === 'all') return true;
    return record.matchStatus === statusFilter;
  }) || [];

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'matched': return 'default';
      case 'pending': return 'secondary';
      case 'unmatched': return 'destructive';
      case 'exception': return 'destructive';
      default: return 'secondary';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'matched': return '已匹配';
      case 'pending': return '待处理';
      case 'unmatched': return '未匹配';
      case 'exception': return '异常';
      default: return status;
    }
  };

  if (statsLoading && recordsLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-24" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-12 w-12 rounded-lg mb-4" />
              <Skeleton className="h-6 w-24 mb-2" />
              <Skeleton className="h-4 w-32" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">自动对账</h2>
        <Button
          onClick={handleStartReconciliation}
          data-testid="button-start-reconciliation"
        >
          <i className="fas fa-play mr-2"></i>开始对账
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card 
          className="p-6 hover:border-primary/50 transition-colors cursor-pointer"
          onClick={() => setSelectedSourceType('bank')}
        >
          <div className="w-12 h-12 bg-chart-1 rounded-lg flex items-center justify-center mb-4">
            <i className="fas fa-university text-white text-xl"></i>
          </div>
          <h4 className="font-semibold mb-2">银行对账</h4>
          <p className="text-sm text-muted-foreground">导入银行流水，自动匹配交易记录</p>
          <input
            type="file"
            className="hidden"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                setSelectedSourceType('bank');
                handleFileUpload(e.target.files[0]);
              }
            }}
            id="bank-upload"
            data-testid="input-bank-upload"
          />
          <Button 
            variant="ghost" 
            size="sm" 
            className="mt-4"
            onClick={(e) => {
              e.stopPropagation();
              document.getElementById('bank-upload')?.click();
            }}
            data-testid="button-bank-upload"
          >
            上传文件
          </Button>
        </Card>
        
        <Card 
          className="p-6 hover:border-primary/50 transition-colors cursor-pointer"
          onClick={() => setSelectedSourceType('alipay')}
        >
          <div className="w-12 h-12 bg-chart-2 rounded-lg flex items-center justify-center mb-4">
            <i className="fas fa-mobile-alt text-white text-xl"></i>
          </div>
          <h4 className="font-semibold mb-2">支付平台</h4>
          <p className="text-sm text-muted-foreground">支付宝、微信支付等平台对账</p>
          <input
            type="file"
            className="hidden"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                setSelectedSourceType('alipay');
                handleFileUpload(e.target.files[0]);
              }
            }}
            id="payment-upload"
            data-testid="input-payment-upload"
          />
          <Button 
            variant="ghost" 
            size="sm" 
            className="mt-4"
            onClick={(e) => {
              e.stopPropagation();
              document.getElementById('payment-upload')?.click();
            }}
            data-testid="button-payment-upload"
          >
            上传文件
          </Button>
        </Card>
        
        <Card 
          className="p-6 hover:border-primary/50 transition-colors cursor-pointer"
          onClick={() => setSelectedSourceType('invoice')}
        >
          <div className="w-12 h-12 bg-chart-3 rounded-lg flex items-center justify-center mb-4">
            <i className="fas fa-file-invoice text-white text-xl"></i>
          </div>
          <h4 className="font-semibold mb-2">发票对账</h4>
          <p className="text-sm text-muted-foreground">发票与付款记录自动匹配</p>
          <input
            type="file"
            className="hidden"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                setSelectedSourceType('invoice');
                handleFileUpload(e.target.files[0]);
              }
            }}
            id="invoice-upload"
            data-testid="input-invoice-upload"
          />
          <Button 
            variant="ghost" 
            size="sm" 
            className="mt-4"
            onClick={(e) => {
              e.stopPropagation();
              document.getElementById('invoice-upload')?.click();
            }}
            data-testid="button-invoice-upload"
          >
            上传文件
          </Button>
        </Card>
      </div>

      {/* Upload Progress */}
      {uploadingFile && uploadMutation.isPending && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">上传中: {uploadingFile.name}</span>
            <span className="text-sm text-muted-foreground">处理中...</span>
          </div>
          <Progress value={75} className="w-full" />
        </Card>
      )}

      {/* Reconciliation Status */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-6">对账状态</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-chart-2 mb-2" data-testid="text-matched-count">
              {stats?.matched || 0}
            </div>
            <div className="text-sm text-muted-foreground">已匹配</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-chart-3 mb-2" data-testid="text-pending-count">
              {stats?.pending || 0}
            </div>
            <div className="text-sm text-muted-foreground">待处理</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-destructive mb-2" data-testid="text-unmatched-count">
              {stats?.unmatched || 0}
            </div>
            <div className="text-sm text-muted-foreground">异常</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-foreground mb-2" data-testid="text-accuracy">
              {stats?.accuracy || 0}%
            </div>
            <div className="text-sm text-muted-foreground">准确率</div>
          </div>
        </div>
      </Card>

      {/* Transaction List */}
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">交易记录</h3>
            <div className="flex items-center space-x-4">
              <select
                className="bg-input border border-border rounded px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                data-testid="select-status-filter"
              >
                <option value="all">全部状态</option>
                <option value="matched">已匹配</option>
                <option value="pending">待处理</option>
                <option value="unmatched">未匹配</option>
                <option value="exception">异常</option>
              </select>
              <Button variant="ghost" size="sm" data-testid="button-export-records">
                <i className="fas fa-download mr-1"></i>导出
              </Button>
            </div>
          </div>
        </div>
        
        {records && records.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-4 font-medium text-sm">日期</th>
                  <th className="text-left p-4 font-medium text-sm">交易类型</th>
                  <th className="text-left p-4 font-medium text-sm">金额</th>
                  <th className="text-left p-4 font-medium text-sm">对方</th>
                  <th className="text-left p-4 font-medium text-sm">描述</th>
                  <th className="text-left p-4 font-medium text-sm">来源</th>
                  <th className="text-left p-4 font-medium text-sm">状态</th>
                  <th className="text-left p-4 font-medium text-sm">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRecords.map((record) => (
                  <tr key={record.id} data-testid={`record-row-${record.id}`}>
                    <td className="p-4 text-sm">
                      {new Date(record.transactionDate).toLocaleDateString('zh-CN')}
                    </td>
                    <td className="p-4 text-sm">
                      {record.transactionType === 'income' ? '收款' : 
                       record.transactionType === 'expense' ? '付款' : 
                       record.transactionType === 'transfer' ? '转账' : record.transactionType}
                    </td>
                    <td className="p-4 text-sm font-medium">
                      ¥{record.amount.toLocaleString()}
                    </td>
                    <td className="p-4 text-sm">
                      {record.counterparty || '-'}
                    </td>
                    <td className="p-4 text-sm max-w-xs truncate">
                      {record.description || '-'}
                    </td>
                    <td className="p-4 text-sm">
                      {record.sourceType === 'bank' ? '银行' :
                       record.sourceType === 'alipay' ? '支付宝' :
                       record.sourceType === 'wechat' ? '微信' :
                       record.sourceType === 'invoice' ? '发票' : record.sourceType}
                    </td>
                    <td className="p-4">
                      <Badge variant={getStatusBadgeVariant(record.matchStatus)}>
                        {getStatusText(record.matchStatus)}
                      </Badge>
                      {record.matchConfidence && (
                        <div className="text-xs text-muted-foreground mt-1">
                          置信度: {Math.round(record.matchConfidence)}%
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" data-testid={`button-view-${record.id}`}>
                          <i className="fas fa-eye"></i>
                        </Button>
                        {record.matchStatus === 'pending' && (
                          <Button variant="ghost" size="sm" data-testid={`button-process-${record.id}`}>
                            <i className="fas fa-edit"></i>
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
            <i className="fas fa-balance-scale text-4xl mb-4"></i>
            <p className="text-lg mb-2">暂无对账记录</p>
            <p className="text-sm">上传交易文件开始自动对账</p>
          </div>
        )}
      </Card>
    </div>
  );
}
