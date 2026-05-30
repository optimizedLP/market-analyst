# backend/app/services/fmp.py
# FMP free tier is very limited — we use it only for forex and commodities
# All equity data now comes from Finnhub + Alpha Vantage

import httpx
from typing import Optional, List
from app.config import get_settings

settings = get_settings()
BASE_URL = "https://financialmodelingprep.com/api/v3"

async def _get(endpoint: str, params: dict = {}) -> dict | list:
    params["apikey"] = settings.fmp_api_key
    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(f"{BASE_URL}{endpoint}", params=params)
        response.raise_for_status()
        return response.json()

async def get_forex_quote(pair: str) -> Optional[dict]:
    """Get forex pair rate — e.g. 'EURUSD'"""
    try:
        data = await _get(f"/fx/{pair}")
        if not data or not isinstance(data, list):
            return None
        return data[0]
    except Exception as e:
        print(f"FMP forex error for {pair}: {e}")
        return None

async def get_commodity_quotes() -> List[dict]:
    """Get commodity prices — gold, oil, silver, etc."""
    try:
        data = await _get("/quotes/commodity")
        return data if isinstance(data, list) else []
    except Exception as e:
        print(f"FMP commodity error: {e}")
        return []