# backend/app/services/claude.py

import anthropic
import httpx
from app.config import get_settings

settings = get_settings()

def get_client():
    """Create a fresh async client for each call — avoids connection pool issues."""
    return anthropic.AsyncAnthropic(
        api_key=settings.anthropic_api_key,
        http_client=httpx.AsyncClient(
            timeout=httpx.Timeout(60.0, connect=10.0),
            limits=httpx.Limits(max_connections=10, max_keepalive_connections=5),
        )
    )


def build_ticker_prompt(data: dict) -> str:
    news_text = ""
    if data.get("news"):
        for item in data["news"][:5]:
            news_text += f"- {item.get('headline', '')} ({item.get('source', '')})\n"
    else:
        news_text = "No recent news available.\n"

    metrics = data.get("metrics") or {}
    profile = data.get("profile") or {}
    quote = data.get("quote") or {}

    def fmt(val, decimals=2):
        try:
            return f"{float(val):.{decimals}f}" if val is not None else "N/A"
        except (TypeError, ValueError):
            return "N/A"

    def fmt_large(val):
        try:
            v = float(val)
            if v >= 1_000_000_000_000: return f"${v/1_000_000_000_000:.2f}T"
            if v >= 1_000_000_000: return f"${v/1_000_000_000:.2f}B"
            if v >= 1_000_000: return f"${v/1_000_000:.2f}M"
            return f"${v:.2f}"
        except (TypeError, ValueError):
            return "N/A"

    high_52w = quote.get("high_52w") or profile.get("high_52w")
    low_52w = quote.get("low_52w") or profile.get("low_52w")
    market_cap = quote.get("market_cap") or profile.get("market_cap")

    return f"""You are a senior financial analyst. Analyze the following market data for {data['symbol']} and provide a clear, structured analysis for a retail investor.

Structure your response in these exact sections using markdown:
## Performance Summary
## Key Drivers
## Risk Factors
## Outlook
## Strategy

MARKET DATA:
Symbol: {data['symbol']} | Company: {profile.get('name', 'N/A')}
Price: ${fmt(quote.get('price'))} | Change: {fmt(quote.get('change_pct'))}%
52w High: ${fmt(high_52w)} | 52w Low: ${fmt(low_52w)}
Market Cap: {fmt_large(market_cap)}
Sector: {profile.get('sector', 'N/A')}

FUNDAMENTALS:
P/E: {fmt(metrics.get('pe_ratio') or quote.get('pe_ratio'))}
EPS: ${fmt(quote.get('eps'))}

NEWS:
{news_text}"""


def build_portfolio_prompt(data: dict) -> str:
    holdings_text = ""
    for h in data.get("holdings", []):
        holdings_text += (
            f"- {h['symbol']}: {h['quantity']} shares @ ${h['avg_cost']:.2f} | "
            f"Current: ${h['current_price']:.2f} | "
            f"P&L: ${h['pnl']:.2f} ({h['pnl_pct']:.1f}%) | "
            f"{h['weight']:.1f}% of portfolio\n"
        )

    return f"""You are a portfolio advisor. Analyze these holdings briefly.

Sections (use ## headers):
## Portfolio Overview
## Diversification
## Holdings Analysis
## Action Items

PORTFOLIO:
Invested: ${data['total_cost']:.2f} | Value: ${data['current_value']:.2f} | Return: {data['total_pnl_pct']:.2f}%

{holdings_text}"""


async def get_analysis(prompt: str) -> str:
    """Create fresh client per call to avoid connection pool issues."""
    client = get_client()
    try:
        message = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1000,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text
    finally:
        await client._client.aclose()