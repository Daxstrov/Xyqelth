/* ==========================================================================
   REPUBLIC OF XYQELTH — components/layout/NationalFooter.tsx
   The existing minimal national footer.
   ========================================================================== */

import NationalCrest from '@/components/shared/NationalCrest';

export default function NationalFooter() {
  return (
    <footer className="site-footer">
      <NationalCrest className="footer-emblem" alt="" />
      <p className="footer-name">REPUBLIC OF XYQELTH</p>
      <p className="footer-tagline">ONE REPUBLIC. ONE IDENTITY.</p>
      <p className="footer-note">© 2026 Republic of Xyqelth</p>
    </footer>
  );
}
