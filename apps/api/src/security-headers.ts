/** Conservative response headers; TLS and frontend CSP require deployment-specific configuration. */
export function applyApiSecurityHeaders(reply: { header(name: string, value: string): unknown }): void {
  reply.header('X-Content-Type-Options', 'nosniff');
  reply.header('X-Frame-Options', 'DENY');
  reply.header('Referrer-Policy', 'no-referrer');
  reply.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  reply.header('Cache-Control', 'no-store');
  reply.header('Vary', 'Cookie, Origin');
}
