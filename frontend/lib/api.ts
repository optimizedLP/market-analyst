// frontend/lib/api.ts

import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

// --- Types ---

export interface QuoteData {
  symbol: string;
  price: number;
  change: number;
  change_pct: number;
  high: number;
  low: number;
  open: number;
  prev_close: number;
  volume?: number;
}

export interface CompanyProfile {
  name: string;
  sector: string;
  industry: string;
  description: string;
  exchange: string;
  country: string;
  employees?: number;
  market_cap?: number;
  pe_ratio?: number;
  forward_pe?: number;
  eps?: number;
  pb_ratio?: number;
  beta?: number;
  high_52w?: number;
  low_52w?: number;
  ma_50?: number;
  ma_200?: number;
  dividend_yield?: number;
  analyst_target?: number;
  profit_margin?: number;
  return_on_equity?: number;
  debt_to_equity?: number;
  revenue_ttm?: number;
  logo?: string;
  website?: string;
}

export interface TickerOverview {
  symbol: string;
  asset_type: string;
  quote: QuoteData;
  profile: CompanyProfile;
  cached: boolean;
}

export interface Candle {
  time: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  price?: number;
  volume?: number;
}

export interface NewsItem {
  id?: string;
  headline: string;
  summary?: string;
  source: string;
  url: string;
  published_at: number;
}

export interface AnalysisResponse {
  analysis: string;
  cached: boolean;
  generated_at?: string;
}

export interface Holding {
  symbol: string;
  quantity: number;
  avg_cost: number;
  asset_type?: string;
}

export interface PortfolioAnalysisResponse {
  analysis: string;
  portfolio_data: {
    total_cost: number;
    current_value: number;
    total_pnl: number;
    total_pnl_pct: number;
    holdings: Array<{
      symbol: string;
      quantity: number;
      avg_cost: number;
      current_price: number;
      pnl: number;
      pnl_pct: number;
      weight: number;
    }>;
  };
  cached: boolean;
}

// --- API calls ---

export const tickerApi = {
  getOverview: (symbol: string) =>
    api.get<TickerOverview>(`/ticker/${symbol}/overview`).then(r => r.data),

  getChart: (symbol: string, period: string) =>
    api.get<{ data: Candle[]; symbol: string; period: string }>(
      `/ticker/${symbol}/chart`,
      { params: { period } }
    ).then(r => r.data),

  getNews: (symbol: string) =>
    api.get<{ news: NewsItem[] }>(`/ticker/${symbol}/news`).then(r => r.data),
};

export const analyzeApi = {
  analyzeTicker: (symbol: string, forceRefresh = false) =>
    api.post<AnalysisResponse>("/analyze/ticker", {
      symbol,
      force_refresh: forceRefresh,
    }).then(r => r.data),

  analyzePortfolio: (holdings: Holding[], userId?: string, forceRefresh = false) =>
    api.post<PortfolioAnalysisResponse>("/analyze/portfolio", {
      holdings,
      user_id: userId,
      force_refresh: forceRefresh,
    }).then(r => r.data),
};