import { formatCurrency, formatPercent, isPositive } from "@/lib/utils";
import { TrendingUp, TrendingDown, ExternalLink } from "lucide-react";
import type { TickerOverview } from "@/lib/api";

interface Props {
  data: TickerOverview;
}

export function PriceHeader({ data }: Props) {
  const { quote, profile, symbol, asset_type } = data;
  const positive = isPositive(quote?.change_pct);

  return (
    <div className="border-b border-[hsl(var(--border))] pb-6 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">

        <div className="flex items-start gap-4">
          {profile?.logo && (
            <img
              src={profile.logo}
              alt={profile.name}
              className="w-12 h-12 rounded-xl object-contain bg-white/5 p-1 border border-[hsl(var(--border))]"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          )}
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h1 className="text-2xl font-bold">{symbol}</h1>
              <span className="text-xs px-2 py-0.5 rounded border border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] uppercase">
                {asset_type}
              </span>
              {profile?.exchange && (
                <span className="text-xs text-[hsl(var(--muted-foreground))]">
                  {profile.exchange}
                </span>
              )}
            </div>
            <p className="text-[hsl(var(--muted-foreground))] text-sm">
              {profile?.name || symbol}
              {profile?.sector && (
                <span className="ml-2 text-xs opacity-60">· {profile.sector}</span>
              )}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-3xl font-bold mb-1">
            {formatCurrency(quote?.price)}
          </div>
          <div className={`flex items-center gap-1.5 sm:justify-end text-sm font-medium ${positive ? "text-green-400" : "text-red-400"}`}>
            {positive ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
            <span>{formatCurrency(Math.abs(quote?.change ?? 0))}</span>
            <span>({formatPercent(quote?.change_pct)})</span>
            <span className="text-[hsl(var(--muted-foreground))] font-normal text-xs ml-1">today</span>
          </div>
        </div>
      </div>

      {profile?.description && (
        <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))] leading-relaxed max-w-3xl line-clamp-2">
          {profile.description}
        </p>
      )}

      {profile?.website && (
        <a
          href={profile.website}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 mt-2 text-xs text-[hsl(var(--primary))] hover:underline"
        >
          {profile.website.replace(/^https?:\/\//, "")}
          <ExternalLink size={11} />
        </a>
      )}
    </div>
  );
}
