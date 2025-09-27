import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, EyeOff } from "lucide-react";
import { Link } from "wouter";
import { userLoginSchema, type UserLoginInput } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function Login() {
  const [, setLocation] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<UserLoginInput>({
    resolver: zodResolver(userLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: UserLoginInput) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(data),
      });
      
      const result = await response.json();
      if (!response.ok) {
        throw { message: result.message, field: result.field };
      }
      return result;
    },
    onSuccess: (data) => {
      toast({
        title: "登录成功",
        description: "欢迎回到 FinAI！",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setLocation("/");
    },
    onError: (error: any) => {
      const message = error.message || "登录失败，请稍后重试";
      toast({
        title: "登录失败",
        description: message,
        variant: "destructive",
      });
      
      // Handle field-specific errors
      if (error.field) {
        form.setError(error.field, {
          type: "manual",
          message: message,
        });
      }
    },
  });

  const onSubmit = (data: UserLoginInput) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            登录 FinAI
          </CardTitle>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            访问您的智能财务分析平台
          </p>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>邮箱地址</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="请输入您的邮箱"
                        type="email"
                        data-testid="input-email"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>密码</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          placeholder="请输入密码"
                          type={showPassword ? "text" : "password"}
                          data-testid="input-password"
                          {...field}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                          data-testid="button-toggle-password"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full" 
                disabled={loginMutation.isPending}
                data-testid="button-login"
              >
                {loginMutation.isPending ? "登录中..." : "登录"}
              </Button>

              <div className="text-center space-y-2">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  还没有账户？{" "}
                  <Link 
                    href="/register"
                    className="text-blue-600 hover:text-blue-500 font-medium"
                    data-testid="link-register"
                  >
                    立即注册
                  </Link>
                </p>
                {/* Future: Password reset link */}
                {/* <p className="text-sm">
                  <Link 
                    href="/forgot-password"
                    className="text-blue-600 hover:text-blue-500"
                    data-testid="link-forgot-password"
                  >
                    忘记密码？
                  </Link>
                </p> */}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}