from fastapi import APIRouter, HTTPException
from datetime import datetime
import asyncio
import math

from app.models.schemas import AnalysisRequest, PortfolioAnalysisRequest
from app.services import finnhub, claude, alphavantage
from app.cache import cache_get, cache_set, TTL_AI_ANALYSIS, TTL_PORTFOLIO

router = APIRouter(prefix="/analyze", tags=["analyze"])


def clean_float(val, fallback=0.0):
    """Convert to float and replace NaN/Infinity with fallback."""
    try:
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return fallback
        return f
    except (TypeError, ValueError):
        return fallback


def clean_holding(h: dict) -> dict:
    """Sanitize all numeric fields in a holding dict."""
    return {
        "symbol": str(h.get("symbol", "")),
        "quantity": clean_float(h.get("quantity")),
        "avg_cost": clean_float(h.get("avg_cost")),
        "current_price": clean_float(h.get("current_price")),
        "pnl": clean_float(h.get("pnl")),
        "pnl_pct": clean_float(h.get("pnl_pct")),
        "total_cost": clean_float(h.get("total_cost")),
        "current_value": clean_float(h.get("current_value")),
        "weight": clean_float(h.get("weight")),
    }


@router.post("/ticker")
async def analyze_ticker(request: AnalysisRequest):
    symbol = request.symbol.upper()
    cache_key = f"ai_analysis:{symbol}"

    if not request.force_refresh:
        cached = await cache_get(cache_key)
        if cached:
            return {
                "analysis": cached["analysis"],
                "cached": True,
                "generated_at": cached.get("generated_at")
            }

    from datetime import timedelta
    to_date = datetime.now().strftime("%Y-%m-%d")
    from_date = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")

    from app.services import finnhub
    quote, overview, news = await asyncio.gather(
        finnhub.get_quote(symbol),
        alphavantage.get_company_overview(symbol),
        finnhub.get_news(symbol, from_date, to_date),
        return_exceptions=True
    )

    quote_data = {}
    if quote and not isinstance(quote, Exception):
        quote_data = quote.model_dump()
    if overview and not isinstance(overview, Exception):
        quote_data.update({
            "high_52w": overview.get("high_52w"),
            "low_52w": overview.get("low_52w"),
            "pe_ratio": overview.get("pe_ratio"),
            "eps": overview.get("eps"),
            "market_cap": overview.get("market_cap"),
        })

    data_bundle = {
        "symbol": symbol,
        "quote": quote_data,
        "profile": overview if overview and not isinstance(overview, Exception) else {},
        "metrics": overview if overview and not isinstance(overview, Exception) else {},
        "financials": {
            "price_target": (overview or {}).get("analyst_target") if overview else None,
        },
        "news": [n.model_dump() for n in news] if news and not isinstance(news, Exception) else [],
    }

    prompt = claude.build_ticker_prompt(data_bundle)
    analysis = await claude.get_analysis(prompt)
    generated_at = datetime.now().isoformat()

    await cache_set(cache_key, {"analysis": analysis, "generated_at": generated_at}, TTL_AI_ANALYSIS)
    return {"analysis": analysis, "cached": False, "generated_at": generated_at}


@router.post("/portfolio")
async def analyze_portfolio(request: PortfolioAnalysisRequest):
    print(f"Portfolio request: {len(request.holdings)} holdings")

    async def fetch_quote_safe(symbol: str):
        try:
            return await asyncio.wait_for(finnhub.get_quote(symbol), timeout=8.0)
        except Exception as e:
            print(f"Quote error for {symbol}: {e}")
            return None

    quotes = await asyncio.gather(
        *[fetch_quote_safe(h.symbol.upper()) for h in request.holdings]
    )

    holdings_with_data = []
    total_cost = 0.0
    current_value = 0.0

    for i, holding in enumerate(request.holdings):
        quote = quotes[i]
        current_price = clean_float(quote.price if quote else holding.avg_cost)
        avg_cost = clean_float(holding.avg_cost)
        quantity = clean_float(holding.quantity)

        total_cost_h = quantity * avg_cost
        current_value_h = quantity * current_price
        pnl = current_value_h - total_cost_h
        pnl_pct = clean_float((pnl / total_cost_h * 100) if total_cost_h > 0 else 0)

        total_cost += total_cost_h
        current_value += current_value_h

        holdings_with_data.append({
            "symbol": holding.symbol.upper(),
            "quantity": quantity,
            "avg_cost": avg_cost,
            "current_price": current_price,
            "pnl": pnl,
            "pnl_pct": pnl_pct,
            "total_cost": total_cost_h,
            "current_value": current_value_h,
            "weight": 0.0,
        })

    # Weights
    for h in holdings_with_data:
        h["weight"] = clean_float((h["current_value"] / current_value * 100) if current_value > 0 else 0)

    total_pnl = clean_float(current_value - total_cost)
    total_pnl_pct = clean_float(((current_value - total_cost) / total_cost * 100) if total_cost > 0 else 0)

    portfolio_data = {
        "total_cost": clean_float(total_cost),
        "current_value": clean_float(current_value),
        "total_pnl": total_pnl,
        "total_pnl_pct": total_pnl_pct,
        "holdings": [clean_holding(h) for h in holdings_with_data],
    }

    print("Calling Claude...")
    prompt = claude.build_portfolio_prompt(portfolio_data)

    try:
        analysis = await asyncio.wait_for(claude.get_analysis(prompt), timeout=55.0)
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Claude timed out. Please try again.")

    print("Claude done. Returning response.")
    generated_at = datetime.now().isoformat()

    # Test JSON serialization before returning
    import json
    response = {
        "analysis": analysis,
        "portfolio_data": portfolio_data,
        "cached": False,
        "generated_at": generated_at,
    }
    try:
        json.dumps(response)
        print("JSON serialization OK")
    except Exception as e:
        print(f"JSON error: {e}")
        raise HTTPException(status_code=500, detail=f"Response serialization failed: {e}")

    return response
