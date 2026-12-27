/* ==========================================================================
   REPUBLIC OF XYQELTH — components/profile/ProfileClient.tsx
   Profile actions: EDIT PROFILE (server action), MY CITIZEN ID
   (html-to-image PNG export of the exact card), SHARE PROFILE (Web Share
   API with clipboard fallback) and SIGN OUT. Password changes live on
   their own full page (/profile/password) — this card only links there.
   The Founder and administrators also see the CONTROL ROOM entry here.
   Immutable fields — citizen number, role, appointments, votes — have no
   edit path here or on the server.
   ========================================================================== */

'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toPng } from 'html-to-image';
import Modal from '@/components/shared/Modal';
import CitizenIDCard from '@/components/shared/CitizenIDCard';
import CitizenAvatar from '@/components/shared/CitizenAvatar';
import { useToast } from '@/components/shared/ToastNotification';
import { updateProfileAction } from '@/app/actions/profile';
import { signOutAction } from '@/app/actions/auth';
import { fmtDate, newRandomAvatar } from '@/lib/format';

export interface ProfileData {
  id: string;
  fullName: string;
  username: string;
  citizenNumber: number;
  role: string;
  designation: string;
  email: string | null;
  joinedAt: string;
  avatarUrl: string | null;
  bio: string | null;
  xUsername: string | null;
  instaUsername: string | null;
}

export default function ProfileClient({ citizen }: { citizen: ProfileData }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const cardRef = useRef<HTMLDivElement>(null);

  /* ---------- edit modal ---------- */
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: citizen.fullName,
    username: citizen.username,
    avatarUrl: citizen.avatarUrl ?? '',
    bio: citizen.bio ?? '',
    xUsername: citizen.xUsername ?? '',
    instaUsername: citizen.instaUsername ?? '',
  });
  const [editError, setEditError] = useState('');

  /* The → button deals a fresh RANDOM face from the Republic's five
     avatar styles (bears, lorelei, notionists, micah, voxel) — random
     style, random seed. It only changes the PREVIEW — SAVE CHANGES
     stores the shown URL in citizens.avatar_url. */
  function changeAvatar() {
    setForm({ ...form, avatarUrl: newRandomAvatar(citizen.username) });
  }

  function saveProfile() {
    setEditError('');
    startTransition(async () => {
      const res = await updateProfileAction(form);
      if (!res.ok) {
        setEditError(res.error ?? 'The changes could not be saved.');
        return;
      }
      setEditOpen(false);
      toast('Profile updated.');
      router.refresh();
    });
  }

  /* ---------- MY CITIZEN ID — PNG export via html-to-image ---------- */
  async function downloadID() {
    toast('Preparing your ID card…');
    try {
      const node = cardRef.current;
      if (!node) throw new Error('card missing');
      const dataUrl = await toPng(node, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: '#0a0a0a',
      });
      const link = document.createElement('a');
      link.download = 'xyqelth-id-' + citizen.username + '.png';
      link.href = dataUrl;
      link.click();
    } catch {
      toast('The ID card could not be exported in this browser.');
    }
  }

  /* ---------- SHARE PROFILE ---------- */
  async function shareProfile() {
    /* Shared profile links always point to the Republic's official address
       (xyqelth.onrender.com) — never to a local or preview origin. Only the
       clean URL is shared, with no extra text around it. */
    const url = 'https://xyqelth.onrender.com/citizens?q=' + encodeURIComponent(citizen.username);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return; // user closed the sheet
        // fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Profile link copied to clipboard.');
    } catch {
      toast('Sharing is not available in this browser.');
    }
  }

  function signOut() {
    startTransition(async () => {
      await signOutAction();
      toast('You have signed out of the Republic.');
      router.push('/');
      router.refresh();
    });
  }

  const socials: { label: string; value: string }[] = [];
  if (citizen.xUsername) socials.push({ label: 'X', value: citizen.xUsername });
  if (citizen.instaUsername) socials.push({ label: 'INSTAGRAM', value: citizen.instaUsername });
  if (!socials.length) socials.push({ label: 'X', value: 'Not linked yet' });

  const isAdmin = citizen.role === 'Founder' || citizen.role === 'Administrator';

  return (
    <div className="profile-wrap">
      <CitizenIDCard
        ref={cardRef}
        fullName={citizen.fullName}
        username={citizen.username}
        citizenNumber={citizen.citizenNumber}
        designation={citizen.designation}
        joinedAt={citizen.joinedAt}
        avatarUrl={citizen.avatarUrl}
      />

      <div className="profile-actions">
        {isAdmin && (
          <Link href="/control-room" className="btn btn-danger">
            CONTROL ROOM
          </Link>
        )}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setEditError('');
            /* Fresh form each time the modal opens — a cancelled avatar
               preview never lingers. */
            setForm({
              fullName: citizen.fullName,
              username: citizen.username,
              avatarUrl: citizen.avatarUrl ?? '',
              bio: citizen.bio ?? '',
              xUsername: citizen.xUsername ?? '',
              instaUsername: citizen.instaUsername ?? '',
            });
            setEditOpen(true);
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
            <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
            <path d="m13.5 6.5 3 3" />
          </svg>
          EDIT PROFILE
        </button>
        <button type="button" className="btn btn-primary" onClick={downloadID} aria-label="Download my citizen ID">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
            <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
            <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
          MY CITIZEN ID
        </button>
        <button type="button" className="btn btn-ghost" onClick={shareProfile}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
            <circle cx="6" cy="12" r="2.6" />
            <circle cx="17" cy="5.5" r="2.6" />
            <circle cx="17" cy="18.5" r="2.6" />
            <path d="m8.4 10.8 6.2-4M8.4 13.2l6.2 4" />
          </svg>
          SHARE PROFILE
        </button>
      </div>

      <div className="card profile-extras">
        <div className="extras-row">
          <span className="extras-label">FULL NAME</span>
          <span className="extras-value">{citizen.fullName}</span>
        </div>
        <div className="extras-row">
          <span className="extras-label">USERNAME</span>
          <span className="extras-value">@{citizen.username}</span>
        </div>
        <div className="extras-row">
          <span className="extras-label">CITIZEN NUMBER</span>
          <span className="extras-value">{citizen.citizenNumber}</span>
        </div>
        <div className="extras-row">
          <span className="extras-label">DESIGNATION</span>
          <span className="extras-value">{citizen.designation}</span>
        </div>
        <div className="extras-row">
          <span className="extras-label">EMAIL</span>
          <span className="extras-value">{citizen.email ?? '—'}</span>
        </div>
        <div className="extras-row">
          <span className="extras-label">JOIN DATE</span>
          <span className="extras-value">{fmtDate(citizen.joinedAt)}</span>
        </div>
        {citizen.bio && (
          <div className="extras-row">
            <span className="extras-label">BIO</span>
            <span className="extras-value">{citizen.bio}</span>
          </div>
        )}
        {socials.map((s) => (
          <div className="extras-row" key={s.label}>
            <span className="extras-label">{s.label}</span>
            <span className="extras-value">{s.value}</span>
          </div>
        ))}
        <div className="extras-row">
          <span className="extras-label">ACCOUNT</span>
          <button type="button" className="btn btn-sm btn-ghost" onClick={signOut} disabled={pending}>
            SIGN OUT
          </button>
        </div>
      </div>

      <div className="card profile-security">
        <p className="security-title">SECURITY · PASSWORD</p>
        <p className="security-desc">
          Change your password on its own dedicated page. Every other device is signed out
          afterwards — this one stays signed in.
        </p>
        <Link href="/profile/password" className="btn btn-primary">
          CHANGE PASSWORD <span className="arrow">→</span>
        </Link>
      </div>

      <div className="card profile-about">
        <p className="security-title">THE REPUBLIC · NATIONAL CHARTER</p>
        <p className="security-desc">
          The founding document of the Republic: principles, governance, citizenship,
          platform terms, privacy and safety — the complete rulebook. Worth reading once.
        </p>
        <Link href="/charter" className="btn btn-ghost">
          READ THE CHARTER <span className="arrow">→</span>
        </Link>
      </div>

      <Modal open={editOpen} onClose={() => !pending && setEditOpen(false)} title="EDIT PROFILE">
        <div className="field">
          <label htmlFor="edit-avatar">AVATAR</label>
          <div className="avatar-edit">
            <CitizenAvatar
              avatarUrl={form.avatarUrl || null}
              username={citizen.username}
              className="avatar-edit-img"
              alt="Your avatar"
            />
            <button
              type="button"
              className="avatar-edit-btn"
              onClick={changeAvatar}
              aria-label="Change avatar — deal a new one"
              title="Tap for a new avatar"
            >
              →
            </button>
            <span className="avatar-edit-hint">Tap → for a new face, then SAVE CHANGES.</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="edit-name">Full Name</label>
          <input
            id="edit-name"
            type="text"
            placeholder="Your full name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="edit-username">Username</label>
          <input
            id="edit-username"
            type="text"
            placeholder="lowercase, no spaces"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="edit-bio">BIO ({form.bio.length}/15)</label>
          <input
            id="edit-bio"
            type="text"
            maxLength={15}
            placeholder="Max 15 characters"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="edit-x">X username</label>
          <input
            id="edit-x"
            type="text"
            placeholder="@handle"
            value={form.xUsername}
            onChange={(e) => setForm({ ...form, xUsername: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="edit-insta">Instagram username</label>
          <input
            id="edit-insta"
            type="text"
            placeholder="@handle"
            value={form.instaUsername}
            onChange={(e) => setForm({ ...form, instaUsername: e.target.value })}
          />
          {editError && <p className="field-error">{editError}</p>}
        </div>
        <p className="danger-note">
          Citizen number, role, appointment history and voting record are part of the national
          register and cannot be edited.
        </p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setEditOpen(false)} disabled={pending}>
            CANCEL
          </button>
          <button type="button" className="btn btn-primary" onClick={saveProfile} disabled={pending}>
            {pending ? 'SAVING…' : 'SAVE CHANGES'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
