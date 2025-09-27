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

const NEWS_API_BASE_URL = 'https://newsapi.org/v2';
const API_KEY = process.env.NEWS_API_KEY;

if (!API_KEY) {
  console.warn('NEWS_API_KEY not configured - news features will be limited');
}

async function makeNewsApiCall(endpoint: string, params: Record<string, string>): Promise<any> {
  if (!API_KEY) {
    throw new Error('News API key not configured');
  }

  const url = new URL(`${NEWS_API_BASE_URL}${endpoint}`);
  url.searchParams.append('apiKey', API_KEY);
  
  Object.entries(params).forEach(([key, value]) => {
    if (value) {
      url.searchParams.append(key, value);
    }
  });

  const response = await fetch(url.toString());
  
  if (!response.ok) {
    if (response.status === 426) {
      throw new Error('News API requires HTTPS in production');
    }
    if (response.status === 429) {
      throw new Error('News API rate limit exceeded. Please upgrade your plan.');
    }
    throw new Error(`News API error: ${response.status}`);
  }

  const data = await response.json();
  
  if (data.status === 'error') {
    throw new Error(`News API error: ${data.message}`);
  }
  
  return data;
}

export async function getFinancialNews(
  query?: string,
  category: 'business' | 'general' = 'business',
  country = 'us',
  pageSize = 20,
  page = 1
): Promise<NewsResponse> {
  try {
    const params: Record<string, string> = {
      country,
      category,
      pageSize: pageSize.toString(),
      page: page.toString(),
    };

    if (query) {
      // Use everything endpoint for custom queries
      delete params.country;
      delete params.category;
      params.q = query;
      params.language = 'en';
      params.sortBy = 'relevancy';
      
      const data = await makeNewsApiCall('/everything', params);
      return data;
    } else {
      // Use top-headlines for general business news
      const data = await makeNewsApiCall('/top-headlines', params);
      return data;
    }
  } catch (error) {
    console.error('Error fetching financial news:', error);
    throw error;
  }
}

export async function searchStockNews(
  symbol: string,
  companyName?: string,
  days = 7,
  pageSize = 10
): Promise<NewsResponse> {
  try {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - days);
    
    // Build search query for the stock
    let query = symbol;
    if (companyName) {
      query += ` OR "${companyName}"`;
    }
    
    // Add financial keywords to improve relevance
    query += ' AND (stock OR shares OR earnings OR financial OR investor)';

    const params: Record<string, string> = {
      q: query,
      language: 'en',
      sortBy: 'relevancy',
      from: fromDate.toISOString().split('T')[0],
      pageSize: pageSize.toString(),
      domains: 'bloomberg.com,reuters.com,cnbc.com,marketwatch.com,fool.com,yahoo.com,wsj.com,ft.com'
    };

    const data = await makeNewsApiCall('/everything', params);
    return data;
  } catch (error) {
    console.error(`Error fetching news for ${symbol}:`, error);
    throw error;
  }
}

export async function getMarketNews(
  topics: string[] = ['stock market', 'financial markets', 'economy'],
  pageSize = 15
): Promise<NewsResponse> {
  try {
    const query = topics.join(' OR ');
    
    const params: Record<string, string> = {
      q: query,
      language: 'en',
      sortBy: 'popularity',
      pageSize: pageSize.toString(),
      domains: 'bloomberg.com,reuters.com,cnbc.com,marketwatch.com,yahoo.com,wsj.com'
    };

    const data = await makeNewsApiCall('/everything', params);
    return data;
  } catch (error) {
    console.error('Error fetching market news:', error);
    throw error;
  }
}

export async function getCryptoNews(pageSize = 10): Promise<NewsResponse> {
  try {
    const params: Record<string, string> = {
      q: 'bitcoin OR cryptocurrency OR crypto OR blockchain OR ethereum',
      language: 'en',
      sortBy: 'popularity',
      pageSize: pageSize.toString(),
      domains: 'coindesk.com,cointelegraph.com,decrypt.co,bloomberg.com,reuters.com'
    };

    const data = await makeNewsApiCall('/everything', params);
    return data;
  } catch (error) {
    console.error('Error fetching crypto news:', error);
    throw error;
  }
}

export async function getEconomicNews(pageSize = 10): Promise<NewsResponse> {
  try {
    const params: Record<string, string> = {
      q: '(Federal Reserve OR GDP OR inflation OR unemployment OR economic data) AND economy',
      language: 'en',
      sortBy: 'relevancy',
      pageSize: pageSize.toString(),
      domains: 'bloomberg.com,reuters.com,cnbc.com,wsj.com,ft.com'
    };

    const data = await makeNewsApiCall('/everything', params);
    return data;
  } catch (error) {
    console.error('Error fetching economic news:', error);
    throw error;
  }
}

// Popular financial news sources
export const FINANCIAL_NEWS_SOURCES = [
  'bloomberg.com',
  'reuters.com',
  'cnbc.com',
  'marketwatch.com',
  'wsj.com',
  'ft.com',
  'yahoo.com',
  'fool.com',
  'seeking-alpha.com'
];

// News categories for filtering
export const NEWS_CATEGORIES = {
  general: '综合财经',
  stocks: '股票新闻',
  crypto: '加密货币',
  economy: '经济数据',
  earnings: '财报季',
  markets: '市场动态'
} as const;

export type NewsCategory = keyof typeof NEWS_CATEGORIES;