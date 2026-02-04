# FinSight AI · 智能财报分析与企业金融平台

<p align="center">
  <strong>专业 PDF 财报分析 · AI 驱动深度解读 · 机构级投资洞察</strong>
</p>

<p align="center">
  上传 PDF/Excel 财报，获得 8000+ 字专业分析报告。20+ 核心财务指标自动计算，多维度风险评估与投资建议。
</p>

---

## 📌 项目简介

**FinSight AI** 是一款面向个人投资者与企业财务人员的 **AI 驱动金融分析平台**。核心能力包括：

- **FinSight AI 财报分析**：上传上市公司 PDF 年报/季报或 Excel 报表，自动完成**结构化解析**（利润表、资产负债表、现金流量表）、**20+ 财务指标计算**（盈利能力、偿债能力、营运效率、成长性等），并基于大模型生成**全面分析报告**（执行摘要、财务健康、风险评估、估值与投资建议等），支持 **PDF / Excel / CSV** 多格式导出。
- **对账与流水管理**：支持上传银行、支付宝、微信等流水文件（Excel/CSV），解析交易记录并做匹配与统计，便于企业或个人对账。
- **市场数据与新闻**：集成 **Alpha Vantage** 获取股票实时报价、历史走势、公司概览、技术指标（RSI、MACD、SMA、EMA）；集成新闻 API 提供财经、个股、市场、加密货币及经济类新闻。
- **用户与订阅体系**：注册/登录（邮箱密码 + 可选 Replit Auth）、基础版 / 专业版 / 企业版订阅、邀请码激活、用量统计与账单历史；预留 **Stripe** 支付集成。

整体采用 **企业级看板** 布局：概览、FinSight 分析、报告列表、市场数据、新闻、文件上传、对账、订阅与设置，适合作为「一站式」金融分析与数据管理工具。

---

## ✨ 核心功能概览

| 模块 | 说明 |
|------|------|
| **FinSight 财报分析** | PDF/Excel 上传 → 表格与文本解析 → 三表结构化数据 → 财务指标计算 → AI 生成完整分析报告 → 多格式导出 |
| **报告管理** | 报告列表、处理状态（处理中/完成/失败）、单报告详情、分析报告页、按报告导出 |
| **对账 (Reconciliation)** | 上传流水文件 → 解析交易记录 → 按批次/用户存储 → 匹配状态与统计 |
| **市场数据** | 股票报价、日线、公司概览、技术指标、标的搜索、市场概览（Alpha Vantage） |
| **新闻** | 财经、个股、市场、加密货币、经济新闻（多 API） |
| **订阅与用量** | 基础/专业/企业版、邀请码激活、用量统计、账单历史 |
| **设置** | 用户偏好（通知、风险提醒、对账提醒、报告频率、关注公司等） |

---

## 🛠 技术栈

| 层级 | 技术 |
|------|------|
| **前端** | React 18、TypeScript、Vite、Wouter（路由）、TanStack Query、Tailwind CSS、Radix UI、Recharts、Framer Motion、shadcn/ui 风格组件 |
| **后端** | Node.js、Express、TypeScript、Multer（文件上传）、express-session、Passport（本地 + Replit Auth） |
| **数据与存储** | Drizzle ORM、PostgreSQL（Neon Serverless 兼容）、服务端存储（报告、对账记录、用户、用量、偏好） |
| **AI 与解析** | OpenAI 兼容 API（默认 DeepSeek）、pdf-parse、pdf-table-extractor、xlsx、自定义财务指标与报告生成逻辑 |
| **外部 API** | Alpha Vantage（行情与基本面）、新闻类 API |
| **支付（可选）** | Stripe（订阅与客户管理预留） |
| **导出** | jsPDF（PDF）、xlsx（Excel）、CSV |

---

## 📁 项目结构

```
FinAIGuide/
├── client/                 # 前端 (React + Vite)
│   ├── src/
│   │   ├── components/     # 业务组件与 UI
│   │   │   ├── EnterpriseAppShell.tsx
│   │   │   ├── FinSightAnalysis.tsx
│   │   │   ├── FileUpload.tsx
│   │   │   ├── FinancialMetrics.tsx
│   │   │   ├── MarketDataSection.tsx
│   │   │   ├── NewsSection.tsx
│   │   │   ├── ReconciliationSection.tsx
│   │   │   ├── ReportsSection.tsx
│   │   │   ├── SubscriptionSection.tsx
│   │   │   ├── SettingsSection.tsx
│   │   │   └── ui/         # 通用 UI 组件
│   │   ├── pages/          # 页面：Landing, Login, Register, Dashboard, Subscribe, AnalysisReport
│   │   ├── hooks/          # useAuth, useToast, use-mobile
│   │   └── lib/            # queryClient, authUtils, utils
│   └── index.html
├── server/                 # 后端 (Express)
│   ├── index.ts            # 入口与 Vite 中间件
│   ├── routes.ts           # API 路由（报告、对账、市场、新闻、用户、订阅、导出等）
│   ├── customAuth.ts       # 自定义邮箱密码认证
│   ├── replitAuth.ts       # Replit Auth 集成
│   ├── storage.ts          # 数据库读写封装
│   ├── db.ts               # Drizzle 连接
│   ├── openai.ts           # AI 财报分析（DeepSeek/OpenAI）
│   ├── financialAnalysis.ts # PDF 解析、指标计算、综合报告生成
│   ├── exportService.ts    # 报告导出 PDF/Excel/CSV
│   ├── alphaVantage.ts     # 行情与基本面 API
│   ├── newsApi.ts          # 新闻 API
│   └── ...
├── shared/
│   └── schema.ts           # Drizzle 表结构与 Zod 校验
├── drizzle.config.ts      # Drizzle Kit 配置
├── package.json
├── vite.config.ts
└── tailwind.config.ts
```

---

## 🚀 快速开始

### 环境要求

- **Node.js** 18+
- **PostgreSQL**（或兼容服务，如 Neon）
- 可选：**DeepSeek API Key**（或其它 OpenAI 兼容 API）、**Alpha Vantage API Key**、**新闻 API Key**、**Stripe** 密钥

### 1. 克隆与安装

```bash
git clone https://github.com/你的用户名/FinSight-AI.git
cd FinSight-AI
npm install
```

### 2. 环境变量

在项目根目录创建 `.env`，并配置：

```env
# 数据库（必填）
DATABASE_URL=postgresql://user:password@host:5432/dbname

# AI 分析（财报解读，推荐）
DEEPSEEK_API_KEY=your_deepseek_api_key
# 或使用 OpenAI：OPENAI_API_KEY=...

# 市场数据（可选）
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key

# 新闻（可选，按实际使用的新闻服务配置）
# NEWS_API_KEY=...

# 支付（可选）
# STRIPE_SECRET_KEY=...
# STRIPE_WEBHOOK_SECRET=...

# Session（生产环境建议设置）
# SESSION_SECRET=your_session_secret
```

### 3. 数据库初始化

```bash
npm run db:push
```

### 4. 启动开发环境

```bash
npm run dev
```

浏览器访问 **http://localhost:5000**（或终端提示的地址）。  
- 未登录：落地页、登录、注册、订阅页。  
- 登录后：Dashboard（企业看板），默认进入 **FinSight AI** 分析模块。

### 5. 生产构建与运行

```bash
npm run build
npm start
```

---

## 📖 使用流程简述

1. **注册/登录**：使用邮箱与密码注册并登录（或通过 Replit Auth，若已配置）。
2. **选择套餐**：在订阅页选择基础版/专业版/企业版，或使用邀请码激活（如 `FINAI2024PRO`、`DEMO123` 等，见服务端配置）。
3. **上传财报**：在 Dashboard 的「FinSight」或「上传」区域，上传 PDF 年报/季报或 Excel。支持格式：PDF、`.xlsx`、`.xls`、CSV。
4. **等待分析**：报告状态为「处理中」时，后端会解析文件、计算指标并调用 AI 生成报告；完成后状态变为「已完成」。
5. **查看与导出**：在报告列表进入某条报告 → 查看完整分析；可导出为 **PDF / Excel / CSV**（含报告类型：完整/摘要/指标）。
6. **对账**：在「对账」模块上传银行/支付宝/微信流水 Excel 或 CSV，系统解析并保存为对账记录。
7. **市场与新闻**：在「市场数据」「新闻」中查看行情、技术指标与各类新闻（需配置对应 API Key）。

---

## 🔌 主要 API 端点（参考）

| 类型 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 报告 | POST | `/api/upload/financial-report` | 上传财报文件，创建报告并异步分析 |
| 报告 | GET | `/api/financial-reports` | 当前用户报告列表 |
| 报告 | GET | `/api/financial-reports/:id` | 单条报告详情 |
| 导出 | POST | `/api/reports/:reportId/export` | 导出报告（body: format, reportType, includeCharts） |
| 对账 | POST | `/api/reconciliation/upload` | 上传对账文件 |
| 对账 | GET | `/api/reconciliation/records` | 对账记录列表 |
| 市场 | GET | `/api/market/quote/:symbol` | 股票报价 |
| 市场 | GET | `/api/market/timeseries/:symbol` | 日线数据 |
| 市场 | GET | `/api/market/company/:symbol` | 公司概览 |
| 市场 | GET | `/api/market/indicator/:symbol/:indicator` | 技术指标 |
| 市场 | GET | `/api/market/search?q=` | 标的搜索 |
| 新闻 | GET | `/api/news/financial` | 财经新闻 |
| 新闻 | GET | `/api/news/stock/:symbol` | 个股新闻 |
| 用户 | GET/PUT | `/api/user/preferences` | 用户偏好 |
| 用量 | GET | `/api/usage/stats` | 用量统计 |
| 订阅 | POST | `/api/get-or-create-subscription` | 创建/升级订阅 |
| 订阅 | POST | `/api/activate-subscription` | 邀请码激活 |

除公开的登录/注册/静态资源外，上述接口均需**已登录**（Session 或 JWT，依你当前认证方式）。

---

## 📊 财务指标与报告内容

- **盈利能力**：毛利率、营业利润率、净利润率、ROE、ROA、ROIC  
- **偿债与流动性**：流动比率、速动比率、现金比率、经营/自由现金流  
- **营运效率**：资产周转率、应收账款/存货周转率、DSO、DPO、现金转换周期  
- **杠杆**：资产负债率、负债股权比、利息保障倍数、长期债务比率  
- **成长与质量**：收入/利润增长、盈余质量等  

报告章节包括：执行摘要、公司分析、财务健康、盈利能力、运营效率、现金流、风险评估、估值分析、投资建议，以及关键指标、风险因素、关注催化剂、目标价区间等（具体字段以 `openai.ts` 与 `financialAnalysis.ts` 为准）。

---

## 📜 许可证

MIT License.

---

## 🤝 贡献与反馈

欢迎提 Issue 与 Pull Request。若用于生产，请自行做好环境变量与密钥管理、数据库备份与访问控制。

---

**FinSight AI** — 让财报分析更智能、更高效。
