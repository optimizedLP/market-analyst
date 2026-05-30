// frontend/components/ticker/AIAnalysis.tsx
"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { analyzeApi } from "@/lib/api";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Brain, RefreshCw, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  symbol: string;
}

function parseMarkdown(text: string): string {
  return text
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hul])/gm, '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');
}

export function AIAnalysis({ symbol }: Props) {
  const [forceRefresh, setForceRefresh] = useState(false);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["analysis", symbol, forceRefresh],
    queryFn: () => analyzeApi.analyzeTicker(symbol, forceRefresh),
    staleTime: 86_400_000, // 24 hours
    retry: 1,
  });

  const handleRefresh = () => {
    setForceRefresh(true);
    setTimeout(() => {
      refetch();
      setForceRefresh(false);
    }, 100);
  };

  const formatDate = (iso?: string) => {
    if (!iso) return null;
    return new Date(iso).toLocaleString("en-US", {
      month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  };

  return (
    <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[hsl(var(--primary))]/15 flex items-center justify-center">
            <Brain size={14} className="text-[hsl(var(--primary))]" />
          </div>
          <div>
            <h2 className="text-sm font-medium">AI Analysis</h2>
            {data?.cached && data?.generated_at && (
              <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1">
                <Clock size={10} />
                {formatDate(data.generated_at)}
              </p>
            )}
          </div>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isFetching}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-[hsl(var(--border))]",
            "text-[hsl(var(--muted-foreground))] hover:text-white hover:border-[hsl(var(--primary))]",
            "transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        >
          <RefreshCw size={11} className={cn(isFetching && "animate-spin")} />
          {isFetching ? "Analyzing..." : data?.cached ? "Refresh" : "Analyze"}
        </button>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="py-12 flex flex-col items-center gap-3">
          <LoadingSpinner />
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            Analyzing {symbol} — fetching data and generating insights...
          </p>
        </div>
      )}

      {/* Error state */}
      {isError && !isLoading && (
        <div className="py-8 text-center">
          <p className="text-sm text-[hsl(var(--muted-foreground))] mb-3">
            Analysis unavailable — API credits may be needed
          </p>
          <button
            onClick={() => refetch()}
            className="text-xs text-[hsl(var(--primary))] hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Analysis content */}
      {data?.analysis && !isLoading && (
        <>
          {data.cached && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[hsl(var(--muted))] 
                            border border-[hsl(var(--border))] mb-4 text-xs text-[hsl(var(--muted-foreground))]">
              <Clock size={11} />
              Cached analysis from {formatDate(data.generated_at)} — click Refresh for latest
            </div>
          )}
          <div
            className="analysis-content"
            dangerouslySetInnerHTML={{
              __html: parseMarkdown(data.analysis)
            }}
          />
        </>
      )}

      {/* Empty state — not yet loaded */}
      {!data && !isLoading && !isError && (
        <div className="py-8 text-center">
          <p className="text-sm text-[hsl(var(--muted-foreground))] mb-3">
            Click Analyze to generate an AI-powered report for {symbol}
          </p>
        </div>
      )}
    </div>
  );
}