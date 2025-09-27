import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useLocation } from "wouter";

interface UploadOptions {
  generateSummary: boolean;
  calculateRisk: boolean;
  generateCharts: boolean;
  sendEmail: boolean;
}

export default function FileUpload() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [reportType, setReportType] = useState("quarterly");
  const [reportPeriod, setReportPeriod] = useState("");
  const [options, setOptions] = useState<UploadOptions>({
    generateSummary: true,
    calculateRisk: true,
    generateCharts: false,
    sendEmail: false,
  });

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await apiRequest("POST", "/api/upload/financial-report", formData);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "上传成功",
        description: data.message || "文件上传成功，正在分析中...",
      });
      setUploadedFile(null);
      setUploadProgress(0);
      queryClient.invalidateQueries({ queryKey: ["/api/financial-reports"] });
      
      // 跳转到分析结果页面
      if (data.reportId) {
        setLocation(`/analysis/${data.reportId}`);
      }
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
        description: error.message || "文件上传失败，请重试",
        variant: "destructive",
      });
      setUploadProgress(0);
    },
  });

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    const maxSize = 50 * 1024 * 1024; // 50MB
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ];

    if (file.size > maxSize) {
      toast({
        title: "文件过大",
        description: "文件大小不能超过 50MB",
        variant: "destructive",
      });
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "文件格式不支持",
        description: "请上传 PDF、Excel 或 CSV 格式的文件",
        variant: "destructive",
      });
      return;
    }

    setUploadedFile(file);
  };

  const handleUpload = () => {
    if (!uploadedFile) {
      console.log('❌ handleUpload: No file uploaded');
      return;
    }

    console.log('🚀 开始上传文件:', uploadedFile.name, uploadedFile.size, uploadedFile.type);
    
    const formData = new FormData();
    formData.append('file', uploadedFile);
    formData.append('companyName', companyName);
    formData.append('reportType', reportType);
    formData.append('reportPeriod', reportPeriod);
    formData.append('options', JSON.stringify(options));

    console.log('📤 FormData准备完成');
    console.log('- companyName:', companyName);
    console.log('- reportType:', reportType);
    console.log('- reportPeriod:', reportPeriod);

    // Simulate upload progress
    console.log('📊 开始显示进度条');
    setUploadProgress(0);
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        const newProgress = prev >= 95 ? prev : prev + Math.random() * 10;
        console.log('📈 进度更新:', Math.round(newProgress) + '%');
        if (prev >= 95) {
          clearInterval(progressInterval);
          return prev;
        }
        return newProgress;
      });
    }, 200);

    console.log('🔄 开始mutation请求');
    uploadMutation.mutate(formData);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <Card className="p-8">
        <h2 className="text-2xl font-bold mb-6">上传财务文件</h2>
        <p className="text-muted-foreground mb-8">
          支持 <span className="text-primary font-medium">PDF财务报告</span>、<span className="text-primary font-medium">Excel财务表格</span> 等格式，AI将自动解析并生成分析报告
        </p>
        
        {/* Upload Area */}
        <div
          className={cn(
            "border-2 border-dashed rounded-xl p-12 text-center mb-8 transition-colors cursor-pointer",
            dragOver ? "border-primary/50 bg-primary/5" : "border-border hover:border-primary/50"
          )}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          data-testid="upload-dropzone"
        >
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-cloud-upload-alt text-2xl text-primary"></i>
          </div>
          <h3 className="text-lg font-semibold mb-2">拖拽文件到此处或点击上传</h3>
          <p className="text-muted-foreground mb-4">
            支持格式：<span className="text-primary font-medium">PDF</span>、<span className="text-primary font-medium">Excel (.xlsx, .xls)</span>、<span className="text-primary font-medium">CSV</span>，最大 50MB
          </p>
          <Button variant="outline" data-testid="button-select-file">
            选择文件
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.xlsx,.xls,.csv"
            onChange={(e) => handleFileSelect(e.target.files)}
            data-testid="input-file"
          />
        </div>

        {/* Upload Progress */}
        {(uploadProgress > 0 || uploadMutation.isPending) && (
          <Card className="p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">
                {uploadedFile?.name || "处理中..."}
              </span>
              <span className="text-sm text-muted-foreground">
                {Math.round(uploadProgress)}%
              </span>
            </div>
            <Progress value={uploadProgress} className="w-full" />
          </Card>
        )}

        {/* Selected File */}
        {uploadedFile && !uploadMutation.isPending && (
          <Card className="p-4 mb-6 bg-accent/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-chart-1 rounded-lg flex items-center justify-center">
                  <i className="fas fa-file-alt text-white"></i>
                </div>
                <div>
                  <div className="font-medium" data-testid="text-selected-file">
                    {uploadedFile.name}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setUploadedFile(null)}
                data-testid="button-remove-file"
              >
                <i className="fas fa-times"></i>
              </Button>
            </div>
          </Card>
        )}

        {/* File Information Form */}
        {uploadedFile && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium mb-2">公司名称</label>
              <input
                type="text"
                className="w-full bg-input border border-border rounded-lg px-4 py-3 focus:ring-2 focus:ring-ring focus:border-transparent"
                placeholder="输入公司名称"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                data-testid="input-company-name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">报告类型</label>
              <select
                className="w-full bg-input border border-border rounded-lg px-4 py-3 focus:ring-2 focus:ring-ring focus:border-transparent"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                data-testid="select-report-type"
              >
                <option value="annual">年报</option>
                <option value="quarterly">季报</option>
                <option value="monthly">月报</option>
                <option value="other">其他</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">报告期间</label>
              <input
                type="text"
                className="w-full bg-input border border-border rounded-lg px-4 py-3 focus:ring-2 focus:ring-ring focus:border-transparent"
                placeholder="例如：2024年第三季度"
                value={reportPeriod}
                onChange={(e) => setReportPeriod(e.target.value)}
                data-testid="input-report-period"
              />
            </div>
          </div>
        )}

        {/* Processing Options */}
        {uploadedFile && (
          <Card className="p-6 mb-6">
            <h4 className="font-semibold mb-4">处理选项</h4>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="mr-3 rounded"
                  checked={options.generateSummary}
                  onChange={(e) => setOptions(prev => ({ ...prev, generateSummary: e.target.checked }))}
                  data-testid="checkbox-summary"
                />
                <span>生成AI智能摘要</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="mr-3 rounded"
                  checked={options.calculateRisk}
                  onChange={(e) => setOptions(prev => ({ ...prev, calculateRisk: e.target.checked }))}
                  data-testid="checkbox-risk"
                />
                <span>计算风险评分</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="mr-3 rounded"
                  checked={options.generateCharts}
                  onChange={(e) => setOptions(prev => ({ ...prev, generateCharts: e.target.checked }))}
                  data-testid="checkbox-charts"
                />
                <span>生成可视化图表</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="mr-3 rounded"
                  checked={options.sendEmail}
                  onChange={(e) => setOptions(prev => ({ ...prev, sendEmail: e.target.checked }))}
                  data-testid="checkbox-email"
                />
                <span>发送邮件报告</span>
              </label>
            </div>
          </Card>
        )}

        {/* Upload Button */}
        {uploadedFile && (
          <Button
            onClick={handleUpload}
            disabled={uploadMutation.isPending}
            className="w-full"
            data-testid="button-upload-submit"
          >
            {uploadMutation.isPending ? (
              <>
                <div className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2" />
                处理中...
              </>
            ) : (
              <>
                <i className="fas fa-upload mr-2"></i>
                开始分析
              </>
            )}
          </Button>
        )}
      </Card>

      {/* File Type Guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 text-center hover:border-primary/50 transition-colors">
          <div className="w-12 h-12 bg-chart-1 rounded-lg flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-file-pdf text-white text-xl"></i>
          </div>
          <h4 className="font-semibold mb-2">财务报告</h4>
          <p className="text-sm text-muted-foreground">年报、季报等PDF格式财务报告</p>
        </Card>
        
        <Card className="p-6 text-center hover:border-primary/50 transition-colors">
          <div className="w-12 h-12 bg-chart-2 rounded-lg flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-file-excel text-white text-xl"></i>
          </div>
          <h4 className="font-semibold mb-2">财务数据</h4>
          <p className="text-sm text-muted-foreground">Excel格式的财务数据表格</p>
        </Card>
        
        <Card className="p-6 text-center hover:border-primary/50 transition-colors">
          <div className="w-12 h-12 bg-chart-3 rounded-lg flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-receipt text-white text-xl"></i>
          </div>
          <h4 className="font-semibold mb-2">银行流水</h4>
          <p className="text-sm text-muted-foreground">银行对账单和支付流水</p>
        </Card>
      </div>
    </div>
  );
}
