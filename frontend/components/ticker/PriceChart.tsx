"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createChart, ColorType, CrosshairMode } from "lightweight-charts";
import { tickerApi } from "@/lib/api";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { cn } from "@/lib/utils";

const PERIODS = ["1d", "1w", "1m", "3m", "1y", "5y"];

interface Props {
  symbol: string;
  isCrypto?: boolean;
}

export function PriceChart({ symbol, isCrypto = false }: Props) {
  const [period, setPeriod] = useState("1m");
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["chart", symbol, period],
    queryFn: () => tickerApi.getChart(symbol, period),
    staleTime: 300_000,
    retry: 1,
  });

  // Create chart once
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "rgba(255,255,255,0.5)",
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.06)" },
        horzLines: { color: "rgba(255,255,255,0.06)" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: "rgba(255,255,255,0.1)" },
      timeScale: {
        borderColor: "rgba(255,255,255,0.1)",
        timeVisible: true,
        secondsVisible: false,
      },
      width: containerRef.current.clientWidth,
      height: 320,
      handleScroll: true,
      handleScale: true,
    });

    chartRef.current = chart;

    const ro = new ResizeObserver(() => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [symbol]);

  // Load data into chart
  useEffect(() => {
    if (!chartRef.current || !data?.data?.length) return;

    const chart = chartRef.current;
    const candles = data.data;

    // Remove previous series
    if (seriesRef.current) {
      try { chart.removeSeries(seriesRef.current); } catch (_) {}
      seriesRef.current = null;
    }

    const hasOHLC = candles[0] && "open" in candles[0] && candles[0].open != null && Number(candles[0].open) !== 0;

    if (hasOHLC) {
      const formatted = candles
        .filter((c) => c.open && c.high && c.low && c.close)
        .map((c) => ({ time: c.time, open: Number(c.open), high: Number(c.high), low: Number(c.low), close: Number(c.close) }))
        .sort((a, b) => a.time - b.time);

      if (!formatted.length) return;

      const s = chart.addCandlestickSeries({
        upColor: "#22c55e",
        downColor: "#ef4444",
        borderUpColor: "#22c55e",
        borderDownColor: "#ef4444",
        wickUpColor: "#22c55e",
        wickDownColor: "#ef4444",
      });
      s.setData(formatted);
      seriesRef.current = s;
    } else {
      const formatted = candles
        .filter((c) => c.price != null)
        .map((c) => ({ time: c.time, value: Number(c.price) }))
        .sort((a, b) => a.time - b.time);

      if (!formatted.length) return;

      const s = chart.addAreaSeries({
        lineColor: "#22c55e",
        topColor: "rgba(34,197,94,0.25)",
        bottomColor: "rgba(34,197,94,0)",
        lineWidth: 2,
      });
      s.setData(formatted);
      seriesRef.current = s;
    }

    chart.timeScale().fitContent();
  }, [data]);

  return (
    <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 mb-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wide">
          Price Chart
        </h2>
        <div className="flex gap-1">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                "px-2.5 py-1 text-xs rounded-md transition-colors",
                period === p
                  ? "bg-[hsl(var(--primary))] text-white"
                  : "text-[hsl(var(--muted-foreground))] hover:text-white hover:bg-[hsl(var(--muted))]"
              )}
            >
              {p.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="relative" style={{ minHeight: 320 }}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <LoadingSpinner />
          </div>
        )}
        {isError && !isLoading && (
          <div className="h-[320px] flex flex-col items-center justify-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
            <p>Chart data unavailable</p>
            <p className="text-xs">Alpha Vantage free tier: 25 calls/day. Try again tomorrow or upgrade.</p>
          </div>
        )}
        <div ref={containerRef} className={cn("w-full", isError && "hidden")} />
      </div>
    </div>
  );
}
