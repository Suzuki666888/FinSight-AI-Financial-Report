import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./customAuth";
import { analyzeFinancialReport, generateRiskAlert, summarizeReconciliationResults } from "./openai";
import { exportFinancialReport, ExportOptions } from "./exportService";
import { 
  parseFinancialReportPDF, 
  calculateFinancialIndicators, 
  generateComprehensiveReport 
} from "./financialAnalysis";
import { 
  getStockQuote, 
  getTimeSeriesDaily, 
  getCompanyOverview, 
  getTechnicalIndicator, 
  searchSymbols, 
  getMarketOverview 
} from "./alphaVantage";
import { 
  getFinancialNews, 
  searchStockNews, 
  getMarketNews, 
  getCryptoNews, 
  getEconomicNews 
} from "./newsApi";
import Stripe from "stripe";
import multer from "multer";
import path from "path";
import fs from "fs";
import pdfParse from "pdf-parse";
import xlsx from "xlsx";
import { randomUUID } from "crypto";

// Initialize Stripe only if secret key is available
let stripe: Stripe | null = null;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2025-08-27.basil",
  });
}

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件类型'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  // Auth routes are now handled in customAuth.ts setupAuth function

  // 导出财务分析报告
  app.post("/api/reports/:reportId/export", isAuthenticated, async (req, res) => {
    try {
      console.log('=== 报告导出请求 ===');
      console.log('用户ID:', req.user?.id || req.user?.claims?.sub);
      console.log('报告ID:', req.params.reportId);
      console.log('导出选项:', req.body);
      
      const reportId = req.params.reportId;
      const { format, reportType, includeCharts } = req.body;
      
      // 验证导出格式
      if (!format || !['pdf', 'excel', 'csv'].includes(format)) {
        return res.status(400).json({ error: "无效的导出格式，支持：pdf, excel, csv" });
      }
      
      // 验证报告类型
      if (!reportType || !['full', 'summary', 'metrics'].includes(reportType)) {
        return res.status(400).json({ error: "无效的报告类型，支持：full, summary, metrics" });
      }
      
      const userId = req.user?.id || req.user?.claims?.sub;
      
      // 获取报告数据
      const report = await storage.getFinancialReport(reportId);
      if (!report) {
        return res.status(404).json({ error: "报告不存在" });
      }
      
      // 检查权限（用户只能导出自己的报告）
      if (report.userId !== userId) {
        return res.status(403).json({ error: "无权限访问此报告" });
      }
      
      // 检查报告状态
      if (report.processingStatus !== 'completed') {
        return res.status(400).json({ error: "报告尚未完成分析，无法导出" });
      }
      
      // 构造分析结果（从数据库字段重新构建）
      const analysisResult = {
        executiveSummary: report.executiveSummary || report.summary || '执行摘要暂无',
        companyAnalysis: report.companyAnalysis || '公司分析暂无',
        financialHealth: report.financialHealth || '财务健康分析暂无',
        profitabilityAnalysis: report.profitabilityAnalysis || '盈利能力分析暂无',
        operationalEfficiency: report.operationalEfficiency || '运营效率分析暂无',
        cashFlowAnalysis: report.cashFlowAnalysis || '现金流分析暂无',
        riskAssessment: report.riskAssessment || '风险评估暂无',
        valuationAnalysis: report.valuationAnalysis || '估值分析暂无',
        investmentRecommendation: report.investmentRecommendation || '投资建议暂无',
        keyMetrics: report.keyMetrics || {},
        overallRating: report.overallRating || 'C',
        riskScore: report.riskScore || 50,
        riskFactors: report.riskFactors || ['数据不完整'],
        keyOpportunities: report.keyOpportunities || ['待分析'],
        monitoringMetrics: report.monitoringMetrics || ['基础指标监控'],
        catalysts: report.catalysts || ['待识别'],
        targetPriceRange: report.targetPriceRange || { low: '待评估', base: '待评估', high: '待评估' },
        investmentHorizon: report.investmentHorizon || '中期',
        dataQuality: report.dataQuality || '中等',
        analysisLimitations: report.analysisLimitations || ['数据来源限制'],
        nextReviewDate: report.nextReviewDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        summary: report.summary || report.executiveSummary,
        recommendations: report.recommendations || report.keyOpportunities || [],
        dataConfidence: report.dataConfidence || '中',
        analysisDate: report.createdAt?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0]
      };
      
      // 导出选项
      const exportOptions: ExportOptions = {
        format: format as 'pdf' | 'excel' | 'csv',
        companyName: report.companyName || '未知公司',
        reportType: reportType as 'full' | 'summary' | 'metrics',
        includeCharts: includeCharts || false
      };
      
      console.log('开始导出，选项:', exportOptions);
      
      // 执行导出
      const exportResult = await exportFinancialReport(analysisResult, exportOptions);
      
      // 记录导出操作
      await storage.trackUsage(userId, 'report_export');
      console.log('用量追踪完成 - 报告导出');
      
      // 设置响应头
      res.setHeader('Content-Type', exportResult.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(exportResult.fileName)}"`);
      res.setHeader('Content-Length', exportResult.size);
      
      // 发送文件
      res.send(exportResult.fileBuffer);
      
      console.log(`=== 报告导出完成 ===`);
      console.log(`文件名: ${exportResult.fileName}`);
      console.log(`文件大小: ${exportResult.size} bytes`);
      
    } catch (error: any) {
      console.error('=== 报告导出错误 ===', error);
      res.status(500).json({ 
        error: "报告导出失败", 
        details: error.message 
      });
    }
  });

  // File upload and analysis
  app.post('/api/upload/financial-report', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const file = req.file;
      
      console.log('=== 文件上传开始 ===');
      console.log('用户ID:', userId ? '已认证' : '未认证');
      console.log('文件信息:', file ? {
        size: file.size,
        type: file.mimetype
      } : '无文件');
      
      if (!file) {
        console.log('错误：未选择文件');
        return res.status(400).json({ message: "未选择文件" });
      }

      // Track usage
      await storage.trackUsage(userId, 'file_upload');
      console.log('用量追踪完成');

      // Create financial report record
      const reportData = {
        userId,
        fileName: file.originalname,
        fileType: file.mimetype,
        filePath: file.path,
        fileSize: file.size,
        companyName: req.body.companyName || '',
        reportType: req.body.reportType || 'quarterly',
        reportPeriod: req.body.reportPeriod || '',
        processingStatus: 'processing',
      };

      const report = await storage.createFinancialReport(reportData);
      console.log('数据库记录创建成功:', report.id);

      // Process file in background
      console.log('开始后台处理文件:', report.id, file.path, file.mimetype);
      console.log('文件是否存在:', fs.existsSync(file.path));
      console.log('文件大小:', fs.existsSync(file.path) ? fs.statSync(file.path).size : 'N/A');
      
      // 立即触发异步处理（不等待结果）
      processFinancialReportAsync(report.id, file.path, file.mimetype).catch(error => {
        console.error('后台处理异步错误:', error);
      });

      res.json({ 
        reportId: report.id,
        message: "文件上传成功，正在处理中..." 
      });
      console.log('=== 文件上传API响应完成 ===');
    } catch (error) {
      console.error("=== 文件上传错误 ===", error);
      res.status(500).json({ message: "文件上传失败" });
    }
  });

  // Get financial reports
  app.get('/api/financial-reports', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const reports = await storage.getFinancialReportsByUser(userId);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching reports:", error);
      res.status(500).json({ message: "获取报告失败" });
    }
  });

  // Get specific financial report
  app.get('/api/financial-reports/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const report = await storage.getFinancialReport(req.params.id);
      
      if (!report || report.userId !== userId) {
        return res.status(404).json({ message: "报告不存在" });
      }

      res.json(report);
    } catch (error) {
      console.error("Error fetching report:", error);
      res.status(500).json({ message: "获取报告失败" });
    }
  });

  // Reconciliation endpoints
  app.post('/api/reconciliation/upload', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ message: "未选择文件" });
      }

      await storage.trackUsage(userId, 'reconciliation_upload');

      // Process reconciliation file in background
      processReconciliationFileAsync(userId, file.path, file.mimetype, req.body.sourceType || 'bank');

      res.json({ message: "对账文件上传成功，正在处理中..." });
    } catch (error) {
      console.error("Reconciliation upload error:", error);
      res.status(500).json({ message: "对账文件上传失败" });
    }
  });

  // Get reconciliation records
  app.get('/api/reconciliation/records', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const records = await storage.getReconciliationRecordsByUser(userId);
      res.json(records);
    } catch (error) {
      console.error("Error fetching reconciliation records:", error);
      res.status(500).json({ message: "获取对账记录失败" });
    }
  });

  // Get reconciliation stats
  app.get('/api/reconciliation/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const stats = await storage.getReconciliationStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching reconciliation stats:", error);
      res.status(500).json({ message: "获取对账统计失败" });
    }
  });

  // User preferences
  app.get('/api/user/preferences', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const preferences = await storage.getUserPreferences(userId);
      res.json(preferences || {});
    } catch (error) {
      console.error("Error fetching preferences:", error);
      res.status(500).json({ message: "获取用户设置失败" });
    }
  });

  app.put('/api/user/preferences', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const preferences = await storage.upsertUserPreferences({
        userId,
        ...req.body,
      });
      res.json(preferences);
    } catch (error) {
      console.error("Error updating preferences:", error);
      res.status(500).json({ message: "更新用户设置失败" });
    }
  });

  // Usage stats
  app.get('/api/usage/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const startDate = new Date(req.query.startDate as string || new Date().toISOString().slice(0, 7) + '-01');
      const endDate = new Date(req.query.endDate as string || new Date().toISOString());
      
      const stats = await storage.getUsageStats(userId, startDate, endDate);
      
      // Format stats for frontend
      const usageByType: { [key: string]: number } = {};
      let totalUsage = 0;
      
      stats.forEach(stat => {
        const count = stat.usageCount || 0;
        usageByType[stat.usageType] = (usageByType[stat.usageType] || 0) + count;
        totalUsage += count;
      });
      
      // Get user subscription plan to determine limits
      const user = await storage.getUser(userId);
      const monthlyLimit = user?.subscriptionPlan === 'enterprise' ? 10000 : 
                          user?.subscriptionPlan === 'professional' ? 2000 : 500;
      
      res.json({
        monthlyUsage: totalUsage,
        monthlyLimit,
        usageByType
      });
    } catch (error) {
      console.error("Error fetching usage stats:", error);
      res.status(500).json({ message: "获取使用统计失败" });
    }
  });

  // Simplified billing history
  app.get('/api/billing/history', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.json([]);
      }

      // Generate demo billing history based on subscription
      const billingHistory = [];
      
      if (user.subscriptionStatus === 'active') {
        const now = new Date();
        const amount = user.subscriptionPlan === 'enterprise' ? 2999 : 
                     user.subscriptionPlan === 'professional' ? 999 : 199;
        
        // Add current month billing
        billingHistory.push({
          id: `bill_${userId.slice(0, 8)}_${now.getMonth() + 1}`,
          date: now.toISOString().split('T')[0],
          plan: user.subscriptionPlan === 'enterprise' ? '企业版' : 
                user.subscriptionPlan === 'professional' ? '专业版' : '基础版',
          amount,
          status: '已支付',
          invoiceUrl: null
        });
        
        // Add previous month if user has been active
        if (user.createdAt && new Date(user.createdAt) < new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)) {
          const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          billingHistory.push({
            id: `bill_${userId.slice(0, 8)}_${lastMonth.getMonth() + 1}`,
            date: lastMonth.toISOString().split('T')[0],
            plan: user.subscriptionPlan === 'enterprise' ? '企业版' : 
                  user.subscriptionPlan === 'professional' ? '专业版' : '基础版',
            amount,
            status: '已支付',
            invoiceUrl: null
          });
        }
      }

      res.json(billingHistory);
    } catch (error) {
      console.error("Error fetching billing history:", error);
      res.status(500).json({ message: "获取账单历史失败" });
    }
  });

  // Simplified subscription management endpoints
  app.post('/api/get-or-create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const { plan } = req.body;
      
      let user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }

      // For demo purposes, upgrade immediately without payment
      await storage.updateUserSubscription(userId, plan, 'active');
      
      res.json({
        success: true,
        message: `已成功升级到${plan === 'professional' ? '专业版' : plan === 'enterprise' ? '企业版' : '基础版'}`,
        plan
      });
    } catch (error: any) {
      console.error("Subscription error:", error);
      res.status(400).json({ error: { message: error.message } });
    }
  });

  // Activate subscription with invitation code
  app.post('/api/activate-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const { invitationCode, plan } = req.body;
      
      // Demo invitation codes
      const validCodes: {[key: string]: string} = {
        'FINAI2024BASIC': 'basic',
        'FINAI2024PRO': 'professional', 
        'FINAI2024ENT': 'enterprise',
        'DEMO123': 'professional'
      };
      
      if (!validCodes[invitationCode]) {
        return res.status(400).json({ message: "无效的邀请码" });
      }
      
      const activatedPlan = validCodes[invitationCode];
      await storage.updateUserSubscription(userId, activatedPlan, 'active');
      
      res.json({
        success: true,
        message: `邀请码验证成功！已激活${activatedPlan === 'professional' ? '专业版' : activatedPlan === 'enterprise' ? '企业版' : '基础版'}`,
        plan: activatedPlan
      });
    } catch (error: any) {
      console.error("Activation error:", error);
      res.status(400).json({ error: { message: error.message } });
    }
  });

  // Market data endpoints
  app.get('/api/market/quote/:symbol', isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'market_data_call');
      
      const quote = await getStockQuote(symbol);
      res.json(quote);
    } catch (error: any) {
      console.error("Market quote error:", error);
      res.status(500).json({ message: error.message || "获取股票报价失败" });
    }
  });

  app.get('/api/market/overview', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      await storage.trackUsage(userId, 'market_data_call');
      
      const overview = await getMarketOverview();
      res.json(overview);
    } catch (error: any) {
      console.error("Market overview error:", error);
      res.status(500).json({ message: error.message || "获取市场概览失败" });
    }
  });

  app.get('/api/market/timeseries/:symbol', isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;
      const { days = 30 } = req.query;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'market_data_call');
      
      const timeSeries = await getTimeSeriesDaily(symbol, parseInt(days as string));
      res.json(timeSeries);
    } catch (error: any) {
      console.error("Time series error:", error);
      res.status(500).json({ message: error.message || "获取历史数据失败" });
    }
  });

  app.get('/api/market/company/:symbol', isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'market_data_call');
      
      const company = await getCompanyOverview(symbol);
      res.json(company);
    } catch (error: any) {
      console.error("Company overview error:", error);
      res.status(500).json({ message: error.message || "获取公司信息失败" });
    }
  });

  app.get('/api/market/indicator/:symbol/:indicator', isAuthenticated, async (req: any, res) => {
    try {
      const { symbol, indicator } = req.params;
      const { period = 14 } = req.query;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'market_data_call');
      
      const data = await getTechnicalIndicator(
        symbol, 
        indicator as 'RSI' | 'MACD' | 'SMA' | 'EMA',
        parseInt(period as string)
      );
      res.json(data);
    } catch (error: any) {
      console.error("Technical indicator error:", error);
      res.status(500).json({ message: error.message || "获取技术指标失败" });
    }
  });

  app.get('/api/market/search', isAuthenticated, async (req: any, res) => {
    try {
      const { q } = req.query;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      if (!q) {
        return res.status(400).json({ message: "搜索关键词不能为空" });
      }
      
      await storage.trackUsage(userId, 'market_data_call');
      
      const results = await searchSymbols(q as string);
      res.json(results);
    } catch (error: any) {
      console.error("Symbol search error:", error);
      res.status(500).json({ message: error.message || "搜索股票失败" });
    }
  });

  // News endpoints
  app.get('/api/news/financial', isAuthenticated, async (req: any, res) => {
    try {
      const { query, category = 'business', page = 1, pageSize = 20 } = req.query;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'news_api_call');
      
      const news = await getFinancialNews(
        query as string,
        category as 'business' | 'general',
        'us',
        parseInt(pageSize as string),
        parseInt(page as string)
      );
      res.json(news);
    } catch (error: any) {
      console.error("Financial news error:", error);
      res.status(500).json({ message: error.message || "获取财经新闻失败" });
    }
  });

  app.get('/api/news/stock/:symbol', isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;
      const { companyName, days = 7, pageSize = 10 } = req.query;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'news_api_call');
      
      const news = await searchStockNews(
        symbol,
        companyName as string,
        parseInt(days as string),
        parseInt(pageSize as string)
      );
      res.json(news);
    } catch (error: any) {
      console.error("Stock news error:", error);
      res.status(500).json({ message: error.message || "获取股票新闻失败" });
    }
  });

  app.get('/api/news/market', isAuthenticated, async (req: any, res) => {
    try {
      const { topics, pageSize = 15 } = req.query;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'news_api_call');
      
      const topicsArray = topics ? (topics as string).split(',') : undefined;
      const news = await getMarketNews(topicsArray, parseInt(pageSize as string));
      res.json(news);
    } catch (error: any) {
      console.error("Market news error:", error);
      res.status(500).json({ message: error.message || "获取市场新闻失败" });
    }
  });

  app.get('/api/news/crypto', isAuthenticated, async (req: any, res) => {
    try {
      const { pageSize = 10 } = req.query;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'news_api_call');
      
      const news = await getCryptoNews(parseInt(pageSize as string));
      res.json(news);
    } catch (error: any) {
      console.error("Crypto news error:", error);
      res.status(500).json({ message: error.message || "获取加密货币新闻失败" });
    }
  });

  app.get('/api/news/economy', isAuthenticated, async (req: any, res) => {
    try {
      const { pageSize = 10 } = req.query;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      await storage.trackUsage(userId, 'news_api_call');
      
      const news = await getEconomicNews(parseInt(pageSize as string));
      res.json(news);
    } catch (error: any) {
      console.error("Economic news error:", error);
      res.status(500).json({ message: error.message || "获取经济新闻失败" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}

// Background processing functions
// Enhanced FinSight AI processing function
async function processFinancialReportAsync(reportId: string, filePath: string, mimeType: string) {
  try {
    console.log(`=== FinSight AI 开始处理财务报告 ===`);
    console.log(`报告ID: ${reportId}`);
    console.log(`文件路径: ${filePath}`);
    console.log(`MIME类型: ${mimeType}`);
    
    // Update status to processing
    await storage.updateFinancialReportWithAnalysis(reportId, {
      processingStatus: 'processing'
    });

    let analysisResults: any = {};
    
    if (mimeType === 'application/pdf') {
      console.log('使用FinSight AI增强PDF解析...');
      
      try {
        // Use enhanced PDF parsing for structured financial data
        const financialStatements = await parseFinancialReportPDF(filePath);
        console.log('结构化财务数据提取成功:', {
          company: financialStatements.metadata.companyName,
          period: financialStatements.metadata.reportPeriod,
          method: financialStatements.metadata.extractionMethod
        });

        // Calculate financial indicators
        console.log('开始计算财务指标...');
        const indicators = calculateFinancialIndicators(financialStatements);
        console.log('财务指标计算完成');

        // Generate comprehensive report
        console.log('开始生成全面分析报告...');
        const comprehensiveReport = await generateComprehensiveReport(
          financialStatements, 
          indicators, 
          financialStatements.metadata.companyName
        );
        console.log('全面分析报告生成完成');

        // Prepare analysis results
        analysisResults = {
          processingStatus: 'completed',
          structuredData: financialStatements,
          financialIndicators: indicators,
          comprehensiveReport: comprehensiveReport,
          extractionMethod: financialStatements.metadata.extractionMethod,
          dataConfidence: (financialStatements.incomeStatement.confidence + 
                         financialStatements.balanceSheet.confidence + 
                         financialStatements.cashFlowStatement.confidence) / 3,
          fiscalYear: financialStatements.metadata.fiscalYear,
          currency: financialStatements.metadata.currency,
          aiSummary: comprehensiveReport.executiveSummary.investmentThesis,
          keyMetrics: {
            ...indicators.profitability,
            ...indicators.liquidity,
            ...indicators.efficiency,
            overallRating: comprehensiveReport.executiveSummary.overallRating,
            confidenceLevel: comprehensiveReport.executiveSummary.confidenceLevel
          },
          riskScore: comprehensiveReport.riskAssessment.overallRiskScore
        };

        console.log('FinSight AI 分析完成:', {
          rating: comprehensiveReport.executiveSummary.overallRating,
          riskScore: comprehensiveReport.riskAssessment.overallRiskScore,
          confidence: analysisResults.dataConfidence
        });

      } catch (enhancedError: any) {
        console.log('增强PDF解析失败，回退到基础模式:', enhancedError.message);
        
        // Fallback to basic PDF parsing
        let textContent = '';
        const dataBuffer = fs.readFileSync(filePath);
        console.log(`PDF文件大小: ${dataBuffer.length} 字节`);
        
        // 尝试多种PDF解析策略
        let pdfData: any = null;
        let parseSuccess = false;
        
        // 策略1：标准解析
        try {
          pdfData = await pdfParse(dataBuffer);
          parseSuccess = true;
          console.log('标准PDF解析成功');
        } catch (standardError: any) {
          console.log('标准PDF解析失败，尝试宽松模式:', standardError.message);
          
          // 策略2：宽松模式解析
          try {
            pdfData = await pdfParse(dataBuffer, {
              // 启用宽松模式以处理格式不严格的PDF
              max: 0, // 无页数限制
              version: 'v2.0.550' // 使用兼容性更好的版本
            });
            parseSuccess = true;
            console.log('宽松模式PDF解析成功');
          } catch (lenientError: any) {
            console.log('宽松模式也失败，尝试文本提取模式:', lenientError.message);
            
            // 策略3：仅文本提取模式 - 用于测试和简单PDF
            const dataString = dataBuffer.toString('binary');
            if (dataString.includes('PDF') && dataString.includes('BT') && dataString.includes('ET')) {
              // 简单的文本提取，查找BT...ET之间的内容
              const textMatches = dataString.match(/BT([\s\S]*?)ET/g) || [];
              let extractedText = '';
              
              for (const match of textMatches) {
                // 提取Tj指令中的文本内容
                const textCommands = match.match(/\(([^)]*)\)\s*Tj/g) || [];
                for (const cmd of textCommands) {
                  const text = cmd.match(/\(([^)]*)\)/)?.[1];
                  if (text) {
                    extractedText += text + ' ';
                  }
                }
              }
              
              if (extractedText.trim().length > 0) {
                pdfData = { text: extractedText.trim() };
                parseSuccess = true;
                console.log('简单文本提取成功，长度:', extractedText.length);
              }
            }
          }
        }
        
        if (!parseSuccess || !pdfData) {
          throw new Error('所有PDF解析策略都失败了');
        }
        
        textContent = pdfData.text;
        console.log(`PDF文本提取完成，长度: ${textContent.length} 字符`);
        
        if (!textContent || textContent.trim().length < 20) { // 降低最小长度要求
          console.log('警告：PDF文本内容过少或为空');
          throw new Error("PDF文件可能是扫描版或图片格式，无法提取文本内容。请上传包含文本的PDF文件。");
        }

        // Use basic analysis for fallback
        console.log('使用基础AI分析模式...');
        const basicAnalysis = await analyzeFinancialReport(textContent);
        
        analysisResults = {
          processingStatus: 'completed',
          extractionMethod: 'pdf-parse',
          dataConfidence: 0.6,
          aiSummary: basicAnalysis.summary,
          keyMetrics: basicAnalysis.keyMetrics,
          riskScore: basicAnalysis.riskScore
        };
        
      }
    } else if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
      console.log('处理Excel文件...');
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const textContent = xlsx.utils.sheet_to_csv(worksheet);
      console.log(`Excel文本提取完成，长度: ${textContent.length} 字符`);
      
      // Use basic analysis for Excel
      const basicAnalysis = await analyzeFinancialReport(textContent);
      analysisResults = {
        processingStatus: 'completed',
        extractionMethod: 'excel-parse',
        dataConfidence: 0.7,
        aiSummary: basicAnalysis.summary,
        keyMetrics: basicAnalysis.keyMetrics,
        riskScore: basicAnalysis.riskScore
      };
    } else {
      console.log(`不支持的文件类型: ${mimeType}`);
      throw new Error(`不支持的文件类型: ${mimeType}`);
    }

    // Save analysis results to database
    await storage.updateFinancialReportWithAnalysis(reportId, analysisResults);
    console.log('=== FinSight AI 财务报告处理完成 ===');
    
  } catch (error: any) {
    console.error("=== FinSight AI 财务报告处理错误 ===", error);
    
    // Update status to failed
    await storage.updateFinancialReportWithAnalysis(reportId, {
      processingStatus: 'failed'
    }).catch(updateError => {
      console.error('更新失败状态时出错:', updateError);
    });

    // Clean up uploaded file
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('临时文件清理完成');
    }
  }
}

async function processReconciliationFileAsync(userId: string, filePath: string, mimeType: string, sourceType: string) {
  try {
    let records: any[] = [];
    
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel') || mimeType === 'text/csv') {
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet);
      
      // Parse transaction records (simplified)
      records = jsonData.map((row: any, index) => ({
        userId,
        batchId: randomUUID(),
        transactionDate: new Date(row['日期'] || row['Date'] || new Date()),
        transactionType: row['类型'] || row['Type'] || 'unknown',
        amount: parseFloat(row['金额'] || row['Amount'] || '0'),
        description: row['描述'] || row['Description'] || '',
        counterparty: row['对方'] || row['Counterparty'] || '',
        sourceType,
        sourceReference: `${sourceType}_${index}`,
        matchStatus: 'pending',
      }));
    }

    // Save records to database
    for (const record of records) {
      await storage.createReconciliationRecord(record);
    }

    // Track usage
    await storage.trackUsage(userId, 'reconciliation_processing', records.length);

    // Clean up uploaded file
    fs.unlinkSync(filePath);
  } catch (error) {
    console.error("Reconciliation processing error:", error);
    // Clean up uploaded file
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}
