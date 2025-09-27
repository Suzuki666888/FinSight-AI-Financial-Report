import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiRequest } from '@/lib/queryClient';
import { isUnauthorizedError } from '@/lib/authUtils';

interface NewsArticle {
  source: {
    id: string | null;
    name: string;
  };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

interface NewsResponse {
  status: string;
  totalResults: number;
  articles: NewsArticle[];
}

const NewsCard = ({ article }: { article: NewsArticle }) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return '刚刚';
    } else if (diffInHours < 24) {
      return `${diffInHours}小时前`;
    } else {
      return date.toLocaleDateString('zh-CN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const truncateDescription = (text: string | null, maxLength = 150) => {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  return (
    <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.open(article.url, '_blank')}>
      <div className="flex space-x-4">
        {article.urlToImage && (
          <div className="flex-shrink-0">
            <img
              src={article.urlToImage}
              alt={article.title}
              className="w-24 h-24 object-cover rounded-lg"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-sm leading-tight line-clamp-2 hover:text-primary transition-colors">
              {article.title}
            </h3>
            <Badge variant="outline" className="ml-2 text-xs whitespace-nowrap">
              {article.source.name}
            </Badge>
          </div>
          
          {article.description && (
            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
              {truncateDescription(article.description)}
            </p>
          )}
          
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center space-x-2">
              <i className="fas fa-clock"></i>
              <span>{formatDate(article.publishedAt)}</span>
            </div>
            {article.author && (
              <div className="flex items-center space-x-1">
                <i className="fas fa-user"></i>
                <span className="truncate max-w-32">{article.author}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

const NewsLoadingSkeleton = () => (
  <div className="space-y-4">
    {[1, 2, 3, 4, 5].map((i) => (
      <Card key={i} className="p-4">
        <div className="flex space-x-4">
          <Skeleton className="w-24 h-24 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
            <div className="flex justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        </div>
      </Card>
    ))}
  </div>
);

const FinancialNewsTab = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();

  const { data: news, isLoading, error, refetch } = useQuery<NewsResponse>({
    queryKey: ['/api/news/financial', { query: searchQuery }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.append('query', searchQuery);
      const response = await apiRequest("GET", `/api/news/financial?${params.toString()}`);
      return response.json();
    },
    refetchInterval: 300000, // Refresh every 5 minutes
    retry: false,
  });

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast({
        title: "输入错误",
        description: "请输入搜索关键词",
        variant: "destructive",
      });
      return;
    }
    setIsSearching(true);
    try {
      await refetch();
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  if (error && isUnauthorizedError(error)) {
    return (
      <Card className="p-6 text-center">
        <div className="text-muted-foreground">
          <i className="fas fa-lock text-2xl mb-2"></i>
          <p>请登录以查看财经新闻</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <Card className="p-4">
        <div className="flex space-x-2">
          <Input
            placeholder="搜索财经新闻（如：苹果，特斯拉，AI）"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={handleKeyPress}
            data-testid="input-news-search"
          />
          <Button 
            onClick={handleSearch} 
            disabled={isSearching}
            data-testid="button-news-search"
          >
            <i className="fas fa-search mr-2"></i>
            搜索
          </Button>
          {searchQuery && (
            <Button 
              variant="outline" 
              onClick={async () => {
                setSearchQuery('');
                setIsSearching(true);
                try {
                  await refetch();
                } finally {
                  setIsSearching(false);
                }
              }}
            >
              <i className="fas fa-times mr-2"></i>
              清除
            </Button>
          )}
        </div>
      </Card>

      {/* News Results */}
      {isLoading ? (
        <NewsLoadingSkeleton />
      ) : error ? (
        <Card className="p-6 text-center">
          <div className="text-destructive">
            <i className="fas fa-exclamation-triangle text-2xl mb-2"></i>
            <p>获取新闻失败</p>
            <p className="text-sm text-muted-foreground">请稍后重试</p>
          </div>
        </Card>
      ) : news && news.articles.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              找到 {news.totalResults} 条{searchQuery ? '相关' : ''}新闻
            </div>
            <Button variant="ghost" size="sm" onClick={() => refetch()}>
              <i className="fas fa-refresh mr-2"></i>
              刷新
            </Button>
          </div>
          
          {news.articles.map((article, index) => (
            <NewsCard key={`${article.url}-${index}`} article={article} />
          ))}
        </div>
      ) : (
        <Card className="p-6 text-center">
          <div className="text-muted-foreground">
            <i className="fas fa-newspaper text-2xl mb-2"></i>
            <p>暂无新闻</p>
          </div>
        </Card>
      )}
    </div>
  );
};

const MarketNewsTab = () => {
  const { data: news, isLoading, error } = useQuery<NewsResponse>({
    queryKey: ['/api/news/market'],
    refetchInterval: 300000, // Refresh every 5 minutes
    retry: false,
  });

  if (isLoading) return <NewsLoadingSkeleton />;
  
  if (error) {
    return (
      <Card className="p-6 text-center">
        <div className="text-destructive">
          <i className="fas fa-exclamation-triangle text-2xl mb-2"></i>
          <p>获取市场新闻失败</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {news && news.articles.length > 0 ? (
        news.articles.map((article, index) => (
          <NewsCard key={`${article.url}-${index}`} article={article} />
        ))
      ) : (
        <Card className="p-6 text-center">
          <div className="text-muted-foreground">
            <i className="fas fa-chart-line text-2xl mb-2"></i>
            <p>暂无市场新闻</p>
          </div>
        </Card>
      )}
    </div>
  );
};

const CryptoNewsTab = () => {
  const { data: news, isLoading, error } = useQuery<NewsResponse>({
    queryKey: ['/api/news/crypto'],
    refetchInterval: 300000, // Refresh every 5 minutes
    retry: false,
  });

  if (isLoading) return <NewsLoadingSkeleton />;
  
  if (error) {
    return (
      <Card className="p-6 text-center">
        <div className="text-destructive">
          <i className="fas fa-exclamation-triangle text-2xl mb-2"></i>
          <p>获取加密货币新闻失败</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {news && news.articles.length > 0 ? (
        news.articles.map((article, index) => (
          <NewsCard key={`${article.url}-${index}`} article={article} />
        ))
      ) : (
        <Card className="p-6 text-center">
          <div className="text-muted-foreground">
            <i className="fab fa-bitcoin text-2xl mb-2"></i>
            <p>暂无加密货币新闻</p>
          </div>
        </Card>
      )}
    </div>
  );
};

const EconomicNewsTab = () => {
  const { data: news, isLoading, error } = useQuery<NewsResponse>({
    queryKey: ['/api/news/economy'],
    refetchInterval: 300000, // Refresh every 5 minutes
    retry: false,
  });

  if (isLoading) return <NewsLoadingSkeleton />;
  
  if (error) {
    return (
      <Card className="p-6 text-center">
        <div className="text-destructive">
          <i className="fas fa-exclamation-triangle text-2xl mb-2"></i>
          <p>获取经济新闻失败</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {news && news.articles.length > 0 ? (
        news.articles.map((article, index) => (
          <NewsCard key={`${article.url}-${index}`} article={article} />
        ))
      ) : (
        <Card className="p-6 text-center">
          <div className="text-muted-foreground">
            <i className="fas fa-chart-bar text-2xl mb-2"></i>
            <p>暂无经济新闻</p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default function NewsSection() {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">财经新闻</h2>
          <p className="text-muted-foreground">
            实时财经资讯，助您把握市场脉搏
          </p>
        </div>
        
        {user?.subscriptionStatus === 'active' && (
          <Badge variant="default" className="flex items-center space-x-1">
            <i className="fas fa-check-circle"></i>
            <span>高级功能已启用</span>
          </Badge>
        )}
      </div>

      <Tabs defaultValue="financial" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="financial" className="flex items-center space-x-2">
            <i className="fas fa-newspaper"></i>
            <span>综合财经</span>
          </TabsTrigger>
          <TabsTrigger value="market" className="flex items-center space-x-2">
            <i className="fas fa-chart-line"></i>
            <span>市场动态</span>
          </TabsTrigger>
          <TabsTrigger value="crypto" className="flex items-center space-x-2">
            <i className="fab fa-bitcoin"></i>
            <span>加密货币</span>
          </TabsTrigger>
          <TabsTrigger value="economy" className="flex items-center space-x-2">
            <i className="fas fa-chart-bar"></i>
            <span>经济数据</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="financial" className="mt-6">
          <FinancialNewsTab />
        </TabsContent>

        <TabsContent value="market" className="mt-6">
          <MarketNewsTab />
        </TabsContent>

        <TabsContent value="crypto" className="mt-6">
          <CryptoNewsTab />
        </TabsContent>

        <TabsContent value="economy" className="mt-6">
          <EconomicNewsTab />
        </TabsContent>
      </Tabs>

      {/* API Info */}
      <Card className="p-4 bg-accent/30">
        <div className="flex items-start space-x-3">
          <i className="fas fa-info-circle text-chart-1 mt-1"></i>
          <div>
            <div className="font-medium mb-1">数据说明</div>
            <div className="text-sm text-muted-foreground">
              新闻数据由 NewsAPI 提供，涵盖Bloomberg、Reuters、CNBC等权威财经媒体。
              免费用户每日API调用有限制，升级至专业版可获得更多新闻资源。
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}