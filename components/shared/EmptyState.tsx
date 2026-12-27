/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/EmptyState.tsx
   Empty and "no results" states, styled after the preserved .no-results
   and .notices-empty cards.
   ========================================================================== */

export default function EmptyState({
  title,
  hint,
  dashed = true,
}: {
  title: string;
  hint?: string;
  dashed?: boolean;
}) {
  if (!dashed) {
    return (
      <div className="card notices-empty">
        <p className="notices-empty-title">{title}</p>
        {hint && <p className="notices-empty-sub">{hint}</p>}
      </div>
    );
  }
  return (
    <div>
      <p className="no-results">{title}</p>
      {hint && <p className="no-results no-results-hint" style={{ marginTop: 14 }}>{hint}</p>}
    </div>
  );
}
