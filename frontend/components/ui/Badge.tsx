// frontend/components/ui/Badge.tsx

import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "green" | "red" | "neutral" | "blue";
  className?: string;
}

export function Badge({ children, variant = "neutral", className }: BadgeProps) {
  return (
    <span className={cn(
      "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
      variant === "green" && "bg-green-500/15 text-green-400",
      variant === "red" && "bg-red-500/15 text-red-400",
      variant === "blue" && "bg-blue-500/15 text-blue-400",
      variant === "neutral" && "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]",
      className
    )}>
      {children}
    </span>
  );
}