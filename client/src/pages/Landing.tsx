import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";

export default function Landing() {
  const [, setLocation] = useLocation();

  const handleLogin = () => {
    setLocation("/login");
  };

  const handleGetStarted = () => {
    setLocation("/subscribe");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navigation Header */}
      <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <i className="fas fa-chart-line text-primary-foreground text-sm"></i>
              </div>
              <span className="text-xl font-bold text-foreground">FinSight AI</span>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                onClick={handleLogin}
                data-testid="button-login"
              >
                登录
              </Button>
              <Button 
                onClick={handleGetStarted}
                data-testid="button-get-started"
              >
                开始使用
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-6 sm:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-5xl sm:text-6xl font-bold mb-6 bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
            专业PDF财报分析平台<br />FinSight AI
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            上传PDF财报，获得8000+字专业分析报告。AI驱动的深度财务分析，20+核心指标计算，机构级投资建议。
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button 
              size="lg" 
              onClick={handleGetStarted}
              data-testid="button-start-free"
            >
              免费开始使用
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              data-testid="button-demo"
            >
              观看演示
            </Button>
          </div>
          
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2" data-testid="text-time-savings">90%</div>
              <div className="text-muted-foreground">节省信息处理时间</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2" data-testid="text-cost-reduction">50%</div>
              <div className="text-muted-foreground">降低财务人工成本</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2" data-testid="text-analysis-time">3分钟</div>
              <div className="text-muted-foreground">智能财报摘要</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 sm:px-8 bg-card/30">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16">核心功能</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Investor Features */}
            <Card className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-chart-1 rounded-lg flex items-center justify-center mr-4">
                  <i className="fas fa-chart-bar text-white text-xl"></i>
                </div>
                <h3 className="text-2xl font-bold">投资者工具</h3>
              </div>
              <ul className="space-y-4">
                <li className="flex items-start">
                  <i className="fas fa-check text-chart-2 mt-1 mr-3"></i>
                  <span>财报智能摘要与关键指标提取</span>
                </li>
                <li className="flex items-start">
                  <i className="fas fa-check text-chart-2 mt-1 mr-3"></i>
                  <span>舆情风险预警与实时监控</span>
                </li>
                <li className="flex items-start">
                  <i className="fas fa-check text-chart-2 mt-1 mr-3"></i>
                  <span>投研日报与定制化报告</span>
                </li>
                <li className="flex items-start">
                  <i className="fas fa-check text-chart-2 mt-1 mr-3"></i>
                  <span>风险评分与可视化图表</span>
                </li>
              </ul>
            </Card>

            {/* Enterprise Features */}
            <Card className="p-8">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-chart-3 rounded-lg flex items-center justify-center mr-4">
                  <i className="fas fa-building text-white text-xl"></i>
                </div>
                <h3 className="text-2xl font-bold">企业财务</h3>
              </div>
              <ul className="space-y-4">
                <li className="flex items-start">
                  <i className="fas fa-check text-chart-2 mt-1 mr-3"></i>
                  <span>自动对账与支付流水导入</span>
                </li>
                <li className="flex items-start">
                  <i className="fas fa-check text-chart-2 mt-1 mr-3"></i>
                  <span>一键生成财务报表</span>
                </li>
                <li className="flex items-start">
                  <i className="fas fa-check text-chart-2 mt-1 mr-3"></i>
                  <span>基础风控引擎与异常识别</span>
                </li>
                <li className="flex items-start">
                  <i className="fas fa-check text-chart-2 mt-1 mr-3"></i>
                  <span>应收账款逾期预警</span>
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-6 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16">选择适合的方案</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Basic Plan */}
            <Card className="p-8 hover:border-primary/50 transition-colors">
              <h3 className="text-xl font-bold mb-4">基础版</h3>
              <div className="text-3xl font-bold text-primary mb-6">
                ¥199<span className="text-base text-muted-foreground">/月</span>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>基础财报摘要
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>月度风险报告
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>邮件推送
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>5个关注股票
                </li>
              </ul>
              <Button 
                variant="secondary" 
                className="w-full"
                data-testid="button-basic-plan"
              >
                选择方案
              </Button>
            </Card>

            {/* Professional Plan */}
            <Card className="p-8 border-2 border-primary relative">
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm">
                推荐
              </div>
              <h3 className="text-xl font-bold mb-4">专业版</h3>
              <div className="text-3xl font-bold text-primary mb-6">
                ¥999<span className="text-base text-muted-foreground">/月</span>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>AI智能分析
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>实时风险预警
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>自定义报告
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>无限关注股票
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>API接口
                </li>
              </ul>
              <Button 
                className="w-full"
                onClick={handleGetStarted}
                data-testid="button-professional-plan"
              >
                选择方案
              </Button>
            </Card>

            {/* Enterprise Plan */}
            <Card className="p-8 hover:border-primary/50 transition-colors">
              <h3 className="text-xl font-bold mb-4">企业版</h3>
              <div className="text-3xl font-bold text-primary mb-6">
                ¥2999<span className="text-base text-muted-foreground">/月</span>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>财务自动化
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>风控引擎
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>定制集成
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>专属客服
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-chart-2 mr-2"></i>白标解决方案
                </li>
              </ul>
              <Button 
                variant="secondary" 
                className="w-full"
                data-testid="button-enterprise-plan"
              >
                联系销售
              </Button>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-6 sm:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-3 mb-6">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-chart-line text-primary-foreground text-sm"></i>
            </div>
            <span className="text-xl font-bold">FinAI</span>
          </div>
          <p className="text-muted-foreground">© 2024 FinAI. 智能金融分析与企业财务自动化平台</p>
        </div>
      </footer>
    </div>
  );
}
