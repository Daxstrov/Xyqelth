/* ==========================================================================
   REPUBLIC OF XYQELTH — types/election.ts
   ========================================================================== */

import type { ElectionStatus } from './database';
import type { PublicCitizen } from './citizen';

export interface CandidateResult {
  id: string;
  manifesto: string;
  createdAt: string;
  citizen: PublicCitizen;
  voteCount: number;
  votePercentage: number;
}

export interface ElectionWithResults {
  id: string;
  title: string;
  position: string;
  status: ElectionStatus;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  winnerId: string | null;
  winner: PublicCitizen | null;
  totalVotes: number;
  candidates: CandidateResult[];
}

export interface MyVoteState {
  electionId: string;
  candidateId: string | null;
}
