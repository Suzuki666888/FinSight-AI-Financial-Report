/**
 * FinSight AI 报告导出服务
 * 支持PDF、Excel、CSV多格式导出
 */

import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { FinancialAnalysisResult } from './openai';

export interface ExportOptions {
  format: 'pdf' | 'excel' | 'csv';
  companyName: string;
  reportType: 'full' | 'summary' | 'metrics';
  includeCharts?: boolean; // 暂未实现，预留功能
}

export interface ExportResult {
  fileName: string;
  fileBuffer: Buffer;
  mimeType: string;
  size: number;
}

/**
 * 主导出函数
 */
export async function exportFinancialReport(
  analysis: FinancialAnalysisResult, 
  options: ExportOptions
): Promise<ExportResult> {
  console.log('=== 开始导出财务分析报告 ===');
  console.log('导出格式:', options.format);
  console.log('报告类型:', options.reportType);
  console.log('公司名称:', options.companyName);

  switch (options.format) {
    case 'pdf':
      return await exportToPDF(analysis, options);
    case 'excel':
      return await exportToExcel(analysis, options);
    case 'csv':
      return await exportToCSV(analysis, options);
    default:
      throw new Error(`不支持的导出格式: ${options.format}`);
  }
}

/**
 * 导出为PDF格式
 */
async function exportToPDF(analysis: FinancialAnalysisResult, options: ExportOptions): Promise<ExportResult> {
  console.log('生成PDF报告...');
  
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 20;
  const contentWidth = pageWidth - 2 * margin;
  let yPosition = margin;
  
  // 设置字体（简化处理，使用基础字体）
  // 注意：jsPDF默认字体对中文支持有限，建议使用HTML-to-PDF或嵌入中文字体
  doc.setFont('helvetica');
  
  // 报告标题
  doc.setFontSize(20);
  doc.setTextColor(0, 102, 204);
  const title = `${options.companyName} 财务分析报告`;
  doc.text(title, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 15;
  
  // 生成日期
  doc.setFontSize(10);
  doc.setTextColor(128, 128, 128);
  const generateDate = `生成日期: ${new Date().toLocaleDateString('zh-CN')}`;
  doc.text(generateDate, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 20;
  
  // 重置文字颜色
  doc.setTextColor(0, 0, 0);
  
  if (options.reportType === 'full') {
    // 完整报告
    yPosition = await addPDFSection(doc, '执行摘要', analysis.executiveSummary, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '整体评级', `评级: ${analysis.overallRating} | 风险评分: ${analysis.riskScore}/100`, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '公司基本面分析', analysis.companyAnalysis, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '财务健康状况', analysis.financialHealth, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '盈利能力分析', analysis.profitabilityAnalysis, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '运营效率评估', analysis.operationalEfficiency, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '现金流分析', analysis.cashFlowAnalysis, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '风险评估', analysis.riskAssessment, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '估值分析', analysis.valuationAnalysis, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '投资建议', analysis.investmentRecommendation, yPosition, contentWidth, margin);
  } else if (options.reportType === 'summary') {
    // 摘要报告
    yPosition = await addPDFSection(doc, '执行摘要', analysis.executiveSummary, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '整体评级', `评级: ${analysis.overallRating} | 风险评分: ${analysis.riskScore}/100`, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '投资建议', analysis.investmentRecommendation, yPosition, contentWidth, margin);
  } else if (options.reportType === 'metrics') {
    // 指标报告
    yPosition = await addPDFSection(doc, '整体评级', `评级: ${analysis.overallRating} | 风险评分: ${analysis.riskScore}/100`, yPosition, contentWidth, margin);
    yPosition = await addPDFSection(doc, '核心财务指标概览', '以下为基于财务报表计算得出的关键财务指标：', yPosition, contentWidth, margin);
    // 财务指标表格会在后面统一添加
    yPosition = await addPDFSection(doc, '风险评估摘要', analysis.riskAssessment, yPosition, contentWidth, margin);
  }
  
  // 添加关键财务指标表格
  yPosition = await addPDFMetricsTable(doc, analysis.keyMetrics, yPosition, margin, contentWidth);
  
  // 添加风险因素
  if (analysis.riskFactors && analysis.riskFactors.length > 0) {
    yPosition = await addPDFList(doc, '主要风险因素', analysis.riskFactors, yPosition, contentWidth, margin);
  }
  
  // 添加关键机会
  if (analysis.keyOpportunities && analysis.keyOpportunities.length > 0) {
    yPosition = await addPDFList(doc, '关键投资机会', analysis.keyOpportunities, yPosition, contentWidth, margin);
  }
  
  // 添加免责声明
  yPosition = await addPDFSection(doc, '免责声明', 
    '本分析报告仅供参考，不构成投资建议。投资者应独立进行投资决策，并承担相应风险。分析结果基于有限的财务数据，可能存在不准确或不完整的情况。', 
    yPosition, contentWidth, margin
  );
  
  const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
  const fileName = `${options.companyName}_财务分析报告_${new Date().toISOString().split('T')[0]}.pdf`;
  
  console.log(`PDF报告生成完成，文件大小: ${pdfBuffer.length} bytes`);
  
  return {
    fileName,
    fileBuffer: pdfBuffer,
    mimeType: 'application/pdf',
    size: pdfBuffer.length
  };
}

/**
 * 导出为Excel格式
 */
async function exportToExcel(analysis: FinancialAnalysisResult, options: ExportOptions): Promise<ExportResult> {
  console.log('生成Excel报告...');
  
  const workbook = XLSX.utils.book_new();
  
  // 创建报告摘要工作表
  const summaryData = [
    ['FinSight AI 财务分析报告'],
    ['公司名称', options.companyName],
    ['生成日期', new Date().toLocaleDateString('zh-CN')],
    ['整体评级', analysis.overallRating],
    ['风险评分', `${analysis.riskScore}/100`],
    ['数据质量', analysis.dataQuality],
    [''],
    ['执行摘要'],
    [analysis.executiveSummary || '暂无'],
    [''],
    ['投资建议'],
    [analysis.investmentRecommendation || '暂无'],
  ];
  
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summarySheet, '报告摘要');
  
  // 创建财务指标工作表
  const metricsData = [
    ['财务指标', '数值', '单位'],
    ['营业收入', analysis.keyMetrics.revenue || 0, '万元'],
    ['净利润', analysis.keyMetrics.netProfit || 0, '万元'],
    ['总资产', analysis.keyMetrics.totalAssets || 0, '万元'],
    ['股东权益', analysis.keyMetrics.totalEquity || 0, '万元'],
    ['经营现金流', analysis.keyMetrics.operatingCashFlow || 0, '万元'],
    ['自由现金流', analysis.keyMetrics.freeCashFlow || 0, '万元'],
    ['净资产收益率ROE', analysis.keyMetrics.roe || 0, '%'],
    ['资产收益率ROA', analysis.keyMetrics.roa || 0, '%'],
    ['流动比率', analysis.keyMetrics.currentRatio || 0, '倍'],
    ['资产负债率', analysis.keyMetrics.debtToAssets || 0, '%'],
    ['毛利率', analysis.keyMetrics.grossMargin || 0, '%'],
    ['净利率', analysis.keyMetrics.netMargin || 0, '%'],
  ];
  
  const metricsSheet = XLSX.utils.aoa_to_sheet(metricsData);
  XLSX.utils.book_append_sheet(workbook, metricsSheet, '财务指标');
  
  // 根据报告类型添加相应的工作表
  if (options.reportType === 'full') {
    const analysisData = [
      ['分析章节', '内容'],
      ['公司基本面分析', analysis.companyAnalysis || '暂无'],
      ['财务健康状况', analysis.financialHealth || '暂无'],
      ['盈利能力分析', analysis.profitabilityAnalysis || '暂无'],
      ['运营效率评估', analysis.operationalEfficiency || '暂无'],
      ['现金流分析', analysis.cashFlowAnalysis || '暂无'],
      ['风险评估', analysis.riskAssessment || '暂无'],
      ['估值分析', analysis.valuationAnalysis || '暂无'],
    ];
    
    const analysisSheet = XLSX.utils.aoa_to_sheet(analysisData);
    XLSX.utils.book_append_sheet(workbook, analysisSheet, '详细分析');
  } else if (options.reportType === 'metrics') {
    // 指标报告只包含指标和风险评估
    const metricsOnlyData = [
      ['指标类别', '具体指标', '数值', '单位'],
      ['盈利能力', '净资产收益率ROE', analysis.keyMetrics.roe || 0, '%'],
      ['盈利能力', '资产收益率ROA', analysis.keyMetrics.roa || 0, '%'],
      ['盈利能力', '毛利率', analysis.keyMetrics.grossMargin || 0, '%'],
      ['盈利能力', '净利率', analysis.keyMetrics.netMargin || 0, '%'],
      ['流动性', '流动比率', analysis.keyMetrics.currentRatio || 0, '倍'],
      ['偿债能力', '资产负债率', analysis.keyMetrics.debtToAssets || 0, '%'],
      ['整体评估', '整体评级', analysis.overallRating, ''],
      ['整体评估', '风险评分', analysis.riskScore, '分(0-100)'],
    ];
    
    const metricsOnlySheet = XLSX.utils.aoa_to_sheet(metricsOnlyData);
    XLSX.utils.book_append_sheet(workbook, metricsOnlySheet, '核心指标分析');
  }
  
  // 创建风险和机会工作表
  const riskOpportunityData = [
    ['类型', '内容'],
    ...analysis.riskFactors.map(risk => ['风险因素', risk]),
    ...(analysis.keyOpportunities || []).map(opp => ['关键机会', opp]),
    ...(analysis.monitoringMetrics || []).map(metric => ['监控指标', metric]),
  ];
  
  const riskSheet = XLSX.utils.aoa_to_sheet(riskOpportunityData);
  XLSX.utils.book_append_sheet(workbook, riskSheet, '风险与机会');
  
  const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  const fileName = `${options.companyName}_财务分析报告_${new Date().toISOString().split('T')[0]}.xlsx`;
  
  console.log(`Excel报告生成完成，文件大小: ${excelBuffer.length} bytes`);
  
  return {
    fileName,
    fileBuffer: excelBuffer,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    size: excelBuffer.length
  };
}

/**
 * 导出为CSV格式
 */
async function exportToCSV(analysis: FinancialAnalysisResult, options: ExportOptions): Promise<ExportResult> {
  console.log('生成CSV报告...');
  
  const csvRows: string[] = [];
  
  // CSV头部信息
  csvRows.push(`# ${options.companyName} 财务分析报告`);
  csvRows.push(`# 生成日期: ${new Date().toLocaleDateString('zh-CN')}`);
  csvRows.push(`# 整体评级: ${analysis.overallRating}`);
  csvRows.push(`# 风险评分: ${analysis.riskScore}/100`);
  csvRows.push('');
  
  // 财务指标部分
  csvRows.push('## 核心财务指标');
  csvRows.push('指标名称,数值,单位');
  csvRows.push(`营业收入,${analysis.keyMetrics.revenue || 0},万元`);
  csvRows.push(`净利润,${analysis.keyMetrics.netProfit || 0},万元`);
  csvRows.push(`总资产,${analysis.keyMetrics.totalAssets || 0},万元`);
  csvRows.push(`股东权益,${analysis.keyMetrics.totalEquity || 0},万元`);
  csvRows.push(`经营现金流,${analysis.keyMetrics.operatingCashFlow || 0},万元`);
  csvRows.push(`自由现金流,${analysis.keyMetrics.freeCashFlow || 0},万元`);
  csvRows.push(`净资产收益率ROE,${analysis.keyMetrics.roe || 0},%`);
  csvRows.push(`资产收益率ROA,${analysis.keyMetrics.roa || 0},%`);
  csvRows.push(`流动比率,${analysis.keyMetrics.currentRatio || 0},倍`);
  csvRows.push(`资产负债率,${analysis.keyMetrics.debtToAssets || 0},%`);
  csvRows.push(`毛利率,${analysis.keyMetrics.grossMargin || 0},%`);
  csvRows.push(`净利率,${analysis.keyMetrics.netMargin || 0},%`);
  csvRows.push('');
  
  // 根据报告类型添加相应内容
  if (options.reportType === 'full') {
    // 分析摘要部分（简化文本处理）
    csvRows.push('## 执行摘要');
    const summaryLines = (analysis.executiveSummary || '').split('\n').map(line => 
      `"${line.replace(/"/g, '""')}"`
    );
    csvRows.push(...summaryLines);
    csvRows.push('');
    
    // 投资建议摘要
    csvRows.push('## 投资建议摘要');
    const recommendationLines = (analysis.investmentRecommendation || '').split('\n').slice(0, 10).map(line => 
      `"${line.replace(/"/g, '""')}"`
    );
    csvRows.push(...recommendationLines);
    csvRows.push('');
  } else if (options.reportType === 'summary') {
    // 摘要版本
    csvRows.push('## 执行摘要');
    const summaryLines = (analysis.executiveSummary || '').split('\n').slice(0, 5).map(line => 
      `"${line.replace(/"/g, '""')}"`
    );
    csvRows.push(...summaryLines);
    csvRows.push('');
  }
  
  // 风险因素（所有类型都包含）
  csvRows.push('## 主要风险因素');
  csvRows.push('序号,风险描述');
  analysis.riskFactors.forEach((risk, index) => {
    csvRows.push(`${index + 1},"${risk.replace(/"/g, '""')}"`);
  });
  csvRows.push('');
  
  // 投资机会（仅完整报告和摘要包含）
  if (options.reportType !== 'metrics' && analysis.keyOpportunities && analysis.keyOpportunities.length > 0) {
    csvRows.push('## 关键投资机会');
    csvRows.push('序号,机会描述');
    analysis.keyOpportunities.forEach((opportunity, index) => {
      csvRows.push(`${index + 1},"${opportunity.replace(/"/g, '""')}"`);
    });
    csvRows.push('');
  }
  
  const csvContent = csvRows.join('\n');
  const csvBuffer = Buffer.from(csvContent, 'utf-8');
  const fileName = `${options.companyName}_财务分析报告_${new Date().toISOString().split('T')[0]}.csv`;
  
  console.log(`CSV报告生成完成，文件大小: ${csvBuffer.length} bytes`);
  
  return {
    fileName,
    fileBuffer: csvBuffer,
    mimeType: 'text/csv; charset=utf-8',
    size: csvBuffer.length
  };
}

/**
 * 辅助函数：添加PDF章节
 */
async function addPDFSection(
  doc: jsPDF, 
  title: string, 
  content: string, 
  yPosition: number, 
  contentWidth: number, 
  margin: number
): Promise<number> {
  const pageHeight = 297;
  
  // 检查是否需要新页
  if (yPosition > pageHeight - 40) {
    doc.addPage();
    yPosition = margin;
  }
  
  // 添加章节标题
  doc.setFontSize(14);
  doc.setTextColor(0, 102, 204);
  doc.text(title, margin, yPosition);
  yPosition += 8;
  
  // 添加内容
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  
  // 简化文本处理（注意：jsPDF对中文支持有限，建议较短内容）
  const processedContent = (content || '内容暂无').length > 500 ? 
    content.substring(0, 500) + '...(内容已截断，建议使用Excel格式获取完整内容)' : 
    content;
  const lines = doc.splitTextToSize(processedContent, contentWidth);
  const maxLinesPerPage = Math.floor((pageHeight - 40 - yPosition) / 5);
  
  for (let i = 0; i < lines.length; i++) {
    if (i > 0 && i % maxLinesPerPage === 0) {
      doc.addPage();
      yPosition = margin;
    }
    doc.text(lines[i], margin, yPosition);
    yPosition += 5;
  }
  
  return yPosition + 10;
}

/**
 * 辅助函数：添加PDF财务指标表格
 */
async function addPDFMetricsTable(
  doc: jsPDF, 
  metrics: any, 
  yPosition: number, 
  margin: number, 
  contentWidth: number
): Promise<number> {
  const pageHeight = 297;
  
  if (yPosition > pageHeight - 80) {
    doc.addPage();
    yPosition = margin;
  }
  
  // 表格标题
  doc.setFontSize(14);
  doc.setTextColor(0, 102, 204);
  doc.text('核心财务指标', margin, yPosition);
  yPosition += 15;
  
  // 简化的表格实现
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  
  const tableData = [
    ['营业收入', `${metrics.revenue || 0} 万元`],
    ['净利润', `${metrics.netProfit || 0} 万元`],
    ['净资产收益率ROE', `${metrics.roe || 0}%`],
    ['资产收益率ROA', `${metrics.roa || 0}%`],
    ['流动比率', `${metrics.currentRatio || 0}`],
    ['资产负债率', `${metrics.debtToAssets || 0}%`],
  ];
  
  tableData.forEach(([label, value]) => {
    doc.text(`${label}: ${value}`, margin, yPosition);
    yPosition += 6;
  });
  
  return yPosition + 10;
}

/**
 * 辅助函数：添加PDF列表
 */
async function addPDFList(
  doc: jsPDF, 
  title: string, 
  items: string[], 
  yPosition: number, 
  contentWidth: number, 
  margin: number
): Promise<number> {
  const pageHeight = 297;
  
  if (yPosition > pageHeight - 40) {
    doc.addPage();
    yPosition = margin;
  }
  
  // 列表标题
  doc.setFontSize(14);
  doc.setTextColor(0, 102, 204);
  doc.text(title, margin, yPosition);
  yPosition += 10;
  
  // 列表内容
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  
  items.slice(0, 10).forEach((item, index) => { // 限制显示数量
    if (yPosition > pageHeight - 20) {
      doc.addPage();
      yPosition = margin;
    }
    
    const text = `${index + 1}. ${item}`;
    const lines = doc.splitTextToSize(text, contentWidth - 10);
    lines.forEach((line: string) => {
      doc.text(line, margin + 5, yPosition);
      yPosition += 5;
    });
    yPosition += 2;
  });
  
  return yPosition + 10;
}