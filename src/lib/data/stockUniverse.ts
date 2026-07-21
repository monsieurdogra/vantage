/**
 * Curated, hand-maintained stock/ETF universe with industry + country tags.
 * This is metadata only (no API calls) so filtering by industry/country/count
 * is free and instant — a network request is only made when the user actually
 * opens a symbol's price/history, not for browsing.
 * Ranked roughly by market cap / popularity within each industry, so
 * "top N" slicing surfaces well-known names first.
 */

export interface StockListing {
  symbol: string;
  name: string;
  industry: string;
  country: string;
}

export const INDUSTRIES = [
  "Technology",
  "Financials",
  "Healthcare",
  "Energy",
  "Consumer",
  "Industrials",
  "Communication",
  "ETF",
] as const;

export const COUNTRIES = ["US", "UK", "Germany", "Japan", "China", "Taiwan", "Netherlands", "Switzerland"] as const;

export const STOCK_UNIVERSE: StockListing[] = [
  // Technology
  { symbol: "AAPL", name: "Apple Inc.", industry: "Technology", country: "US" },
  { symbol: "MSFT", name: "Microsoft Corp.", industry: "Technology", country: "US" },
  { symbol: "NVDA", name: "NVIDIA Corp.", industry: "Technology", country: "US" },
  { symbol: "AVGO", name: "Broadcom Inc.", industry: "Technology", country: "US" },
  { symbol: "ORCL", name: "Oracle Corp.", industry: "Technology", country: "US" },
  { symbol: "CRM", name: "Salesforce Inc.", industry: "Technology", country: "US" },
  { symbol: "ADBE", name: "Adobe Inc.", industry: "Technology", country: "US" },
  { symbol: "AMD", name: "Advanced Micro Devices", industry: "Technology", country: "US" },
  { symbol: "INTC", name: "Intel Corp.", industry: "Technology", country: "US" },
  { symbol: "CSCO", name: "Cisco Systems", industry: "Technology", country: "US" },
  { symbol: "IBM", name: "IBM Corp.", industry: "Technology", country: "US" },
  { symbol: "QCOM", name: "Qualcomm Inc.", industry: "Technology", country: "US" },
  { symbol: "TXN", name: "Texas Instruments", industry: "Technology", country: "US" },
  { symbol: "NOW", name: "ServiceNow Inc.", industry: "Technology", country: "US" },
  { symbol: "SAP", name: "SAP SE", industry: "Technology", country: "Germany" },
  { symbol: "ASML", name: "ASML Holding", industry: "Technology", country: "Netherlands" },
  { symbol: "TSM", name: "Taiwan Semiconductor", industry: "Technology", country: "Taiwan" },
  { symbol: "SONY", name: "Sony Group Corp.", industry: "Technology", country: "Japan" },
  { symbol: "BABA", name: "Alibaba Group", industry: "Technology", country: "China" },
  { symbol: "PDD", name: "PDD Holdings", industry: "Technology", country: "China" },

  // Communication
  { symbol: "GOOGL", name: "Alphabet Inc.", industry: "Communication", country: "US" },
  { symbol: "META", name: "Meta Platforms", industry: "Communication", country: "US" },
  { symbol: "NFLX", name: "Netflix Inc.", industry: "Communication", country: "US" },
  { symbol: "DIS", name: "Walt Disney Co.", industry: "Communication", country: "US" },
  { symbol: "TMUS", name: "T-Mobile US", industry: "Communication", country: "US" },
  { symbol: "VZ", name: "Verizon Communications", industry: "Communication", country: "US" },
  { symbol: "CMCSA", name: "Comcast Corp.", industry: "Communication", country: "US" },

  // Consumer
  { symbol: "AMZN", name: "Amazon.com Inc.", industry: "Consumer", country: "US" },
  { symbol: "TSLA", name: "Tesla Inc.", industry: "Consumer", country: "US" },
  { symbol: "WMT", name: "Walmart Inc.", industry: "Consumer", country: "US" },
  { symbol: "COST", name: "Costco Wholesale", industry: "Consumer", country: "US" },
  { symbol: "HD", name: "Home Depot Inc.", industry: "Consumer", country: "US" },
  { symbol: "MCD", name: "McDonald's Corp.", industry: "Consumer", country: "US" },
  { symbol: "NKE", name: "Nike Inc.", industry: "Consumer", country: "US" },
  { symbol: "SBUX", name: "Starbucks Corp.", industry: "Consumer", country: "US" },
  { symbol: "KO", name: "Coca-Cola Co.", industry: "Consumer", country: "US" },
  { symbol: "PEP", name: "PepsiCo Inc.", industry: "Consumer", country: "US" },
  { symbol: "PG", name: "Procter & Gamble", industry: "Consumer", country: "US" },
  { symbol: "TM", name: "Toyota Motor Corp.", industry: "Consumer", country: "Japan" },

  // Financials
  { symbol: "BRK.B", name: "Berkshire Hathaway", industry: "Financials", country: "US" },
  { symbol: "JPM", name: "JPMorgan Chase", industry: "Financials", country: "US" },
  { symbol: "V", name: "Visa Inc.", industry: "Financials", country: "US" },
  { symbol: "MA", name: "Mastercard Inc.", industry: "Financials", country: "US" },
  { symbol: "BAC", name: "Bank of America", industry: "Financials", country: "US" },
  { symbol: "WFC", name: "Wells Fargo & Co.", industry: "Financials", country: "US" },
  { symbol: "GS", name: "Goldman Sachs Group", industry: "Financials", country: "US" },
  { symbol: "MS", name: "Morgan Stanley", industry: "Financials", country: "US" },
  { symbol: "C", name: "Citigroup Inc.", industry: "Financials", country: "US" },
  { symbol: "SCHW", name: "Charles Schwab Corp.", industry: "Financials", country: "US" },
  { symbol: "HSBC", name: "HSBC Holdings", industry: "Financials", country: "UK" },
  { symbol: "UBS", name: "UBS Group AG", industry: "Financials", country: "Switzerland" },

  // Healthcare
  { symbol: "LLY", name: "Eli Lilly & Co.", industry: "Healthcare", country: "US" },
  { symbol: "UNH", name: "UnitedHealth Group", industry: "Healthcare", country: "US" },
  { symbol: "JNJ", name: "Johnson & Johnson", industry: "Healthcare", country: "US" },
  { symbol: "ABBV", name: "AbbVie Inc.", industry: "Healthcare", country: "US" },
  { symbol: "MRK", name: "Merck & Co.", industry: "Healthcare", country: "US" },
  { symbol: "PFE", name: "Pfizer Inc.", industry: "Healthcare", country: "US" },
  { symbol: "TMO", name: "Thermo Fisher Scientific", industry: "Healthcare", country: "US" },
  { symbol: "ABT", name: "Abbott Laboratories", industry: "Healthcare", country: "US" },
  { symbol: "NVO", name: "Novo Nordisk", industry: "Healthcare", country: "Netherlands" },
  { symbol: "AZN", name: "AstraZeneca PLC", industry: "Healthcare", country: "UK" },
  { symbol: "ROG", name: "Roche Holding", industry: "Healthcare", country: "Switzerland" },

  // Energy
  { symbol: "XOM", name: "Exxon Mobil Corp.", industry: "Energy", country: "US" },
  { symbol: "CVX", name: "Chevron Corp.", industry: "Energy", country: "US" },
  { symbol: "SHEL", name: "Shell PLC", industry: "Energy", country: "UK" },
  { symbol: "BP", name: "BP PLC", industry: "Energy", country: "UK" },
  { symbol: "COP", name: "ConocoPhillips", industry: "Energy", country: "US" },
  { symbol: "SLB", name: "Schlumberger NV", industry: "Energy", country: "US" },

  // Industrials
  { symbol: "GE", name: "General Electric Co.", industry: "Industrials", country: "US" },
  { symbol: "CAT", name: "Caterpillar Inc.", industry: "Industrials", country: "US" },
  { symbol: "BA", name: "Boeing Co.", industry: "Industrials", country: "US" },
  { symbol: "HON", name: "Honeywell International", industry: "Industrials", country: "US" },
  { symbol: "UPS", name: "United Parcel Service", industry: "Industrials", country: "US" },
  { symbol: "RTX", name: "RTX Corp.", industry: "Industrials", country: "US" },
  { symbol: "SIEGY", name: "Siemens AG", industry: "Industrials", country: "Germany" },

  // ETFs
  { symbol: "SPY", name: "SPDR S&P 500 ETF", industry: "ETF", country: "US" },
  { symbol: "QQQ", name: "Invesco QQQ Trust", industry: "ETF", country: "US" },
  { symbol: "VOO", name: "Vanguard S&P 500 ETF", industry: "ETF", country: "US" },
  { symbol: "IWM", name: "iShares Russell 2000 ETF", industry: "ETF", country: "US" },
  { symbol: "DIA", name: "SPDR Dow Jones Industrial Avg ETF", industry: "ETF", country: "US" },
  { symbol: "EEM", name: "iShares MSCI Emerging Markets ETF", industry: "ETF", country: "US" },
  { symbol: "GLD", name: "SPDR Gold Shares", industry: "ETF", country: "US" },
  { symbol: "TLT", name: "iShares 20+ Year Treasury Bond ETF", industry: "ETF", country: "US" },
  { symbol: "XLF", name: "Financial Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "XLK", name: "Technology Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "VTI", name: "Vanguard Total Stock Market ETF", industry: "ETF", country: "US" },
  { symbol: "VXUS", name: "Vanguard Total Intl Stock ETF", industry: "ETF", country: "US" },
  // Broad market / total world
  { symbol: "IVV", name: "iShares Core S&P 500 ETF", industry: "ETF", country: "US" },
  { symbol: "VT", name: "Vanguard Total World Stock ETF", industry: "ETF", country: "US" },
  { symbol: "RSP", name: "Invesco S&P 500 Equal Weight ETF", industry: "ETF", country: "US" },
  { symbol: "IJH", name: "iShares Core S&P Mid-Cap ETF", industry: "ETF", country: "US" },
  { symbol: "IJR", name: "iShares Core S&P Small-Cap ETF", industry: "ETF", country: "US" },
  // International / regional
  { symbol: "VEA", name: "Vanguard FTSE Developed Markets ETF", industry: "ETF", country: "US" },
  { symbol: "VWO", name: "Vanguard FTSE Emerging Markets ETF", industry: "ETF", country: "US" },
  { symbol: "EFA", name: "iShares MSCI EAFE ETF", industry: "ETF", country: "US" },
  { symbol: "IEFA", name: "iShares Core MSCI EAFE ETF", industry: "ETF", country: "US" },
  { symbol: "IEMG", name: "iShares Core MSCI Emerging Markets ETF", industry: "ETF", country: "US" },
  { symbol: "INDA", name: "iShares MSCI India ETF", industry: "ETF", country: "US" },
  { symbol: "EWJ", name: "iShares MSCI Japan ETF", industry: "ETF", country: "US" },
  { symbol: "FXI", name: "iShares China Large-Cap ETF", industry: "ETF", country: "US" },
  // Fixed income
  { symbol: "AGG", name: "iShares Core US Aggregate Bond ETF", industry: "ETF", country: "US" },
  { symbol: "BND", name: "Vanguard Total Bond Market ETF", industry: "ETF", country: "US" },
  { symbol: "LQD", name: "iShares Investment Grade Corporate Bond ETF", industry: "ETF", country: "US" },
  { symbol: "HYG", name: "iShares High Yield Corporate Bond ETF", industry: "ETF", country: "US" },
  { symbol: "IEF", name: "iShares 7-10 Year Treasury Bond ETF", industry: "ETF", country: "US" },
  { symbol: "SHY", name: "iShares 1-3 Year Treasury Bond ETF", industry: "ETF", country: "US" },
  { symbol: "TIP", name: "iShares TIPS Bond ETF", industry: "ETF", country: "US" },
  { symbol: "MUB", name: "iShares National Muni Bond ETF", industry: "ETF", country: "US" },
  // Sector
  { symbol: "XLE", name: "Energy Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "XLV", name: "Health Care Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "XLY", name: "Consumer Discretionary Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "XLP", name: "Consumer Staples Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "XLI", name: "Industrial Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "XLU", name: "Utilities Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "XLB", name: "Materials Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "XLRE", name: "Real Estate Select Sector SPDR", industry: "ETF", country: "US" },
  { symbol: "SMH", name: "VanEck Semiconductor ETF", industry: "ETF", country: "US" },
  { symbol: "SOXX", name: "iShares Semiconductor ETF", industry: "ETF", country: "US" },
  { symbol: "VNQ", name: "Vanguard Real Estate ETF", industry: "ETF", country: "US" },
  // Commodities / crypto-linked
  { symbol: "SLV", name: "iShares Silver Trust", industry: "ETF", country: "US" },
  { symbol: "IAU", name: "iShares Gold Trust", industry: "ETF", country: "US" },
  { symbol: "USO", name: "United States Oil Fund", industry: "ETF", country: "US" },
  { symbol: "DBC", name: "Invesco DB Commodity Index Tracking Fund", industry: "ETF", country: "US" },
  { symbol: "IBIT", name: "iShares Bitcoin Trust", industry: "ETF", country: "US" },
  // Strategy / income
  { symbol: "SCHD", name: "Schwab US Dividend Equity ETF", industry: "ETF", country: "US" },
  { symbol: "VIG", name: "Vanguard Dividend Appreciation ETF", industry: "ETF", country: "US" },
  { symbol: "VYM", name: "Vanguard High Dividend Yield ETF", industry: "ETF", country: "US" },
  { symbol: "JEPI", name: "JPMorgan Equity Premium Income ETF", industry: "ETF", country: "US" },
  { symbol: "ARKK", name: "ARK Innovation ETF", industry: "ETF", country: "US" },
  { symbol: "MOAT", name: "VanEck Morningstar Wide Moat ETF", industry: "ETF", country: "US" },
];
