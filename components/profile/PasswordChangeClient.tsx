/* ==========================================================================
   REPUBLIC OF XYQELTH — components/profile/PasswordChangeClient.tsx
   The full-page password change form: current + new + confirm, with the
   show/hide toggle on every field. Calls changePasswordAction — the same
   database-verified flow as before, now on its own page.
   ========================================================================== */

'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/shared/ToastNotification';
import { changePasswordAction } from '@/app/actions/profile';

const EyeIcon = (
  <svg className="ic-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="19" height="19" aria-hidden="true">
    <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const EyeOffIcon = (
  <svg className="ic-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="19" height="19" aria-hidden="true">
    <path d="M3 3l18 18M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.4 17.4 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 4.4-.9" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
);

function PasswordField({
  id,
  label,
  placeholder,
  autoComplete,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={'pass-wrap' + (show ? ' show-pass' : '')}>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="pass-toggle"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {EyeIcon}
          {EyeOffIcon}
        </button>
      </div>
    </div>
  );
}

export default function PasswordChangeClient() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Fill in all three password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setError('The new password must be at least 8 characters.');
      return;
    }
    startTransition(async () => {
      const res = await changePasswordAction({ currentPassword, newPassword, confirmPassword });
      if (!res.ok) {
        setError(res.error ?? 'The password could not be changed.');
        return;
      }
      toast('Password updated. Other devices were signed out.');
      router.push('/profile');
      router.refresh();
    });
  }

  return (
    <form className="card auth-card" onSubmit={savePassword} noValidate>
      <PasswordField
        id="pw-current"
        label="Old password"
        placeholder="your current password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={setCurrentPassword}
      />
      <PasswordField
        id="pw-new"
        label="New password"
        placeholder="8–72 characters"
        autoComplete="new-password"
        value={newPassword}
        onChange={setNewPassword}
      />
      <PasswordField
        id="pw-confirm"
        label="Confirm password"
        placeholder="repeat the new password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={setConfirmPassword}
      />
      {error && <p className="field-error">{error}</p>}
      <div className="profile-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? 'UPDATING…' : 'UPDATE PASSWORD'} <span className="arrow">→</span>
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => router.push('/profile')} disabled={pending}>
          BACK TO PROFILE
        </button>
      </div>
    </form>
  );
}
