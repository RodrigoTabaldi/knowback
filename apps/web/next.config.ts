import type { NextConfig } from 'next';

const apiOrigin = process.env.API_INTERNAL_ORIGIN ?? 'http://127.0.0.1:3001';
const config: NextConfig = {
  async rewrites() {
    return [{ source: '/api/identity/:path*', destination: `${apiOrigin}/identity/:path*` }];
  },
};
export default config;
