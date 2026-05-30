// frontend/components/ticker/StatsGrid.tsx

import { formatCurrency, formatLargeNumber, formatNumber, formatPercent } from "@/lib/utils";
import type { TickerOverview } from "@/lib/api";

interface Props {
  data: TickerOverview;
}

interface StatItem {
  label: string;
  value: string;
}

export function StatsGrid({ data }: Props) {
  const { quote, profile } = data;

  const stats: StatItem[] = [
    { label: "Open",          value: formatCurrency(quote?.open) },
    { label: "Prev Close",    value: formatCurrency(quote?.prev_close) },
    { label: "Day High",      value: formatCurrency(quote?.high) },
    { label: "Day Low",       value: formatCurrency(quote?.low) },
    { label: "52w High",      value: formatCurrency(profile?.high_52w) },
    { label: "52w Low",       value: formatCurrency(profile?.low_52w) },
    { label: "Market Cap",    value: formatLargeNumber(profile?.market_cap) },
    { label: "P/E Ratio",     value: formatNumber(profile?.pe_ratio) },
    { label: "EPS",           value: formatCurrency(profile?.eps) },
    { label: "Beta",          value: formatNumber(profile?.beta) },
    { label: "Div Yield",     value: profile?.dividend_yield ? formatPercent(profile.dividend_yield * 100) : "N/A" },
    { label: "Analyst Target",value: formatCurrency(profile?.analyst_target) },
    { label: "Revenue TTM",   value: formatLargeNumber(profile?.revenue_ttm) },
    { label: "Profit Margin", value: profile?.profit_margin ? formatPercent(profile.profit_margin * 100) : "N/A" },
    { label: "ROE",           value: profile?.return_on_equity ? formatPercent(profile.return_on_equity * 100) : "N/A" },
    { label: "Debt / Equity", value: formatNumber(profile?.debt_to_equity) },
  ].filter(s => s.value !== "N/A" && s.value !== "$0.00");

  if (stats.length === 0) return null;

  return (
    <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 mb-4">
      <h2 className="text-sm font-medium mb-3 text-[hsl(var(--muted-foreground))] uppercase tracking-wide">
        Key Statistics
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-0.5">
            <span className="text-xs text-[hsl(var(--muted-foreground))]">{label}</span>
            <span className="text-sm font-medium">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}