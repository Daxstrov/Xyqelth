/* ==========================================================================
   REPUBLIC OF XYQELTH — types/citizen.ts
   Public-facing citizen shapes. Email addresses and auth ids never leave
   the server: the public directory/profile views use these types only.
   ========================================================================== */

import type { ConstitutionalRole } from './database';

/** A citizen as seen anywhere in the public interface. */
export interface PublicCitizen {
  id: string;
  citizenNumber: number;
  fullName: string;
  username: string;
  role: ConstitutionalRole;
  titleBadge: string | null;
  avatarUrl: string | null;
  xUsername: string | null;
  instaUsername: string | null;
  bio: string | null;
  isActive: boolean;
  joinedAt: string;
}

/** The signed-in citizen's own record (adds private fields). */
export interface OwnCitizen extends PublicCitizen {
  email: string | null;
  authUserId: string;
}

/** Derived designation: office (National Convener/Chancellor/Director/minister)
 *  or the citizen's custom title badge, falling back to the constitutional role. */
export interface CitizenDesignation {
  label: string;
  source: 'office' | 'badge' | 'role';
}

export interface LeaderCardData {
  roleLabel: string;
  office: 'chancellor' | 'director-strategy' | 'director-ai' | 'director-finance' | 'director-security';
  citizen: PublicCitizen | null;
}

export interface DirectoryPage {
  citizens: PublicCitizen[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
