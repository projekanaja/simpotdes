/**
 * Rate Limiting Utilities
 * Prevents spam and abuse of API/search endpoints
 */

import { headers } from 'next/headers';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

// In-memory store (for production, use Redis)
const store: RateLimitStore = {};

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach((key) => {
    if (store[key].resetTime < now) {
      delete store[key];
    }
  });
}, 5 * 60 * 1000);

export interface RateLimitConfig {
  /** Max requests allowed in the window */
  limit: number;
  /** Window duration in seconds */
  windowSeconds: number;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Check rate limit for a given identifier
 * 
 * @param identifier - Unique identifier (IP address, user ID, etc.)
 * @param config - Rate limit configuration
 * @returns Rate limit result
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now();
  const key = `ratelimit:${identifier}`;
  
  // Get or create entry
  if (!store[key] || store[key].resetTime < now) {
    store[key] = {
      count: 0,
      resetTime: now + config.windowSeconds * 1000,
    };
  }
  
  const entry = store[key];
  
  // Increment count
  entry.count++;
  
  // Check if limit exceeded
  const success = entry.count <= config.limit;
  const remaining = Math.max(0, config.limit - entry.count);
  const reset = Math.ceil(entry.resetTime / 1000);
  
  return {
    success,
    limit: config.limit,
    remaining,
    reset,
  };
}

/**
 * Get client IP address from request headers
 */
export async function getClientIp(): Promise<string> {
  const headersList = await headers();
  
  // Try various headers for IP address (behind proxies)
  const forwardedFor = headersList.get('x-forwarded-for');
  const realIp = headersList.get('x-real-ip');
  const cfConnectingIp = headersList.get('cf-connecting-ip'); // Cloudflare
  
  if (forwardedFor) {
    // x-forwarded-for can be a comma-separated list
    return forwardedFor.split(',')[0].trim();
  }
  
  if (realIp) {
    return realIp;
  }
  
  if (cfConnectingIp) {
    return cfConnectingIp;
  }
  
  // Fallback
  return 'unknown';
}

/**
 * Rate limiter for server actions
 * 
 * @example
 * ```ts
 * export async function myAction() {
 *   const rateLimitResult = await rateLimit({ limit: 10, windowSeconds: 60 });
 *   if (!rateLimitResult.success) {
 *     return { success: false, error: 'Too many requests' };
 *   }
 *   // ... rest of action
 * }
 * ```
 */
export async function rateLimit(config: RateLimitConfig): Promise<RateLimitResult> {
  const ip = await getClientIp();
  return checkRateLimit(ip, config);
}

/**
 * Preset rate limit configurations
 */
export const RATE_LIMITS = {
  /** Search: 30 requests per minute */
  SEARCH: { limit: 30, windowSeconds: 60 },
  
  /** Import: 5 requests per 5 minutes */
  IMPORT: { limit: 5, windowSeconds: 300 },
  
  /** General API: 100 requests per minute */
  API: { limit: 100, windowSeconds: 60 },
  
  /** Auth: 10 login attempts per 15 minutes */
  AUTH: { limit: 10, windowSeconds: 900 },
  
  /** Strict: 10 requests per minute (for expensive operations) */
  STRICT: { limit: 10, windowSeconds: 60 },
} as const;
