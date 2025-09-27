import OpenAI from "openai";

// Using DeepSeek API which is OpenAI-compatible
const deepseek = new OpenAI({ 
  apiKey: process.env.DEEPSEEK_API_KEY || "demo-key-for-testing",
  baseURL: "https://api.deepseek.com/v1"
});

export interface FinancialAnalysisResult {
  // 详细分析章节
  executiveSummary: string;
  companyAnalysis: string;
  financialHealth: string;
  profitabilityAnalysis: string;
  operationalEfficiency: string;
  cashFlowAnalysis: string;
  riskAssessment: string;
  valuationAnalysis: string;
  investmentRecommendation: string;
  
  // 核心财务指标
  keyMetrics: {
    revenue?: number;
    netProfit?: number;
    totalAssets?: number;
    totalEquity?: number;
    operatingCashFlow?: number;
    freeCashFlow?: number;
    roe?: number;
    roa?: number;
    currentRatio?: number;
    debtToAssets?: number;
    grossMargin?: number;
    netMargin?: number;
  };
  
  // 评级和风险
  overallRating: string;
  riskScore: number;
  riskFactors: string[];
  
  // 投资相关
  keyOpportunities: string[];
  monitoringMetrics: string[];
  catalysts: string[];
  targetPriceRange: {
    low: string;
    base: string;
    high: string;
  };
  investmentHorizon: string;
  
  // 数据质量和局限性
  dataQuality: string;
  analysisLimitations: string[];
  nextReviewDate: string;
  
  // 兼容性字段（保持向后兼容）
  summary?: string;
  recommendations?: string[];
  dataConfidence?: string;
  analysisDate?: string;
}

// 转换函数：将API响应转换为新的分析结果格式
function convertToNewFormat(parsed: any): FinancialAnalysisResult {
  console.log('转换AI响应到新格式...');
  
  // 确保所有必需的字段都存在
  const result: FinancialAnalysisResult = {
    // 详细分析章节
    executiveSummary: parsed.executiveSummary || parsed.summary || '执行摘要暂无',
    companyAnalysis: parsed.companyAnalysis || '公司基本面分析暂无',
    financialHealth: parsed.financialHealth || '财务健康状况分析暂无',
    profitabilityAnalysis: parsed.profitabilityAnalysis || '盈利能力分析暂无',
    operationalEfficiency: parsed.operationalEfficiency || '运营效率分析暂无',
    cashFlowAnalysis: parsed.cashFlowAnalysis || '现金流分析暂无',
    riskAssessment: parsed.riskAssessment || '风险评估暂无',
    valuationAnalysis: parsed.valuationAnalysis || '估值分析暂无',
    investmentRecommendation: parsed.investmentRecommendation || '投资建议暂无',
    
    // 核心财务指标（扩展版 + Legacy兼容）
    keyMetrics: {
      // 新字段
      revenue: parseFloat(parsed.keyMetrics?.revenue) || 0,
      netProfit: parseFloat(parsed.keyMetrics?.netProfit) || 0,
      totalAssets: parseFloat(parsed.keyMetrics?.totalAssets) || 0,
      totalEquity: parseFloat(parsed.keyMetrics?.totalEquity) || 0,
      operatingCashFlow: parseFloat(parsed.keyMetrics?.operatingCashFlow) || 0,
      freeCashFlow: parseFloat(parsed.keyMetrics?.freeCashFlow) || 0,
      roe: parseFloat(parsed.keyMetrics?.roe) || 0,
      roa: parseFloat(parsed.keyMetrics?.roa) || 0,
      currentRatio: parseFloat(parsed.keyMetrics?.currentRatio) || 0,
      debtToAssets: parseFloat(parsed.keyMetrics?.debtToAssets) || 0,
      grossMargin: parseFloat(parsed.keyMetrics?.grossMargin) || 0,
      netMargin: parseFloat(parsed.keyMetrics?.netMargin) || 0,
      
      // Legacy兼容字段
      cashFlow: parseFloat(parsed.keyMetrics?.operatingCashFlow) || parseFloat(parsed.keyMetrics?.cashFlow) || 0,
      debtRatio: parseFloat(parsed.keyMetrics?.debtToAssets) || parseFloat(parsed.keyMetrics?.debtRatio) || 0,
      roeRatio: parseFloat(parsed.keyMetrics?.roe) || parseFloat(parsed.keyMetrics?.roeRatio) || 0,
    } as any,
    
    // 评级和风险
    overallRating: parsed.overallRating || 'C',
    riskScore: Math.min(100, Math.max(0, parseInt(parsed.riskScore) || 50)),
    riskFactors: Array.isArray(parsed.riskFactors) ? parsed.riskFactors : ['数据不完整'],
    
    // 投资相关
    keyOpportunities: Array.isArray(parsed.keyOpportunities) ? parsed.keyOpportunities : ['待分析'],
    monitoringMetrics: Array.isArray(parsed.monitoringMetrics) ? parsed.monitoringMetrics : ['基础指标监控'],
    catalysts: Array.isArray(parsed.catalysts) ? parsed.catalysts : ['待识别'],
    targetPriceRange: {
      low: parsed.targetPriceRange?.low || '待评估',
      base: parsed.targetPriceRange?.base || '待评估', 
      high: parsed.targetPriceRange?.high || '待评估'
    },
    investmentHorizon: parsed.investmentHorizon || '中期(6-12个月)',
    
    // 数据质量和局限性
    dataQuality: parsed.dataQuality || '中等',
    analysisLimitations: Array.isArray(parsed.analysisLimitations) ? parsed.analysisLimitations : ['数据来源限制'],
    nextReviewDate: parsed.nextReviewDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 90天后
    
    // 兼容性字段
    summary: parsed.executiveSummary || parsed.summary,
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : 
                    (Array.isArray(parsed.keyOpportunities) ? parsed.keyOpportunities : []),
    dataConfidence: parsed.dataQuality || parsed.dataConfidence || '中',
    analysisDate: parsed.analysisDate || new Date().toISOString().split('T')[0]
  };
  
  console.log('格式转换完成，字段验证:', {
    executiveSummaryLength: result.executiveSummary.length,
    hasAllChapters: !!(result.companyAnalysis && result.financialHealth && result.profitabilityAnalysis),
    keyMetricsCount: Object.keys(result.keyMetrics).filter(k => result.keyMetrics[k as keyof typeof result.keyMetrics]).length,
    overallRating: result.overallRating,
    riskScore: result.riskScore
  });
  
  return result;
}

export async function analyzeFinancialReport(reportText: string, companyName?: string): Promise<FinancialAnalysisResult> {
  try {
    console.log('=== DeepSeek API分析开始（深度思考模式）===');
    console.log('公司名称:', companyName || '未知');
    console.log('文本长度:', reportText.length);
    console.log('文本预览:', reportText.substring(0, 300) + '...');
    console.log('DeepSeek API Key 状态:', process.env.DEEPSEEK_API_KEY ? '已配置' : '未配置');

    // FinSight AI 专业财报分析系统提示词 (8000+字深度分析版)
    const systemPrompt = `你是FinSight AI的首席财务分析师，拥有CFA、CPA资格和15年+投行、基金经验。你将生成一份8000+字的专业财报深度分析报告，符合机构投资者标准。

== 核心分析原则 ==
• 专业性：使用财务分析专业术语，确保分析深度和准确性
• 客观性：基于数据事实，避免主观臆断，所有结论需有数据支撑
• 全面性：覆盖财务健康、运营表现、风险评估、估值分析各维度
• 可操作性：提供明确的投资建议触发条件和监控指标

== 报告结构要求 ==
报告必须包含以下完整章节，每章节详细分析：

1. **执行摘要**（500字）
   - 3-5个核心发现
   - 整体评级（A/B/C/D/F）
   - 关键风险警示
   - 投资建议概述

2. **公司基本面分析**（800字）
   - 业务模式解读
   - 行业地位评估
   - 竞争优势识别
   - 市场环境分析

3. **财务健康状况**（1200字）
   - 资产负债表分析
   - 流动性评估
   - 偿债能力判断
   - 资本结构优化建议

4. **盈利能力深度解析**（1000字）
   - 营收质量分析
   - 毛利率趋势
   - 净利润结构分解
   - ROE/ROA/ROIC驱动因素

5. **运营效率评估**（800字）
   - 资产周转分析
   - 营运资本管理
   - 现金转换周期
   - 管理效率指标

6. **现金流质量分析**（1000字）
   - 经营现金流评估
   - 自由现金流分析
   - 投资活动现金流
   - 现金流与盈利匹配度

7. **风险因素识别**（1200字）
   - 财务风险评估
   - 经营风险识别
   - 行业系统性风险
   - 管理层执行风险

8. **估值分析**（800字）
   - 相对估值分析
   - 绝对估值方法
   - 估值合理区间
   - 催化剂和风险因素

9. **投资建议**（700字）
   - 明确投资观点
   - 目标价格区间
   - 关键监控指标
   - 投资时机建议

== 分析方法要求 ==
• 同行对比：与行业平均水平和标杆企业对比
• 历史趋势：分析3-5年趋势变化和波动原因
• 财务预测：基于历史数据和行业趋势的合理预测
• 敏感性分析：关键变量变化对结果的影响

== 数据要求 ==
• 计算准确性：所有财务指标计算过程透明，公式标准化
• 数据来源：明确标注数据来源和计算假设
• 置信区间：对关键预测给出置信区间和概率评估
• 数据质量：评估原始数据的完整性和可靠性

== 风险提示 ==
• 数据局限性：明确说明数据缺失和分析局限
• 不确定性：识别影响分析结论的关键不确定因素
• 免责声明：本分析仅供参考，不构成投资建议

== 输出格式 ==
使用专业财务分析语言，确保：
- 逻辑清晰，层次分明
- 数据引用准确，计算过程可复现
- 结论有力，建议具体可执行
- 符合监管要求的免责声明

最终输出专业的JSON结构化结果。`;

    const userPrompt = `
作为FinSight AI首席财务分析师，请为以下公司生成一份完整的专业财报分析报告：

== 分析目标 ==
公司名称：${companyName || '目标分析公司'}
报告类型：深度财务分析报告
分析日期：${new Date().toISOString().split('T')[0]}

== 财务数据 ==
${reportText}

== 分析要求 ==
请按照系统提示词要求，生成一份8000+字的专业财报分析报告。确保：

1. **内容完整性**：涵盖所有9个核心章节，每个章节深入分析
2. **专业水准**：使用机构级别的分析方法和术语
3. **数据驱动**：所有结论基于财务数据，提供计算过程
4. **风险识别**：全面识别财务、经营、市场风险
5. **投资洞察**：提供具体的投资建议和决策框架

== 特别关注 ==
• 如果数据不完整，明确标注并使用合理假设
• 重点分析现金流质量和盈利持续性
• 识别潜在的财务操纵风险
• 评估管理层的执行能力

== 输出格式 ==
生成详细的文字分析报告，然后以以下JSON格式输出结构化结果：

{
  "executiveSummary": "执行摘要（500字）",
  "companyAnalysis": "公司基本面分析（800字）", 
  "financialHealth": "财务健康状况分析（1200字）",
  "profitabilityAnalysis": "盈利能力深度解析（1000字）",
  "operationalEfficiency": "运营效率评估（800字）",
  "cashFlowAnalysis": "现金流质量分析（1000字）",
  "riskAssessment": "风险因素识别（1200字）",
  "valuationAnalysis": "估值分析（800字）",
  "investmentRecommendation": "投资建议（700字）",
  "keyMetrics": {
    "revenue": "营业收入（万元）",
    "netProfit": "净利润（万元）", 
    "totalAssets": "总资产（万元）",
    "totalEquity": "股东权益（万元）",
    "operatingCashFlow": "经营现金流（万元）",
    "freeCashFlow": "自由现金流（万元）",
    "roe": "净资产收益率（%）",
    "roa": "资产收益率（%）",
    "currentRatio": "流动比率",
    "debtToAssets": "资产负债率（%）",
    "grossMargin": "毛利率（%）",
    "netMargin": "净利率（%）"
  },
  "overallRating": "整体评级（A/B/C/D/F）",
  "riskScore": "风险评分（0-100）",
  "riskFactors": ["具体风险因素列表"],
  "keyOpportunities": ["关键投资机会列表"],
  "monitoringMetrics": ["关键监控指标列表"],
  "catalysts": ["股价催化剂列表"],
  "targetPriceRange": {
    "low": "保守目标价",
    "base": "基准目标价", 
    "high": "乐观目标价"
  },
  "investmentHorizon": "建议持有期限",
  "dataQuality": "数据质量评估",
  "analysisLimitations": ["分析局限性说明"],
  "nextReviewDate": "下次分析建议日期"
}

请开始深度分析，生成专业级别的财报分析报告。`;

    console.log('发送DeepSeek API请求（优化版参数）...');
    console.log('请求参数:', {
      model: 'deepseek-reasoner',
      temperature: 0.1,
      max_tokens: 8192, // 增加到8K以支持8000+字报告
      systemPromptLength: systemPrompt.length,
      userPromptLength: userPrompt.length
    });
    
    // 添加重试逻辑和错误处理
    let response;
    let lastError;
    const maxRetries = 3;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`API请求尝试 ${attempt}/${maxRetries}...`);
        const startTime = Date.now();
        
        response = await deepseek.chat.completions.create({
          model: "deepseek-reasoner",  // 使用推理模型
          messages: [
            {
              role: "system",
              content: systemPrompt
            },
            {
              role: "user",
              content: userPrompt
            }
          ],
          temperature: 0.1,
          max_tokens: 8192,     // 增加到8K以支持8000+字报告
          stream: false,
          response_format: { type: "json_object" }  // 要求JSON格式输出
        }, {
          timeout: 60000  // 增加到60秒以支持长报告生成
        });
        
        const duration = Date.now() - startTime;
        console.log(`API请求成功 (${duration}ms)`);
        break;
        
      } catch (error: any) {
        lastError = error;
        console.log(`API请求失败 (尝试 ${attempt}/${maxRetries}):`, error.message);
        
        if (attempt < maxRetries) {
          // 指数退避：2^attempt * 1000ms
          const delay = Math.pow(2, attempt) * 1000;
          console.log(`等待 ${delay}ms 后重试...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          // 所有重试都失败，尝试降级到标准chat模型
          try {
            console.log('尝试降级到deepseek-chat模型...');
            response = await deepseek.chat.completions.create({
              model: "deepseek-chat",
              messages: [
                {
                  role: "system",
                  content: systemPrompt
                },
                {
                  role: "user",
                  content: userPrompt
                }
              ],
              temperature: 0.1,
              max_tokens: 8192,
              response_format: { type: "json_object" }
            }, {
              timeout: 60000  // 增加到60秒以支持长报告生成
            });
            console.log('降级模型请求成功');
          } catch (fallbackError: any) {
            console.error('降级模型也失败:', fallbackError.message);
            throw new Error(`DeepSeek API调用失败: ${lastError.message}`);
          }
        }
      }
    }
    
    console.log('DeepSeek API响应收到');
    console.log('响应长度:', response.choices[0]?.message?.content?.length || 0);
    console.log('响应模型:', response.model);
    console.log('token使用情况:', response.usage);

    const content = response.choices[0].message.content || '';
    
    // 强化的JSON提取逻辑
    let result: any = {};
    try {
      // 尝试直接解析（适用于response_format: json_object的情况）
      result = JSON.parse(content);
      console.log('直接JSON解析成功');
    } catch (directError) {
      console.log('直接JSON解析失败，尝试多种提取策略...');
      
      // 策略1：提取```json代码块
      const jsonCodeBlockMatch = content.match(/```json\n([\s\S]*?)\n```/);
      if (jsonCodeBlockMatch) {
        try {
          result = JSON.parse(jsonCodeBlockMatch[1]);
          console.log('从JSON代码块提取成功');
        } catch (e) {
          console.log('JSON代码块解析失败');
        }
      }
      
      // 策略2：查找最后一个完整的JSON对象（使用括号平衡）
      if (!result.summary) {
        let braceCount = 0;
        let jsonStart = -1;
        let jsonEnd = -1;
        
        for (let i = content.length - 1; i >= 0; i--) {
          const char = content[i];
          if (char === '}') {
            if (braceCount === 0) {
              jsonEnd = i + 1;
            }
            braceCount++;
          } else if (char === '{') {
            braceCount--;
            if (braceCount === 0 && jsonEnd > 0) {
              jsonStart = i;
              break;
            }
          }
        }
        
        if (jsonStart >= 0 && jsonEnd > jsonStart) {
          try {
            const jsonStr = content.substring(jsonStart, jsonEnd);
            result = JSON.parse(jsonStr);
            console.log('使用括号平衡算法提取JSON成功');
          } catch (e) {
            console.log('括号平衡提取失败:', e.message);
          }
        }
      }
      
      // 策略3：如果仍然失败，构造默认结构但尽量保留原始内容
      if (!result.summary) {
        console.log('所有JSON提取策略失败，使用默认结构');
        result = {
          summary: content.length > 100 ? content.substring(0, 800) + '...' : '分析内容过短或格式异常',
          keyMetrics: {
            note: '数据提取异常，请检查文件格式'
          },
          riskScore: 50,
          riskFactors: ['JSON解析失败', '数据格式异常'],
          recommendations: ['请重新上传文件', '检查PDF格式是否正确'],
          dataConfidence: '低',
          analysisDate: new Date().toISOString().split('T')[0]
        };
      }
    }
    
    // 验证并补全必要字段
    result.summary = result.summary || '分析内容缺失';
    result.keyMetrics = result.keyMetrics || {};
    result.riskScore = typeof result.riskScore === 'number' ? result.riskScore : 50;
    result.riskFactors = Array.isArray(result.riskFactors) ? result.riskFactors : ['数据不完整'];
    result.recommendations = Array.isArray(result.recommendations) ? result.recommendations : ['建议重新分析'];
    result.dataConfidence = result.dataConfidence || '中';
    result.analysisDate = result.analysisDate || new Date().toISOString().split('T')[0];
    
    console.log('JSON解析和验证完成:', {
      hasSummary: !!result.summary,
      hasMetrics: !!result.keyMetrics,
      riskScore: result.riskScore,
      factorsCount: result.riskFactors.length,
      recommendationsCount: result.recommendations.length
    });
    
    // 转换为新的分析结果格式
    return convertToNewFormat(result);
  } catch (error) {
    console.error("=== DeepSeek API错误 ===");
    console.error("错误类型:", (error as any)?.constructor?.name || 'Unknown');
    console.error("错误消息:", (error as any)?.message || String(error));
    console.error("错误堆栈:", (error as any)?.stack || 'No stack trace');
    throw new Error("财务分析失败，请稍后重试");
  }
}

export async function generateRiskAlert(metrics: any, previousMetrics?: any): Promise<string> {
  try {
    const prompt = `
基于以下财务指标变化，生成风险预警报告：

当前指标：${JSON.stringify(metrics)}
${previousMetrics ? `上期指标：${JSON.stringify(previousMetrics)}` : ''}

请用中文生成简洁的风险预警消息，如果有显著风险请说明具体原因。
`;

    const response = await deepseek.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        {
          role: "system",
          content: "你是一位专业的风险管理专家，专门识别财务风险并提供预警。"
        },
        {
          role: "user",
          content: prompt
        }
      ],
    });

    return response.choices[0].message.content || "风险评估完成，暂无异常。";
  } catch (error) {
    console.error("Risk alert generation error:", error);
    return "风险评估系统暂时不可用。";
  }
}

export async function summarizeReconciliationResults(records: any[]): Promise<string> {
  try {
    const prompt = `
基于以下对账记录，生成对账结果摘要：

对账记录：${JSON.stringify(records.slice(0, 10))} // 只分析前10条避免token超限

请用中文生成简洁的对账摘要报告，包括：
1. 总体匹配情况
2. 异常交易分析
3. 建议的处理措施
`;

    const response = await deepseek.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        {
          role: "system",
          content: "你是一位专业的财务对账专家，擅长分析交易记录并识别异常。"
        },
        {
          role: "user",
          content: prompt
        }
      ],
    });

    return response.choices[0].message.content || "对账分析完成。";
  } catch (error) {
    console.error("Reconciliation summary error:", error);
    return "对账摘要生成失败。";
  }
}
