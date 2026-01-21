/**
 * Environment Variables Validation
 * Validates all required environment variables at startup
 * Following best practices for security and type safety
 * 
 * @see https://env.t3.gg/
 */

import { z } from "zod";

/**
 * Server-side environment variables schema
 * These are only available on the server (NEVER exposed to browser)
 */
const serverEnvSchema = z.object({
  // Database (Server-only - Contains sensitive connection string)
  DATABASE_URL: z.string().url('Invalid DATABASE_URL format'),
  
  // Node environment
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  
  // Authentication (Server-only - Sensitive secrets)
  NEXTAUTH_URL: z.string().url().optional(),
  NEXTAUTH_SECRET: z.string().min(32, 'NEXTAUTH_SECRET must be at least 32 characters').optional(),
});

/**
 * Client-side environment variables schema
 * These are exposed to the browser (NEXT_PUBLIC_ prefix required)
 * Use ONLY for non-sensitive public configuration
 */
const clientEnvSchema = z.object({
  // Google Maps API Key (Client-side with domain restrictions)
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().min(1, 'Google Maps API key is required'),
  
  // App URL
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

/**
 * Validate and export server environment variables
 */
function validateServerEnv() {
  const parsed = serverEnvSchema.safeParse(process.env);
  
  if (!parsed.success) {
    console.error("❌ Invalid server environment variables:");
    console.error(parsed.error.flatten().fieldErrors);
    
    // In development, provide fallbacks but warn
    if (process.env.NODE_ENV === "development") {
      console.warn("⚠️ Using fallback values for missing env vars in development mode");
      console.warn("⚠️ Copy .env.example to .env and configure properly");
      return {
        DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/simpotdes",
        NODE_ENV: (process.env.NODE_ENV as "development" | "production" | "test") ?? "development",
        NEXTAUTH_URL: process.env.NEXTAUTH_URL,
        NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
      };
    }
    
    // In production, fail fast
    throw new Error("Invalid server environment variables - check .env configuration");
  }
  
  return parsed.data;
}

/**
 * Validate and export client environment variables
 */
function validateClientEnv() {
  const parsed = clientEnvSchema.safeParse({
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
  
  if (!parsed.success) {
    console.error("❌ Invalid client environment variables:");
    console.error(parsed.error.flatten().fieldErrors);
    
    if (process.env.NODE_ENV === "development") {
      console.warn("⚠️ Missing NEXT_PUBLIC_GOOGLE_MAPS_API_KEY - Map will not work");
    }
    
    // Return partial data even if validation fails (development only)
    return {
      NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    };
  }
  
  return parsed.data;
}

// Export validated environment variables
export const serverEnv = validateServerEnv();
export const clientEnv = validateClientEnv();

// Combined export (for convenience)
export const env = {
  ...serverEnv,
  ...clientEnv,
};

// Type exports
export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type Env = ServerEnv & ClientEnv;
