import type { NextConfig } from 'next';

const apiOrigin = process.env.API_INTERNAL_ORIGIN ?? 'http://127.0.0.1:3001';
const config: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  compress: true,
  async headers() {
    return [{ source: '/verify-email', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'Cache-Control', value: 'no-store' }] }];
  },
  async rewrites() {
    return [
      { source: '/api/identity/:path*', destination: `${apiOrigin}/identity/:path*` },
      { source: '/api/organizations/:path*', destination: `${apiOrigin}/organizations/:path*` },
    ];
  },
};
export default config;
