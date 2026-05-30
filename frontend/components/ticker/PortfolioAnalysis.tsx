import { useState } from "react";
import { Brain, RefreshCw, Clock, AlertCircle } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

interface Holding {
  symbol: string;
  quantity: number;
  avg_cost: number;
  asset_type: string;
}

interface Props {
  holdings: Holding[];
}

function renderMarkdown(text: string): string {
  return text
    .replace(/^## (.+)$/gm, "\x3ch2>$1\x3c/h2>")
    .replace(/\*\*(.+?)\*\*/g, "\x3cstrong>$1\x3c/strong>")
    .replace(/^- (.+)$/gm, "\x3cli>$1\x3c/li>")
    .replace(/\n{2,}/g, "\x3c/p>\x3cp>")
    .split("\n")
    .filter(Boolean)
    .join("\n");
}

export function PortfolioAnalysis({ holdings }: Props) {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  const canAnalyze = holdings.length >= 2;

  const runAnalysis = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post("/analyze/portfolio", {
        holdings: holdings.map((h) => ({
          symbol: h.symbol,
          quantity: h.quantity,
          avg_cost: h.avg_cost,
          asset_type: h.asset_type,
        })),
        force_refresh: true,
      });

      const data = response.data;
      const text = data.analysis ?? null;

      if (!text) {
        setError("No analysis returned from server.");
      } else {
        setAnalysis(text);
        setGeneratedAt(
          new Date().toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        );
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ??
        err?.response?.data?.message ??
        err?.message ??
        "Unknown error";
      setError(`Request failed: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    \x3cdiv className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
      \x3cdiv className="flex items-center justify-between mb-4">
        \x3cdiv className="flex items-center gap-2">
          \x3cdiv className="w-7 h-7 rounded-lg bg-[hsl(var(--primary))]/15 flex items-center justify-center">
            \x3cBrain size={14} className="text-[hsl(var(--primary))]" />
          \x3c/div>
          \x3cdiv>
            \x3ch2 className="text-sm font-medium">AI Portfolio Report\x3c/h2>
            {generatedAt && (
              \x3cp className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1 mt-0.5">
                \x3cClock size={10} /> {generatedAt}
              \x3c/p>
            )}
          \x3c/div>
        \x3c/div>

        \x3cbutton
          onClick={runAnalysis}
          disabled={loading || !canAnalyze}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors",
            canAnalyze && !loading
              ? "border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:text-white hover:border-[hsl(var(--primary))]"
              : "border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]/40 cursor-not-allowed"
          )}
        >
          \x3cRefreshCw size={11} className={cn(loading && "animate-spin")} />
          {loading ? "Analyzing..." : analysis ? "Refresh" : "Analyze Portfolio"}
        \x3c/button>
      \x3c/div>

      {!canAnalyze && !analysis && (
        \x3cdiv className="py-8 text-center">
          \x3cp className="text-sm text-[hsl(var(--muted-foreground))]">
            Add at least 2 holdings to generate a portfolio analysis.
          \x3c/p>
        \x3c/div>
      )}

      {canAnalyze && !analysis && !loading && !error && (
        \x3cdiv className="py-8 text-center">
          \x3cp className="text-sm text-[hsl(var(--muted-foreground))]">
            Click Analyze Portfolio to generate your AI report.
          \x3c/p>
        \x3c/div>
      )}

      {loading && (
        \x3cdiv className="py-10 flex flex-col items-center gap-3">
          \x3cLoadingSpinner />
          \x3cp className="text-sm text-[hsl(var(--muted-foreground))]">
            Fetching live prices and generating your report...
          \x3c/p>
        \x3c/div>
      )}

      {error && !loading && (
        \x3cdiv className="py-4 rounded-lg bg-red-500/10 border border-red-500/20 p-4">
          \x3cdiv className="flex items-start gap-2">
            \x3cAlertCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
            \x3cdiv>
              \x3cp className="text-sm text-red-400 font-medium mb-1">Analysis failed\x3c/p>
              \x3cp className="text-xs text-red-400/70">{error}\x3c/p>
            \x3c/div>
          \x3c/div>
        \x3c/div>
      )}

      {analysis && !loading && (
        \x3cdiv
          className="analysis-content"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(analysis) }}
        />
      )}
    \x3c/div>
  );
}
'''

with open("components/ticker/PortfolioAnalysis.tsx", "w") as f:
    f.write(content.replace("\\x3c", "<"))
print("PortfolioAnalysis.tsx written successfully")