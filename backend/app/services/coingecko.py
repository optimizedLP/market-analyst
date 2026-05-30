# backend/app/services/coingecko.py

import httpx
from typing import Optional, List
from app.config import get_settings

settings = get_settings()
BASE_URL = "https://api.coingecko.com/api/v3"

# Map common crypto symbols to CoinGecko IDs
SYMBOL_TO_ID = {
    "BTC": "bitcoin",
    "ETH": "ethereum",
    "BNB": "binancecoin",
    "SOL": "solana",
    "XRP": "ripple",
    "ADA": "cardano",
    "DOGE": "dogecoin",
    "AVAX": "avalanche-2",
    "DOT": "polkadot",
    "MATIC": "matic-network",
    "LINK": "chainlink",
    "UNI": "uniswap",
    "LTC": "litecoin",
    "ATOM": "cosmos",
    "USDT": "tether",
    "USDC": "usd-coin",
}

async def _get(endpoint: str, params: dict = {}) -> dict | list:
    headers = {
        "accept": "application/json",
        "x-cg-demo-api-key": settings.coingecko_api_key,
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(
            f"{BASE_URL}{endpoint}",
            params=params,
            headers=headers
        )
        response.raise_for_status()
        return response.json()

def symbol_to_id(symbol: str) -> str:
    return SYMBOL_TO_ID.get(symbol.upper(), symbol.lower())

async def get_coin_data(symbol: str) -> Optional[dict]:
    coin_id = symbol_to_id(symbol)
    try:
        data = await _get(f"/coins/{coin_id}", {
            "localization": "false",
            "tickers": "false",
            "market_data": "true",
            "community_data": "false",
            "developer_data": "false",
        })
        if not data:
            return None
        market = data.get("market_data", {})
        return {
            "symbol": symbol.upper(),
            "name": data.get("name", ""),
            "price": market.get("current_price", {}).get("usd", 0),
            "change_24h": market.get("price_change_percentage_24h", 0),
            "change_7d": market.get("price_change_percentage_7d", 0),
            "change_30d": market.get("price_change_percentage_30d", 0),
            "market_cap": market.get("market_cap", {}).get("usd", 0),
            "volume_24h": market.get("total_volume", {}).get("usd", 0),
            "high_24h": market.get("high_24h", {}).get("usd", 0),
            "low_24h": market.get("low_24h", {}).get("usd", 0),
            "ath": market.get("ath", {}).get("usd", 0),
            "ath_change_pct": market.get("ath_change_percentage", {}).get("usd", 0),
            "circulating_supply": market.get("circulating_supply", 0),
            "total_supply": market.get("total_supply"),
            "market_cap_rank": data.get("market_cap_rank", 0),
            "description": data.get("description", {}).get("en", "")[:500],
            "logo": data.get("image", {}).get("large", ""),
        }
    except Exception as e:
        print(f"CoinGecko coin data error for {symbol}: {e}")
        return None

async def get_coin_history(symbol: str, days: int = 30) -> List[dict]:
    coin_id = symbol_to_id(symbol)
    try:
        data = await _get(f"/coins/{coin_id}/market_chart", {
            "vs_currency": "usd",
            "days": days,
            "interval": "daily" if days > 90 else "hourly",
        })
        if not data or "prices" not in data:
            return []
        candles = []
        prices = data["prices"]
        for i in range(len(prices)):
            ts = prices[i][0] // 1000  # convert ms to seconds
            candles.append({
                "time": ts,
                "price": prices[i][1],
                "volume": data["total_volumes"][i][1] if data.get("total_volumes") else 0,
            })
        return candles
    except Exception as e:
        print(f"CoinGecko history error for {symbol}: {e}")
        return []

async def get_top_coins(limit: int = 20) -> List[dict]:
    try:
        data = await _get("/coins/markets", {
            "vs_currency": "usd",
            "order": "market_cap_desc",
            "per_page": limit,
            "page": 1,
            "sparkline": False,
        })
        return data if isinstance(data, list) else []
    except Exception as e:
        print(f"CoinGecko top coins error: {e}")
        return []