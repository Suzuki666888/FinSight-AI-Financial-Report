import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";

if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const SubscribeForm = () => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.origin,
        },
      });

      if (error) {
        toast({
          title: "支付失败",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "订阅成功",
          description: "欢迎加入 FinAI 专业版！",
        });
      }
    } catch (error) {
      toast({
        title: "支付失败",
        description: "支付过程中出现错误，请稍后重试",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      <Button 
        type="submit" 
        className="w-full" 
        disabled={!stripe || isProcessing}
        data-testid="button-subscribe-submit"
      >
        {isProcessing ? "处理中..." : "立即订阅"}
      </Button>
    </form>
  );
};

export default function Subscribe() {
  const { isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [clientSecret, setClientSecret] = useState("");

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "请先登录",
        description: "您需要登录后才能订阅服务",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }

    if (isAuthenticated) {
      // Create subscription as soon as user is authenticated
      apiRequest("POST", "/api/get-or-create-subscription")
        .then((res) => res.json())
        .then((data) => {
          setClientSecret(data.clientSecret);
        })
        .catch((error) => {
          if (isUnauthorizedError(error)) {
            toast({
              title: "未授权",
              description: "您已登出，正在重新登录...",
              variant: "destructive",
            });
            setTimeout(() => {
              window.location.href = "/api/login";
            }, 500);
            return;
          }
          toast({
            title: "创建订阅失败",
            description: "无法创建订阅，请稍后重试",
            variant: "destructive",
          });
        });
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">正在准备支付...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-6 sm:px-8">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-chart-line text-primary-foreground text-sm"></i>
            </div>
            <span className="text-xl font-bold">FinAI</span>
          </div>
          <h1 className="text-2xl font-bold mb-2">订阅 FinAI 专业版</h1>
          <p className="text-muted-foreground">解锁所有 AI 智能分析功能</p>
        </div>

        <Card className="p-6 mb-6">
          <div className="text-center mb-6">
            <div className="text-3xl font-bold text-primary mb-2">
              ¥999<span className="text-base text-muted-foreground">/月</span>
            </div>
            <div className="text-sm text-muted-foreground">专业版 - 推荐方案</div>
          </div>

          <ul className="space-y-3 mb-6">
            <li className="flex items-center">
              <i className="fas fa-check text-chart-2 mr-3"></i>
              <span>AI智能财报分析</span>
            </li>
            <li className="flex items-center">
              <i className="fas fa-check text-chart-2 mr-3"></i>
              <span>实时风险预警</span>
            </li>
            <li className="flex items-center">
              <i className="fas fa-check text-chart-2 mr-3"></i>
              <span>自定义报告生成</span>
            </li>
            <li className="flex items-center">
              <i className="fas fa-check text-chart-2 mr-3"></i>
              <span>无限制文件上传</span>
            </li>
            <li className="flex items-center">
              <i className="fas fa-check text-chart-2 mr-3"></i>
              <span>API 接口访问</span>
            </li>
            <li className="flex items-center">
              <i className="fas fa-check text-chart-2 mr-3"></i>
              <span>邮件报告推送</span>
            </li>
          </ul>

          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <SubscribeForm />
          </Elements>
        </Card>

        <div className="text-center text-sm text-muted-foreground">
          <div className="flex items-center justify-center space-x-2 mb-2">
            <i className="fas fa-lock"></i>
            <span>安全支付由 Stripe 提供保障</span>
          </div>
          <p>我们不会存储您的信用卡信息</p>
        </div>
      </div>
    </div>
  );
}
