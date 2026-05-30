# backend/app/routers/ticker.py

from fastapi import APIRouter, HTTPException
from datetime import datetime, timedelta
import time

from app.services import finnhub, fmp, coingecko, alphavantage
from app.cache import (
    cache_get, cache_set,
    TTL_QUOTE, TTL_FUNDAMENTALS, TTL_NEWS,
    TTL_OHLCV_INTRADAY, TTL_OHLCV_HISTORY, TTL_CRYPTO
)

router = APIRouter(prefix="/ticker", tags=["ticker"])

CRYPTO_SYMBOLS = {
    "BTC", "ETH", "BNB", "SOL", "XRP", "ADA", "DOGE",
    "AVAX", "DOT", "MATIC", "LINK", "UNI", "LTC", "ATOM"
}

def is_crypto(symbol: str) -> bool:
    return symbol.upper() in CRYPTO_SYMBOLS


@router.get("/{symbol}/overview")
async def get_ticker_overview(symbol: str):
    symbol = symbol.upper()
    cache_key = f"overview:{symbol}"

    cached = await cache_get(cache_key)
    if cached:
        return {**cached, "cached": True}

    if is_crypto(symbol):
        data = await coingecko.get_coin_data(symbol)
        if not data:
            raise HTTPException(status_code=404, detail=f"Crypto {symbol} not found")
        await cache_set(cache_key, data, TTL_CRYPTO)
        return {**data, "cached": False, "asset_type": "crypto"}

    # Fetch equity data in parallel — Finnhub for real-time, AV for fundamentals
    import asyncio
    quote, overview = await asyncio.gather(
        finnhub.get_quote(symbol),
        alphavantage.get_company_overview(symbol),
        return_exceptions=True
    )

    if (isinstance(quote, Exception) or quote is None) and \
       (isinstance(overview, Exception) or overview is None):
        raise HTTPException(status_code=404, detail=f"Symbol {symbol} not found")

    result = {
        "symbol": symbol,
        "asset_type": "stock",
        "quote": quote.model_dump() if quote and not isinstance(quote, Exception) else {},
        "profile": overview if overview and not isinstance(overview, Exception) else {},
    }

    await cache_set(cache_key, result, TTL_QUOTE)
    return {**result, "cached": False}


@router.get("/{symbol}/chart")
async def get_ticker_chart(symbol: str, period: str = "1m"):
    symbol = symbol.upper()
    cache_key = f"chart:{symbol}:{period}"

    cached = await cache_get(cache_key)
    if cached:
        return {"data": cached, "cached": True, "symbol": symbol, "period": period}

    valid_periods = ["1d", "1w", "1m", "3m", "1y", "5y"]
    if period not in valid_periods:
        raise HTTPException(status_code=400, detail=f"Invalid period. Use: {valid_periods}")

    if is_crypto(symbol):
        days_map = {"1d": 1, "1w": 7, "1m": 30, "3m": 90, "1y": 365, "5y": 1825}
        days = days_map[period]
        data = await coingecko.get_coin_history(symbol, days)
        if not data:
            raise HTTPException(status_code=404, detail=f"No chart data for {symbol}")
        ttl = TTL_OHLCV_INTRADAY if period in ["1d", "1w"] else TTL_OHLCV_HISTORY
        await cache_set(cache_key, data, ttl)
        return {"data": data, "cached": False, "symbol": symbol, "period": period}

    # Stocks via Alpha Vantage
    if period == "1d":
        candles = await alphavantage.get_intraday_ohlcv(symbol, interval="15min")
    elif period == "1w":
        candles = await alphavantage.get_intraday_ohlcv(symbol, interval="60min")
    elif period in ["1m", "3m"]:
        candles = await alphavantage.get_daily_ohlcv(symbol, outputsize="compact")
    else:
        candles = await alphavantage.get_daily_ohlcv(symbol, outputsize="full")

    # Trim to requested period
    if candles and period in ["1m", "3m", "1y"]:
        days_map = {"1m": 30, "3m": 90, "1y": 365}
        cutoff = int(time.time()) - (days_map.get(period, 30) * 86400)
        candles = [c for c in candles if c.time >= cutoff]

    if not candles:
        raise HTTPException(status_code=404, detail=f"No chart data for {symbol}")

    candle_data = [c.model_dump() for c in candles]
    ttl = TTL_OHLCV_INTRADAY if period in ["1d", "1w"] else TTL_OHLCV_HISTORY
    await cache_set(cache_key, candle_data, ttl)
    return {"data": candle_data, "cached": False, "symbol": symbol, "period": period}


@router.get("/{symbol}/news")
async def get_ticker_news(symbol: str):
    symbol = symbol.upper()
    cache_key = f"news:{symbol}"

    cached = await cache_get(cache_key)
    if cached:
        return {"news": cached, "cached": True}

    to_date = datetime.now().strftime("%Y-%m-%d")
    from_date = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
    news = await finnhub.get_news(symbol, from_date, to_date)
    news_data = [n.model_dump() for n in news]

    await cache_set(cache_key, news_data, TTL_NEWS)
    return {"news": news_data, "cached": False}