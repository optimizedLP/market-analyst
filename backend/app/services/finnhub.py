# backend/app/services/finnhub.py

import httpx
from typing import Optional, List
from app.config import get_settings
from app.models.schemas import QuoteData, CompanyProfile, OHLCVCandle, NewsItem

settings = get_settings()
BASE_URL = "https://finnhub.io/api/v1"

async def _get(endpoint: str, params: dict) -> dict:
    params["token"] = settings.finnhub_api_key
    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(f"{BASE_URL}{endpoint}", params=params)
        response.raise_for_status()
        return response.json()

async def get_quote(symbol: str) -> Optional[QuoteData]:
    try:
        data = await _get("/quote", {"symbol": symbol})
        if not data or data.get("c") == 0:
            return None
        return QuoteData(
            symbol=symbol,
            price=data["c"],
            change=data["d"],
            change_pct=data["dp"],
            high=data["h"],
            low=data["l"],
            open=data["o"],
            prev_close=data["pc"],
            timestamp=data.get("t"),
        )
    except Exception as e:
        print(f"Finnhub quote error for {symbol}: {e}")
        return None

async def get_company_profile(symbol: str) -> Optional[CompanyProfile]:
    try:
        data = await _get("/stock/profile2", {"symbol": symbol})
        if not data or not data.get("name"):
            return None
        return CompanyProfile(
            symbol=symbol,
            name=data.get("name", ""),
            exchange=data.get("exchange", ""),
            industry=data.get("finnhubIndustry", ""),
            sector=data.get("finnhubIndustry", ""),
            market_cap=data.get("marketCapitalization"),
            pe_ratio=data.get("peBasicExclExtraTTM"),
            beta=data.get("beta"),
            high_52w=data.get("52WeekHigh"),
            low_52w=data.get("52WeekLow"),
            description=data.get("description", ""),
            logo=data.get("logo", ""),
            website=data.get("weburl", ""),
            ipo_date=data.get("ipo", ""),
            employees=data.get("employeeTotal"),
        )
    except Exception as e:
        print(f"Finnhub profile error for {symbol}: {e}")
        return None

async def get_candles(symbol: str, resolution: str, from_ts: int, to_ts: int) -> List[OHLCVCandle]:
    try:
        data = await _get("/stock/candle", {
            "symbol": symbol,
            "resolution": resolution,
            "from": from_ts,
            "to": to_ts,
        })

        # Print for debugging
        print(f"Finnhub candles response for {symbol}: status={data.get('s')}, keys={list(data.keys())}")

        if not data or data.get("s") == "no_data":
            print(f"No candle data for {symbol} with resolution={resolution}")
            return []

        if "c" not in data:
            print(f"Unexpected candle response format: {data}")
            return []

        candles = []
        for i in range(len(data["c"])):
            candles.append(OHLCVCandle(
                time=data["t"][i],
                open=data["o"][i],
                high=data["h"][i],
                low=data["l"][i],
                close=data["c"][i],
                volume=data["v"][i] if data.get("v") else None,
            ))
        print(f"Returned {len(candles)} candles for {symbol}")
        return candles
    except Exception as e:
        print(f"Finnhub candles error for {symbol}: {e}")
        return []

async def get_news(symbol: str, from_date: str, to_date: str) -> List[NewsItem]:
    try:
        data = await _get("/company-news", {
            "symbol": symbol,
            "from": from_date,
            "to": to_date,
        })
        if not data:
            return []
        news = []
        for item in data[:15]:  # cap at 15 articles
            news.append(NewsItem(
                id=str(item.get("id", "")),
                headline=item.get("headline", ""),
                summary=item.get("summary", ""),
                source=item.get("source", ""),
                url=item.get("url", ""),
                published_at=item.get("datetime", 0),
            ))
        return news
    except Exception as e:
        print(f"Finnhub news error for {symbol}: {e}")
        return []

async def get_basic_financials(symbol: str) -> dict:
    try:
        data = await _get("/stock/metric", {
            "symbol": symbol,
            "metric": "all",
        })
        return data.get("metric", {})
    except Exception as e:
        print(f"Finnhub financials error for {symbol}: {e}")
        return {}