// frontend/app/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, TrendingUp, BarChart2, Brain, Briefcase, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";

const POPULAR = ["AAPL", "MSFT", "TSLA", "NVDA", "BTC", "ETH", "AMZN", "GOOGL", "META", "SPY"];

export default function HomePage() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const symbol = query.trim().toUpperCase();
    if (symbol) router.push(`/ticker/${symbol}`);
  };

  const go = (symbol: string) => router.push(`/ticker/${symbol}`);

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero */}
      <div className="max-w-4xl mx-auto px-4 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[hsl(var(--border))] 
                        bg-[hsl(var(--muted))] text-xs text-[hsl(var(--muted-foreground))] mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          AI-powered analysis — stocks, crypto, forex & commodities
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          Understand any market,{" "}
          <span className="text-[hsl(var(--primary))]">instantly</span>
        </h1>

        <p className="text-[hsl(var(--muted-foreground))] text-lg mb-10 max-w-2xl mx-auto">
          Deep-dive analysis on any ticker. AI-generated insights on performance,
          risk factors, outlook, and buy/sell strategy — in plain English.
        </p>

        {/* Search */}
        <form onSubmit={handleSearch} className="max-w-lg mx-auto mb-6">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Enter any ticker — AAPL, BTC, TSLA..."
              className="w-full bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl
                         pl-11 pr-4 py-3.5 text-base placeholder:text-[hsl(var(--muted-foreground))]
                         focus:outline-none focus:border-[hsl(var(--primary))] transition-colors"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-[hsl(var(--primary))] 
                         hover:opacity-90 text-white rounded-lg px-4 py-2 text-sm font-medium 
                         flex items-center gap-1.5 transition-opacity"
            >
              Analyze <ArrowRight size={13} />
            </button>
          </div>
        </form>

        {/* Popular tickers */}
        <div className="flex flex-wrap justify-center gap-2">
          {POPULAR.map(ticker => (
            <button
              key={ticker}
              onClick={() => go(ticker)}
              className="px-3 py-1.5 text-sm border border-[hsl(var(--border))] bg-[hsl(var(--muted))]
                         hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]
                         rounded-lg transition-colors text-[hsl(var(--muted-foreground))]"
            >
              {ticker}
            </button>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="max-w-5xl mx-auto px-4 pb-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: BarChart2, title: "Price Analysis", desc: "Interactive charts across all timeframes with volume data" },
          { icon: Brain, title: "AI Insights", desc: "Plain-English explanations of performance, drivers, and risks" },
          { icon: TrendingUp, title: "Outlook & Strategy", desc: "Buy/hold/sell signals with price levels to watch" },
          { icon: Briefcase, title: "Portfolio Analysis", desc: "Import your holdings and get an AI-generated portfolio report" },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title}
            className="p-5 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] 
                       hover:border-[hsl(var(--primary))]/40 transition-colors">
            <div className="w-9 h-9 rounded-lg bg-[hsl(var(--primary))]/10 flex items-center justify-center mb-3">
              <Icon size={17} className="text-[hsl(var(--primary))]" />
            </div>
            <h3 className="font-medium text-sm mb-1">{title}</h3>
            <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}