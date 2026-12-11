import type { NextConfig } from 'next';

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
    return [
      {
        source: '/assets/:path*',
        destination: `${apiUrl}/assets/:path*`,
      },
      {
        source: '/sensors/:path*',
        destination: `${apiUrl}/sensors/:path*`,
      },
      {
        source: '/auth/:path*',
        destination: `${apiUrl}/auth/:path*`,
      },
      {
        source: '/ai/:path*',
        destination: `${apiUrl}/ai/:path*`,
      },
      {
        source: '/zero-trust/:path*',
        destination: `${apiUrl}/zero-trust/:path*`,
      },
      {
        source: '/security/:path*',
        destination: `${apiUrl}/security/:path*`,
      },
      {
        source: '/audit/:path*',
        destination: `${apiUrl}/audit/:path*`,
      },
      {
        source: '/users/:path*',
        destination: `${apiUrl}/users/:path*`,
      },
      {
        source: '/models/:path*',
        destination: `${apiUrl}/models/:path*`,
      },
      {
        source: '/evaluations/:path*',
        destination: `${apiUrl}/evaluations/:path*`,
      },
      {
        source: '/infrastructure/:path*',
        destination: `${apiUrl}/infrastructure/:path*`,
      },
      {
        source: '/maintenance/:path*',
        destination: `${apiUrl}/maintenance/:path*`,
      },
      {
        source: '/analytics/:path*',
        destination: `${apiUrl}/analytics/:path*`,
      },
      {
        source: '/incidents/:path*',
        destination: `${apiUrl}/incidents/:path*`,
      },
      {
        source: '/reports/:path*',
        destination: `${apiUrl}/reports/:path*`,
      },
      {
        source: '/notifications/:path*',
        destination: `${apiUrl}/notifications/:path*`,
      },
      {
        source: '/facilities/:path*',
        destination: `${apiUrl}/facilities/:path*`,
      },
      {
        source: '/mfa/:path*',
        destination: `${apiUrl}/mfa/:path*`,
      },
    ];
  },
};

export default nextConfig;
