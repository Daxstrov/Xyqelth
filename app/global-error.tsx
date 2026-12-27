/* ==========================================================================
   REPUBLIC OF XYQELTH — app/global-error.tsx
   The last-resort boundary (root layout itself failed). It renders its own
   <html>/<body> with inline styles — globals.css may not be available — so
   even a catastrophic fault shows a real page, never a black void.
   ========================================================================== */

'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: '#050505',
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: 480 }}>
          <p style={{ letterSpacing: '0.28em', fontSize: 11, color: 'rgba(255,255,255,0.55)', margin: 0 }}>
            REPUBLIC OF XYQELTH
          </p>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: '14px 0 10px' }}>
            THE REPUBLIC COULD NOT LOAD
          </h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: 'rgba(255,255,255,0.75)', margin: '0 0 22px' }}>
            A temporary fault stopped the national shell from starting. Your session and data are
            safe on the server. Retry — or wait a moment and reload the page.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              appearance: 'none',
              border: '1px solid rgba(255,255,255,0.35)',
              background: '#ffffff',
              color: '#000000',
              fontWeight: 700,
              letterSpacing: '0.05em',
              fontSize: 13,
              padding: '13px 26px',
              borderRadius: 999,
              cursor: 'pointer',
            }}
          >
            TRY AGAIN →
          </button>
          {error?.digest ? (
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 18 }}>
              reference: {error.digest}
            </p>
          ) : null}
        </div>
      </body>
    </html>
  );
}
