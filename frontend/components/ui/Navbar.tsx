// frontend/components/ui/Navbar.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, TrendingUp, X } from "lucide-react";

export function Navbar() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const symbol = query.trim().toUpperCase();
    if (symbol) {
      router.push(`/ticker/${symbol}`);
      setQuery("");
    }
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/90 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">

        {/* Logo */}
        <a href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-md bg-[hsl(var(--primary))] flex items-center justify-center">
            <TrendingUp size={15} className="text-white" />
          </div>
          <span className="font-semibold text-sm hidden sm:block">
            MarketAnalyst
          </span>
        </a>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ticker — AAPL, BTC, EUR/USD..."
              className="w-full bg-[hsl(var(--muted))] border border-[hsl(var(--border))] rounded-lg 
                         pl-9 pr-9 py-2 text-sm placeholder:text-[hsl(var(--muted-foreground))]
                         focus:outline-none focus:border-[hsl(var(--primary))] transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))] hover:text-white"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </form>

        {/* Nav links */}
        <div className="flex items-center gap-1 shrink-0">
          <a href="/portfolio"
            className="px-3 py-1.5 text-sm text-[hsl(var(--muted-foreground))] 
                       hover:text-white hover:bg-[hsl(var(--muted))] rounded-md transition-colors">
            Portfolio
          </a>
          <a href="/markets"
            className="px-3 py-1.5 text-sm text-[hsl(var(--muted-foreground))] 
                       hover:text-white hover:bg-[hsl(var(--muted))] rounded-md transition-colors">
            Markets
          </a>
        </div>

      </div>
    </nav>
  );
}