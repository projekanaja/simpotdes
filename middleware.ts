/**
 * Next.js Middleware - Rate limiting and security
 * Runs on Edge Runtime for optimal performance
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// In-memory rate limit store (Edge runtime compatible)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Cleanup old entries periodically
function cleanupRateLimitStore() {
  const now = Date.now();
  for (const [key, value] of rateLimitStore.entries()) {
    if (value.resetTime < now) {
      rateLimitStore.delete(key);
    }
  }
}

// Run cleanup every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(cleanupRateLimitStore, 5 * 60 * 1000);
}

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  if (realIp) return realIp;
  if (cfConnectingIp) return cfConnectingIp;
  
  return 'unknown';
}

function checkRateLimit(ip: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const key = `${ip}`;
  
  // Get or create entry
  let entry = rateLimitStore.get(key);
  if (!entry || entry.resetTime < now) {
    entry = {
      count: 0,
      resetTime: now + windowMs,
    };
    rateLimitStore.set(key, entry);
  }
  
  // Increment count
  entry.count++;
  
  // Check if limit exceeded
  return entry.count <= limit;
}

export function middleware(request: NextRequest) {
  const ip = getClientIp(request);
  const pathname = request.nextUrl.pathname;
  
  // Rate limit disabled for development/admin dashboard
  // Uncomment below to enable rate limiting in production
  
  /*
  // Rate limit for API routes and server actions
  // General rate limit: 100 requests per minute
  const generalLimit = 100;
  const generalWindow = 60 * 1000; // 1 minute
  
  // Stricter limit for admin pages: 50 requests per minute
  if (pathname.startsWith('/admin')) {
    if (!checkRateLimit(`${ip}:admin`, 50, generalWindow)) {
      return new NextResponse('Too Many Requests - Admin', {
        status: 429,
        headers: {
          'Content-Type': 'text/plain',
          'Retry-After': '60',
        },
      });
    }
  }
  
  // General rate limit for all requests
  if (!checkRateLimit(ip, generalLimit, generalWindow)) {
    return new NextResponse('Too Many Requests', {
      status: 429,
      headers: {
        'Content-Type': 'text/plain',
        'Retry-After': '60',
      },
    });
  }
  */
  
  // Security headers
  const response = NextResponse.next();
  
  // Prevent clickjacking
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  
  // XSS Protection
  response.headers.set('X-Content-Type-Options', 'nosniff');
  
  // Referrer Policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Content Security Policy (relaxed for Google Maps)
  // In development, use a very permissive CSP
  const isDev = process.env.NODE_ENV === 'development';
  
  if (isDev) {
    // Development: Allow everything needed for Google Maps
    response.headers.delete('Content-Security-Policy');
  } else {
    // Production: More restrictive CSP
    response.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://maps.googleapis.com https://*.gstatic.com blob:; " +
      "worker-src 'self' blob:; " +
      "child-src 'self' blob:; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "img-src 'self' data: blob: https: https://maps.googleapis.com https://*.gstatic.com https://*.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; " +
      "connect-src 'self' https://maps.googleapis.com https://*.gstatic.com https://*.googleapis.com; " +
      "frame-src 'self' https://www.google.com;"
    );
  }
  
  return response;
}

// Configure which paths to run middleware on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
