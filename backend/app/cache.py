# backend/app/cache.py

import redis.asyncio as redis
import json
from typing import Any, Optional
from app.config import get_settings

settings = get_settings()

# TTL constants (in seconds)
TTL_QUOTE = 60            # 1 minute  - real-time prices
TTL_NEWS = 900            # 15 minutes - news feed
TTL_OHLCV_INTRADAY = 300  # 5 minutes  - intraday chart data
TTL_OHLCV_HISTORY = 21600 # 6 hours    - historical chart data
TTL_FUNDAMENTALS = 86400  # 24 hours   - P/E, revenue, ratios
TTL_AI_ANALYSIS = 86400   # 24 hours   - Claude ticker analysis
TTL_PORTFOLIO = 21600     # 6 hours    - Claude portfolio report
TTL_CRYPTO = 120          # 2 minutes  - crypto prices
TTL_FOREX = 3600          # 1 hour     - forex rates

_redis_client = None

async def get_redis():
    global _redis_client
    if _redis_client is None:
        try:
            _redis_client = redis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True
            )
            await _redis_client.ping()
        except Exception:
            # Redis not available - run without cache in development
            _redis_client = None
    return _redis_client

async def cache_get(key: str) -> Optional[Any]:
    r = await get_redis()
    if r is None:
        return None
    try:
        value = await r.get(key)
        if value:
            return json.loads(value)
    except Exception:
        pass
    return None

async def cache_set(key: str, value: Any, ttl: int) -> None:
    r = await get_redis()
    if r is None:
        return
    try:
        await r.setex(key, ttl, json.dumps(value))
    except Exception:
        pass

async def cache_delete(key: str) -> None:
    r = await get_redis()
    if r is None:
        return
    try:
        await r.delete(key)
    except Exception:
        pass