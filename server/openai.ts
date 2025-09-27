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
}

export async function analyzeFinancialReport(reportText: string, companyName?: string): Promise<FinancialAnalysisResult> {
  try {
    console.log('=== DeepSeek API分析开始 ===');
    console.log('公司名称:', companyName || '未知');
    console.log('文本长度:', reportText.length);
    console.log('文本预览:', reportText.substring(0, 300) + '...');
    const prompt = `
请分析以下财务报告内容，并提供详细的分析结果。公司名称：${companyName || '未知'}

财务报告内容：
${reportText}

请以JSON格式返回分析结果，包含以下字段：
{
  "summary": "简洁的中文摘要，200字以内",
  "keyMetrics": {
    "revenue": "营业收入（数字，单位万元）",
    "netProfit": "净利润（数字，单位万元）",
    "cashFlow": "现金流（数字，单位万元）",
    "debtRatio": "资产负债率（百分比数字）",
    "roeRatio": "净资产收益率（百分比数字）",
    "currentRatio": "流动比率（数字）"
  },
  "riskScore": "风险评分，0-100之间的数字，100表示最高风险",
  "riskFactors": ["风险因素列表"],
  "recommendations": ["投资建议列表"]
}
`;

    console.log('发送DeepSeek API请求...');
    const response = await deepseek.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        {
          role: "system",
          content: "你是一位专业的财务分析师，擅长分析中国企业的财务报告。请用中文回复，提供准确的财务分析。"
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
    });
    
    console.log('DeepSeek API响应收到');
    console.log('响应长度:', response.choices[0]?.message?.content?.length || 0);

    const result = JSON.parse(response.choices[0].message.content || '{}');
    console.log('JSON解析成功:', result);
    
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
