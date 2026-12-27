/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/SetupNotice.tsx
   Removed from the UI at the owner's request: this notice must never
   render anywhere in the app. The component is kept as a no-op so every
   existing call site stays valid; no setup instructions are ever shown.
   ========================================================================== */

export default function SetupNotice({
  what,
  compact = false,
}: {
  what?: string;
  compact?: boolean;
}) {
  void what;
  void compact;
  return null;
}
