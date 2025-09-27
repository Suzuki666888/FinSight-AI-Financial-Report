/**
 * FinSight AI - 专业PDF财报分析界面
 */

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { FileText, Upload, Download, TrendingUp, AlertTriangle, Target, BarChart3, DollarSign, Activity, MoreVertical } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Helper functions for styling
const getRatingColor = (rating: string) => {
  switch (rating) {
    case 'A': return 'bg-green-500';
    case 'B': return 'bg-blue-500';
    case 'C': return 'bg-yellow-500';
    case 'D': return 'bg-orange-500';
    case 'F': return 'bg-red-500';
    default: return 'bg-gray-500';
  }
};

const getRiskColor = (score: number) => {
  if (score <= 20) return 'text-green-600';
  if (score <= 40) return 'text-yellow-600';
  if (score <= 60) return 'text-orange-600';
  return 'text-red-600';
};

interface AnalysisReport {
  id: string;
  fileName: string;
  companyName: string;
  processingStatus: 'processing' | 'completed' | 'failed';
  executiveSummary: string;
  companyAnalysis: string;
  financialHealth: string;
  profitabilityAnalysis: string;
  operationalEfficiency: string;
  cashFlowAnalysis: string;
  riskAssessment: string;
  valuationAnalysis: string;
  investmentRecommendation: string;
  keyMetrics: any;
  overallRating: string;
  riskScore: number;
  riskFactors: string[];
  keyOpportunities: string[];
  createdAt: string;
}

interface FileUploadState {
  isDragging: boolean;
  isUploading: boolean;
  progress: number;
  fileName: string;
}

export default function FinSightAnalysis() {
  const { toast } = useToast();
  const [uploadState, setUploadState] = useState<FileUploadState>({
    isDragging: false,
    isUploading: false,
    progress: 0,
    fileName: ''
  });

  // 获取用户的财务报告列表
  const { data: reports, isLoading } = useQuery<AnalysisReport[]>({
    queryKey: ['/api/financial-reports'],
    refetchInterval: 5000, // 每5秒刷新，以获取处理状态更新
  });

  // 文件上传 mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/upload/financial-report', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error('上传失败');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "上传成功",
        description: "文件已上传，正在进行AI分析处理...",
      });
      setUploadState(prev => ({ ...prev, isUploading: false, progress: 100 }));
      queryClient.invalidateQueries({ queryKey: ['/api/financial-reports'] });
    },
    onError: (error: any) => {
      toast({
        title: "上传失败",
        description: error.message,
        variant: "destructive",
      });
      setUploadState(prev => ({ ...prev, isUploading: false, progress: 0 }));
    },
  });

  // 报告导出 mutation
  const exportMutation = useMutation({
    mutationFn: async ({ reportId, format, reportType }: { reportId: string, format: string, reportType: string }) => {
      const response = await fetch(`/api/reports/${reportId}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format, reportType }),
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('导出失败');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.headers.get('content-disposition')?.split('filename=')[1]?.replace(/"/g, '') || 'report';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
    onSuccess: () => {
      toast({
        title: "导出成功",
        description: "报告已成功导出",
      });
    },
    onError: (error: any) => {
      toast({
        title: "导出失败", 
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = async (file: File) => {
    if (!file.type.includes('pdf')) {
      toast({
        title: "文件类型错误",
        description: "请上传PDF格式的财务报告",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 50 * 1024 * 1024) { // 50MB limit
      toast({
        title: "文件过大",
        description: "文件大小不能超过50MB",
        variant: "destructive",
      });
      return;
    }

    setUploadState(prev => ({ 
      ...prev, 
      isUploading: true, 
      progress: 0, 
      fileName: file.name 
    }));

    const formData = new FormData();
    formData.append('file', file);
    formData.append('companyName', file.name.replace('.pdf', ''));
    formData.append('reportType', 'quarterly');

    // 模拟进度更新
    const progressInterval = setInterval(() => {
      setUploadState(prev => ({
        ...prev,
        progress: Math.min(prev.progress + 10, 90)
      }));
    }, 200);

    try {
      await uploadMutation.mutateAsync(formData);
    } finally {
      clearInterval(progressInterval);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setUploadState(prev => ({ ...prev, isDragging: true }));
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setUploadState(prev => ({ ...prev, isDragging: false }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setUploadState(prev => ({ ...prev, isDragging: false }));
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };


  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">FinSight AI 财报分析</h1>
          <p className="text-muted-foreground mt-2 text-sm md:text-base">
            上传PDF财务报告，获得专业AI驱动的深度分析
          </p>
        </div>
        <div className="flex flex-wrap gap-2 justify-start sm:justify-end">
          <Badge variant="outline" className="text-xs sm:text-sm">
            <Activity className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            AI分析引擎
          </Badge>
          <Badge variant="outline" className="text-xs sm:text-sm">
            <BarChart3 className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            20+核心指标
          </Badge>
        </div>
      </div>

      {/* File Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Upload className="w-5 h-5 mr-2" />
            上传财务报告
          </CardTitle>
        </CardHeader>
        <CardContent>
          {uploadState.isUploading ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  正在上传: {uploadState.fileName}
                </span>
                <span className="text-sm font-medium">
                  {uploadState.progress}%
                </span>
              </div>
              <Progress value={uploadState.progress} className="w-full" />
            </div>
          ) : (
            <div
              className={`border-2 border-dashed rounded-lg p-4 md:p-8 text-center transition-colors ${
                uploadState.isDragging 
                  ? 'border-primary bg-primary/5' 
                  : 'border-border hover:border-primary/50'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              data-testid="upload-drop-zone"
            >
              <FileText className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-base md:text-lg font-semibold mb-2">拖拽PDF文件到此处</h3>
              <p className="text-muted-foreground mb-4 text-sm md:text-base">
                或点击选择文件，支持年报、季报等PDF格式财务报告
              </p>
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileSelect}
                className="hidden"
                id="file-upload"
                data-testid="input-file-upload"
              />
              <Button asChild data-testid="button-select-file" className="min-h-[44px] px-6">
                <label htmlFor="file-upload" className="cursor-pointer">
                  选择文件
                </label>
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                支持PDF格式，最大50MB
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reports List */}
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">分析报告</h2>
        
        {!reports || reports.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">暂无分析报告</h3>
              <p className="text-muted-foreground text-center">
                上传您的第一个PDF财务报告开始分析
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
            {reports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onExport={(format, reportType) => 
                  exportMutation.mutate({ 
                    reportId: report.id, 
                    format, 
                    reportType 
                  })
                }
                isExporting={exportMutation.isPending}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface ReportCardProps {
  report: AnalysisReport;
  onExport: (format: string, reportType: string) => void;
  isExporting: boolean;
}

function ReportCard({ report, onExport, isExporting }: ReportCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processing':
        return <div className="w-4 h-4 animate-spin border-2 border-primary border-t-transparent rounded-full" />;
      case 'completed':
        return <div className="w-4 h-4 bg-green-500 rounded-full" />;
      case 'failed':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'processing':
        return '分析中';
      case 'completed':
        return '已完成';
      case 'failed':
        return '分析失败';
      default:
        return '未知状态';
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg truncate pr-2">{report.companyName}</CardTitle>
          <div className="flex items-center space-x-2">
            {getStatusIcon(report.processingStatus)}
            <span className="text-sm text-muted-foreground">
              {getStatusText(report.processingStatus)}
            </span>
          </div>
        </div>
        <p className="text-sm text-muted-foreground truncate">
          <span className="truncate inline-block max-w-[60%]">{report.fileName}</span> • {new Date(report.createdAt).toLocaleDateString('zh-CN')}
        </p>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {report.processingStatus === 'completed' && (
          <>
            {/* Key Metrics Overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className={`inline-block w-8 h-8 rounded-full ${getRatingColor(report.overallRating)} text-white text-sm font-bold flex items-center justify-center mb-2`}>
                  {report.overallRating}
                </div>
                <p className="text-xs text-muted-foreground">整体评级</p>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className={`text-xl font-bold ${getRiskColor(report.riskScore)} mb-1`}>
                  {report.riskScore}
                </div>
                <p className="text-xs text-muted-foreground">风险评分</p>
              </div>
            </div>

            {/* Executive Summary Preview */}
            <div>
              <h4 className="font-semibold mb-2">执行摘要</h4>
              <p className="text-sm text-muted-foreground line-clamp-3">
                {report.executiveSummary}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowDetails(!showDetails)}
                data-testid={`button-toggle-details-${report.id}`}
                className="min-h-[44px] sm:min-h-auto"
              >
                {showDetails ? '收起详情' : '查看详情'}
              </Button>
              <div className="hidden sm:flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => onExport('pdf', 'full')}
                  disabled={isExporting}
                  data-testid={`button-export-pdf-${report.id}`}
                >
                  <Download className="w-4 h-4 mr-1" />
                  导出PDF
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => onExport('excel', 'full')}
                  disabled={isExporting}
                  data-testid={`button-export-excel-${report.id}`}
                >
                  <Download className="w-4 h-4 mr-1" />
                  导出Excel
                </Button>
              </div>
              <div className="sm:hidden">
                <MobileExportMenu report={report} onExport={onExport} isExporting={isExporting} />
              </div>
            </div>

            {/* Detailed Analysis */}
            {showDetails && (
              <div className="mt-6">
                <Tabs defaultValue="summary" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
                    <TabsTrigger value="summary">摘要</TabsTrigger>
                    <TabsTrigger value="metrics">指标</TabsTrigger>
                    <TabsTrigger value="risk">风险</TabsTrigger>
                    <TabsTrigger value="investment">投资</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="summary" className="space-y-4">
                    <div>
                      <h5 className="font-semibold mb-2">公司基本面分析</h5>
                      <p className="text-sm text-muted-foreground line-clamp-4">
                        {report.companyAnalysis}
                      </p>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="metrics" className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {report.keyMetrics && Object.entries(report.keyMetrics).map(([key, value]) => (
                        <div key={key} className="text-center p-3 bg-muted rounded-lg">
                          <div className="text-sm md:text-lg font-bold">
                            {typeof value === 'number' ? value.toFixed(2) : String(value)}
                          </div>
                          <p className="text-xs text-muted-foreground capitalize">{key}</p>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="risk" className="space-y-4">
                    <div>
                      <h5 className="font-semibold mb-2">主要风险因素</h5>
                      <ul className="space-y-2">
                        {report.riskFactors?.map((risk, index) => (
                          <li key={index} className="text-sm text-muted-foreground flex items-start">
                            <AlertTriangle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0 text-orange-500" />
                            {risk}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="investment" className="space-y-4">
                    <div>
                      <h5 className="font-semibold mb-2">投资建议</h5>
                      <p className="text-sm text-muted-foreground line-clamp-4">
                        {report.investmentRecommendation}
                      </p>
                    </div>
                    {report.keyOpportunities && report.keyOpportunities.length > 0 && (
                      <div>
                        <h5 className="font-semibold mb-2">关键机会</h5>
                        <ul className="space-y-2">
                          {report.keyOpportunities.map((opportunity, index) => (
                            <li key={index} className="text-sm text-muted-foreground flex items-start">
                              <Target className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0 text-green-500" />
                              {opportunity}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </>
        )}

        {report.processingStatus === 'processing' && (
          <Alert>
            <Activity className="h-4 w-4" />
            <AlertDescription>
              正在进行AI深度分析，通常需要2-5分钟。分析完成后会自动刷新显示结果。
            </AlertDescription>
          </Alert>
        )}

        {report.processingStatus === 'failed' && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              分析处理失败，请检查文件格式或稍后重试。
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

// Mobile Export Menu Component
interface MobileExportMenuProps {
  report: AnalysisReport;
  onExport: (format: string, reportType: string) => void;
  isExporting: boolean;
}

function MobileExportMenu({ report, onExport, isExporting }: MobileExportMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="min-h-[44px]"
          data-testid={`button-mobile-export-${report.id}`}
        >
          <MoreVertical className="w-4 h-4" />
          操作
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem 
          onClick={() => onExport('pdf', 'full')}
          disabled={isExporting}
          data-testid={`menu-export-pdf-${report.id}`}
        >
          <Download className="w-4 h-4 mr-2" />
          导出PDF
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => onExport('excel', 'full')}
          disabled={isExporting}
          data-testid={`menu-export-excel-${report.id}`}
        >
          <Download className="w-4 h-4 mr-2" />
          导出Excel
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}