/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/LoadingState.tsx
   Skeleton cards shown while data loads.
   ========================================================================== */

export function SkeletonCard({ minHeight = 120 }: { minHeight?: number }) {
  return <div className="skeleton" style={{ minHeight }} aria-hidden="true" />;
}

export function SkeletonGrid({ count = 3, minHeight = 150 }: { count?: number; minHeight?: number }) {
  return (
    <div className="citizen-grid">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} minHeight={minHeight} />
      ))}
    </div>
  );
}

export default function LoadingState({ label }: { label?: string }) {
  return (
    <div aria-busy="true">
      <SkeletonCard minHeight={110} />
      {label && <p className="atlas-note" style={{ marginTop: 10 }}>{label}</p>}
    </div>
  );
}
