import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest } from '@/lib/queryClient';
import { isUnauthorizedError } from '@/lib/authUtils';

interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
}

interface MarketOverview {
  topGainers: StockQuote[];
  topLosers: StockQuote[];
  mostActive: StockQuote[];
  totalQuotes: number;
}

const StockCard = ({ stock }: { stock: StockQuote }) => {
  const isPositive = stock.changePercent >= 0;
  
  return (
    <Card className="p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <div className="font-semibold text-lg">{stock.symbol}</div>
        <Badge variant={isPositive ? "default" : "destructive"}>
          {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
        </Badge>
      </div>
      
      <div className="space-y-2">
        <div className="text-2xl font-bold">
          ${stock.price.toFixed(2)}
        </div>
        
        <div className={`text-sm ${isPositive ? 'text-chart-2' : 'text-destructive'}`}>
          {isPositive ? "+" : ""}{stock.change.toFixed(2)}
        </div>
        
        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <div>开盘: ${stock.open.toFixed(2)}</div>
          <div>最高: ${stock.high.toFixed(2)}</div>
          <div>最低: ${stock.low.toFixed(2)}</div>
          <div>成交量: {(stock.volume / 1000000).toFixed(1)}M</div>
        </div>
      </div>
    </Card>
  );
};

const MarketOverviewSection = () => {
  const { toast } = useToast();
  
  const { data: marketData, isLoading, error } = useQuery<MarketOverview>({
    queryKey: ['/api/market/overview'],
    refetchInterval: 60000, // Refresh every minute
    retry: false,
  });

  if (error && isUnauthorizedError(error)) {
    return (
      <Card className="p-6 text-center">
        <div className="text-muted-foreground">
          <i className="fas fa-lock text-2xl mb-2"></i>
          <p>请登录以查看市场数据</p>
        </div>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-6 w-24 mb-2" />
              <div className="space-y-2">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="flex justify-between">
                    <Skeleton className="h-4 w-12" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-6 text-center">
        <div className="text-destructive">
          <i className="fas fa-exclamation-triangle text-2xl mb-2"></i>
          <p>获取市场数据失败</p>
          <p className="text-sm text-muted-foreground">请稍后重试</p>
        </div>
      </Card>
    );
  }

  if (!marketData || marketData.totalQuotes === 0) {
    return (
      <Card className="p-6 text-center">
        <div className="text-muted-foreground">
          <i className="fas fa-chart-line text-2xl mb-2"></i>
          <p>暂无市场数据</p>
          <p className="text-sm">请稍后重试</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold">市场概览</h3>
        <div className="text-sm text-muted-foreground">
          数据来源: Alpha Vantage
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Gainers */}
        <Card className="p-4">
          <h4 className="font-semibold mb-4 text-chart-2 flex items-center">
            <i className="fas fa-arrow-up mr-2"></i>
            涨幅榜
          </h4>
          <div className="space-y-3">
            {marketData.topGainers.length > 0 ? (
              marketData.topGainers.map((stock) => (
                <div key={stock.symbol} className="flex justify-between items-center">
                  <div>
                    <div className="font-medium">{stock.symbol}</div>
                    <div className="text-sm text-muted-foreground">
                      ${stock.price.toFixed(2)}
                    </div>
                  </div>
                  <Badge variant="default">
                    +{stock.changePercent.toFixed(2)}%
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground text-center py-4">
                暂无数据
              </div>
            )}
          </div>
        </Card>

        {/* Top Losers */}
        <Card className="p-4">
          <h4 className="font-semibold mb-4 text-destructive flex items-center">
            <i className="fas fa-arrow-down mr-2"></i>
            跌幅榜
          </h4>
          <div className="space-y-3">
            {marketData.topLosers.length > 0 ? (
              marketData.topLosers.map((stock) => (
                <div key={stock.symbol} className="flex justify-between items-center">
                  <div>
                    <div className="font-medium">{stock.symbol}</div>
                    <div className="text-sm text-muted-foreground">
                      ${stock.price.toFixed(2)}
                    </div>
                  </div>
                  <Badge variant="destructive">
                    {stock.changePercent.toFixed(2)}%
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground text-center py-4">
                暂无数据
              </div>
            )}
          </div>
        </Card>

        {/* Most Active */}
        <Card className="p-4">
          <h4 className="font-semibold mb-4 text-chart-1 flex items-center">
            <i className="fas fa-fire mr-2"></i>
            成交活跃
          </h4>
          <div className="space-y-3">
            {marketData.mostActive.length > 0 ? (
              marketData.mostActive.map((stock) => (
                <div key={stock.symbol} className="flex justify-between items-center">
                  <div>
                    <div className="font-medium">{stock.symbol}</div>
                    <div className="text-sm text-muted-foreground">
                      {(stock.volume / 1000000).toFixed(1)}M 股
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">${stock.price.toFixed(2)}</div>
                    <div className={`text-xs ${stock.changePercent >= 0 ? 'text-chart-2' : 'text-destructive'}`}>
                      {stock.changePercent >= 0 ? "+" : ""}{stock.changePercent.toFixed(2)}%
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground text-center py-4">
                暂无数据
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

const StockSearchSection = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedStock, setSelectedStock] = useState<string>('');
  const { toast } = useToast();

  const { data: stockQuote, isLoading: quoteLoading } = useQuery<StockQuote>({
    queryKey: ['/api/market/quote', selectedStock],
    enabled: !!selectedStock,
    retry: false,
  });

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      toast({
        title: "输入错误",
        description: "请输入股票代码或公司名称",
        variant: "destructive",
      });
      return;
    }

    setIsSearching(true);
    try {
      const response = await apiRequest("GET", `/api/market/search?q=${encodeURIComponent(searchTerm)}`);
      const results = await response.json();
      setSearchResults(results || []);
    } catch (error: any) {
      if (isUnauthorizedError(error)) {
        toast({
          title: "未授权",
          description: "请先登录以使用搜索功能",
          variant: "destructive",
        });
      } else {
        toast({
          title: "搜索失败",
          description: error.message || "搜索股票时出现错误",
          variant: "destructive",
        });
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const selectStock = (symbol: string) => {
    setSelectedStock(symbol);
    setSearchResults([]);
    setSearchTerm('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold">股票查询</h3>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="flex space-x-2">
          <Input
            placeholder="输入股票代码或公司名称（如：AAPL, Apple）"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={handleKeyPress}
            data-testid="input-stock-search"
          />
          <Button 
            onClick={handleSearch} 
            disabled={isSearching}
            data-testid="button-stock-search"
          >
            {isSearching ? (
              <i className="fas fa-spinner fa-spin mr-2"></i>
            ) : (
              <i className="fas fa-search mr-2"></i>
            )}
            搜索
          </Button>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="mt-4 space-y-2">
            <div className="text-sm font-medium">搜索结果:</div>
            {searchResults.map((result, index) => (
              <div
                key={index}
                className="p-3 border rounded-lg cursor-pointer hover:bg-accent transition-colors"
                onClick={() => selectStock(result.symbol)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">{result.symbol}</div>
                    <div className="text-sm text-muted-foreground">{result.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {result.region} • {result.currency}
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {(result.matchScore * 100).toFixed(0)}% 匹配
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Selected Stock Quote */}
      {selectedStock && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold">股票详情</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedStock('')}
            >
              <i className="fas fa-times"></i>
            </Button>
          </div>

          {quoteLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-6 w-24" />
              <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
          ) : stockQuote ? (
            <StockCard stock={stockQuote} />
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <i className="fas fa-exclamation-triangle text-2xl mb-2"></i>
              <p>无法获取股票数据</p>
              <p className="text-sm">请稍后重试</p>
            </div>
          )}
        </Card>
      )}

      {/* Popular Stocks */}
      <Card className="p-4">
        <h4 className="font-semibold mb-4">热门股票</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NVDA', 'META', 'BABA'].map((symbol) => (
            <Button
              key={symbol}
              variant="outline"
              size="sm"
              onClick={() => selectStock(symbol)}
              className="text-xs"
            >
              {symbol}
            </Button>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default function MarketDataSection() {
  const { user } = useAuth();

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">市场数据</h2>
          <p className="text-muted-foreground">
            实时股票行情、技术指标和市场分析
          </p>
        </div>
        
        {user?.subscriptionStatus === 'active' && (
          <Badge variant="default" className="flex items-center space-x-1">
            <i className="fas fa-check-circle"></i>
            <span>高级功能已启用</span>
          </Badge>
        )}
      </div>

      <MarketOverviewSection />
      <StockSearchSection />

      {/* API Info */}
      <Card className="p-4 bg-accent/30">
        <div className="flex items-start space-x-3">
          <i className="fas fa-info-circle text-chart-1 mt-1"></i>
          <div>
            <div className="font-medium mb-1">数据说明</div>
            <div className="text-sm text-muted-foreground">
              市场数据由 Alpha Vantage 提供，延迟15-20分钟。免费用户每日API调用有限制，升级至专业版可获得更多调用次数。
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}