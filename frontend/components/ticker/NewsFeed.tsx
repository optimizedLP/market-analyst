"use client";

import { useQuery } from "@tanstack/react-query";
import { tickerApi } from "@/lib/api";
import { timeAgo } from "@/lib/utils";
import { ExternalLink, Newspaper } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

interface Props {
  symbol: string;
}

export function NewsFeed({ symbol }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ["news", symbol],
    queryFn: () => tickerApi.getNews(symbol),
    staleTime: 900_000,
  });

  const news = data?.news ?? [];

  return (
    <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
      <h2 className="text-sm font-medium mb-3 text-[hsl(var(--muted-foreground))] uppercase tracking-wide flex items-center gap-2">
        <Newspaper size={13} />
        Recent News
      </h2>

      {isLoading && <LoadingSpinner className="py-8" />}

      {!isLoading && news.length === 0 && (
        <p className="text-sm text-[hsl(var(--muted-foreground))] py-4 text-center">
          No recent news found
        </p>
      )}

      <div className="space-y-1">
        {news.map((item, i) => (
          <a
            key={item.id ?? i}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block group"
          >
            <div className="flex items-start justify-between gap-3 p-3 rounded-lg hover:bg-[hsl(var(--muted))] transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-snug group-hover:text-[hsl(var(--primary))] transition-colors line-clamp-2">
                  {item.headline}
                </p>
                {item.summary && (
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 line-clamp-1">
                    {item.summary}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">{item.source}</span>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] opacity-50">·</span>
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">{timeAgo(item.published_at)}</span>
                </div>
              </div>
              <ExternalLink
                size={13}
                className="shrink-0 mt-0.5 text-[hsl(var(--muted-foreground))] group-hover:text-[hsl(var(--primary))] transition-colors"
              />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
