import { clsx, type ClassValue } from "clsx";
import { format } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateTime(value: string | Date) {
  return format(new Date(value), "MMM d, yyyy h:mm a");
}

export function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}
