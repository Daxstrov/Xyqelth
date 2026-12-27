/* ==========================================================================
   REPUBLIC OF XYQELTH — middleware.ts
   One middleware for the whole Republic: normalizes the preview-proxy host
   headers so Server Actions never abort. The session itself is our own
   'xyq-session' cookie, resolved server-side per request — route-level
   authorization (who may see the Control Room, who may vote…) is enforced
   server-side in pages and database functions — never in the browser.
   ========================================================================== */

import { NextResponse, type NextRequest } from 'next/server';
import { handleProxyHeaders } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  return await handleProxyHeaders(request);
}

export const config = {
  matcher: [
    /*
     * Everything except Next.js internals and static assets:
     * images, fonts, favicon and public files are served untouched.
     */
    '/((?!_next/static|_next/image|favicon.ico|crest.png|fonts/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)',
  ],
};
