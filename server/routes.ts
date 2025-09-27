import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { analyzeFinancialReport, generateRiskAlert, summarizeReconciliationResults } from "./openai";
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
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // File upload and analysis
  app.post('/api/upload/financial-report', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ message: "未选择文件" });
      }

      // Track usage
      await storage.trackUsage(userId, 'file_upload');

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

      // Process file in background
      processFinancialReportAsync(report.id, file.path, file.mimetype);

      res.json({ 
        reportId: report.id,
        message: "文件上传成功，正在处理中..." 
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ message: "文件上传失败" });
    }
  });

  // Get financial reports
  app.get('/api/financial-reports', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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
      const userId = req.user.claims.sub;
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
      const userId = req.user.claims.sub;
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
      const userId = req.user.claims.sub;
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
      const userId = req.user.claims.sub;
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
      const userId = req.user.claims.sub;
      const preferences = await storage.getUserPreferences(userId);
      res.json(preferences || {});
    } catch (error) {
      console.error("Error fetching preferences:", error);
      res.status(500).json({ message: "获取用户设置失败" });
    }
  });

  app.put('/api/user/preferences', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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
      const userId = req.user.claims.sub;
      const startDate = new Date(req.query.startDate as string || new Date().toISOString().slice(0, 7) + '-01');
      const endDate = new Date(req.query.endDate as string || new Date().toISOString());
      
      const stats = await storage.getUsageStats(userId, startDate, endDate);
      
      // Format stats for frontend
      const usageByType: { [key: string]: number } = {};
      let totalUsage = 0;
      
      stats.forEach(stat => {
        usageByType[stat.usageType] = (usageByType[stat.usageType] || 0) + stat.usageCount;
        totalUsage += stat.usageCount;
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

  // Billing history
  app.get('/api/billing/history', isAuthenticated, async (req: any, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ 
          message: "支付服务暂时不可用，请联系管理员配置支付密钥" 
        });
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || !user.stripeCustomerId) {
        return res.json([]);
      }

      // Get invoices from Stripe
      const invoices = await stripe.invoices.list({
        customer: user.stripeCustomerId,
        limit: 20,
      });

      const billingHistory = invoices.data.map(invoice => ({
        id: invoice.id,
        date: new Date(invoice.created * 1000).toISOString().split('T')[0],
        plan: invoice.lines.data[0]?.description || '未知套餐',
        amount: (invoice.amount_paid || 0) / 100, // Convert from cents
        status: invoice.status === 'paid' ? '已支付' : 
                invoice.status === 'open' ? '待支付' : '失败',
        invoiceUrl: invoice.hosted_invoice_url,
      }));

      res.json(billingHistory);
    } catch (error) {
      console.error("Error fetching billing history:", error);
      res.status(500).json({ message: "获取账单历史失败" });
    }
  });

  // Stripe subscription endpoints
  app.post('/api/get-or-create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ 
          message: "支付服务暂时不可用，请联系管理员配置支付密钥" 
        });
      }

      const userId = req.user.claims.sub;
      let user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }

      if (user.stripeSubscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
        res.json({
          subscriptionId: subscription.id,
          clientSecret: (subscription.latest_invoice as any)?.payment_intent?.client_secret,
        });
        return;
      }
      
      if (!user.email) {
        return res.status(400).json({ message: "用户邮箱信息缺失" });
      }

      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      });

      const subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{
          price: process.env.STRIPE_PRICE_ID || 'price_default',
        }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      await storage.updateUserStripeInfo(userId, customer.id, subscription.id);
  
      res.json({
        subscriptionId: subscription.id,
        clientSecret: (subscription.latest_invoice as any)?.payment_intent?.client_secret,
      });
    } catch (error: any) {
      console.error("Subscription error:", error);
      res.status(400).json({ error: { message: error.message } });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}

// Background processing functions
async function processFinancialReportAsync(reportId: string, filePath: string, mimeType: string) {
  try {
    let textContent = '';
    
    if (mimeType === 'application/pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      textContent = pdfData.text;
    } else if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      textContent = xlsx.utils.sheet_to_csv(worksheet);
    }

    if (!textContent.trim()) {
      throw new Error("无法提取文件内容");
    }

    // Analyze with OpenAI
    const analysis = await analyzeFinancialReport(textContent);
    
    // Update report with analysis results
    await storage.updateFinancialReportStatus(
      reportId,
      'completed',
      analysis.summary,
      analysis.keyMetrics,
      analysis.riskScore
    );

    // Track usage
    const report = await storage.getFinancialReport(reportId);
    if (report) {
      await storage.trackUsage(report.userId, 'ai_analysis');
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);
  } catch (error) {
    console.error("Financial report processing error:", error);
    await storage.updateFinancialReportStatus(reportId, 'failed');
    // Clean up uploaded file
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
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
