# backend/app/services/alphavantage.py

import httpx
from typing import List, Optional
from app.config import get_settings
from app.models.schemas import OHLCVCandle

settings = get_settings()
BASE_URL = "https://www.alphavantage.co/query"

async def _get(params: dict) -> dict:
    params["apikey"] = settings.alpha_vantage_api_key
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(BASE_URL, params=params)
        response.raise_for_status()
        return response.json()

def _check_limit(data: dict) -> bool:
    """Returns True if we hit a rate limit."""
    if "Information" in data or "Note" in data:
        print(f"Alpha Vantage rate limit hit")
        return True
    return False

async def get_company_overview(symbol: str) -> Optional[dict]:
    """
    Free tier: full company overview including sector, PE, EPS,
    52w high/low, market cap, beta, analyst target, and more.
    This replaces what FMP was providing.
    """
    try:
        data = await _get({"function": "OVERVIEW", "symbol": symbol})
        if not data or _check_limit(data) or "Symbol" not in data:
            return None
        return {
            "name": data.get("Name", ""),
            "sector": data.get("Sector", ""),
            "industry": data.get("Industry", ""),
            "description": data.get("Description", "")[:400],
            "exchange": data.get("Exchange", ""),
            "country": data.get("Country", ""),
            "employees": _safe_int(data.get("FullTimeEmployees")),
            "market_cap": _safe_float(data.get("MarketCapitalization")),
            "pe_ratio": _safe_float(data.get("PERatio")),
            "forward_pe": _safe_float(data.get("ForwardPE")),
            "eps": _safe_float(data.get("EPS")),
            "pb_ratio": _safe_float(data.get("PriceToBookRatio")),
            "ps_ratio": _safe_float(data.get("PriceToSalesRatioTTM")),
            "beta": _safe_float(data.get("Beta")),
            "high_52w": _safe_float(data.get("52WeekHigh")),
            "low_52w": _safe_float(data.get("52WeekLow")),
            "ma_50": _safe_float(data.get("50DayMovingAverage")),
            "ma_200": _safe_float(data.get("200DayMovingAverage")),
            "dividend_yield": _safe_float(data.get("DividendYield")),
            "analyst_target": _safe_float(data.get("AnalystTargetPrice")),
            "analyst_rating": data.get("AnalystRatingStrongBuy") and {
                "strong_buy": _safe_int(data.get("AnalystRatingStrongBuy")),
                "buy": _safe_int(data.get("AnalystRatingBuy")),
                "hold": _safe_int(data.get("AnalystRatingHold")),
                "sell": _safe_int(data.get("AnalystRatingSell")),
                "strong_sell": _safe_int(data.get("AnalystRatingStrongSell")),
            },
            "revenue_ttm": _safe_float(data.get("RevenueTTM")),
            "gross_profit_ttm": _safe_float(data.get("GrossProfitTTM")),
            "net_income_ttm": _safe_float(data.get("NetIncomeTTM") or data.get("EBITDA")),
            "profit_margin": _safe_float(data.get("ProfitMargin")),
            "return_on_equity": _safe_float(data.get("ReturnOnEquityTTM")),
            "debt_to_equity": _safe_float(data.get("DebtToEquityRatioQuarterly") or data.get("DebtToEquityRatio")),
        }
    except Exception as e:
        print(f"Alpha Vantage overview error for {symbol}: {e}")
        return None

async def get_daily_ohlcv(symbol: str, outputsize: str = "compact") -> List[OHLCVCandle]:
    import os, json
    from datetime import date

    # File cache — persists across server restarts
    cache_dir = "/tmp/av_cache"
    os.makedirs(cache_dir, exist_ok=True)
    cache_file = f"{cache_dir}/{symbol}_{outputsize}_{date.today()}.json"

    # Return from file cache if exists
    if os.path.exists(cache_file):
        print(f"Alpha Vantage file cache hit for {symbol}")
        with open(cache_file) as f:
            raw = json.load(f)
        return [OHLCVCandle(**c) for c in raw]

    try:
        data = await _get({
            "function": "TIME_SERIES_DAILY",
            "symbol": symbol,
            "outputsize": outputsize,
        })
        if not data or _check_limit(data):
            return []
        if "Error Message" in data:
            print(f"Alpha Vantage error: {data['Error Message']}")
            return []

        time_series = data.get("Time Series (Daily)", {})
        if not time_series:
            return []

        candles = []
        from datetime import datetime
        for date_str, values in sorted(time_series.items()):
            ts = int(datetime.strptime(date_str, "%Y-%m-%d").timestamp())
            candles.append(OHLCVCandle(
                time=ts,
                open=float(values["1. open"]),
                high=float(values["2. high"]),
                low=float(values["3. low"]),
                close=float(values["4. close"]),
                volume=float(values["5. volume"]),
            ))

        # Save to file cache
        with open(cache_file, "w") as f:
            json.dump([c.model_dump() for c in candles], f)

        print(f"Alpha Vantage returned {len(candles)} candles for {symbol}")
        return candles

    except Exception as e:
        print(f"Alpha Vantage daily error for {symbol}: {e}")
        return []

async def get_intraday_ohlcv(symbol: str, interval: str = "15min") -> List[OHLCVCandle]:
    """interval: 1min, 5min, 15min, 30min, 60min"""
    try:
        data = await _get({
            "function": "TIME_SERIES_INTRADAY",
            "symbol": symbol,
            "interval": interval,
            "outputsize": "compact",
        })
        if not data or _check_limit(data):
            return []

        key = f"Time Series ({interval})"
        time_series = data.get(key, {})
        if not time_series:
            return []

        candles = []
        from datetime import datetime
        for dt_str, values in sorted(time_series.items()):
            ts = int(datetime.strptime(dt_str, "%Y-%m-%d %H:%M:%S").timestamp())
            candles.append(OHLCVCandle(
                time=ts,
                open=float(values["1. open"]),
                high=float(values["2. high"]),
                low=float(values["3. low"]),
                close=float(values["4. close"]),
                volume=float(values["5. volume"]),
            ))
        print(f"Alpha Vantage intraday returned {len(candles)} candles for {symbol}")
        return candles
    except Exception as e:
        print(f"Alpha Vantage intraday error for {symbol}: {e}")
        return []

# --- helpers ---

def _safe_float(val) -> Optional[float]:
    try:
        f = float(val)
        return None if f == 0 else f
    except (TypeError, ValueError):
        return None

def _safe_int(val) -> Optional[int]:
    try:
        return int(val)
    except (TypeError, ValueError):
        return None