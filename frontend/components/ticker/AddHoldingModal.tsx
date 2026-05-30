"use client";

import { useState } from "react";
import { X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface Holding {
  symbol: string;
  quantity: number;
  avg_cost: number;
  asset_type: string;
}

interface Props {
  onAdd: (holding: Holding) => void;
  onClose: () => void;
}

export function AddHoldingModal({ onAdd, onClose }: Props) {
  const [symbol, setSymbol] = useState("");
  const [quantity, setQuantity] = useState("");
  const [avgCost, setAvgCost] = useState("");
  const [assetType, setAssetType] = useState("stock");
  const [error, setError] = useState("");

  const handleSubmit = () => {
    setError("");
    if (!symbol.trim()) return setError("Symbol is required");
    if (!quantity || Number(quantity) <= 0) return setError("Enter a valid quantity");
    if (!avgCost || Number(avgCost) <= 0) return setError("Enter a valid average cost");

    onAdd({
      symbol: symbol.trim().toUpperCase(),
      quantity: Number(quantity),
      avg_cost: Number(avgCost),
      asset_type: assetType,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-2xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-base">Add Holding</h2>
          <button onClick={onClose} className="text-[hsl(var(--muted-foreground))] hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-[hsl(var(--muted-foreground))] mb-1.5 block">Asset Type</label>
            <div className="flex gap-2">
              {["stock", "crypto", "etf"].map((t) => (
                <button
                  key={t}
                  onClick={() => setAssetType(t)}
                  className={cn(
                    "flex-1 py-2 text-xs rounded-lg border transition-colors capitalize",
                    assetType === t
                      ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]"
                      : "border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:border-white/30"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-[hsl(var(--muted-foreground))] mb-1.5 block">Ticker Symbol</label>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder="e.g. AAPL, BTC, SPY"
              className="w-full bg-[hsl(var(--muted))] border border-[hsl(var(--border))] rounded-lg px-3 py-2.5 text-sm placeholder:text-[hsl(var(--muted-foreground))] focus:outline-none focus:border-[hsl(var(--primary))] transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[hsl(var(--muted-foreground))] mb-1.5 block">Quantity / Shares</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 10"
                min="0"
                step="any"
                className="w-full bg-[hsl(var(--muted))] border border-[hsl(var(--border))] rounded-lg px-3 py-2.5 text-sm placeholder:text-[hsl(var(--muted-foreground))] focus:outline-none focus:border-[hsl(var(--primary))] transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-[hsl(var(--muted-foreground))] mb-1.5 block">Avg Cost (USD)</label>
              <input
                type="number"
                value={avgCost}
                onChange={(e) => setAvgCost(e.target.value)}
                placeholder="e.g. 150.00"
                min="0"
                step="any"
                className="w-full bg-[hsl(var(--muted))] border border-[hsl(var(--border))] rounded-lg px-3 py-2.5 text-sm placeholder:text-[hsl(var(--muted-foreground))] focus:outline-none focus:border-[hsl(var(--primary))] transition-colors"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-400">{error}</p>
          )}

          <button
            onClick={handleSubmit}
            className="w-full bg-[hsl(var(--primary))] hover:opacity-90 text-white rounded-lg py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition-opacity"
          >
            <Plus size={15} />
            Add to Portfolio
          </button>
        </div>
      </div>
    </div>
  );
}
