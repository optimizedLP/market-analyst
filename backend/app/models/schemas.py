# backend/app/models/schemas.py

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# --- Ticker schemas ---

class QuoteData(BaseModel):
    symbol: str
    price: float
    change: float
    change_pct: float
    high: float
    low: float
    open: float
    prev_close: float
    volume: Optional[int] = None
    timestamp: Optional[int] = None

class CompanyProfile(BaseModel):
    symbol: str
    name: str
    exchange: str
    industry: str
    sector: str
    market_cap: Optional[float] = None
    pe_ratio: Optional[float] = None
    beta: Optional[float] = None
    high_52w: Optional[float] = None
    low_52w: Optional[float] = None
    avg_volume: Optional[int] = None
    description: Optional[str] = None
    logo: Optional[str] = None
    website: Optional[str] = None
    ipo_date: Optional[str] = None
    employees: Optional[int] = None

class OHLCVCandle(BaseModel):
    time: int   # Unix timestamp
    open: float
    high: float
    low: float
    close: float
    volume: Optional[float] = None

class NewsItem(BaseModel):
    id: Optional[str] = None
    headline: str
    summary: Optional[str] = None
    source: str
    url: str
    published_at: int  # Unix timestamp
    sentiment: Optional[str] = None  # positive/negative/neutral

class TickerMetrics(BaseModel):
    symbol: str
    revenue_ttm: Optional[float] = None
    net_income_ttm: Optional[float] = None
    eps: Optional[float] = None
    pe_ratio: Optional[float] = None
    pb_ratio: Optional[float] = None
    ps_ratio: Optional[float] = None
    debt_to_equity: Optional[float] = None
    free_cash_flow: Optional[float] = None
    dividend_yield: Optional[float] = None
    analyst_target: Optional[float] = None
    buy_count: Optional[int] = None
    hold_count: Optional[int] = None
    sell_count: Optional[int] = None

# --- Portfolio schemas ---

class Holding(BaseModel):
    symbol: str
    quantity: float
    avg_cost: float
    asset_type: str = "stock"  # stock / crypto / etf / forex / commodity

class PortfolioImport(BaseModel):
    holdings: List[Holding]

class HoldingWithData(BaseModel):
    symbol: str
    name: Optional[str] = None
    quantity: float
    avg_cost: float
    current_price: float
    total_cost: float
    current_value: float
    pnl: float
    pnl_pct: float
    weight: float  # % of total portfolio
    asset_type: str

class PortfolioSummary(BaseModel):
    total_cost: float
    current_value: float
    total_pnl: float
    total_pnl_pct: float
    holdings: List[HoldingWithData]

# --- AI Analysis schemas ---

class AnalysisRequest(BaseModel):
    symbol: str
    force_refresh: bool = False

class PortfolioAnalysisRequest(BaseModel):
    holdings: List[Holding]
    force_refresh: bool = False
    user_id: Optional[str] = None

class AnalysisResponse(BaseModel):
    symbol: str
    analysis: str
    cached: bool
    generated_at: Optional[str] = None