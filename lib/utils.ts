import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Utility function to merge Tailwind CSS classes with clsx
 * Follows best practice for conditional class names
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format number with Indonesian locale
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat("id-ID").format(num);
}

/**
 * Format currency in Indonesian Rupiah
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format area in square kilometers or hectares
 */
export function formatArea(
  areaInKm2: number,
  unit: "km2" | "ha" = "km2"
): string {
  if (unit === "ha") {
    return `${formatNumber(areaInKm2 * 100)} Ha`;
  }
  return `${formatNumber(areaInKm2)} km²`;
}
