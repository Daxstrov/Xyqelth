/* ==========================================================================
   REPUBLIC OF XYQELTH — app/map/page.tsx (NATIONAL ATLAS)
   The preserved atlas page. Fully static national geography: works even
   when the database connection is unavailable — by design (section 03).
   ========================================================================== */

import type { Metadata } from 'next';
import NationalMap from '@/components/map/NationalMap';
import { TOTAL_CITIES } from '@/data/national-map';

export const metadata: Metadata = { title: 'National Atlas' };

export default function MapPage() {
  return (
    <section>
      <div className="page-head">
        <p className="page-label">THE LAND</p>
        <h1 className="page-title">NATIONAL ATLAS</h1>
        <p className="page-desc">
          The mapped territories of the Republic — six states and one capital territory, from the
          Vaelspine Mountains to the isle of Novarth.
        </p>
        <p className="count-chip">6 STATES · 1 CAPITAL TERRITORY · {TOTAL_CITIES} CITIES</p>
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">NATIONAL MAP</p>
        </div>
        <NationalMap />
      </div>
    </section>
  );
}
