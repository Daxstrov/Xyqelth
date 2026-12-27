/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/permissions/index.ts
   Constitutional role hierarchy, evaluated SERVER-SIDE ONLY.

     1. National Convener   — supreme authority (internal rank: 'Founder')
     2. Chancellor          — national administration head
     3. National Directors  — Strategy / AI & Digital / Finance / Security
     4. Administrator       — granted and revoked ONLY by the Convener
     5. Citizen             — default role

   The 'Founder' value stays as the internal authorisation rank (database
   triggers, RPC checks and ROLE_RANK all use it); every USER-VISIBLE label
   is the National Convener. Nothing here is ever trusted from the client:
   every helper hits the database. The database enforces the same rules
   again inside its security-definer functions, so neither layer alone can
   be bypassed.

   The pure office data lives in offices.ts — client components import
   from there so the server-only session helper never enters their bundle.
   ========================================================================== */

import { getCurrentCitizen } from '@/lib/auth/session';
import type { SessionContext } from './offices';

export {
  ROLE_RANK,
  CONVENER_LABEL,
  OFFICES,
  officeKeyToRole,
} from './offices';
export type { SessionContext, OfficeKey } from './offices';

/** Resolve the current constitutional role from the database. */
export async function getSessionContext(): Promise<SessionContext> {
  const citizen = await getCurrentCitizen();
  if (!citizen) {
    return { sessionReady: false, citizenId: null, role: 'Citizen', isFounder: false, isAdmin: false };
  }
  const role = citizen.role;
  return {
    sessionReady: true,
    citizenId: citizen.id,
    role,
    isFounder: role === 'Founder',
    isAdmin: role === 'Founder' || role === 'Administrator',
  };
}
