import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ChartDataPoint {
  date: string;
  value: number;
  volume?: number;
  high?: number;
  low?: number;
  open?: number;
  close?: number;
}

interface EnterpriseChartProps {
  title: string;
  subtitle?: string;
  data: ChartDataPoint[];
  type?: 'line' | 'area' | 'candlestick' | 'bar';
  height?: number;
  showVolume?: boolean;
  showGrid?: boolean;
  timeframe?: '1D' | '5D' | '1M' | '3M' | '6M' | '1Y' | 'ALL';
  onTimeframeChange?: (timeframe: string) => void;
  className?: string;
}

const timeframeOptions = [
  { label: '1天', value: '1D' },
  { label: '5天', value: '5D' },
  { label: '1月', value: '1M' },
  { label: '3月', value: '3M' },
  { label: '6月', value: '6M' },
  { label: '1年', value: '1Y' },
  { label: '全部', value: 'ALL' },
];

const SimpleLineChart = ({ data, height = 200, showGrid = true }: {
  data: ChartDataPoint[];
  height?: number;
  showGrid?: boolean;
}) => {
  if (!data || data.length === 0) return null;

  const values = data.map(d => d.value);
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);
  const range = maxValue - minValue;
  const padding = 20;

  const chartWidth = 100; // percentage
  const chartHeight = height - padding * 2;

  // Generate path for line
  const pathData = data.map((point, index) => {
    const x = (index / (data.length - 1)) * chartWidth;
    const y = padding + (1 - (point.value - minValue) / range) * chartHeight;
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  // Generate area path
  const areaData = `${pathData} L ${chartWidth} ${height - padding} L 0 ${height - padding} Z`;

  return (
    <div className="w-full" style={{ height }}>
      <svg viewBox={`0 0 ${chartWidth} ${height}`} className="w-full h-full">
        {/* Grid lines */}
        {showGrid && (
          <g className="opacity-20">
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
              <line
                key={ratio}
                x1="0"
                y1={padding + ratio * chartHeight}
                x2={chartWidth}
                y2={padding + ratio * chartHeight}
                stroke="currentColor"
                strokeWidth="0.5"
                strokeDasharray="2,2"
              />
            ))}
            {/* Vertical grid lines */}
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((ratio) => (
              <line
                key={ratio}
                x1={ratio * chartWidth}
                y1={padding}
                x2={ratio * chartWidth}
                y2={height - padding}
                stroke="currentColor"
                strokeWidth="0.5"
                strokeDasharray="2,2"
              />
            ))}
          </g>
        )}

        {/* Gradient definitions */}
        <defs>
          <linearGradient id="chart-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.3"/>
            <stop offset="50%" stopColor="hsl(var(--primary))" stopOpacity="0.1"/>
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0"/>
          </linearGradient>
        </defs>

        {/* Area fill */}
        <path
          d={areaData}
          fill="url(#chart-gradient)"
          className="opacity-80"
        />

        {/* Line */}
        <path
          d={pathData}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="drop-shadow-sm"
        />

        {/* Data points */}
        {data.map((point, index) => {
          const x = (index / (data.length - 1)) * chartWidth;
          const y = padding + (1 - (point.value - minValue) / range) * chartHeight;
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="3"
              fill="hsl(var(--primary))"
              stroke="hsl(var(--background))"
              strokeWidth="2"
              className="opacity-0 hover:opacity-100 transition-opacity duration-200 cursor-pointer"
            />
          );
        })}
      </svg>
    </div>
  );
};

const VolumeChart = ({ data, height = 60 }: {
  data: ChartDataPoint[];
  height?: number;
}) => {
  if (!data || data.length === 0) return null;

  const volumes = data.map(d => d.volume || 0);
  const maxVolume = Math.max(...volumes);
  const chartWidth = 100;

  return (
    <div className="w-full" style={{ height }}>
      <svg viewBox={`0 0 ${chartWidth} ${height}`} className="w-full h-full">
        {data.map((point, index) => {
          const barWidth = chartWidth / data.length * 0.8;
          const x = (index / data.length) * chartWidth + (chartWidth / data.length - barWidth) / 2;
          const barHeight = ((point.volume || 0) / maxVolume) * height;
          const y = height - barHeight;

          return (
            <rect
              key={index}
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              fill="hsl(var(--muted-foreground))"
              opacity="0.6"
              className="hover:opacity-100 transition-opacity duration-200"
            />
          );
        })}
      </svg>
    </div>
  );
};

export default function EnterpriseChart({
  title,
  subtitle,
  data,
  type = 'line',
  height = 300,
  showVolume = false,
  showGrid = true,
  timeframe = '1M',
  onTimeframeChange,
  className
}: EnterpriseChartProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState(timeframe);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleTimeframeChange = (newTimeframe: string) => {
    setSelectedTimeframe(newTimeframe as typeof selectedTimeframe);
    onTimeframeChange?.(newTimeframe);
  };

  const getChangeInfo = () => {
    if (data.length < 2) return { change: 0, changePercent: 0 };
    const first = data[0].value;
    const last = data[data.length - 1].value;
    const change = last - first;
    const changePercent = (change / first) * 100;
    return { change, changePercent };
  };

  const { change, changePercent } = getChangeInfo();

  return (
    <Card className={cn(
      "overflow-hidden transition-all duration-300",
      "hover:shadow-lg hover:shadow-primary/5",
      isFullscreen && "fixed inset-4 z-50",
      className
    )}>
      {/* Header */}
      <div className="p-6 border-b border-border/50 bg-gradient-to-r from-card to-card/50">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-3">
              <h3 className="text-lg font-semibold">{title}</h3>
              <Badge variant="outline" className="text-xs">
                实时数据
              </Badge>
            </div>
            {subtitle && (
              <p className="text-sm text-muted-foreground">{subtitle}</p>
            )}
            
            {/* Change Indicator */}
            <div className="flex items-center space-x-2 mt-2">
              <span className="text-2xl font-bold tabular-nums">
                {data.length > 0 ? data[data.length - 1].value.toLocaleString() : '—'}
              </span>
              {changePercent !== 0 && (
                <div className={cn(
                  "flex items-center space-x-1 text-sm font-medium tabular-nums px-2 py-1 rounded-full",
                  changePercent > 0 ? "text-accent bg-accent/10" : "text-destructive bg-destructive/10"
                )}>
                  <i className={cn(
                    "text-xs",
                    changePercent > 0 ? "fas fa-arrow-up" : "fas fa-arrow-down"
                  )}></i>
                  <span>
                    {changePercent > 0 && '+'}
                    {Math.abs(changePercent).toFixed(2)}%
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Timeframe Selector */}
            <div className="flex items-center space-x-1 p-1 bg-muted rounded-lg">
              {timeframeOptions.map((option) => (
                <Button
                  key={option.value}
                  variant={selectedTimeframe === option.value ? "default" : "ghost"}
                  size="sm"
                  className="h-7 px-3 text-xs"
                  onClick={() => handleTimeframeChange(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </div>

            {/* Chart Actions */}
            <div className="flex items-center space-x-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setIsFullscreen(!isFullscreen)}
              >
                <i className={cn(
                  "text-xs",
                  isFullscreen ? "fas fa-compress" : "fas fa-expand"
                )}></i>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
              >
                <i className="fas fa-download text-xs"></i>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Chart Container */}
      <div className="p-6 space-y-4">
        {data.length > 0 ? (
          <>
            {/* Main Chart */}
            <SimpleLineChart 
              data={data} 
              height={height} 
              showGrid={showGrid}
            />
            
            {/* Volume Chart */}
            {showVolume && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  成交量
                </div>
                <VolumeChart data={data} height={60} />
              </div>
            )}

            {/* Chart Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-border/50">
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">最高</div>
                <div className="text-sm font-medium tabular-nums">
                  {Math.max(...data.map(d => d.value)).toLocaleString()}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">最低</div>
                <div className="text-sm font-medium tabular-nums">
                  {Math.min(...data.map(d => d.value)).toLocaleString()}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">平均</div>
                <div className="text-sm font-medium tabular-nums">
                  {(data.reduce((sum, d) => sum + d.value, 0) / data.length).toLocaleString()}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">波动率</div>
                <div className="text-sm font-medium tabular-nums">
                  {Math.abs(changePercent).toFixed(2)}%
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            <div className="text-center space-y-2">
              <i className="fas fa-chart-line text-2xl opacity-50"></i>
              <p>暂无图表数据</p>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}