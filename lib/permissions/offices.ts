/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/permissions/offices.ts
   The PURE half of the constitutional hierarchy: offices, ranks and
   labels. Safe for client components — no server-only imports here.
   The database-resolved session helper lives in lib/permissions/index.ts.
   ========================================================================== */

import type { ConstitutionalRole, Office } from '@/types/database';

export const ROLE_RANK: Record<ConstitutionalRole, number> = {
  Founder: 5,
  Administrator: 4,
  Citizen: 1,
};

/** The supreme authority's public title. */
export const CONVENER_LABEL = 'NATIONAL CONVENER · SUPREME AUTHORITY';

export type OfficeKey =
  | 'chancellor'
  | 'director-strategy'
  | 'director-ai'
  | 'director-finance'
  | 'director-security';

export const OFFICES: { key: OfficeKey; label: string; newRole: Office }[] = [
  { key: 'chancellor', label: 'CHANCELLOR', newRole: 'Chancellor' },
  { key: 'director-strategy', label: 'DIRECTOR OF NATIONAL STRATEGY', newRole: 'Director of National Strategy' },
  { key: 'director-ai', label: 'DIRECTOR OF AI & DIGITAL DEVELOPMENT', newRole: 'Director of AI & Digital Development' },
  { key: 'director-finance', label: 'DIRECTOR OF NATIONAL FINANCE', newRole: 'Director of National Finance' },
  { key: 'director-security', label: 'DIRECTOR OF NATIONAL DIGITAL SECURITY', newRole: 'Director of National Digital Security' },
];

const OFFICE_BY_KEY = new Map(OFFICES.map((o) => [o.key, o.newRole]));

export function officeKeyToRole(key: OfficeKey): Office {
  const role = OFFICE_BY_KEY.get(key);
  if (!role) throw new Error('UNKNOWN_OFFICE');
  return role;
}

export interface SessionContext {
  sessionReady: boolean;
  citizenId: string | null;
  role: ConstitutionalRole;
  isFounder: boolean;
  isAdmin: boolean;
}
