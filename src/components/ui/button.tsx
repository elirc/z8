import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition",
        variant === "primary" && "bg-orange-500 text-white hover:bg-orange-400",
        variant === "secondary" &&
          "bg-slate-900 text-white hover:bg-slate-800",
        variant === "ghost" && "bg-white/10 text-slate-900 hover:bg-white/30",
        className,
      )}
      {...props}
    />
  );
}
