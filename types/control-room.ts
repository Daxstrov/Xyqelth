/* ==========================================================================
   REPUBLIC OF XYQELTH — types/control-room.ts
   Pure shared types for the Control Room. Lives in types/ on purpose:
   client components import these, so the file must never pull in
   server-only modules (next/headers, Supabase clients).
   ========================================================================== */

import type { PublicCitizen } from './citizen';

export interface MinistryView {
  id: string;
  title: string;
  description: string | null;
  minister: PublicCitizen | null;
}

export interface HistoryRow {
  id: string;
  newRole: string;
  citizenName: string | null;
  citizenUsername: string | null;
  appointmentType: string;
  startedAt: string;
  endedAt: string | null;
}

export interface MigrationSummary {
  ministriesImported: number;
  ministriesSkipped: number;
  announcementsImported: number;
  announcementsSkipped: number;
  electionsImported: number;
  electionsSkipped: number;
  demoAccountsSeen: number;
  notes: string[];
}
