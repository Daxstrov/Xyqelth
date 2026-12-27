/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/supabase/middleware.ts
   Middleware helpers. APNA AUTH runs on the 'xyq-session' cookie and is
   resolved server-side per request — there is no Supabase session to
   refresh here anymore. What remains is the preview-proxy fix: normalize
   the forwarded host so Server Actions never abort on host mismatch.
   ========================================================================== */

import { NextResponse, type NextRequest } from 'next/server';

export async function handleProxyHeaders(request: NextRequest): Promise<NextResponse> {
  // ── Preview proxy fix ────────────────────────────────────────────────────
  // The preview URL routes the app through a reverse proxy whose internal
  // host (x-forwarded-host) differs from the browser origin (space-z.ai).
  // Next.js aborts Server Actions on that mismatch ("Invalid Server Actions
  // request") — signup/login would die with a server-side exception. The
  // browser origin is the source of truth, so normalize the forwarded host
  // to it before any handler runs.
  const origin = request.headers.get('origin');
  const forwardedHost = request.headers.get('x-forwarded-host');
  if (origin && forwardedHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost && forwardedHost !== originHost) {
        request.headers.set('x-forwarded-host', originHost);
      }
    } catch {
      // malformed origin header — leave headers untouched
    }
  }

  // Normalize the forwarded scheme too: the browser's origin is the source
  // of truth for https. Session cookies pick sameSite=none+secure from this
  // header — if the proxy chain drops x-forwarded-proto, a https preview
  // would silently fall back to a lax cookie that never works in the frame.
  if (origin) {
    try {
      const proto = new URL(origin).protocol.replace(':', '');
      if (proto === 'https' || proto === 'http') {
        request.headers.set('x-forwarded-proto', proto);
      }
    } catch {
      // malformed origin header — leave headers untouched
    }
  }

  return NextResponse.next({ request });
}
