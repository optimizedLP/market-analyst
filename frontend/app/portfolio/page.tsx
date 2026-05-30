"use client";

import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/ui/Navbar";
import { PortfolioTable } from "@/components/ticker/PortfolioTable";
import { PortfolioAnalysis } from "@/components/ticker/PortfolioAnalysis";
import { AddHoldingModal } from "@/components/ticker/AddHoldingModal";
import { analyzeApi } from "@/lib/api";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { Plus, Upload, TrendingUp, TrendingDown, DollarSign, BarChart2 } from "lucide-react";

interface Holding {
  symbol: string;
  quantity: number;
  avg_cost: number;
  asset_type: string;
}

const STORAGE_KEY = "portfolio_holdings";

function loadHoldings(): Holding[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch { return []; }
}

function saveHoldings(holdings: Holding[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(holdings));
}

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState<Holding[]>(loadHoldings);
  const [showModal, setShowModal] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: portfolioData, isLoading } = useQuery({
    queryKey: ["portfolio-data", holdings.map((h) => h.symbol).join(",")],
    queryFn: () => analyzeApi.analyzePortfolio(holdings, undefined, false),
    enabled: holdings.length > 0,
    staleTime: 300_000,
  });

  const addHolding = (holding: Holding) => {
    const exists = holdings.find((h) => h.symbol === holding.symbol);
    if (exists) {
      const updated = holdings.map((h) =>
        h.symbol === holding.symbol ? holding : h
      );
      setHoldings(updated);
      saveHoldings(updated);
    } else {
      const updated = [...holdings, holding];
      setHoldings(updated);
      saveHoldings(updated);
    }
  };

  const removeHolding = (symbol: string) => {
    const updated = holdings.filter((h) => h.symbol !== symbol);
    setHoldings(updated);
    saveHoldings(updated);
  };

  const handleCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.trim().split("\n");
      const newHoldings: Holding[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim().replace(/"/g, ""));
        const symbol = cols[0]?.toUpperCase();
        const quantity = parseFloat(cols[1]);
        const avg_cost = parseFloat(cols[2]);
        if (symbol && !isNaN(quantity) && !isNaN(avg_cost)) {
          newHoldings.push({ symbol, quantity, avg_cost, asset_type: cols[3] || "stock" });
        }
      }
      if (newHoldings.length > 0) {
        const updated = [...holdings, ...newHoldings];
        setHoldings(updated);
        saveHoldings(updated);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const pd = portfolioData?.portfolio_data;
  const totalCost = pd?.total_cost ?? 0;
  const currentValue = pd?.current_value ?? 0;
  const totalPnl = pd?.total_pnl ?? 0;
  const totalPnlPct = pd?.total_pnl_pct ?? 0;
  const positive = totalPnl >= 0;

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-6">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold">Portfolio</h1>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">
              Track and analyze your holdings with AI
            </p>
          </div>
          <div className="flex gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleCSV}
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 text-sm border border-[hsl(var(--border))] rounded-lg text-[hsl(var(--muted-foreground))] hover:text-white hover:border-white/30 transition-colors"
            >
              <Upload size={14} /> Import CSV
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-[hsl(var(--primary))] hover:opacity-90 text-white rounded-lg transition-opacity"
            >
              <Plus size={14} /> Add Holding
            </button>
          </div>
        </div>

        {holdings.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Total Invested", value: formatCurrency(totalCost), icon: DollarSign, color: "text-white" },
              { label: "Current Value", value: formatCurrency(currentValue), icon: BarChart2, color: "text-white" },
              { label: "Total P&L", value: formatCurrency(Math.abs(totalPnl)), icon: positive ? TrendingUp : TrendingDown, color: positive ? "text-green-400" : "text-red-400" },
              { label: "Return", value: formatPercent(totalPnlPct), icon: positive ? TrendingUp : TrendingDown, color: positive ? "text-green-400" : "text-red-400" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Icon size={13} className={color} />
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">{label}</span>
                </div>
                <p className={`text-lg font-bold ${color}`}>{value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <PortfolioTable
              holdings={holdings}
              enrichedHoldings={pd?.holdings}
              onRemove={removeHolding}
              isLoading={isLoading}
            />
            {holdings.length > 0 && (
              <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] font-medium mb-2">CSV Import Format</p>
                <pre className="text-xs text-[hsl(var(--muted-foreground))]/70 bg-[hsl(var(--muted))] rounded-lg p-3 overflow-x-auto">
{`symbol,quantity,avg_cost,asset_type
AAPL,10,150.00,stock
BTC,0.5,45000,crypto
SPY,5,420.00,etf`}
                </pre>
              </div>
            )}
          </div>
          <div className="lg:col-span-1">
            <PortfolioAnalysis holdings={holdings} />
          </div>
        </div>

      </div>

      {showModal && (
        <AddHoldingModal onAdd={addHolding} onClose={() => setShowModal(false)} />
      )}
    </div>
  );
}
