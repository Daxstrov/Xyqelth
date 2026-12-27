/* ==========================================================================
   REPUBLIC OF XYQELTH — components/elections/ElectionsClient.tsx
   Election rendering: preserved election/candidate card design, shared
   countdown ticker (one interval, no render loops), the vote confirmation
   modal and the nomination modal. Voting and nominations go through
   server actions into database functions.
   ========================================================================== */

'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import Modal from '@/components/shared/Modal';
import CitizenAvatar from '@/components/shared/CitizenAvatar';
import CitizenModal from '@/components/shared/CitizenModal';
import { useToast } from '@/components/shared/ToastNotification';
import { castVoteAction, nominateSelfAction } from '@/app/actions/elections';
import { countdownText, fmtDate, formatNumber } from '@/lib/format';
import { isModalCloseSuppressed, isNearRecentClose } from '@/lib/modalGuard';
import type { ElectionWithResults, CandidateResult } from '@/types/election';
import type { PublicCitizen } from '@/types/citizen';

const PlusIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="16" height="16" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/* Nominations are closed by decree for now — the buttons stay visible
   but inert (they render, taps do nothing). Flip to false to reopen
   candidacy across the Republic. */
const NOMINATIONS_CLOSED = true;

export default function ElectionsClient({
  elections,
  past,
  myVotes,
  myCandidateIds,
  signedIn,
}: {
  elections: ElectionWithResults[];
  past: ElectionWithResults[];
  myVotes: Record<string, string>;
  myCandidateIds: string[];
  signedIn: boolean;
}) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [votes, setVotes] = useState<Record<string, string>>(myVotes);
  const [nominated, setNominated] = useState<Set<string>>(new Set(myCandidateIds));

  // One shared 1-second ticker for all countdowns (uses database timestamps).
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  /* ---------- vote confirmation modal ---------- */
  const [pendingVote, setPendingVote] = useState<{ election: ElectionWithResults; candidate: CandidateResult } | null>(null);
  const [voteOpen, setVoteOpen] = useState(false);

  function askVote(election: ElectionWithResults, candidate: CandidateResult) {
    if (!signedIn) {
      toast('Sign in as a citizen to vote.');
      return;
    }
    if (votes[election.id]) {
      toast('You have already voted in this election.');
      return;
    }
    setPendingVote({ election, candidate });
    setVoteOpen(true);
  }

  function confirmVote() {
    if (!pendingVote) return;
    const { election, candidate } = pendingVote;
    startTransition(async () => {
      const res = await castVoteAction(election.id, candidate.id);
      if (!res.ok) {
        toast(res.error ?? 'The vote could not be recorded.');
        setVoteOpen(false);
        setPendingVote(null);
        return;
      }
      setVotes((prev) => ({ ...prev, [election.id]: candidate.id }));
      setVoteOpen(false);
      setPendingVote(null);
      toast('Vote recorded. Thank you for shaping the Republic.');
      /* Delay the reload a beat so the toast actually paints before the
         authoritative totals refresh. */
      setTimeout(() => window.location.reload(), 600);
    });
  }

  /* ---------- nomination modal ---------- */
  const [nomOpen, setNomOpen] = useState(false);
  const [nomElectionId, setNomElectionId] = useState('');
  const [nomManifesto, setNomManifesto] = useState('');
  const [nomError, setNomError] = useState('');
  const [profileCitizen, setProfileCitizen] = useState<PublicCitizen | null>(null);

  const openNominate = () => {
    if (NOMINATIONS_CLOSED) return;
    if (!signedIn) {
      toast('Sign in as a citizen to submit a nomination.');
      return;
    }
    const first = elections.find((e) => e.status === 'Active');
    setNomElectionId(first?.id ?? '');
    setNomManifesto('');
    setNomError('');
    setNomOpen(true);
  };

  function submitNomination() {
    if (NOMINATIONS_CLOSED) return;
    if (!nomElectionId) {
      setNomError('Choose an election.');
      return;
    }
    if (nomManifesto.trim().length < 20) {
      setNomError('Write a manifesto of at least 20 characters.');
      return;
    }
    setNomError('');
    startTransition(async () => {
      const res = await nominateSelfAction(nomElectionId, nomManifesto);
      if (!res.ok) {
        setNomError(res.error ?? 'The nomination could not be submitted.');
        return;
      }
      setNominated((prev) => new Set(prev).add(nomElectionId));
      setNomOpen(false);
      toast('Nomination submitted.');
      setTimeout(() => window.location.reload(), 600); // toast paints first
    });
  }

  const activeElections = useMemo(() => elections.filter((e) => e.status === 'Active'), [elections]);
  const upcomingElections = useMemo(() => elections.filter((e) => e.status === 'Upcoming'), [elections]);

  /* ---------- preserved card markup ---------- */
  function candidateCard(election: ElectionWithResults, cand: CandidateResult) {
    const myVote = votes[election.id];
    const isMine = myVote === cand.id;
    const votedHere = Boolean(myVote);
    const nominatedHere = nominated.has(election.id);
    const canVote = signedIn && !votedHere && !nominatedHere && election.status === 'Active';

    return (
      <article key={cand.id} className="candidate-card">
        <div className="cand-row1">
          <button
            type="button"
            className="cand-who is-tappable"
            onClick={(e) => {
              /* e.detail > 1 kills the second click of a double-click;
                 isNearRecentClose kills any retargeted stray landing
                 where the modal was just closed (see CitizenCard). */
              if (e.detail > 1) return;
              if (isNearRecentClose(e.clientX, e.clientY)) return;
              if (!isModalCloseSuppressed()) setProfileCitizen(cand.citizen);
            }}
            aria-label={'Open the citizen card of ' + cand.citizen.fullName}
          >
            <CitizenAvatar avatarUrl={cand.citizen.avatarUrl} username={cand.citizen.username} className="cand-avatar" />
            <div className="cand-id">
              <p className="cand-name">{cand.citizen.fullName}</p>
              <p className="cand-username">@{cand.citizen.username}</p>
            </div>
          </button>
          {isMine && <span className="voted-badge">YOUR VOTE</span>}
        </div>
        <div className="cand-row2">
          <div className="cand-votes-block">
            <p className="cand-votes">{formatNumber(cand.voteCount)}</p>
            <p className="cand-votes-label">TOTAL VOTES</p>
          </div>
          {votedHere ? (
            <button className="btn btn-ghost btn-sm" disabled>
              VOTED
            </button>
          ) : nominatedHere ? (
            <button className="btn btn-ghost btn-sm" disabled>
              CANDIDATE
            </button>
          ) : canVote ? (
            <button className="btn btn-primary btn-sm" onClick={() => askVote(election, cand)}>
              VOTE
            </button>
          ) : (
            <Link className="btn btn-ghost btn-sm" href="/join">
              SIGN IN TO VOTE
            </Link>
          )}
        </div>
        <p className="cand-manifesto">{cand.manifesto}</p>
        <div className="cand-progress-row">
          <div className="progress" role="img" aria-label={'Vote share ' + cand.votePercentage + '%'}>
            <div className="progress-fill" style={{ width: cand.votePercentage + '%' }} />
          </div>
          <span className="cand-pct">{cand.votePercentage}%</span>
        </div>
      </article>
    );
  }

  function electionCard(election: ElectionWithResults) {
    const statusLabel = election.status === 'Active' ? 'ACTIVE' : election.status === 'Upcoming' ? 'UPCOMING' : 'CLOSED';
    return (
      <article key={election.id} className="card election-card">
        <div className="election-top">
          <span className={'status-pill ' + (election.status === 'Active' ? 'status-active' : 'status-closed')}>
            {statusLabel}
          </span>
          {election.status !== 'Completed' && (
            <span className="countdown">{countdownText(election.startsAt, election.endsAt, now)}</span>
          )}
        </div>
        <h3 className="election-name">{election.title}</h3>
        <div className="election-meta">
          <span>POSITION · {election.position}</span>
          <span>
            {election.candidates.length} CANDIDATE{election.candidates.length === 1 ? '' : 'S'}
          </span>
          <span>{formatNumber(election.totalVotes)} VOTES CAST</span>
        </div>
        {election.candidates.length
          ? election.candidates.map((c) => candidateCard(election, c))
          : election.status === 'Active'
            ? <p className="election-empty">No candidates yet — nominations have not opened yet.</p>
            : <p className="election-empty">No candidates yet — this election opens shortly.</p>}
        {election.status === 'Active' && (
          <button
            className="btn btn-ghost"
            style={{ marginTop: 14 }}
            onClick={openNominate}
            disabled={NOMINATIONS_CLOSED}
            aria-disabled={NOMINATIONS_CLOSED}
          >
            {PlusIcon} RUN AS CANDIDATE
          </button>
        )}
      </article>
    );
  }

  return (
    <>
      <div className="page-head-actions" style={{ marginBottom: 6 }}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={openNominate}
          disabled={NOMINATIONS_CLOSED}
          aria-disabled={NOMINATIONS_CLOSED}
        >
          SUBMIT NOMINATION
        </button>
      </div>

      {activeElections.length === 0 && upcomingElections.length === 0 ? (
        <p className="no-results">No active elections right now. The Founding Chamber will call one soon.</p>
      ) : (
        <>
          {activeElections.map(electionCard)}
          {upcomingElections.map(electionCard)}
        </>
      )}

      <div className="section">
        <div className="section-head">
          <p className="section-label">PAST ELECTIONS</p>
        </div>
        {past.length === 0 ? (
          <p className="no-results">No elections have concluded yet.</p>
        ) : (
          past.map((e) => (
            <article key={e.id} className="card past-card">
              <div className="past-info">
                <p className="past-name">{e.title}</p>
                <p className="past-result">
                  {e.winner
                    ? (
                      <>
                        Winner · <strong>{e.winner.fullName}</strong> · {formatNumber(e.totalVotes)} votes
                      </>
                    )
                    : 'Result recorded · ' + formatNumber(e.totalVotes) + ' votes'}
                </p>
              </div>
              <span className="past-date">{fmtDate(e.endsAt)}</span>
              <span className="status-pill status-closed">CLOSED</span>
            </article>
          ))
        )}
      </div>

      {/* CONFIRM YOUR VOTE — the ballot is final once confirmed */}
      <Modal open={voteOpen} onClose={() => !pending && setVoteOpen(false)} title="CONFIRM YOUR VOTE">
        <p className="modal-text">
          {pendingVote
            ? 'You are voting for ' + pendingVote.candidate.citizen.fullName +
              ' (@' + pendingVote.candidate.citizen.username + ') in the ' + pendingVote.election.title +
              '. This cannot be changed afterwards.'
            : ''}
        </p>
        <p className="modal-note">One citizen, one vote per election — recorded in the national register.</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setVoteOpen(false)} disabled={pending}>
            CANCEL
          </button>
          <button type="button" className="btn btn-primary" onClick={confirmVote} disabled={pending}>
            {pending ? 'RECORDING…' : 'CONFIRM VOTE'}
          </button>
        </div>
      </Modal>

      {/* CANDIDATE NOMINATION */}
      <Modal open={nomOpen} onClose={() => !pending && setNomOpen(false)} title="CANDIDATE NOMINATION">
        {NOMINATIONS_CLOSED && (
          <p className="modal-note" style={{ marginBottom: 10 }}>
            Nominations are closed right now. The Republic will reopen candidacy when the next election is called.
          </p>
        )}
        <div className="field">
          <label htmlFor="nom-election">Election</label>
          <select id="nom-election" value={nomElectionId} onChange={(e) => setNomElectionId(e.target.value)}>
            {elections.filter((e) => e.status === 'Active').length === 0 && <option value="">No active elections</option>}
            {elections
              .filter((e) => e.status === 'Active')
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nom-manifesto">Manifesto</label>
          <textarea
            id="nom-manifesto"
            rows={4}
            placeholder="What will you build for the Republic?"
            value={nomManifesto}
            onChange={(e) => setNomManifesto(e.target.value)}
          />
          {nomError && <p className="field-error">{nomError}</p>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setNomOpen(false)} disabled={pending}>
            CANCEL
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={submitNomination}
            disabled={pending || NOMINATIONS_CLOSED}
          >
            {pending ? 'SUBMITTING…' : 'SUBMIT NOMINATION'}
          </button>
        </div>
      </Modal>
      <CitizenModal citizen={profileCitizen} onClose={() => setProfileCitizen(null)} />
    </>
  );
}
