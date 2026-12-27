/* ==========================================================================
   REPUBLIC OF XYQELTH — components/control-room/ControlRoomClient.tsx
   The preserved Control Room, wired to real server actions:
     A. Leadership appointments (Founder)  — appoint / vacate + history
     B. Ministry management                — create / rename / assign / remove
     C. Election management                — create / activate / end / cancel
     D. National announcements             — publish / edit / archive
     E. Citizen management                 — search / suspend / restore
        (+ Founder only: grant & revoke Administrator)
        (+ Founder protection is enforced server-side everywhere)
     F. Data migration                     — one-time demo import
   ========================================================================== */

'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/shared/Modal';
import ConfirmationModal from '@/components/shared/ConfirmationModal';
import CitizenAvatar from '@/components/shared/CitizenAvatar';
import CitizenPicker from '@/components/shared/CitizenPicker';
import { useToast } from '@/components/shared/ToastNotification';
import { fmtDate, formatNumber } from '@/lib/format';
import {
  appointOfficeAction,
  vacateOfficeAction,
  createMinistryAction,
  renameMinistryAction,
  assignMinisterAction,
  removeMinistryAction,
  upsertAnnouncementAction,
  setAnnouncementPublishedAction,
  deleteAnnouncementAction,
  grantAdministratorAction,
  revokeAdministratorAction,
  setCitizenActiveAction,
  setTitleBadgeAction,
} from '@/app/actions/admin';
import { createElectionAction, setElectionStatusAction, deleteElectionAction } from '@/app/actions/elections';
import { migrateImportAction } from '@/app/actions/migration';
import type { PublicCitizen } from '@/types/citizen';
import type { MinistryView, HistoryRow, MigrationSummary } from '@/types/control-room';
import { OFFICES, type OfficeKey } from '@/lib/permissions/offices';
import type { Office } from '@/types/database';
import type { ElectionWithResults } from '@/types/election';
import type { Notice, NationalStats } from '@/types/announcement';

const PlusIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="16" height="16" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

interface Props {
  isFounder: boolean;
  myCitizenId: string;
  stats: NationalStats;
  citizens: PublicCitizen[];
  /** Current holder id per appointable office (chancellor + 4 directors). */
  officeHolders: Record<OfficeKey, string | null>;
  ministries: MinistryView[];
  elections: ElectionWithResults[];
  announcements: Notice[];
  history: HistoryRow[];
  /** Walkthrough state (open-access preview before Supabase is connected):
      every action explains itself with an honest toast instead of failing. */
  demoMode?: boolean;
}

export default function ControlRoomClient(props: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>, done?: () => void) {
    startTransition(async () => {
      let res: { ok: boolean; error?: string };
      try {
        res = await action();
      } catch {
        /* A thrown action (transport failure) must not leave the
           confirmation modal open in silence. */
        toast('The action could not reach the server. Try again.');
        return;
      }
      if (!res.ok) toast(res.error ?? 'The action was refused by the server.');
      else {
        toast('Recorded in the national register.');
        done?.();
        router.refresh();
      }
    });
  }

  /* ── A. LEADERSHIP APPOINTMENTS ──────────────────────────────────────── */
  const [officeDraft, setOfficeDraft] = useState<Record<OfficeKey, string>>({
    chancellor: props.officeHolders.chancellor ?? '',
    'director-strategy': props.officeHolders['director-strategy'] ?? '',
    'director-ai': props.officeHolders['director-ai'] ?? '',
    'director-finance': props.officeHolders['director-finance'] ?? '',
    'director-security': props.officeHolders['director-security'] ?? '',
  });
  const [confirmVacate, setConfirmVacate] = useState<Office | null>(null);

  /* ── B. MINISTRIES ───────────────────────────────────────────────────── */
  const [newMinistry, setNewMinistry] = useState('');
  const [confirmMinistry, setConfirmMinistry] = useState<MinistryView | null>(null);

  /* ── C. ELECTION MANAGEMENT ──────────────────────────────────────────── */
  const [electionModal, setElectionModal] = useState(false);
  const [electionForm, setElectionForm] = useState({ title: '', position: '', startsAt: '', endsAt: '' });
  const [electionError, setElectionError] = useState('');
  // Candidates are set right here, at creation: username → registry citizen.
  const [candidateInput, setCandidateInput] = useState('');
  const [candidateBusy, setCandidateBusy] = useState(false);
  const [electionCandidates, setElectionCandidates] = useState<{ id: string; fullName: string; username: string }[]>([]);
  const [confirmEndElection, setConfirmEndElection] = useState<ElectionWithResults | null>(null);
  const [confirmCancelElection, setConfirmCancelElection] = useState<ElectionWithResults | null>(null);
  const [confirmDeleteElection, setConfirmDeleteElection] = useState<ElectionWithResults | null>(null);

  function openElectionModal() {
    setElectionError('');
    setElectionForm({ title: '', position: '', startsAt: '', endsAt: '' });
    setCandidateInput('');
    setElectionCandidates([]);
    setElectionModal(true);
  }

  async function addCandidate() {
    const username = candidateInput.trim().toLowerCase();
    if (!username) return;
    if (electionCandidates.some((c) => c.username === username)) {
      setElectionError('This candidate is already on the ballot.');
      return;
    }
    setCandidateBusy(true);
    setElectionError('');
    try {
      const res = await fetch('/api/citizens-search?q=' + encodeURIComponent(username));
      const json = (await res.json()) as { citizens?: PublicCitizen[] };
      const match = (json.citizens ?? []).find((c) => c.username.toLowerCase() === username);
      if (!match) {
        setElectionError('No active citizen found with username “' + username + '”.');
        return;
      }
      setElectionCandidates((list) => [
        ...list,
        { id: match.id, fullName: match.fullName, username: match.username },
      ]);
      setCandidateInput('');
    } catch {
      setElectionError('The registry could not be reached. Try again.');
    } finally {
      setCandidateBusy(false);
    }
  }

  function createElection() {
    setElectionError('');
    if (electionForm.title.trim().length < 3) return setElectionError('Give the election a name.');
    if (electionForm.position.trim().length < 3) return setElectionError('Name the position on the ballot.');
    if (!electionForm.endsAt) return setElectionError('Choose an end date.');
    startTransition(async () => {
      const res = await createElectionAction({
        title: electionForm.title,
        position: electionForm.position,
        startsAt: electionForm.startsAt,
        endsAt: electionForm.endsAt,
        candidates: electionCandidates.map((c) => c.username),
      });
      if (!res.ok) {
        setElectionError(res.error ?? 'The election could not be created.');
        return;
      }
      setElectionModal(false);
      setElectionCandidates([]);
      toast('National election created: ' + electionForm.title.trim() + '.');
      router.refresh();
    });
  }

  /* ── D. ANNOUNCEMENTS ────────────────────────────────────────────────── */
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [editingAnn, setEditingAnn] = useState<Notice | null>(null);
  const [confirmArchive, setConfirmArchive] = useState<Notice | null>(null);
  const [confirmDeleteAnn, setConfirmDeleteAnn] = useState<Notice | null>(null);

  function publishAnnouncement() {
    if (annTitle.trim().length < 3 || annBody.trim().length < 10) {
      toast('Give the announcement a title and a message of at least 10 characters.');
      return;
    }
    run(
      () =>
        upsertAnnouncementAction(annTitle.trim(), annBody.trim(), {
          type: 'official',
          isPublished: true,
        }),
      () => {
        setAnnTitle('');
        setAnnBody('');
      }
    );
  }

  /* ── E. CITIZEN MANAGEMENT ───────────────────────────────────────────── */
  const [citizenQuery, setCitizenQuery] = useState('');
  const [confirmSuspend, setConfirmSuspend] = useState<PublicCitizen | null>(null);
  const [confirmRestore, setConfirmRestore] = useState<PublicCitizen | null>(null);
  const [confirmGrantAdmin, setConfirmGrantAdmin] = useState<PublicCitizen | null>(null);
  const [confirmRevokeAdmin, setConfirmRevokeAdmin] = useState<PublicCitizen | null>(null);
  const [badgeDrafts, setBadgeDrafts] = useState<Record<string, string>>({});

  const filteredCitizens = useMemo(() => {
    const q = citizenQuery.trim().toLowerCase();
    if (!q) return props.citizens.slice(0, 8);
    return props.citizens
      .filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.username.toLowerCase().includes(q) ||
          String(c.citizenNumber) === q
      )
      .slice(0, 12);
  }, [citizenQuery, props.citizens]);

  /* ── F. MIGRATION ────────────────────────────────────────────────────── */
  const [migrationJson, setMigrationJson] = useState('');
  const [migrationSummary, setMigrationSummary] = useState<MigrationSummary | null>(null);
  const [confirmMigration, setConfirmMigration] = useState(false);

  function runMigration() {
    startTransition(async () => {
      const res = await migrateImportAction(migrationJson);
      setConfirmMigration(false);
      if (!res.ok) {
        toast(res.error ?? 'The import was refused.');
        return;
      }
      setMigrationSummary(res.summary ?? null);
      setMigrationJson('');
      toast('Migration complete — the national database is now the single source of truth.');
      router.refresh();
    });
  }

  return (
    <>
      <div className="admin-stats">
        <div className="card admin-stat">
          <p className="admin-stat-number">{formatNumber(props.stats.citizens)}</p>
          <p className="admin-stat-label">CITIZENS</p>
        </div>
        <div className="card admin-stat">
          <p className="admin-stat-number">{formatNumber(props.stats.ministries)}</p>
          <p className="admin-stat-label">MINISTRIES</p>
        </div>
        <div className="card admin-stat">
          <p className="admin-stat-number">{formatNumber(props.stats.activeElections)}</p>
          <p className="admin-stat-label">ACTIVE ELECTIONS</p>
        </div>
        <div className="card admin-stat">
          <p className="admin-stat-number">{formatNumber(props.stats.totalVotes)}</p>
          <p className="admin-stat-label">TOTAL VOTES</p>
        </div>
      </div>

      {props.demoMode && (
        <p className="migration-summary" style={{ marginTop: -6 }}>
          Walkthrough mode — the registry is empty because the national database is not connected yet. Every
          control is real: once credentials are configured, the same buttons operate the live
          Republic. Actions right now simply explain what they would do.
        </p>
      )}

      {/* ── A. LEADERSHIP APPOINTMENTS ─────────────────────────────────── */}
      <div className="section">
        <div className="section-head">
          <p className="section-label">LEADERSHIP APPOINTMENTS</p>
        </div>
        <div className="card admin-card">
          <div className="admin-row appt-row">
            <span className="office-label">
              NATIONAL CONVENER · SUPREME AUTHORITY <small>· constitutionally protected</small>
            </span>
            <span className="admin-row-value">
              {props.isFounder ? 'This is you.' : 'The National Convener cannot be removed, demoted or replaced through ordinary administration.'}
            </span>
          </div>

          {OFFICES.map((office) => {
            const holderId = props.officeHolders[office.key];
            const holder = props.citizens.find((c) => c.id === holderId);
            return (
              <div key={office.key} className="admin-row appt-row">
                <span className="office-label">
                  {office.label}
                  <small> · currently {holder ? holder.fullName : 'vacant'}</small>
                </span>
                <CitizenPicker
                  citizens={props.citizens}
                  value={officeDraft[office.key] || null}
                  onSelect={(id) => setOfficeDraft({ ...officeDraft, [office.key]: id ?? '' })}
                  ariaLabel={'Appoint ' + office.label}
                  disabled={pending}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={pending || !officeDraft[office.key]}
                  onClick={() =>
                    run(() => appointOfficeAction(officeDraft[office.key], office.newRole))
                  }
                >
                  APPOINT
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={pending || !holderId}
                  onClick={() => setConfirmVacate(office.newRole)}
                >
                  VACATE
                </button>
              </div>
            );
          })}

          <p className="office-label">LEADERSHIP HISTORY</p>
          <div>
            {props.history.length === 0 && (
              <p className="admin-row-value"><small>No appointments recorded yet.</small></p>
            )}
            {props.history.map((h) => (
              <div key={h.id} className="history-row">
                <span className="history-role">
                  {h.newRole}
                  {h.citizenName ? ' — ' + h.citizenName + ' (@' + h.citizenUsername + ')' : ''}
                  <small style={{ color: 'var(--text-3)', fontWeight: 500 }}> · {h.appointmentType}</small>
                </span>
                <span className="history-meta">
                  {fmtDate(h.startedAt)} → {h.endedAt ? fmtDate(h.endedAt) : 'PRESENT'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── B. CUSTOM MINISTRIES ───────────────────────────────────────── */}
      <div className="section">
        <div className="section-head">
          <p className="section-label">CUSTOM MINISTRIES</p>
        </div>
        <div className="card admin-card">
          <ul className="admin-list">
            {props.ministries.length === 0 && (
              <li className="admin-row">
                <p className="admin-row-value"><small>No ministries yet — establish the first one below.</small></p>
              </li>
            )}
            {props.ministries.map((m) => (
              <li key={m.id} className="admin-row">
                <div className="admin-row-main">
                  <p className="admin-row-label">MINISTRY</p>
                  <p className="admin-row-value">{m.title}</p>
                </div>
                <CitizenPicker
                  citizens={props.citizens}
                  value={m.minister?.id ?? null}
                  onSelect={(id) => run(() => assignMinisterAction(m.id, id))}
                  ariaLabel={'Minister of ' + m.title}
                  disabled={pending}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={pending}
                  onClick={() => {
                    const t = window.prompt('Rename the ministry of ' + m.title + ' to:', m.title);
                    if (t && t.trim().length >= 3 && t.trim() !== m.title) {
                      run(() => renameMinistryAction(m.id, t.trim()));
                    }
                  }}
                >
                  RENAME
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={pending}
                  onClick={() => setConfirmMinistry(m)}
                >
                  REMOVE
                </button>
              </li>
            ))}
          </ul>
          <div className="inline-form">
            <input
              type="text"
              placeholder="New ministry name (e.g. Space Affairs)"
              value={newMinistry}
              onChange={(e) => setNewMinistry(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending || newMinistry.trim().length < 3}
              onClick={() =>
                run(() => createMinistryAction(newMinistry.trim()), () => setNewMinistry(''))
              }
            >
              ADD MINISTRY
            </button>
          </div>
        </div>
      </div>

      {/* ── C. ELECTION MANAGEMENT ─────────────────────────────────────── */}
      <div className="section">
        <div className="section-head">
          <p className="section-label">ELECTION MANAGEMENT</p>
        </div>
        <div className="card admin-card">
          <ul className="admin-list">
            {props.elections.filter((e) => e.status === 'Upcoming' || e.status === 'Active').length === 0 && (
              <li className="admin-row">
                <p className="admin-row-value"><small>No open elections.</small></p>
              </li>
            )}
            {props.elections
              .filter((e) => e.status === 'Upcoming' || e.status === 'Active')
              .map((e) => (
                <li key={e.id} className="admin-row">
                  <div className="admin-row-main">
                    <p className="admin-row-label">
                      {e.status === 'Active' ? 'ACTIVE' : 'UPCOMING'} · ENDS {fmtDate(e.endsAt)} ·{' '}
                      {e.candidates.length} candidate{e.candidates.length === 1 ? '' : 's'}
                    </p>
                    <p className="admin-row-value">{e.title} <small>· {e.position}</small></p>
                  </div>
                  {e.status === 'Upcoming' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={pending}
                      onClick={() => run(() => setElectionStatusAction(e.id, 'Active'))}
                    >
                      ACTIVATE
                    </button>
                  )}
                  {e.status === 'Active' && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={pending}
                      onClick={() => setConfirmEndElection(e)}
                    >
                      END ELECTION
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={pending}
                    onClick={() => setConfirmCancelElection(e)}
                  >
                    CANCEL
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm admin-delete"
                    disabled={pending}
                    onClick={() => setConfirmDeleteElection(e)}
                  >
                    DELETE
                  </button>
                </li>
              ))}
            {props.elections
              .filter((e) => e.status === 'Completed' || e.status === 'Cancelled')
              .map((e) => (
                <li key={e.id} className="admin-row">
                  <div className="admin-row-main">
                    <p className="admin-row-label">{e.status.toUpperCase()} · ENDED {fmtDate(e.endsAt)}</p>
                    <p className="admin-row-value">{e.title} <small>· {e.position}</small></p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm admin-delete"
                    disabled={pending}
                    onClick={() => setConfirmDeleteElection(e)}
                  >
                    DELETE
                  </button>
                </li>
              ))}
          </ul>
          <div className="inline-form">
            <button type="button" className="btn btn-primary" onClick={openElectionModal}>
              {PlusIcon} CREATE ELECTION
            </button>
          </div>
        </div>
      </div>

      {/* ── D. NATIONAL ANNOUNCEMENTS ──────────────────────────────────── */}
      <div className="section">
        <div className="section-head">
          <p className="section-label">NATIONAL ANNOUNCEMENTS</p>
        </div>
        <div className="card admin-card">
          <div className="field">
            <label htmlFor="ann-admin-title">Title</label>
            <input
              id="ann-admin-title"
              type="text"
              placeholder="Announcement title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ann-admin-body">Message</label>
            <textarea
              id="ann-admin-body"
              rows={3}
              placeholder="Address the Republic…"
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
            />
          </div>
          <div className="inline-form">
            <button type="button" className="btn btn-primary" disabled={pending} onClick={publishAnnouncement}>
              PUBLISH ANNOUNCEMENT
            </button>
          </div>
          <ul className="admin-list admin-list-gap">
            {props.announcements.length === 0 && (
              <li className="admin-row">
                <p className="admin-row-value"><small>No announcements published.</small></p>
              </li>
            )}
            {props.announcements.map((a) => (
              <li key={a.id} className="admin-row">
                <div className="admin-row-main">
                  <p className="admin-row-label">PUBLISHED {fmtDate(a.createdAt)}</p>
                  <p className="admin-row-value">{a.title}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={pending}
                  onClick={() => setEditingAnn(a)}
                >
                  EDIT
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={pending}
                  onClick={() => setConfirmArchive(a)}
                >
                  ARCHIVE
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm admin-delete"
                  disabled={pending}
                  onClick={() => setConfirmDeleteAnn(a)}
                >
                  DELETE
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── E. CITIZEN MANAGEMENT ──────────────────────────────────────── */}
      <div className="section">
        <div className="section-head">
          <p className="section-label">CITIZEN MANAGEMENT</p>
        </div>
        <div className="card admin-card">
          <div className="inline-form">
            <input
              type="search"
              placeholder="Search citizens by name, @username or number"
              value={citizenQuery}
              onChange={(e) => setCitizenQuery(e.target.value)}
            />
          </div>
          <ul className="admin-list">
            {filteredCitizens.map((c) => (
              <li key={c.id} className="admin-row">
                <CitizenAvatar avatarUrl={c.avatarUrl} username={c.username} className="mini-avatar" alt="" />
                <div className="admin-row-main">
                  <p className="admin-row-value">
                    {c.fullName} <small>@{c.username} · Nº {c.citizenNumber} · {c.role}{c.isActive ? '' : ' · SUSPENDED'}</small>
                  </p>
                </div>
                {props.isFounder && c.role === 'Citizen' && (
                  <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => setConfirmGrantAdmin(c)}>
                    GRANT ADMIN
                  </button>
                )}
                {props.isFounder && c.role === 'Administrator' && (
                  <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => setConfirmRevokeAdmin(c)}>
                    REVOKE ADMIN
                  </button>
                )}
                {c.role !== 'Founder' && c.id !== props.myCitizenId && (
                  <>
                    {!c.isActive && (
                      <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => setConfirmRestore(c)}>
                        RESTORE
                      </button>
                    )}
                    {c.isActive && (
                      <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => setConfirmSuspend(c)}>
                        SUSPEND
                      </button>
                    )}
                  </>
                )}
                <input
                  type="text"
                  aria-label={'Custom title badge for ' + c.fullName}
                  placeholder="Custom title…"
                  style={{ flex: '1 1 150px', minWidth: 0, width: 'auto', padding: '9px 12px', fontSize: '12.5px' }}
                  value={badgeDrafts[c.id] ?? c.titleBadge ?? ''}
                  onChange={(e) => setBadgeDrafts({ ...badgeDrafts, [c.id]: e.target.value })}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v !== (c.titleBadge ?? '')) run(() => setTitleBadgeAction(c.id, v));
                  }}
                  disabled={pending || c.role === 'Founder'}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── F. DATA MIGRATION (one-time) ───────────────────────────────── */}
      <div className="section">
        <div className="section-head">
          <p className="section-label">DATA MIGRATION · FROM THE ORIGINAL DEMO</p>
        </div>
        <div className="card admin-card">
          <p className="migration-summary">
            Paste an export of the original application&apos;s localStorage data
            (<code>xyq.ministries</code>, <code>xyq.announcements</code>, <code>xyq.elections</code>)
            to import it after review. Demo accounts and synthetic votes are never imported — real
            citizens register through Take Citizenship, and only genuine ballots are counted.
          </p>
          <textarea
            className="migration-area"
            placeholder='{"ministries":[…],"announcements":[…],"elections":[…]}'
            value={migrationJson}
            onChange={(e) => setMigrationJson(e.target.value)}
          />
          <div className="inline-form">
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending || migrationJson.trim().length < 10}
              onClick={() => setConfirmMigration(true)}
            >
              REVIEW &amp; IMPORT
            </button>
          </div>
          {migrationSummary && (
            <p className="migration-summary">
              Imported: {migrationSummary.ministriesImported} ministries,{' '}
              {migrationSummary.announcementsImported} announcements,{' '}
              {migrationSummary.electionsImported} elections. Skipped duplicates:{' '}
              {migrationSummary.ministriesSkipped + migrationSummary.announcementsSkipped + migrationSummary.electionsSkipped}.
            </p>
          )}
        </div>
      </div>

      {/* ── confirmations & modals ─────────────────────────────────────── */}
      <ConfirmationModal
        open={confirmVacate !== null}
        text={'Vacate the office of ' + (confirmVacate ?? '') + '? This is recorded permanently in the leadership history.'}
        confirmLabel="VACATE"
        busy={pending}
        onConfirm={() =>
          run(() => vacateOfficeAction(confirmVacate!), () => setConfirmVacate(null))
        }
        onClose={() => setConfirmVacate(null)}
      />
      <ConfirmationModal
        open={confirmMinistry !== null}
        text={'Remove the ministry of ' + (confirmMinistry?.title ?? '') + '?'}
        confirmLabel="REMOVE"
        busy={pending}
        onConfirm={() =>
          run(() => removeMinistryAction(confirmMinistry!.id), () => setConfirmMinistry(null))
        }
        onClose={() => setConfirmMinistry(null)}
      />
      <ConfirmationModal
        open={confirmEndElection !== null}
        text={
          'Close the ' + (confirmEndElection?.title ?? '') +
          ' and record its final result? Ties are reported explicitly and never resolved at random.'
        }
        confirmLabel="END ELECTION"
        busy={pending}
        onConfirm={() =>
          run(() => setElectionStatusAction(confirmEndElection!.id, 'Completed'), () => setConfirmEndElection(null))
        }
        onClose={() => setConfirmEndElection(null)}
      />
      <ConfirmationModal
        open={confirmCancelElection !== null}
        text={'Cancel the ' + (confirmCancelElection?.title ?? '') + '? Cancelled elections cannot be reopened.'}
        confirmLabel="CANCEL ELECTION"
        busy={pending}
        onConfirm={() =>
          run(() => setElectionStatusAction(confirmCancelElection!.id, 'Cancelled'), () => setConfirmCancelElection(null))
        }
        onClose={() => setConfirmCancelElection(null)}
      />
      <ConfirmationModal
        open={confirmArchive !== null}
        text={'Archive “' + (confirmArchive?.title ?? '') + '”? It disappears from the public notices but stays in the record.'}
        confirmLabel="ARCHIVE"
        busy={pending}
        onConfirm={() =>
          run(
            () => setAnnouncementPublishedAction(confirmArchive!.id, false),
            () => setConfirmArchive(null)
          )
        }
        onClose={() => setConfirmArchive(null)}
      />
      <ConfirmationModal
        open={confirmDeleteAnn !== null}
        text={'Delete “' + (confirmDeleteAnn?.title ?? '') + '” permanently? This cannot be undone.'}
        confirmLabel="DELETE FOREVER"
        busy={pending}
        onConfirm={() =>
          run(() => deleteAnnouncementAction(confirmDeleteAnn!.id), () => setConfirmDeleteAnn(null))
        }
        onClose={() => setConfirmDeleteAnn(null)}
      />
      <ConfirmationModal
        open={confirmDeleteElection !== null}
        text={
          'Delete the ' + (confirmDeleteElection?.title ?? '') + ' permanently — including its candidates and ballots? This cannot be undone.'
        }
        confirmLabel="DELETE FOREVER"
        busy={pending}
        onConfirm={() =>
          run(() => deleteElectionAction(confirmDeleteElection!.id), () => setConfirmDeleteElection(null))
        }
        onClose={() => setConfirmDeleteElection(null)}
      />
      <ConfirmationModal
        open={confirmSuspend !== null}
        text={'Suspend ' + (confirmSuspend?.fullName ?? '') + ' (@' + (confirmSuspend?.username ?? '') + ') from the registry? Their citizen number is never reused.'}
        confirmLabel="SUSPEND"
        busy={pending}
        onConfirm={() =>
          run(() => setCitizenActiveAction(confirmSuspend!.id, false), () => setConfirmSuspend(null))
        }
        onClose={() => setConfirmSuspend(null)}
      />
      <ConfirmationModal
        open={confirmRestore !== null}
        text={'Restore ' + (confirmRestore?.fullName ?? '') + ' to the registry?'}
        confirmLabel="RESTORE"
        busy={pending}
        onConfirm={() =>
          run(() => setCitizenActiveAction(confirmRestore!.id, true), () => setConfirmRestore(null))
        }
        onClose={() => setConfirmRestore(null)}
      />
      <ConfirmationModal
        open={confirmGrantAdmin !== null}
        text={'Grant administrator privileges to ' + (confirmGrantAdmin?.fullName ?? '') + '? Only the Founder can grant or revoke these.'}
        confirmLabel="GRANT"
        busy={pending}
        onConfirm={() =>
          run(() => grantAdministratorAction(confirmGrantAdmin!.id), () => setConfirmGrantAdmin(null))
        }
        onClose={() => setConfirmGrantAdmin(null)}
      />
      <ConfirmationModal
        open={confirmRevokeAdmin !== null}
        text={'Revoke administrator privileges from ' + (confirmRevokeAdmin?.fullName ?? '') + '?'}
        confirmLabel="REVOKE"
        busy={pending}
        onConfirm={() =>
          run(() => revokeAdministratorAction(confirmRevokeAdmin!.id), () => setConfirmRevokeAdmin(null))
        }
        onClose={() => setConfirmRevokeAdmin(null)}
      />
      <ConfirmationModal
        open={confirmMigration}
        text="Review the pasted data once more. Imported records join the live database; duplicates are skipped automatically."
        confirmLabel="IMPORT"
        busy={pending}
        onConfirm={runMigration}
        onClose={() => setConfirmMigration(false)}
      />

      {/* CREATE ELECTION */}
      <Modal open={electionModal} onClose={() => !pending && setElectionModal(false)} title="CREATE NATIONAL ELECTION">
        <div className="field">
          <label htmlFor="elec-name">Election name</label>
          <input
            id="elec-name"
            type="text"
            placeholder="e.g. Prime Ministerial Election 2027"
            value={electionForm.title}
            onChange={(e) => setElectionForm({ ...electionForm, title: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="elec-position">Position</label>
          <input
            id="elec-position"
            type="text"
            placeholder="e.g. Prime Minister of the Republic"
            value={electionForm.position}
            onChange={(e) => setElectionForm({ ...electionForm, position: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="elec-start">Voting opens</label>
          <input
            id="elec-start"
            type="date"
            value={electionForm.startsAt}
            onChange={(e) => setElectionForm({ ...electionForm, startsAt: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="elec-end">Voting ends</label>
          <input
            id="elec-end"
            type="date"
            value={electionForm.endsAt}
            onChange={(e) => setElectionForm({ ...electionForm, endsAt: e.target.value })}
          />
          {electionError && <p className="field-error">{electionError}</p>}
        </div>

        {/* Candidates — set by username, resolved against the registry */}
        <div className="field">
          <label htmlFor="elec-candidate">Candidates (username)</label>
          <div className="candidate-add-row">
            <input
              id="elec-candidate"
              type="text"
              placeholder="e.g. aeron_vaelis"
              autoComplete="off"
              value={candidateInput}
              onChange={(e) => setCandidateInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCandidate();
                }
              }}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={candidateBusy || !candidateInput.trim()}
              onClick={addCandidate}
            >
              {candidateBusy ? 'CHECKING…' : 'ADD'}
            </button>
          </div>
          {electionCandidates.length > 0 && (
            <ul className="candidate-chips">
              {electionCandidates.map((c) => (
                <li key={c.id} className="candidate-chip">
                  <span>
                    {c.fullName} <small>@{c.username}</small>
                  </span>
                  <button
                    type="button"
                    aria-label={'Remove candidate ' + c.username}
                    onClick={() => setElectionCandidates((list) => list.filter((x) => x.id !== c.id))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="auth-note">
            Candidates join the ballot from the citizen registry by username. Citizens can still
            nominate themselves while the election is Active.
          </p>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setElectionModal(false)} disabled={pending}>
            CANCEL
          </button>
          <button type="button" className="btn btn-primary" onClick={createElection} disabled={pending}>
            {pending ? 'CREATING…' : 'CREATE ELECTION'}
          </button>
        </div>
      </Modal>

      {/* EDIT ANNOUNCEMENT */}
      <Modal
        open={editingAnn !== null}
        onClose={() => !pending && setEditingAnn(null)}
        title="EDIT ANNOUNCEMENT"
      >
        <div className="field">
          <label htmlFor="edit-ann-title">Title</label>
          <input
            id="edit-ann-title"
            type="text"
            value={editingAnn?.title ?? ''}
            onChange={(e) => setEditingAnn((prev) => (prev ? { ...prev, title: e.target.value } : prev))}
          />
        </div>
        <div className="field">
          <label htmlFor="edit-ann-body">Message</label>
          <textarea
            id="edit-ann-body"
            rows={4}
            value={editingAnn?.message ?? ''}
            onChange={(e) => setEditingAnn((prev) => (prev ? { ...prev, message: e.target.value } : prev))}
          />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setEditingAnn(null)} disabled={pending}>
            CANCEL
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || !editingAnn}
            onClick={() => {
              if (!editingAnn) return;
              run(
                () =>
                  upsertAnnouncementAction(editingAnn.title, editingAnn.message, {
                    type: editingAnn.announcementType,
                    isPublished: editingAnn.isPublished,
                    announcementId: editingAnn.id,
                  }),
                () => setEditingAnn(null)
              );
            }}
          >
            {pending ? 'SAVING…' : 'SAVE CHANGES'}
          </button>
        </div>
      </Modal>
    </>
  );
}
