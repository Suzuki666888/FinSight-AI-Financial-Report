import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface KPICardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: string;
  trend?: 'up' | 'down' | 'neutral';
  description?: string;
  currency?: boolean;
  percentage?: boolean;
  sparklineData?: number[];
  color?: 'primary' | 'accent' | 'warning' | 'destructive';
  className?: string;
}

const Sparkline = ({ data }: { data: number[] }) => {
  if (!data || data.length < 2) return null;

  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min;

  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 80; // 80px width
    const y = range === 0 ? 12 : 24 - ((value - min) / range) * 24; // 24px height
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="w-20 h-6 flex items-center justify-center">
      <svg width="80" height="24" viewBox="0 0 80 24" className="overflow-visible">
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className="opacity-80"
        />
        {/* Gradient fill */}
        <defs>
          <linearGradient id="sparkline-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.2"/>
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.05"/>
          </linearGradient>
        </defs>
        <polyline
          fill="url(#sparkline-gradient)"
          stroke="none"
          points={`0,24 ${points} 80,24`}
          className="opacity-50"
        />
      </svg>
    </div>
  );
};

const ChangeIndicator = ({ change, changeLabel, trend }: { 
  change?: number; 
  changeLabel?: string; 
  trend?: 'up' | 'down' | 'neutral';
}) => {
  if (change === undefined) return null;

  const isPositive = change > 0;
  const isNegative = change < 0;
  const trendColor = trend === 'up' ? 'accent' : trend === 'down' ? 'destructive' : 'muted-foreground';

  return (
    <div className={cn(
      "flex items-center space-x-1 text-xs font-medium tabular-nums",
      trend === 'up' && "text-accent",
      trend === 'down' && "text-destructive",
      trend === 'neutral' && "text-muted-foreground",
      !trend && isPositive && "text-accent",
      !trend && isNegative && "text-destructive",
      !trend && !isPositive && !isNegative && "text-muted-foreground"
    )}>
      <i className={cn(
        "text-xs",
        (trend === 'up' || (!trend && isPositive)) && "fas fa-arrow-up",
        (trend === 'down' || (!trend && isNegative)) && "fas fa-arrow-down",
        (trend === 'neutral' || (!trend && change === 0)) && "fas fa-minus"
      )}></i>
      <span>
        {change > 0 && '+'}
        {Math.abs(change).toFixed(2)}%
      </span>
      {changeLabel && (
        <span className="text-muted-foreground">
          {changeLabel}
        </span>
      )}
    </div>
  );
};

export default function EnterpriseKPICard({
  title,
  value,
  change,
  changeLabel,
  icon,
  trend,
  description,
  currency = false,
  percentage = false,
  sparklineData,
  color = 'primary',
  className
}: KPICardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const formatValue = (val: string | number) => {
    if (typeof val === 'string') return val;
    
    if (currency) {
      return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: 'CNY',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(val);
    }
    
    if (percentage) {
      return `${val.toFixed(2)}%`;
    }
    
    return new Intl.NumberFormat('zh-CN').format(val);
  };

  const colorClasses = {
    primary: 'from-primary/20 to-primary/5 border-primary/20 text-primary',
    accent: 'from-accent/20 to-accent/5 border-accent/20 text-accent',
    warning: 'from-warning/20 to-warning/5 border-warning/20 text-warning',
    destructive: 'from-destructive/20 to-destructive/5 border-destructive/20 text-destructive'
  };

  return (
    <Card 
      className={cn(
        "relative overflow-hidden transition-all duration-300 ease-out",
        "hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1",
        "bg-gradient-to-br from-card to-card/50",
        "border-border/50 hover:border-primary/30",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background Gradient */}
      <div className={cn(
        "absolute inset-0 opacity-0 transition-opacity duration-300",
        "bg-gradient-to-br",
        colorClasses[color],
        isHovered && "opacity-100"
      )} />

      <div className="relative p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300",
              "bg-gradient-to-br shadow-sm",
              colorClasses[color].replace('from-', 'from-').replace('to-', 'to-'),
              isHovered && "scale-110 shadow-md"
            )}>
              <i className={cn(icon, "text-lg")}></i>
            </div>
            <div>
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                {title}
              </h3>
              {description && (
                <p className="text-xs text-muted-foreground/70 mt-1">
                  {description}
                </p>
              )}
            </div>
          </div>

          {sparklineData && (
            <div className={cn(
              "transition-all duration-300",
              colorClasses[color],
              isHovered && "scale-105"
            )}>
              <Sparkline data={sparklineData} />
            </div>
          )}
        </div>

        {/* Value */}
        <div className="space-y-2">
          <div className="flex items-baseline space-x-2">
            <span className={cn(
              "text-2xl font-bold tabular-nums transition-all duration-300",
              "bg-gradient-to-r bg-clip-text text-transparent",
              `from-${color} to-${color}/70`,
              isHovered && "from-foreground to-foreground/80"
            )}>
              {formatValue(value)}
            </span>
            
            <ChangeIndicator 
              change={change} 
              changeLabel={changeLabel}
              trend={trend}
            />
          </div>
        </div>

        {/* Interactive Elements */}
        <div className={cn(
          "flex items-center justify-between opacity-0 transition-all duration-300",
          isHovered && "opacity-100"
        )}>
          <div className="flex space-x-1">
            <div className="w-1 h-1 bg-current rounded-full opacity-50"></div>
            <div className="w-1 h-1 bg-current rounded-full opacity-30"></div>
            <div className="w-1 h-1 bg-current rounded-full opacity-10"></div>
          </div>
          
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-6 px-2 text-xs opacity-70 hover:opacity-100"
          >
            <i className="fas fa-external-link-alt text-xs"></i>
          </Button>
        </div>
      </div>

      {/* Hover Effect Ring */}
      <div className={cn(
        "absolute inset-0 rounded-lg transition-all duration-300 pointer-events-none",
        "ring-0 ring-primary/0",
        isHovered && "ring-1 ring-primary/20"
      )} />
    </Card>
  );
}