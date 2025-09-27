interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  pe?: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
}

interface TimeSeriesData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface TechnicalIndicator {
  date: string;
  value: number;
}

const ALPHA_VANTAGE_BASE_URL = 'https://www.alphavantage.co/query';
const API_KEY = process.env.ALPHA_VANTAGE_API_KEY;

if (!API_KEY) {
  console.warn('ALPHA_VANTAGE_API_KEY not configured - market data features will be limited');
}

async function makeApiCall(params: Record<string, string>): Promise<any> {
  if (!API_KEY) {
    throw new Error('Alpha Vantage API key not configured');
  }

  const url = new URL(ALPHA_VANTAGE_BASE_URL);
  url.searchParams.append('apikey', API_KEY);
  
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.append(key, value);
  });

  const response = await fetch(url.toString());
  
  if (!response.ok) {
    throw new Error(`Alpha Vantage API error: ${response.status}`);
  }

  const data = await response.json();
  
  if (data['Error Message']) {
    throw new Error(`Alpha Vantage error: ${data['Error Message']}`);
  }
  
  if (data['Note']) {
    throw new Error('Alpha Vantage API call limit reached. Please try again later.');
  }
  
  return data;
}

export async function getStockQuote(symbol: string): Promise<StockQuote> {
  try {
    const data = await makeApiCall({
      function: 'GLOBAL_QUOTE',
      symbol: symbol.toUpperCase()
    });

    const quote = data['Global Quote'];
    if (!quote || Object.keys(quote).length === 0) {
      throw new Error(`No data found for symbol: ${symbol}`);
    }

    const price = parseFloat(quote['05. price']);
    const change = parseFloat(quote['09. change']);
    const changePercent = parseFloat(quote['10. change percent'].replace('%', ''));

    return {
      symbol: quote['01. symbol'],
      price,
      change,
      changePercent,
      volume: parseInt(quote['06. volume']),
      high: parseFloat(quote['03. high']),
      low: parseFloat(quote['04. low']),
      open: parseFloat(quote['02. open']),
      previousClose: parseFloat(quote['08. previous close'])
    };
  } catch (error) {
    console.error(`Error fetching quote for ${symbol}:`, error);
    throw error;
  }
}

export async function getTimeSeriesDaily(symbol: string, days = 30): Promise<TimeSeriesData[]> {
  try {
    const data = await makeApiCall({
      function: 'TIME_SERIES_DAILY',
      symbol: symbol.toUpperCase(),
      outputsize: 'compact'
    });

    const timeSeries = data['Time Series (Daily)'];
    if (!timeSeries) {
      throw new Error(`No time series data found for symbol: ${symbol}`);
    }

    const result: TimeSeriesData[] = [];
    const dates = Object.keys(timeSeries).sort().reverse().slice(0, days);

    for (const date of dates) {
      const dayData = timeSeries[date];
      result.push({
        date,
        open: parseFloat(dayData['1. open']),
        high: parseFloat(dayData['2. high']),
        low: parseFloat(dayData['3. low']),
        close: parseFloat(dayData['4. close']),
        volume: parseInt(dayData['5. volume'])
      });
    }

    return result;
  } catch (error) {
    console.error(`Error fetching time series for ${symbol}:`, error);
    throw error;
  }
}

export async function getCompanyOverview(symbol: string): Promise<any> {
  try {
    const data = await makeApiCall({
      function: 'OVERVIEW',
      symbol: symbol.toUpperCase()
    });

    if (!data.Symbol) {
      throw new Error(`No company data found for symbol: ${symbol}`);
    }

    return {
      symbol: data.Symbol,
      name: data.Name,
      description: data.Description,
      sector: data.Sector,
      industry: data.Industry,
      marketCap: data.MarketCapitalization ? parseInt(data.MarketCapitalization) : null,
      pe: data.PERatio ? parseFloat(data.PERatio) : null,
      pegRatio: data.PEGRatio ? parseFloat(data.PEGRatio) : null,
      bookValue: data.BookValue ? parseFloat(data.BookValue) : null,
      dividendYield: data.DividendYield ? parseFloat(data.DividendYield) * 100 : null,
      eps: data.EPS ? parseFloat(data.EPS) : null,
      revenuePerShare: data.RevenuePerShareTTM ? parseFloat(data.RevenuePerShareTTM) : null,
      profitMargin: data.ProfitMargin ? parseFloat(data.ProfitMargin) * 100 : null,
      operatingMargin: data.OperatingMarginTTM ? parseFloat(data.OperatingMarginTTM) * 100 : null,
      returnOnAssets: data.ReturnOnAssetsTTM ? parseFloat(data.ReturnOnAssetsTTM) * 100 : null,
      returnOnEquity: data.ReturnOnEquityTTM ? parseFloat(data.ReturnOnEquityTTM) * 100 : null,
      revenueGrowth: data.QuarterlyRevenueGrowthYOY ? parseFloat(data.QuarterlyRevenueGrowthYOY) * 100 : null,
      earningsGrowth: data.QuarterlyEarningsGrowthYOY ? parseFloat(data.QuarterlyEarningsGrowthYOY) * 100 : null,
      analystTarget: data.AnalystTargetPrice ? parseFloat(data.AnalystTargetPrice) : null,
      week52High: data['52WeekHigh'] ? parseFloat(data['52WeekHigh']) : null,
      week52Low: data['52WeekLow'] ? parseFloat(data['52WeekLow']) : null
    };
  } catch (error) {
    console.error(`Error fetching company overview for ${symbol}:`, error);
    throw error;
  }
}

export async function getTechnicalIndicator(
  symbol: string, 
  indicator: 'RSI' | 'MACD' | 'SMA' | 'EMA',
  period = 14,
  interval = 'daily'
): Promise<TechnicalIndicator[]> {
  try {
    let functionName = '';
    let dataKey = '';
    
    switch (indicator) {
      case 'RSI':
        functionName = 'RSI';
        dataKey = 'Technical Analysis: RSI';
        break;
      case 'SMA':
        functionName = 'SMA';
        dataKey = 'Technical Analysis: SMA';
        break;
      case 'EMA':
        functionName = 'EMA';
        dataKey = 'Technical Analysis: EMA';
        break;
      case 'MACD':
        functionName = 'MACD';
        dataKey = 'Technical Analysis: MACD';
        break;
      default:
        throw new Error(`Unsupported indicator: ${indicator}`);
    }

    const params: Record<string, string> = {
      function: functionName,
      symbol: symbol.toUpperCase(),
      interval,
      time_period: period.toString(),
      series_type: 'close'
    };

    const data = await makeApiCall(params);
    const indicatorData = data[dataKey];
    
    if (!indicatorData) {
      throw new Error(`No ${indicator} data found for symbol: ${symbol}`);
    }

    const result: TechnicalIndicator[] = [];
    const dates = Object.keys(indicatorData).sort().reverse().slice(0, 30);

    for (const date of dates) {
      const dayData = indicatorData[date];
      let value: number;
      
      if (indicator === 'MACD') {
        value = parseFloat(dayData['MACD']);
      } else {
        value = parseFloat(dayData[indicator]);
      }
      
      result.push({ date, value });
    }

    return result;
  } catch (error) {
    console.error(`Error fetching ${indicator} for ${symbol}:`, error);
    throw error;
  }
}

export async function searchSymbols(keywords: string): Promise<any[]> {
  try {
    const data = await makeApiCall({
      function: 'SYMBOL_SEARCH',
      keywords
    });

    const matches = data.bestMatches || [];
    return matches.slice(0, 10).map((match: any) => ({
      symbol: match['1. symbol'],
      name: match['2. name'],
      type: match['3. type'],
      region: match['4. region'],
      marketOpen: match['5. marketOpen'],
      marketClose: match['6. marketClose'],
      timezone: match['7. timezone'],
      currency: match['8. currency'],
      matchScore: parseFloat(match['9. matchScore'])
    }));
  } catch (error) {
    console.error(`Error searching symbols for "${keywords}":`, error);
    throw error;
  }
}

// Popular Chinese and US stocks for demo
export const POPULAR_STOCKS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NVDA', 'META', 'NFLX',
  'BABA', 'JD', 'BIDU', 'NIO', 'PDD', 'TME', 'BILI', 'DIDI'
];

export async function getMarketOverview(): Promise<any> {
  try {
    // Get data for popular stocks
    const promises = POPULAR_STOCKS.slice(0, 6).map(symbol => 
      getStockQuote(symbol).catch(err => {
        console.error(`Failed to get quote for ${symbol}:`, err);
        return null;
      })
    );

    const quotes = (await Promise.all(promises)).filter(Boolean);
    
    return {
      topGainers: quotes.filter(q => q!.changePercent > 0).sort((a, b) => b!.changePercent - a!.changePercent).slice(0, 3),
      topLosers: quotes.filter(q => q!.changePercent < 0).sort((a, b) => a!.changePercent - b!.changePercent).slice(0, 3),
      mostActive: quotes.sort((a, b) => b!.volume - a!.volume).slice(0, 3),
      totalQuotes: quotes.length
    };
  } catch (error) {
    console.error('Error fetching market overview:', error);
    throw error;
  }
}