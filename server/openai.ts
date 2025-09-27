import OpenAI from "openai";

// Using DeepSeek API which is OpenAI-compatible
const deepseek = new OpenAI({ 
  apiKey: process.env.DEEPSEEK_API_KEY || "demo-key-for-testing",
  baseURL: "https://api.deepseek.com/v1"
});

export interface FinancialAnalysisResult {
  summary: string;
  keyMetrics: {
    revenue?: number;
    netProfit?: number;
    cashFlow?: number;
    debtRatio?: number;
    roeRatio?: number;
    currentRatio?: number;
  };
  riskScore: number;
  riskFactors: string[];
  recommendations: string[];
  dataConfidence?: string;
  analysisDate?: string;
}

export async function analyzeFinancialReport(reportText: string, companyName?: string): Promise<FinancialAnalysisResult> {
  try {
    console.log('=== DeepSeek API分析开始（深度思考模式）===');
    console.log('公司名称:', companyName || '未知');
    console.log('文本长度:', reportText.length);
    console.log('文本预览:', reportText.substring(0, 300) + '...');
    console.log('DeepSeek API Key 状态:', process.env.DEEPSEEK_API_KEY ? '已配置' : '未配置');

    // 简化但专业的财报分析系统提示词 (优化版)
    const systemPrompt = `你是FinAI财报分析专家，具备资深财务分析师、数据科学家和合规顾问的专业能力。请基于提供的财务数据进行专业、客观的分析。

核心分析要求：
1. 风格：中文（简体），专业、客观、中性
2. 内容：重点分析关键财务指标、风险因素和投资洞察
3. 置信度：为关键结论标注置信度（高/中/低）并说明理由
4. 计算：关键指标需要给出计算公式和数值
5. 合规：不提供具体买卖建议，仅提供分析性观点

必要分析模块：
- 执行摘要：3-5条核心结论
- 财务指标分析：营收、盈利能力、偿债能力、运营效率
- 风险评估：识别主要风险因素
- 投资洞察：基于财务数据的专业判断

最后必须以JSON格式输出结构化结果，包含：
- summary: 详细分析摘要
- keyMetrics: 核心财务指标
- riskScore: 风险评分(0-100)
- riskFactors: 风险因素数组
- recommendations: 建议数组
- dataConfidence: 数据置信度
- analysisDate: 分析日期

请确保输出的JSON格式正确且完整。`;

    const userPrompt = `
请分析以下财务报告内容，并提供专业的财务分析。公司名称：${companyName || '未知'}

财务报告内容：
${reportText}

请基于系统要求输出详细的财务分析报告，并最终以JSON格式返回核心指标和分析结果：
{
  "summary": "详细的中文财务分析摘要，包含执行摘要和关键发现",
  "keyMetrics": {
    "revenue": "营业收入（数字，单位万元）",
    "netProfit": "净利润（数字，单位万元）",
    "cashFlow": "现金流（数字，单位万元）",
    "debtRatio": "资产负债率（百分比数字）",
    "roeRatio": "净资产收益率（百分比数字）",
    "currentRatio": "流动比率（数字）"
  },
  "riskScore": "风险评分，0-100之间的数字，100表示最高风险",
  "riskFactors": ["详细的风险因素列表"],
  "recommendations": ["场景化建议或决策触发条件列表"],
  "dataConfidence": "数据置信度评估（高/中/低）",
  "analysisDate": "分析时点（YYYY-MM-DD格式）"
}

请进行深度思考分析，充分利用你的推理能力。`;

    console.log('发送DeepSeek API请求（优化版参数）...');
    console.log('请求参数:', {
      model: 'deepseek-reasoner',
      temperature: 0.2,
      max_tokens: 2048, // 优化后的安全token限制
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
          temperature: 0.2,
          max_tokens: 2048,     // 优化的安全token限制
          stream: false,
          response_format: { type: "json_object" }  // 要求JSON格式输出
        }, {
          timeout: 30000  // 30秒超时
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
              temperature: 0.2,
              max_tokens: 2048,
              response_format: { type: "json_object" }
            }, {
              timeout: 30000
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
    
    return {
      summary: result.summary || "无法生成摘要",
      keyMetrics: {
        revenue: parseFloat(result.keyMetrics?.revenue) || 0,
        netProfit: parseFloat(result.keyMetrics?.netProfit) || 0,
        cashFlow: parseFloat(result.keyMetrics?.cashFlow) || 0,
        debtRatio: parseFloat(result.keyMetrics?.debtRatio) || 0,
        roeRatio: parseFloat(result.keyMetrics?.roeRatio) || 0,
        currentRatio: parseFloat(result.keyMetrics?.currentRatio) || 0,
      },
      riskScore: Math.min(100, Math.max(0, parseInt(result.riskScore) || 50)),
      riskFactors: Array.isArray(result.riskFactors) ? result.riskFactors : [],
      recommendations: Array.isArray(result.recommendations) ? result.recommendations : [],
      dataConfidence: result.dataConfidence || "中",
      analysisDate: result.analysisDate || new Date().toISOString().split('T')[0]
    };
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
