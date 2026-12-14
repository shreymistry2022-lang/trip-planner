import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  indicatorClassName?: string;
  variant?: "teal" | "terracotta" | "success" | "warning" | "danger";
}

export function ProgressBar({
  value,
  max = 100,
  className,
  indicatorClassName,
  variant = "teal",
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.min(100, Math.max(0, (value / safeMax) * 100));

  const colors: Record<NonNullable<ProgressBarProps["variant"]>, string> = {
    teal: "bg-accent-primary",
    terracotta: "bg-accent-secondary",
    success: "bg-[#43876E]",
    warning: "bg-[#D39A4F]",
    danger: "bg-[#C46B67]",
  };

  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-[#EEF1EF]",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-300",
          colors[variant],
          indicatorClassName
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
