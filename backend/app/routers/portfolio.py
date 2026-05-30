# backend/app/routers/portfolio.py

from fastapi import APIRouter, HTTPException, UploadFile, File
from app.models.schemas import PortfolioImport, Holding, HoldingWithData, PortfolioSummary
from app.services import finnhub, coingecko
import asyncio
import csv
import io

router = APIRouter(prefix="/portfolio", tags=["portfolio"])

CRYPTO_SYMBOLS = {"BTC", "ETH", "BNB", "SOL", "XRP", "ADA", "DOGE", "AVAX", "DOT", "MATIC", "LINK", "UNI", "LTC", "ATOM"}

def is_crypto(symbol: str) -> bool:
    return symbol.upper() in CRYPTO_SYMBOLS


@router.post("/import/manual")
async def import_portfolio_manual(portfolio: PortfolioImport):
    """Accept a list of holdings and return enriched portfolio data."""
    return await _build_portfolio_summary(portfolio.holdings)


@router.post("/import/csv")
async def import_portfolio_csv(file: UploadFile = File(...)):
    """
    Accept a CSV file with columns: symbol, quantity, avg_cost
    Optional column: asset_type (stock/crypto/etf)
    """
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a CSV")

    contents = await file.read()
    decoded = contents.decode("utf-8")
    reader = csv.DictReader(io.StringIO(decoded))

    holdings = []
    errors = []

    for i, row in enumerate(reader):
        try:
            # Normalize column names (handle different capitalizations)
            row = {k.strip().lower(): v.strip() for k, v in row.items()}

            symbol = row.get("symbol", "").upper()
            quantity = float(row.get("quantity", row.get("qty", row.get("shares", 0))))
            avg_cost = float(row.get("avg_cost", row.get("average_cost", row.get("cost", row.get("price", 0)))))
            asset_type = row.get("asset_type", row.get("type", "stock")).lower()

            if not symbol or quantity <= 0 or avg_cost <= 0:
                errors.append(f"Row {i+2}: invalid data — symbol={symbol}, qty={quantity}, cost={avg_cost}")
                continue

            holdings.append(Holding(
                symbol=symbol,
                quantity=quantity,
                avg_cost=avg_cost,
                asset_type=asset_type,
            ))
        except (ValueError, KeyError) as e:
            errors.append(f"Row {i+2}: {str(e)}")

    if not holdings:
        raise HTTPException(
            status_code=400,
            detail=f"No valid holdings found. Errors: {errors[:5]}"
        )

    summary = await _build_portfolio_summary(holdings)
    return {**summary, "parse_errors": errors}


@router.post("/summary")
async def get_portfolio_summary(portfolio: PortfolioImport):
    """Get current value and P&L for a list of holdings."""
    return await _build_portfolio_summary(portfolio.holdings)


async def _build_portfolio_summary(holdings: list[Holding]) -> dict:
    """Core logic: fetch prices and calculate portfolio metrics."""

    # Separate crypto and equity holdings
    equity_holdings = [h for h in holdings if not is_crypto(h.symbol)]
    crypto_holdings = [h for h in holdings if is_crypto(h.symbol)]

    # Fetch all prices in parallel
    equity_tasks = [finnhub.get_quote(h.symbol.upper()) for h in equity_holdings]
    crypto_tasks = [coingecko.get_coin_data(h.symbol.upper()) for h in crypto_holdings]

    equity_quotes, crypto_data = await asyncio.gather(
        asyncio.gather(*equity_tasks, return_exceptions=True),
        asyncio.gather(*crypto_tasks, return_exceptions=True),
    )

    enriched_holdings = []
    total_cost = 0.0
    current_value = 0.0

    # Process equities
    for i, holding in enumerate(equity_holdings):
        quote = equity_quotes[i]
        if isinstance(quote, Exception) or quote is None:
            current_price = holding.avg_cost  # fallback to cost if fetch fails
            name = holding.symbol
        else:
            current_price = quote.price
            name = holding.symbol

        total_cost_h = holding.quantity * holding.avg_cost
        current_value_h = holding.quantity * current_price
        pnl = current_value_h - total_cost_h
        pnl_pct = (pnl / total_cost_h * 100) if total_cost_h > 0 else 0.0

        total_cost += total_cost_h
        current_value += current_value_h

        enriched_holdings.append({
            "symbol": holding.symbol.upper(),
            "name": name,
            "quantity": holding.quantity,
            "avg_cost": holding.avg_cost,
            "current_price": current_price,
            "total_cost": total_cost_h,
            "current_value": current_value_h,
            "pnl": pnl,
            "pnl_pct": pnl_pct,
            "weight": 0.0,  # calculated after
            "asset_type": holding.asset_type,
        })

    # Process crypto
    for i, holding in enumerate(crypto_holdings):
        data = crypto_data[i]
        if isinstance(data, Exception) or data is None:
            current_price = holding.avg_cost
            name = holding.symbol
        else:
            current_price = data.get("price", holding.avg_cost)
            name = data.get("name", holding.symbol)

        total_cost_h = holding.quantity * holding.avg_cost
        current_value_h = holding.quantity * current_price
        pnl = current_value_h - total_cost_h
        pnl_pct = (pnl / total_cost_h * 100) if total_cost_h > 0 else 0.0

        total_cost += total_cost_h
        current_value += current_value_h

        enriched_holdings.append({
            "symbol": holding.symbol.upper(),
            "name": name,
            "quantity": holding.quantity,
            "avg_cost": holding.avg_cost,
            "current_price": current_price,
            "total_cost": total_cost_h,
            "current_value": current_value_h,
            "pnl": pnl,
            "pnl_pct": pnl_pct,
            "weight": 0.0,
            "asset_type": holding.asset_type,
        })

    # Calculate weights now that we have total_value
    for h in enriched_holdings:
        h["weight"] = (h["current_value"] / current_value * 100) if current_value > 0 else 0.0

    # Sort by portfolio weight descending
    enriched_holdings.sort(key=lambda x: x["weight"], reverse=True)

    total_pnl = current_value - total_cost
    total_pnl_pct = (total_pnl / total_cost * 100) if total_cost > 0 else 0.0

    # Best and worst performers
    sorted_by_pnl = sorted(enriched_holdings, key=lambda x: x["pnl_pct"], reverse=True)
    best = sorted_by_pnl[0] if sorted_by_pnl else None
    worst = sorted_by_pnl[-1] if len(sorted_by_pnl) > 1 else None

    return {
        "total_cost": round(total_cost, 2),
        "current_value": round(current_value, 2),
        "total_pnl": round(total_pnl, 2),
        "total_pnl_pct": round(total_pnl_pct, 2),
        "best_performer": {"symbol": best["symbol"], "pnl_pct": round(best["pnl_pct"], 2)} if best else None,
        "worst_performer": {"symbol": worst["symbol"], "pnl_pct": round(worst["pnl_pct"], 2)} if worst else None,
        "holdings": enriched_holdings,
        "holdings_count": len(enriched_holdings),
    }