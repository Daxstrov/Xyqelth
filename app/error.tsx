/* ==========================================================================
   REPUBLIC OF XYQELTH — app/error.tsx
   Route-level error boundary. Any server or render fault inside a page now
   shows the national fault card with a retry — never a silent black void.
   ========================================================================== */

'use client';

export default function ErrorBoundaryPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section>
      <div className="page-head">
        <p className="page-label">NATIONAL FAULT</p>
        <h1 className="page-title">THE PAGE STUMBLED</h1>
        <p className="page-desc">
          A temporary fault interrupted this page. Your session and data are safe — the Republic
          continues.
        </p>
      </div>
      <div className="card restricted-card">
        <p className="restricted-title">SOMETHING WENT WRONG</p>
        <p className="restricted-desc">
          {error?.message ? `Detail: ${error.message}` : 'An unexpected fault occurred while rendering this page.'}
          {error?.digest ? ` (ref: ${error.digest})` : ''}
        </p>
        <div className="profile-actions" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={reset}>
            TRY AGAIN <span className="arrow">→</span>
          </button>
          <a href="/" className="btn btn-ghost">
            GO HOME
          </a>
        </div>
      </div>
    </section>
  );
}
