import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

export function formatScore(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "–";
  return (Math.round(n * 10) / 10).toFixed(1);
}
