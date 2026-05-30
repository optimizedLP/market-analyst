"use client";

import { formatCurrency, formatPercent } from "@/lib/utils";
import { TrendingUp, TrendingDown, Trash2, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";

interface Holding {
  symbol: string;
  quantity: number;
  avg_cost: number;
  asset_type: string;
}

interface HoldingWithData {
  symbol: string;
  quantity: number;
  avg_cost: number;
  current_price: number;
  pnl: number;
  pnl_pct: number;
  weight: number;
  total_cost: number;
  current_value: number;
}

interface Props {
  holdings: Holding[];
  enrichedHoldings?: HoldingWithData[];
  onRemove: (symbol: string) => void;
  isLoading?: boolean;
}

export function PortfolioTable({ holdings, enrichedHoldings, onRemove, isLoading }: Props) {
  const router = useRouter();

  if (holdings.length === 0) {
    return (
      <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-12 text-center">
        <p className="text-[hsl(var(--muted-foreground))] text-sm">No holdings yet. Add your first position above.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[hsl(var(--border))]">
              {["Symbol", "Qty", "Avg Cost", "Current Price", "Value", "P&L", "Weight", ""].map((h) => (
                <th key={h} className="text-left text-xs text-[hsl(var(--muted-foreground))] font-medium px-4 py-3 first:pl-5 last:pr-5">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {holdings.map((holding) => {
              const enriched = enrichedHoldings?.find((e) => e.symbol === holding.symbol);
              const positive = enriched ? enriched.pnl >= 0 : null;

              return (
                <tr
                  key={holding.symbol}
                  className="border-b border-[hsl(var(--border))]/50 hover:bg-[hsl(var(--muted))]/50 transition-colors last:border-0"
                >
                  <td className="px-4 py-3 pl-5">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => router.push(`/ticker/${holding.symbol}`)}
                        className="font-semibold text-white hover:text-[hsl(var(--primary))] transition-colors flex items-center gap-1"
                      >
                        {holding.symbol}
                        <ExternalLink size={11} className="opacity-50" />
                      </button>
                      <span className="text-xs text-[hsl(var(--muted-foreground))] capitalize">{holding.asset_type}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[hsl(var(--muted-foreground))]">{holding.quantity}</td>
                  <td className="px-4 py-3 text-[hsl(var(--muted-foreground))]">{formatCurrency(holding.avg_cost)}</td>
                  <td className="px-4 py-3">
                    {isLoading ? (
                      <span className="text-[hsl(var(--muted-foreground))]">—</span>
                    ) : enriched ? (
                      formatCurrency(enriched.current_price)
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {enriched ? formatCurrency(enriched.current_value) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {enriched ? (
                      <div className={`flex items-center gap-1 ${positive ? "text-green-400" : "text-red-400"}`}>
                        {positive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                        <span>{formatCurrency(Math.abs(enriched.pnl))}</span>
                        <span className="text-xs opacity-75">({formatPercent(enriched.pnl_pct)})</span>
                      </div>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 text-[hsl(var(--muted-foreground))]">
                    {enriched ? `${enriched.weight.toFixed(1)}%` : "—"}
                  </td>
                  <td className="px-4 py-3 pr-5">
                    <button
                      onClick={() => onRemove(holding.symbol)}
                      className="text-[hsl(var(--muted-foreground))] hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
