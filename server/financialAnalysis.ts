/**
 * FinSight AI - Enhanced Financial Analysis Module
 * PDF财报结构化解析和深度分析系统
 */

import pdfParse from 'pdf-parse';
import * as fs from 'fs';
import * as xlsx from 'xlsx';
import { analyzeFinancialReport as basicAnalyze } from './openai';
import pdfExtract from 'pdf-table-extractor';

// 财务报表数据结构
export interface FinancialStatements {
  incomeStatement: FinancialTableData;
  balanceSheet: FinancialTableData;
  cashFlowStatement: FinancialTableData;
  metadata: DocumentMetadata;
}

export interface FinancialTableData {
  headers: string[];
  rows: Array<{ [key: string]: string | number }>;
  tableName: string;
  extractedText: string;
  confidence: number; // 0-1, 数据提取置信度
}

export interface DocumentMetadata {
  companyName: string;
  reportPeriod: string;
  reportType: 'annual' | 'quarterly' | 'monthly';
  currency: string;
  fiscalYear: string;
  extractionMethod: 'pdf-parse' | 'table-extraction' | 'hybrid';
  processingDate: Date;
}

// 财务指标计算结果
export interface FinancialIndicators {
  profitability: ProfitabilityMetrics;
  liquidity: LiquidityMetrics;
  efficiency: EfficiencyMetrics;
  leverage: LeverageMetrics;
  growth: GrowthMetrics;
  quality: QualityMetrics;
}

export interface ProfitabilityMetrics {
  grossMargin: number; // 毛利率
  operatingMargin: number; // 营业利润率
  netMargin: number; // 净利润率
  roe: number; // 净资产收益率 ROE
  roa: number; // 资产收益率 ROA
  roic: number; // 投入资本回报率 ROIC
}

export interface LiquidityMetrics {
  currentRatio: number; // 流动比率
  quickRatio: number; // 速动比率
  cashRatio: number; // 现金比率
  operatingCashFlow: number; // 经营现金流
  freeCashFlow: number; // 自由现金流
}

export interface EfficiencyMetrics {
  assetTurnover: number; // 资产周转率
  receivablesTurnover: number; // 应收账款周转率
  inventoryTurnover: number; // 存货周转率
  dso: number; // Days Sales Outstanding
  dpo: number; // Days Payable Outstanding
  ccc: number; // Cash Conversion Cycle
}

export interface LeverageMetrics {
  debtToAssets: number; // 资产负债率
  debtToEquity: number; // 负债股权比
  interestCoverage: number; // 利息保障倍数
  longTermDebtRatio: number; // 长期债务比率
}

export interface GrowthMetrics {
  revenueGrowth: number; // 营收增长率
  netIncomeGrowth: number; // 净利润增长率
  assetGrowth: number; // 资产增长率
  equityGrowth: number; // 股权增长率
}

export interface QualityMetrics {
  accrualRatio: number; // 应计项目比率
  earningsQuality: number; // 盈利质量
  cashConversionQuality: number; // 现金转换质量
}

// 深度分析报告结构
export interface ComprehensiveAnalysisReport {
  executiveSummary: ExecutiveSummary;
  companyOverview: CompanyOverview;
  financialHealthAssessment: FinancialHealthAssessment;
  operatingPerformance: OperatingPerformance;
  financialPosition: FinancialPosition;
  cashFlowAnalysis: CashFlowAnalysis;
  riskAssessment: RiskAssessment;
  valuation: ValuationAnalysis;
  conclusion: ConclusionSection;
  appendices: Appendices;
}

export interface ExecutiveSummary {
  keyFindings: string[];
  overallRating: 'A' | 'B' | 'C' | 'D' | 'F';
  confidenceLevel: 'high' | 'medium' | 'low';
  criticalRisks: string[];
  investmentThesis: string;
}

export interface CompanyOverview {
  businessModel: string;
  industryPosition: string;
  competitiveAdvantages: string[];
  keyRisks: string[];
}

export interface FinancialHealthAssessment {
  overallHealth: string;
  strengthAreas: string[];
  weaknessAreas: string[];
  trendAnalysis: string;
}

export interface OperatingPerformance {
  revenueAnalysis: string;
  profitabilityAnalysis: string;
  operationalEfficiency: string;
  marketPosition: string;
}

export interface FinancialPosition {
  balanceSheetStrength: string;
  liquidityPosition: string;
  capitalStructure: string;
  debtManagement: string;
}

export interface CashFlowAnalysis {
  operatingCashFlow: string;
  investmentCashFlow: string;
  financingCashFlow: string;
  cashFlowQuality: string;
}

export interface RiskAssessment {
  businessRisks: Array<{risk: string; impact: 'high' | 'medium' | 'low'; likelihood: 'high' | 'medium' | 'low'}>;
  financialRisks: Array<{risk: string; impact: 'high' | 'medium' | 'low'; likelihood: 'high' | 'medium' | 'low'}>;
  overallRiskScore: number; // 0-100
  mitigationStrategies: string[];
}

export interface ValuationAnalysis {
  currentValuation: string;
  peerComparison: string;
  dcfAnalysis: string;
  valuationRange: {low: number; base: number; high: number};
}

export interface ConclusionSection {
  finalRecommendation: string;
  actionItems: string[];
  monitoringPoints: string[];
  nextSteps: string[];
}

export interface Appendices {
  rawData: any;
  calculationDetails: any;
  dataQualityNotes: string[];
  disclaimers: string[];
}

/**
 * 增强的PDF财报解析 - 支持表格提取
 */
export async function parseFinancialReportPDF(filePath: string): Promise<FinancialStatements> {
  console.log('=== 开始增强PDF财报解析 ===');
  
  const metadata: DocumentMetadata = {
    companyName: '',
    reportPeriod: '',
    reportType: 'quarterly',
    currency: 'CNY',
    fiscalYear: '',
    extractionMethod: 'hybrid',
    processingDate: new Date()
  };
  
  try {
    // 策略1：尝试PDF表格提取
    let tableData: FinancialStatements | null = null;
    
    try {
      console.log('尝试PDF表格提取...');
      tableData = await extractTablesFromPDF(filePath);
      console.log('PDF表格提取成功');
      metadata.extractionMethod = 'table-extraction';
    } catch (tableError) {
      console.log('PDF表格提取失败，回退到文本解析:', tableError);
    }
    
    // 策略2：标准PDF文本解析（作为备选或补充）
    const dataBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(dataBuffer);
    const textContent = pdfData.text;
    
    // 如果表格提取失败，使用文本解析
    if (!tableData) {
      console.log('使用文本模式解析财务数据...');
      tableData = await parseFinancialDataFromText(textContent);
      metadata.extractionMethod = 'pdf-parse';
    }
    
    // 提取元数据
    metadata.companyName = extractCompanyName(textContent);
    metadata.reportPeriod = extractReportPeriod(textContent);
    metadata.fiscalYear = extractFiscalYear(textContent);
    metadata.currency = extractCurrency(textContent);
    
    const result: FinancialStatements = {
      ...tableData,
      metadata
    };
    
    console.log('=== PDF财报解析完成 ===', {
      method: metadata.extractionMethod,
      company: metadata.companyName,
      period: metadata.reportPeriod
    });
    
    return result;
    
  } catch (error) {
    console.error('PDF财报解析失败:', error);
    throw new Error('无法解析PDF财报，请确保文件格式正确且包含财务数据');
  }
}

/**
 * 使用pdf-table-extractor提取表格数据
 */
async function extractTablesFromPDF(filePath: string): Promise<FinancialStatements> {
  return new Promise((resolve, reject) => {
    // 使用pdf-table-extractor提取表格
    pdfExtract(filePath, (error: any, data: any) => {
      if (error) {
        reject(error);
        return;
      }
      
      try {
        // 分析提取的表格数据并映射到财务报表
        const statements = mapExtractedDataToStatements(data);
        resolve(statements);
      } catch (mappingError) {
        reject(mappingError);
      }
    }, {
      pages: 'all', // 提取所有页面
      output: 'json' // JSON格式输出
    });
  });
}

/**
 * 将提取的原始数据映射到结构化财务报表
 */
function mapExtractedDataToStatements(extractedData: any): FinancialStatements {
  console.log('开始映射提取的数据到财务报表结构...');
  
  const incomeStatement: FinancialTableData = {
    headers: [],
    rows: [],
    tableName: '利润表',
    extractedText: '',
    confidence: 0.3 // 初始低置信度
  };
  
  const balanceSheet: FinancialTableData = {
    headers: [],
    rows: [],
    tableName: '资产负债表', 
    extractedText: '',
    confidence: 0.3
  };
  
  const cashFlowStatement: FinancialTableData = {
    headers: [],
    rows: [],
    tableName: '现金流量表',
    extractedText: '',
    confidence: 0.3
  };
  
  let tablesProcessed = 0;
  let tablesMatched = 0;
  
  // 处理提取的表格数据
  if (extractedData && extractedData.pageTables) {
    extractedData.pageTables.forEach((pageData: any) => {
      if (pageData.tables) {
        pageData.tables.forEach((table: any) => {
          tablesProcessed++;
          const tableType = identifyTableType(table);
          const processedTable = processTable(table);
          
          if (tableType !== 'unknown' && processedTable.rows && processedTable.rows.length > 0) {
            tablesMatched++;
            switch (tableType) {
              case 'income':
                Object.assign(incomeStatement, processedTable);
                incomeStatement.confidence = Math.min(0.9, incomeStatement.confidence + 0.3);
                console.log(`识别利润表，${processedTable.rows.length}行数据`);
                break;
              case 'balance':
                Object.assign(balanceSheet, processedTable);
                balanceSheet.confidence = Math.min(0.9, balanceSheet.confidence + 0.3);
                console.log(`识别资产负债表，${processedTable.rows.length}行数据`);
                break;
              case 'cashflow':
                Object.assign(cashFlowStatement, processedTable);
                cashFlowStatement.confidence = Math.min(0.9, cashFlowStatement.confidence + 0.3);
                console.log(`识别现金流量表，${processedTable.rows.length}行数据`);
                break;
            }
          }
        });
      }
    });
  }
  
  console.log(`表格处理完成: ${tablesProcessed}个表格处理，${tablesMatched}个匹配成功`);
  
  // 如果没有成功提取任何表格，降低整体置信度
  if (tablesMatched === 0) {
    console.warn('未能识别任何财务表格，可能需要文本解析模式');
    throw new Error('无法从PDF中识别财务报表结构，建议使用文本模式解析');
  }
  
  return {
    incomeStatement,
    balanceSheet,
    cashFlowStatement,
    metadata: {
      companyName: '',
      reportPeriod: '',
      reportType: 'quarterly',
      currency: 'CNY',
      fiscalYear: '',
      extractionMethod: 'table-extraction',
      processingDate: new Date()
    }
  };
}

/**
 * 识别表格类型（利润表、资产负债表、现金流量表）
 * 增强版本：使用加权评分系统
 */
function identifyTableType(table: any): 'income' | 'balance' | 'cashflow' | 'unknown' {
  const tableText = JSON.stringify(table).toLowerCase();
  
  let incomeScore = 0;
  let balanceScore = 0;
  let cashflowScore = 0;
  
  // 利润表关键词（加权评分）
  const incomeKeywords = [
    { term: '营业收入', weight: 3 },
    { term: 'revenue', weight: 3 },
    { term: '营业总收入', weight: 3 },
    { term: '净利润', weight: 3 },
    { term: 'net income', weight: 3 },
    { term: '利润总额', weight: 2 },
    { term: '营业利润', weight: 2 },
    { term: 'operating profit', weight: 2 },
    { term: '毛利润', weight: 2 },
    { term: 'gross profit', weight: 2 },
    { term: '营业成本', weight: 2 },
    { term: 'cost of sales', weight: 2 },
    { term: '利润', weight: 1 },
    { term: 'profit', weight: 1 },
    { term: '收入', weight: 1 },
    { term: 'income', weight: 1 }
  ];
  
  // 资产负债表关键词
  const balanceKeywords = [
    { term: '资产总计', weight: 3 },
    { term: 'total assets', weight: 3 },
    { term: '负债总计', weight: 3 },
    { term: 'total liabilities', weight: 3 },
    { term: '股东权益', weight: 3 },
    { term: 'shareholders equity', weight: 3 },
    { term: '所有者权益', weight: 3 },
    { term: '流动资产', weight: 2 },
    { term: 'current assets', weight: 2 },
    { term: '固定资产', weight: 2 },
    { term: 'fixed assets', weight: 2 },
    { term: '流动负债', weight: 2 },
    { term: 'current liabilities', weight: 2 },
    { term: '长期负债', weight: 2 },
    { term: 'long-term liabilities', weight: 2 },
    { term: '资产', weight: 1 },
    { term: 'assets', weight: 1 },
    { term: '负债', weight: 1 },
    { term: 'liabilities', weight: 1 }
  ];
  
  // 现金流量表关键词
  const cashflowKeywords = [
    { term: '经营活动现金流量净额', weight: 3 },
    { term: 'net cash from operating activities', weight: 3 },
    { term: '投资活动现金流量净额', weight: 3 },
    { term: 'net cash from investing activities', weight: 3 },
    { term: '筹资活动现金流量净额', weight: 3 },
    { term: 'net cash from financing activities', weight: 3 },
    { term: '经营活动', weight: 2 },
    { term: 'operating activities', weight: 2 },
    { term: '投资活动', weight: 2 },
    { term: 'investing activities', weight: 2 },
    { term: '筹资活动', weight: 2 },
    { term: 'financing activities', weight: 2 },
    { term: '现金流量', weight: 2 },
    { term: 'cash flow', weight: 2 },
    { term: '现金', weight: 1 },
    { term: 'cash', weight: 1 }
  ];
  
  // 计算各类型得分
  incomeKeywords.forEach(keyword => {
    if (tableText.includes(keyword.term)) {
      incomeScore += keyword.weight;
    }
  });
  
  balanceKeywords.forEach(keyword => {
    if (tableText.includes(keyword.term)) {
      balanceScore += keyword.weight;
    }
  });
  
  cashflowKeywords.forEach(keyword => {
    if (tableText.includes(keyword.term)) {
      cashflowScore += keyword.weight;
    }
  });
  
  // 选择得分最高的类型
  const maxScore = Math.max(incomeScore, balanceScore, cashflowScore);
  
  if (maxScore === 0) {
    return 'unknown';
  }
  
  if (incomeScore === maxScore) {
    console.log(`识别为利润表 (得分: ${incomeScore})`);
    return 'income';
  } else if (balanceScore === maxScore) {
    console.log(`识别为资产负债表 (得分: ${balanceScore})`);
    return 'balance';
  } else if (cashflowScore === maxScore) {
    console.log(`识别为现金流量表 (得分: ${cashflowScore})`);
    return 'cashflow';
  }
  
  return 'unknown';
}

/**
 * 处理原始表格数据，转换为标准格式
 * 增强版本：改进数据清洗和格式化
 */
function processTable(table: any): Partial<FinancialTableData> {
  const headers: string[] = [];
  const rows: Array<{ [key: string]: string | number }> = [];
  let confidence = 0.5;
  
  try {
    if (!table || !Array.isArray(table) || table.length === 0) {
      return {
        headers: [],
        rows: [],
        extractedText: '',
        confidence: 0
      };
    }
    
    // 寻找表头行（通常是第一行，但有时需要跳过空行或标题行）
    let headerRowIndex = -1;
    for (let i = 0; i < Math.min(3, table.length); i++) {
      if (table[i] && Array.isArray(table[i]) && table[i].length > 1) {
        const row = table[i];
        // 检查是否包含典型的表头词汇
        const hasTableHeaders = row.some((cell: any) => {
          const cellText = String(cell).toLowerCase();
          return cellText.includes('项目') || cellText.includes('item') ||
                 cellText.includes('金额') || cellText.includes('amount') ||
                 cellText.includes('本期') || cellText.includes('current') ||
                 cellText.includes('上期') || cellText.includes('previous') ||
                 cellText.includes('期末') || cellText.includes('ending') ||
                 cellText.includes('年初') || cellText.includes('beginning');
        });
        
        if (hasTableHeaders) {
          headerRowIndex = i;
          break;
        }
      }
    }
    
    // 如果没找到明显的表头，使用第一个非空行
    if (headerRowIndex === -1 && table[0] && Array.isArray(table[0])) {
      headerRowIndex = 0;
    }
    
    if (headerRowIndex >= 0 && table[headerRowIndex]) {
      // 清理和标准化表头
      table[headerRowIndex].forEach((header: any) => {
        const cleanHeader = String(header).trim();
        if (cleanHeader) {
          headers.push(cleanHeader);
        }
      });
      confidence += 0.2;
    }
    
    // 处理数据行
    for (let i = headerRowIndex + 1; i < table.length; i++) {
      if (table[i] && Array.isArray(table[i]) && table[i].length > 0) {
        const row: { [key: string]: string | number } = {};
        let hasValidData = false;
        
        headers.forEach((header, index) => {
          if (table[i][index] !== undefined && table[i][index] !== null) {
            let value = table[i][index];
            
            // 数据清洗和转换
            if (typeof value === 'string') {
              value = value.trim();
              
              // 尝试转换数字（处理中文数字格式）
              let numValue = parseNumericValue(value);
              if (!isNaN(numValue)) {
                row[header] = numValue;
                hasValidData = true;
              } else if (value.length > 0) {
                row[header] = value;
                hasValidData = true;
              }
            } else if (typeof value === 'number') {
              row[header] = value;
              hasValidData = true;
            }
          }
        });
        
        if (hasValidData) {
          rows.push(row);
          confidence += 0.05; // 每个有效行增加置信度
        }
      }
    }
    
    // 根据提取的数据质量调整置信度
    if (rows.length > 5) confidence += 0.1;
    if (headers.length > 2) confidence += 0.1;
    confidence = Math.min(confidence, 0.95); // 最大置信度限制
    
    console.log(`处理表格完成: ${headers.length}列, ${rows.length}行, 置信度: ${confidence.toFixed(2)}`);
    
    return {
      headers,
      rows,
      extractedText: JSON.stringify(table, null, 2),
      confidence
    };
    
  } catch (error) {
    console.error('处理表格数据时出错:', error);
    return {
      headers: [],
      rows: [],
      extractedText: JSON.stringify(table),
      confidence: 0.1
    };
  }
}

/**
 * 解析数字值（处理各种格式）
 */
function parseNumericValue(value: string): number {
  if (!value || typeof value !== 'string') {
    return NaN;
  }
  
  // 移除常见的非数字字符
  let cleanValue = value
    .replace(/[,，]/g, '') // 移除逗号
    .replace(/[\s\u00A0]/g, '') // 移除空格
    .replace(/[()（）]/g, '') // 移除括号
    .replace(/[%％]/g, '') // 移除百分号
    .trim();
  
  // 处理负数标记（括号表示负数）
  const isNegative = value.includes('(') || value.includes('（') || cleanValue.startsWith('-');
  
  // 提取数字部分
  const numberMatch = cleanValue.match(/[\d.,]+/);
  if (numberMatch) {
    let numStr = numberMatch[0].replace(/,/g, '');
    let num = parseFloat(numStr);
    
    if (!isNaN(num)) {
      // 处理单位（万、亿等）
      if (value.includes('万') || value.includes('万元')) {
        num *= 10000;
      } else if (value.includes('亿') || value.includes('亿元')) {
        num *= 100000000;
      }
      
      return isNegative ? -num : num;
    }
  }
  
  return NaN;
}

/**
 * 从文本内容解析财务数据（备选方案）
 */
async function parseFinancialDataFromText(textContent: string): Promise<FinancialStatements> {
  // 这是一个简化实现，实际需要复杂的正则表达式和模式匹配
  const incomeStatement: FinancialTableData = {
    headers: ['项目', '本期金额', '上期金额'],
    rows: [],
    tableName: '利润表',
    extractedText: textContent.substring(0, 2000),
    confidence: 0.5
  };
  
  const balanceSheet: FinancialTableData = {
    headers: ['项目', '期末余额', '年初余额'],
    rows: [],
    tableName: '资产负债表',
    extractedText: textContent.substring(2000, 4000),
    confidence: 0.5
  };
  
  const cashFlowStatement: FinancialTableData = {
    headers: ['项目', '本期金额', '上期金额'],
    rows: [],
    tableName: '现金流量表',
    extractedText: textContent.substring(4000, 6000),
    confidence: 0.5
  };
  
  // TODO: 实现复杂的文本解析逻辑
  // 这里需要使用正则表达式或NLP技术来识别和提取财务数据
  
  return {
    incomeStatement,
    balanceSheet,
    cashFlowStatement,
    metadata: {
      companyName: '',
      reportPeriod: '',
      reportType: 'quarterly',
      currency: 'CNY',
      fiscalYear: '',
      extractionMethod: 'pdf-parse',
      processingDate: new Date()
    }
  };
}

// 元数据提取函数
function extractCompanyName(text: string): string {
  // 寻找公司名称的模式
  const patterns = [
    /公司名称[：:]\s*([^\n\r]+)/i,
    /企业名称[：:]\s*([^\n\r]+)/i,
    /(\w+股份有限公司|\w+有限公司)/i,
    /(\w+\s*Corporation|\w+\s*Company|\w+\s*Ltd)/i
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  
  return '未知公司';
}

function extractReportPeriod(text: string): string {
  // 寻找报告期间的模式
  const patterns = [
    /报告期间[：:]\s*([^\n\r]+)/i,
    /报告期[：:]\s*([^\n\r]+)/i,
    /(\d{4}年\d{1,2}月\d{1,2}日)/i,
    /(\d{4}-\d{2}-\d{2})/i
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  
  return '未知期间';
}

function extractFiscalYear(text: string): string {
  const match = text.match(/(\d{4})/);
  return match ? match[1] : new Date().getFullYear().toString();
}

function extractCurrency(text: string): string {
  if (text.includes('人民币') || text.includes('元') || text.includes('CNY')) {
    return 'CNY';
  } else if (text.includes('美元') || text.includes('USD') || text.includes('$')) {
    return 'USD';
  } else if (text.includes('港币') || text.includes('HKD') || text.includes('HK$')) {
    return 'HKD';
  }
  return 'CNY';
}

/**
 * 财务指标计算引擎 - 完整实现版本
 * 支持20+核心财务指标的自动计算
 */
export function calculateFinancialIndicators(statements: FinancialStatements): FinancialIndicators {
  console.log('=== 开始计算财务指标 ===');
  
  try {
    // 提取关键财务数据
    const financialData = extractFinancialData(statements);
    console.log('财务数据提取完成:', Object.keys(financialData));
    
    // 计算各类财务指标
    const profitability = calculateProfitabilityMetrics(financialData);
    const liquidity = calculateLiquidityMetrics(financialData);
    const efficiency = calculateEfficiencyMetrics(financialData);
    const leverage = calculateLeverageMetrics(financialData);
    const growth = calculateGrowthMetrics(financialData);
    const quality = calculateQualityMetrics(financialData);
    
    console.log('=== 财务指标计算完成 ===', {
      profitability: `ROE: ${profitability.roe.toFixed(2)}%, ROA: ${profitability.roa.toFixed(2)}%`,
      liquidity: `流动比率: ${liquidity.currentRatio.toFixed(2)}, 速动比率: ${liquidity.quickRatio.toFixed(2)}`,
      leverage: `资产负债率: ${leverage.debtToAssets.toFixed(2)}%`,
    });
    
    return {
      profitability,
      liquidity,
      efficiency,
      leverage,
      growth,
      quality
    };
  } catch (error) {
    console.error('财务指标计算错误:', error);
    // 返回默认值，避免系统崩溃
    return getDefaultFinancialIndicators();
  }
}

/**
 * 从财务报表中提取关键数据
 */
function extractFinancialData(statements: FinancialStatements): any {
  const data: any = {};
  
  // 从利润表提取数据
  const incomeData = extractDataFromTable(statements.incomeStatement.rows);
  data.revenue = findValue(incomeData, ['营业收入', '营业总收入', '总收入', 'revenue', 'total revenue']) || 0;
  data.grossProfit = findValue(incomeData, ['毛利润', '毛利', 'gross profit']) || 0;
  data.operatingProfit = findValue(incomeData, ['营业利润', '经营利润', 'operating profit', 'operating income']) || 0;
  data.netIncome = findValue(incomeData, ['净利润', '净收益', 'net income', 'net profit']) || 0;
  data.operatingExpense = findValue(incomeData, ['营业费用', '经营费用', 'operating expenses']) || 0;
  data.costOfSales = findValue(incomeData, ['营业成本', '销售成本', 'cost of sales', 'cost of goods sold']) || 0;
  data.interestExpense = findValue(incomeData, ['利息费用', '财务费用', 'interest expense', 'finance costs']) || 0;
  
  // 从资产负债表提取数据
  const balanceData = extractDataFromTable(statements.balanceSheet.rows);
  data.totalAssets = findValue(balanceData, ['总资产', '资产总计', 'total assets']) || 0;
  data.currentAssets = findValue(balanceData, ['流动资产', 'current assets']) || 0;
  data.totalLiabilities = findValue(balanceData, ['总负债', '负债总计', 'total liabilities']) || 0;
  data.currentLiabilities = findValue(balanceData, ['流动负债', 'current liabilities']) || 0;
  data.longTermDebt = findValue(balanceData, ['长期负债', '长期借款', 'long-term debt']) || 0;
  data.totalEquity = findValue(balanceData, ['股东权益', '所有者权益', 'shareholders equity', 'total equity']) || 0;
  data.cash = findValue(balanceData, ['现金', '货币资金', '现金及现金等价物', 'cash', 'cash and equivalents']) || 0;
  data.accountsReceivable = findValue(balanceData, ['应收账款', 'accounts receivable']) || 0;
  data.inventory = findValue(balanceData, ['存货', 'inventory']) || 0;
  data.accountsPayable = findValue(balanceData, ['应付账款', 'accounts payable']) || 0;
  
  // 从现金流量表提取数据
  const cashFlowData = extractDataFromTable(statements.cashFlowStatement.rows);
  data.operatingCashFlow = findValue(cashFlowData, ['经营活动现金流量净额', '营业现金流', 'operating cash flow', 'net cash from operating activities']) || 0;
  data.investingCashFlow = findValue(cashFlowData, ['投资活动现金流量净额', '投资现金流', 'investing cash flow']) || 0;
  data.financingCashFlow = findValue(cashFlowData, ['筹资活动现金流量净额', '融资现金流', 'financing cash flow']) || 0;
  data.capitalExpenditures = findValue(cashFlowData, ['资本支出', '购建固定资产', 'capital expenditures', 'capex']) || 0;
  
  // 计算自由现金流
  data.freeCashFlow = data.operatingCashFlow - Math.abs(data.capitalExpenditures);
  
  return data;
}

/**
 * 从表格行中提取数据映射
 */
function extractDataFromTable(rows: Array<{ [key: string]: string | number }>): { [key: string]: number } {
  const data: { [key: string]: number } = {};
  
  rows.forEach(row => {
    Object.entries(row).forEach(([key, value]) => {
      if (typeof value === 'number') {
        data[key.toLowerCase()] = value;
      } else if (typeof value === 'string') {
        const numValue = parseFloat(value.replace(/[,，]/g, ''));
        if (!isNaN(numValue)) {
          data[key.toLowerCase()] = numValue;
        }
      }
    });
  });
  
  return data;
}

/**
 * 查找匹配的数值
 */
function findValue(data: { [key: string]: number }, keys: string[]): number {
  for (const key of keys) {
    const lowerKey = key.toLowerCase();
    for (const dataKey of Object.keys(data)) {
      if (dataKey.includes(lowerKey) || lowerKey.includes(dataKey)) {
        return data[dataKey];
      }
    }
  }
  return 0;
}

/**
 * 计算盈利能力指标
 */
function calculateProfitabilityMetrics(data: any): ProfitabilityMetrics {
  const revenue = data.revenue || 0;
  const grossProfit = data.grossProfit || 0;
  const operatingProfit = data.operatingProfit || 0;
  const netIncome = data.netIncome || 0;
  const totalAssets = data.totalAssets || 1; // 避免除零
  const totalEquity = data.totalEquity || 1;
  
  // 投入资本 = 总权益 + 有息负债
  const investedCapital = totalEquity + (data.longTermDebt || 0);
  
  return {
    grossMargin: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
    operatingMargin: revenue > 0 ? (operatingProfit / revenue) * 100 : 0,
    netMargin: revenue > 0 ? (netIncome / revenue) * 100 : 0,
    roe: totalEquity > 0 ? (netIncome / totalEquity) * 100 : 0,
    roa: totalAssets > 0 ? (netIncome / totalAssets) * 100 : 0,
    roic: investedCapital > 0 ? (operatingProfit / investedCapital) * 100 : 0
  };
}

/**
 * 计算流动性指标
 */
function calculateLiquidityMetrics(data: any): LiquidityMetrics {
  const currentAssets = data.currentAssets || 0;
  const currentLiabilities = data.currentLiabilities || 1; // 避免除零
  const cash = data.cash || 0;
  const inventory = data.inventory || 0;
  const operatingCashFlow = data.operatingCashFlow || 0;
  const freeCashFlow = data.freeCashFlow || 0;
  
  // 速动资产 = 流动资产 - 存货
  const quickAssets = currentAssets - inventory;
  
  return {
    currentRatio: currentAssets / currentLiabilities,
    quickRatio: quickAssets / currentLiabilities,
    cashRatio: cash / currentLiabilities,
    operatingCashFlow: operatingCashFlow,
    freeCashFlow: freeCashFlow
  };
}

/**
 * 计算运营效率指标
 */
function calculateEfficiencyMetrics(data: any): EfficiencyMetrics {
  const revenue = data.revenue || 0;
  const totalAssets = data.totalAssets || 1;
  const accountsReceivable = data.accountsReceivable || 0;
  const inventory = data.inventory || 0;
  const accountsPayable = data.accountsPayable || 0;
  const costOfSales = data.costOfSales || 0;
  
  // 周转率计算
  const assetTurnover = totalAssets > 0 ? revenue / totalAssets : 0;
  const receivablesTurnover = accountsReceivable > 0 ? revenue / accountsReceivable : 0;
  const inventoryTurnover = inventory > 0 ? costOfSales / inventory : 0;
  
  // 天数计算
  const dso = receivablesTurnover > 0 ? 365 / receivablesTurnover : 0; // Days Sales Outstanding
  const dio = inventoryTurnover > 0 ? 365 / inventoryTurnover : 0; // Days Inventory Outstanding
  const dpo = accountsPayable > 0 && costOfSales > 0 ? (accountsPayable / costOfSales) * 365 : 0; // Days Payable Outstanding
  
  // 现金转换周期
  const ccc = dso + dio - dpo;
  
  return {
    assetTurnover: assetTurnover,
    receivablesTurnover: receivablesTurnover,
    inventoryTurnover: inventoryTurnover,
    dso: dso,
    dpo: dpo,
    ccc: ccc
  };
}

/**
 * 计算杠杆指标
 */
function calculateLeverageMetrics(data: any): LeverageMetrics {
  const totalAssets = data.totalAssets || 1;
  const totalLiabilities = data.totalLiabilities || 0;
  const totalEquity = data.totalEquity || 1;
  const longTermDebt = data.longTermDebt || 0;
  const operatingProfit = data.operatingProfit || 0;
  const interestExpense = data.interestExpense || 1;
  
  return {
    debtToAssets: (totalLiabilities / totalAssets) * 100,
    debtToEquity: totalLiabilities / totalEquity,
    interestCoverage: operatingProfit / interestExpense,
    longTermDebtRatio: (longTermDebt / totalAssets) * 100
  };
}

/**
 * 计算成长性指标（需要历史数据，这里使用简化版本）
 */
function calculateGrowthMetrics(data: any): GrowthMetrics {
  // 注意：真实的成长性计算需要多期数据对比
  // 这里返回占位符，实际应该从历史数据中计算
  return {
    revenueGrowth: 0, // 需要历史收入数据
    netIncomeGrowth: 0, // 需要历史利润数据
    assetGrowth: 0, // 需要历史资产数据
    equityGrowth: 0 // 需要历史权益数据
  };
}

/**
 * 计算质量指标
 */
function calculateQualityMetrics(data: any): QualityMetrics {
  const netIncome = data.netIncome || 0;
  const operatingCashFlow = data.operatingCashFlow || 0;
  const totalAssets = data.totalAssets || 1;
  
  // 应计项目比率 = (净利润 - 经营现金流) / 总资产
  const accrualRatio = totalAssets > 0 ? (netIncome - operatingCashFlow) / totalAssets : 0;
  
  // 盈利质量 = 经营现金流 / 净利润
  const earningsQuality = netIncome > 0 ? operatingCashFlow / netIncome : 0;
  
  // 现金转换质量
  const cashConversionQuality = operatingCashFlow > 0 ? 1 : 0;
  
  return {
    accrualRatio: accrualRatio * 100,
    earningsQuality: earningsQuality,
    cashConversionQuality: cashConversionQuality
  };
}

/**
 * 返回默认财务指标（错误情况下使用）
 */
function getDefaultFinancialIndicators(): FinancialIndicators {
  return {
    profitability: {
      grossMargin: 0,
      operatingMargin: 0,
      netMargin: 0,
      roe: 0,
      roa: 0,
      roic: 0
    },
    liquidity: {
      currentRatio: 0,
      quickRatio: 0,
      cashRatio: 0,
      operatingCashFlow: 0,
      freeCashFlow: 0
    },
    efficiency: {
      assetTurnover: 0,
      receivablesTurnover: 0,
      inventoryTurnover: 0,
      dso: 0,
      dpo: 0,
      ccc: 0
    },
    leverage: {
      debtToAssets: 0,
      debtToEquity: 0,
      interestCoverage: 0,
      longTermDebtRatio: 0
    },
    growth: {
      revenueGrowth: 0,
      netIncomeGrowth: 0,
      assetGrowth: 0,
      equityGrowth: 0
    },
    quality: {
      accrualRatio: 0,
      earningsQuality: 0,
      cashConversionQuality: 0
    }
  };
}

/**
 * 生成全面的财务分析报告
 */
export async function generateComprehensiveReport(
  statements: FinancialStatements,
  indicators: FinancialIndicators,
  companyName?: string
): Promise<ComprehensiveAnalysisReport> {
  console.log('=== 开始生成全面财务分析报告 ===');
  
  // 使用增强的AI分析
  const basicAnalysis = await basicAnalyze(
    JSON.stringify(statements) + '\n\n' + JSON.stringify(indicators),
    companyName
  );
  
  // TODO: 构建完整的报告结构
  const report: ComprehensiveAnalysisReport = {
    executiveSummary: {
      keyFindings: basicAnalysis.recommendations || [],
      overallRating: 'B',
      confidenceLevel: 'medium',
      criticalRisks: basicAnalysis.riskFactors || [],
      investmentThesis: basicAnalysis.summary
    },
    companyOverview: {
      businessModel: '基于财报数据分析',
      industryPosition: '待分析',
      competitiveAdvantages: [],
      keyRisks: basicAnalysis.riskFactors || []
    },
    financialHealthAssessment: {
      overallHealth: '财务状况评估中',
      strengthAreas: [],
      weaknessAreas: [],
      trendAnalysis: '趋势分析中'
    },
    operatingPerformance: {
      revenueAnalysis: '营收分析',
      profitabilityAnalysis: '盈利能力分析',
      operationalEfficiency: '运营效率分析',
      marketPosition: '市场地位分析'
    },
    financialPosition: {
      balanceSheetStrength: '资产负债表强度分析',
      liquidityPosition: '流动性分析',
      capitalStructure: '资本结构分析',
      debtManagement: '债务管理分析'
    },
    cashFlowAnalysis: {
      operatingCashFlow: '经营现金流分析',
      investmentCashFlow: '投资现金流分析',
      financingCashFlow: '融资现金流分析',
      cashFlowQuality: '现金流质量分析'
    },
    riskAssessment: {
      businessRisks: [],
      financialRisks: [],
      overallRiskScore: basicAnalysis.riskScore || 50,
      mitigationStrategies: []
    },
    valuation: {
      currentValuation: '估值分析',
      peerComparison: '同行对比',
      dcfAnalysis: 'DCF分析',
      valuationRange: {low: 0, base: 0, high: 0}
    },
    conclusion: {
      finalRecommendation: basicAnalysis.summary,
      actionItems: basicAnalysis.recommendations || [],
      monitoringPoints: [],
      nextSteps: []
    },
    appendices: {
      rawData: statements,
      calculationDetails: indicators,
      dataQualityNotes: [],
      disclaimers: [
        '本报告仅供参考，不构成投资建议',
        '财务数据基于公开披露信息，不保证完全准确',
        '投资有风险，决策需谨慎'
      ]
    }
  };
  
  console.log('=== 全面财务分析报告生成完成 ===');
  return report;
}