import * as React from "react";
import { cn } from "@/lib/utils";

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1.5",
      className
    )}
    {...props}
  />
));
Label.displayName = "Label";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex h-10 w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2 text-sm text-text-primary placeholder:text-[#9BA3AA] transition-colors focus:border-accent-primary focus:outline-none focus:ring-2 focus:ring-[#286E70]/15 disabled:cursor-not-allowed disabled:bg-bg-primary disabled:opacity-60",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[88px] w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-text-primary placeholder:text-[#9BA3AA] transition-colors focus:border-accent-primary focus:outline-none focus:ring-2 focus:ring-[#286E70]/15 disabled:cursor-not-allowed disabled:bg-bg-primary disabled:opacity-60",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2 text-sm text-text-primary transition-colors focus:border-accent-primary focus:outline-none focus:ring-2 focus:ring-[#286E70]/15 disabled:cursor-not-allowed disabled:bg-bg-primary disabled:opacity-60",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
