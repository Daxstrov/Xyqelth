/* ==========================================================================
   REPUBLIC OF XYQELTH — types/announcement.ts
   ========================================================================== */

import type { AnnouncementType } from './database';

export interface Notice {
  id: string;
  title: string;
  message: string;
  authorId: string | null;
  authorName: string | null;
  authorRole: string | null;
  announcementType: AnnouncementType;
  isPublished: boolean;
  createdAt: string;
}

export interface NationalStats {
  citizens: number;
  activeElections: number;
  totalVotes: number;
  ministries: number;
}
