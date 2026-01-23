import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['@prisma/client', '@prisma/adapter-pg', 'pg'],
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
    // Required to allow large payloads to pass through middleware
    // even if middleware doesn't read the body
    middlewareClientMaxBodySize: '50mb',
  },
};

export default nextConfig;
