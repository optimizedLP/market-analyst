// frontend/app/ticker/[symbol]/page.tsx
"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { tickerApi } from "@/lib/api";
import { Navbar } from "@/components/ui/Navbar";
import { PriceHeader } from "@/components/ticker/PriceHeader";
import { StatsGrid } from "@/components/ticker/StatsGrid";
import { PriceChart } from "@/components/ticker/PriceChart";
import { NewsFeed } from "@/components/ticker/NewsFeed";
import { AIAnalysis } from "@/components/ticker/AIAnalysis";
import { LoadingPage } from "@/components/ui/LoadingSpinner";
import { AlertCircle } from "lucide-react";

export default function TickerPage() {
  const { symbol } = useParams<{ symbol: string }>();
  const upperSymbol = symbol?.toUpperCase();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["overview", upperSymbol],
    queryFn: () => tickerApi.getOverview(upperSymbol),
    staleTime: 60_000,
    enabled: !!upperSymbol,
  });

  const isCrypto = data?.asset_type === "crypto";

  return (
    <div className="min-h-screen">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* Loading */}
        {isLoading && <LoadingPage />}

        {/* Error */}
        {isError && !isLoading && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
            <AlertCircle size={32} className="text-[hsl(var(--muted-foreground))]" />
            <p className="text-lg font-medium">Ticker not found</p>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              "{upperSymbol}" could not be found. Check the symbol and try again.
            </p>
            <a href="/" className="text-sm text-[hsl(var(--primary))] hover:underline mt-1">
              ← Back to search
            </a>
          </div>
        )}

        {/* Main content */}
        {data && !isLoading && (
          <>
            {/* Price header */}
            <PriceHeader data={data} />

            {/* Two column layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

              {/* Left column — chart + stats + news */}
              <div className="lg:col-span-2 space-y-4">
                <PriceChart symbol={upperSymbol} isCrypto={isCrypto} />
                <StatsGrid data={data} />
                <NewsFeed symbol={upperSymbol} />
              </div>

              {/* Right column — AI analysis */}
              <div className="lg:col-span-1">
                <AIAnalysis symbol={upperSymbol} />
              </div>

            </div>
          </>
        )}

      </div>
    </div>
  );
}