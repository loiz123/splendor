import { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

function getCorsHeaders(request: NextRequest) {
  const origin = request.headers.get('origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, X-Requested-With',
    'Access-Control-Allow-Credentials': 'true',
    'Vary': 'Origin',
  };
}

export default function middleware(request: NextRequest) {
  // Handle CORS preflight requests
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: getCorsHeaders(request),
    });
  }

  // Run next-intl middleware (handles locale detection and redirects)
  const response = intlMiddleware(request);

  // Add CORS headers to ALL responses (including 308 redirects)
  const corsHeaders = getCorsHeaders(request);
  for (const [key, value] of Object.entries(corsHeaders)) {
    response.headers.set(key, value);
  }

  // Rewrite redirect Location to use the public host instead of an internal deployment URL.
  // This keeps locale redirects on the configured subdomain when a reverse proxy
  // forwards the request to the application deployment.
  const status = response.status;
  if (status >= 300 && status < 310) {
    const location = response.headers.get('Location');
    const forwardedHost = request.headers.get('x-forwarded-host');
    if (location && forwardedHost) {
      try {
        const locationUrl = new URL(location);
        if (locationUrl.host === request.headers.get('host') && locationUrl.host !== forwardedHost) {
          locationUrl.host = forwardedHost;
          response.headers.set('Location', locationUrl.toString());
        }
      } catch {
        // Relative URL, no rewriting needed
      }
    }
  }

  return response;
}

export const config = {
  // 匹配页面路径，排除 API、静态资源和 Vercel 内置资源
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
