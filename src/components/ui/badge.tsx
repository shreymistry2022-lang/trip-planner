import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "teal"
    | "terracotta"
    | "success"
    | "warning"
    | "danger"
    | "outline";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-[#F1F4F2] text-text-primary",
    teal: "bg-accent-soft text-accent-primary",
    terracotta: "bg-[#FBF0EC] text-[#B86A4F]",
    success: "bg-[#E7F3EE] text-[#43876E]",
    warning: "bg-[#FBF4E7] text-[#B07A2D]",
    danger: "bg-[#FAECEB] text-[#C46B67]",
    outline: "border border-border-subtle bg-white text-text-secondary",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
