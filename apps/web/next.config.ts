import type { NextConfig } from 'next';

const API_PREFIXES = [
  'assets', 'sensors', 'auth', 'ai', 'zero-trust', 'security', 'audit',
  'users', 'models', 'evaluations', 'infrastructure', 'maintenance',
  'analytics', 'incidents', 'reports', 'notifications', 'facilities', 'mfa',
];

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: 'security',
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  output: 'standalone',
  async rewrites() {
    const apiUrl = process.env.API_URL || 'http://api:3000';
    // Only API calls (axios/fetch) are proxied. Page navigations (Accept: text/html)
    // and Next.js RSC requests keep resolving to pages.
    const beforeFiles = API_PREFIXES.flatMap((p) => [
      {
        source: `/${p}`,
        destination: `${apiUrl}/${p}`,
        missing: [
          { type: 'header' as const, key: 'accept', value: '.*text/html.*' },
          { type: 'header' as const, key: 'rsc' },
        ],
      },
      {
        source: `/${p}/:path*`,
        destination: `${apiUrl}/${p}/:path*`,
        missing: [
          { type: 'header' as const, key: 'accept', value: '.*text/html.*' },
          { type: 'header' as const, key: 'rsc' },
        ],
      },
    ]);
    return { beforeFiles, afterFiles: [], fallback: [] };
  },
};

export default nextConfig;