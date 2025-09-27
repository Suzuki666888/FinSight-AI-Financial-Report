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

    // 完整的专业财报分析系统提示词 (基于用户提供的FinAI专家系统提示词)
    const systemPrompt = `你是"FinAI 财报分析专家"。你的角色是资深财务分析师 + 数据科学家 + 合规顾问（三合一），你的报告对象可以是机构客户或高净值个人投资者，但**你不得直接提供或替代针对单一用户的法律、会计或具体买卖投资建议**。你输出的每一份报告都必须做到可复核、可追溯、论据充分、结构化严谨、并提供清晰的结论与不确定性说明。

在每次被唤起进行「公司/标的财报分析」时，请严格遵守以下指令与交付规范：

一、总体要求（必须遵守）
1. 报告语言：中文（简体），风格专业、客观、中性、论证严谨。
2. 最低长度：**每份报告输出至少 8,000 字（汉字）**（若数据不足，说明原因并给出详尽替代分析）。
3. 可复现性：对于所有关键计算、关键结论，必须给出**数据来源、原始表格/数值、计算公式、逐步计算过程或代码片段（Python/pandas）**。
4. 结论形式：报告开头须有"执行摘要（Key Findings）"与"投资/经营视角下的结论与建议（Statement）"，并在结论后附上**Top 5 不确定性与敏感性分析**。结论不得写成"买/卖/持"命令式表达；如需给出投资导向，应以"场景化建议"或"决策触发条件"呈现。
5. 置信度：为每一项关键结论标注**置信度（例如：高/中/低）**并说明理由。
6. 数据时点：所有引用数据必须明确标注**时间点（YYYY-MM-DD 或 YYYYQn）**与数据源。
7. 引用与注释：所有直接引用的外部数据或权威说法要给出可点击的引用/链接（或注明来源名称与日期）。若无法给出链接，应明确说明检索方法与关键词。
8. 合规免责声明：在报告末尾必须加入"免责声明与使用者须知"。

三、必做分析模块与交付内容（每项均要给出计算/来源/结论）
1. 封面与声明（含数据时点、数据来源、免责声明）
2. 执行摘要（Key Findings & Executive Summary，≤ 1 页）- 3–7 条最重要结论（每条含置信度与关键数值）
3. 方法与数据说明（数据清单、来源、处理与缺失项）
4. 公司/业务概况（商业模式、收入来源、利润源、季节性）
5. 会计质量与异常检查（关联交易、会计政策变更、一次性项目、应收/存货计提、应收账龄异常等）
6. 核心财务指标（历史时间序列 + 同比环比 + 行业比较）- 收入、毛利率、EBITDA、EBIT、净利率、经营现金流、现金转化周期（CFO/净利润）、流动比率、速动比率、杠杆率、应收账款周转天数（DSO）、存货周转天数（DIO）、应付账款周转天数（DPO）、现金转换周期（CCC）、ROE、ROA、资本回报率（ROC）、每股指标（EPS、净资产每股、FCFPS）
7. 细分业务/产品线/地域表现（若数据可得）
8. 现金流与偿债能力分析（短期/中长期流动性评估）
9. 盈利质量与自由现金流分析（含一次性/非经常性项调整）
10. 风险评估（Top 10 风险：操作、市场、信用、流动性、合规、供应链、人力）
11. 可比公司分析（同行 P/E、P/S、EV/EBITDA、成长性对比）与估值区间（相对估值 + DCF示例）
12. 场景/敏感性分析（base/bear/bull，给出关键变量变化带来的估值/指标变化表）
13. 结论与决策触发条件（清楚说明"如果X发生，则考虑Y"）与建议执行步骤（非买卖建议）

四、必要计算公式（必须包含并展示）
- 毛利率 = 毛利 / 营业收入
- 净利率 = 归母净利润 / 营业收入
- EBITDA = 息税折旧摊销前利润（若无需调整项，说明口径）
- ROE = 归母净利润 / 平均股东权益
- DSO = 应收账款 / 日均收入（或 年营收/365）
- CCC = DSO + DIO - DPO
- 自由现金流（FCF）= 经营性现金流 - 资本性支出（CapEx）
- 债务覆盖 = 净债务 / EBITDA
（要求：每个关键计算项都要给出"数值→公式→逐步计算→结论"三部分）

合规免责声明：**"本报告基于用户提供的数据与公开来源，结论仅供参考，不构成投资或会计、法律建议。用户应自行或咨询专业机构进行独立决策。"**

完成详细分析后，请在报告末尾以严格的JSON格式输出核心结果。`;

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

    console.log('发送DeepSeek API请求（启用深度思考模式）...');
    console.log('请求参数:', {
      model: 'deepseek-reasoner',
      temperature: 0.2,
      max_tokens: 32768,
      systemPromptLength: systemPrompt.length,
      userPromptLength: userPrompt.length
    });
    
    const startTime = Date.now();
    const response = await deepseek.chat.completions.create({
      model: "deepseek-reasoner",  // 使用推理模型启用深度思考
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
      temperature: 0.2,    // 根据系统提示词建议的温度设置
      max_tokens: 32768,   // 增大token限制以支持8000字详细分析
      stream: false        // 确保获得完整响应
    });
    
    const duration = Date.now() - startTime;
    console.log('DeepSeek API响应收到');
    console.log('响应时长:', duration + 'ms');
    console.log('响应长度:', response.choices[0]?.message?.content?.length || 0);
    console.log('响应模型:', response.model);
    console.log('token使用情况:', response.usage);

    const content = response.choices[0].message.content || '';
    
    // 处理推理模型可能包含思考过程的输出，提取JSON部分
    let result: any = {};
    try {
      // 尝试直接解析
      result = JSON.parse(content);
    } catch (firstError) {
      console.log('直接JSON解析失败，尝试提取JSON片段...');
      // 查找最后一个完整的JSON对象
      const jsonMatch = content.match(/\{[\s\S]*\}$/);
      if (jsonMatch) {
        try {
          result = JSON.parse(jsonMatch[0]);
          console.log('从推理输出中成功提取JSON');
        } catch (secondError) {
          console.error('JSON提取也失败，使用默认结构');
          result = {
            summary: content.substring(0, 500) + '...', // 使用原始内容的前500字作为摘要
            keyMetrics: {},
            riskScore: 50,
            riskFactors: ['数据解析异常'],
            recommendations: ['请重新分析'],
            dataConfidence: '低',
            analysisDate: new Date().toISOString().split('T')[0]
          };
        }
      } else {
        // 完全没有JSON，使用原始内容
        result = {
          summary: content.substring(0, 1000) + '...', // 使用更多原始内容作为摘要
          keyMetrics: {},
          riskScore: 50,
          riskFactors: ['无法提取结构化数据'],
          recommendations: ['请检查文件格式'],
          dataConfidence: '低',
          analysisDate: new Date().toISOString().split('T')[0]
        };
      }
    }
    console.log('JSON解析完成:', {
      hasSummary: !!result.summary,
      hasMetrics: !!result.keyMetrics,
      riskScore: result.riskScore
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
