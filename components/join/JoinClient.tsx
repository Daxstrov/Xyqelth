/* ==========================================================================
   REPUBLIC OF XYQELTH — components/join/JoinClient.tsx
   CREATE ACCOUNT / LOGIN tabs with the preserved forms and the live
   citizen-card preview. Validation mirrors the original rules; uniqueness
   is enforced by the database (username trigger + unique constraints).
   ========================================================================== */

'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/shared/ToastNotification';
import { signUpAction, signInAction } from '@/app/actions/auth';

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
  value,
  onChange,
  error,
  autoComplete,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className={'field' + (error ? ' invalid' : '')}>
      <label htmlFor={id}>{label}</label>
      <div className={'pass-wrap' + (show ? ' show-pass' : '')}>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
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
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export default function JoinClient() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  const [tab, setTab] = useState<'create' | 'login'>('create');

  // registration fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Enter your full name (at least 2 characters).';
    if (!/^[a-z0-9_]{3,20}$/.test(username.trim().toLowerCase()))
      next.username = 'Username must be 3–20 characters: lowercase letters, numbers or underscore.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()))
      next.email = 'Enter a valid email address.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (!password2 || password2 !== password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;

    startTransition(async () => {
      const res = await signUpAction({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword: password2,
        /* No tick-box: submitting the form IS the agreement — clicking
           CREATE MY CITIZENSHIP confirms the Terms & Conditions. */
        acceptedTerms: true,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      if (!res.ok) {
        /* Server errors (email taken, username taken, DB down) are
           form-level — showing them under the Username field mislabels
           the problem. */
        setErrors({ form: res.error ?? 'Registration failed.' });
        return;
      }
      toast('Citizenship granted. Welcome to the Republic.');
      router.push('/profile');
      router.refresh();
    });
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    startTransition(async () => {
      const res = await signInAction({ email: loginEmail.trim().toLowerCase(), password: loginPassword });
      if (!res.ok) {
        setLoginError(res.error ?? 'Login failed.');
        return;
      }
      toast('Welcome back.');
      router.push('/profile');
      router.refresh();
    });
  }

  return (
    <>
    <div className="card auth-card">
      <div className="tabs" role="tablist">
        <button
          type="button"
          className={'tab' + (tab === 'create' ? ' is-active' : '')}
          role="tab"
          aria-selected={tab === 'create'}
          onClick={() => setTab('create')}
        >
          CREATE ACCOUNT
        </button>
        <button
          type="button"
          className={'tab' + (tab === 'login' ? ' is-active' : '')}
          role="tab"
          aria-selected={tab === 'login'}
          onClick={() => setTab('login')}
        >
          LOGIN
        </button>
      </div>

      {tab === 'create' ? (
          <form onSubmit={handleRegister} noValidate>
            {errors.form && <p className="form-feedback is-error">{errors.form}</p>}
            <div className={'field' + (errors.fullName ? ' invalid' : '')}>
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                placeholder="e.g. Aeron Vaelis"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              {errors.fullName && <p className="field-error">{errors.fullName}</p>}
            </div>
            <div className={'field' + (errors.username ? ' invalid' : '')}>
              <label htmlFor="reg-username">Username</label>
              <input
                id="reg-username"
                type="text"
                placeholder="lowercase, no spaces"
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              {errors.username && <p className="field-error">{errors.username}</p>}
            </div>
            <div className={'field' + (errors.email ? ' invalid' : '')}>
              <label htmlFor="reg-email">Email</label>
              <input
                id="reg-email"
                type="email"
                placeholder="you@xyqelth.gov"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>
            <PasswordField
              id="reg-pass"
              label="Password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={setPassword}
              error={errors.password}
              autoComplete="new-password"
            />
            <PasswordField
              id="reg-pass2"
              label="Confirm Password"
              placeholder="Repeat your password"
              value={password2}
              onChange={setPassword2}
              error={errors.confirmPassword}
              autoComplete="new-password"
            />

            {/* TERMS & CONDITIONS — no tick-box: submitting IS the agreement */}
            <div className="field">
              <p className="terms-confirm">
                By clicking <strong>CREATE MY CITIZENSHIP</strong>, you confirm that you have read
                and accept the <strong>Terms &amp; Conditions</strong> of the Republic of Xyqelth,
                and you take citizenship under them.
              </p>
              <details className="terms-details">
                <summary>READ THE TERMS &amp; CONDITIONS</summary>
                <div className="terms-body">
                  <p>1. <strong>Citizenship.</strong> One account per person. Your username is unique and permanent in the national registry; your citizen number is never reused, even if the account is suspended.</p>
                  <p>2. <strong>Identity.</strong> The name and username on your account must be yours. Passwords are stored only as strongly encrypted hashes by the authentication service — never as readable text, and never inside the Republic&apos;s database.</p>
                  <p>3. <strong>Democracy.</strong> One citizen, one vote, per election. Votes are secret: no one — not even the government — can see who voted for whom. Vote buying, impersonation and double voting are grounds for suspension.</p>
                  <p>4. <strong>Conduct.</strong> No harassment, impersonation, or abuse of the platform. Content you publish must respect the Republic&apos;s laws and decency.</p>
                  <p>5. <strong>Administration.</strong> Government actions (elections, appointments, official notices) are performed only by authorised administration and are permanently recorded in the national register.</p>
                  <p>6. <strong>Data.</strong> Your public profile (name, username, avatar, bio) is visible in the public registry. Your email, sign-in details and account creation date remain private to you. Your country&apos;s timezone is stored to display your dates correctly.</p>
                  <p>7. <strong>The National Convener.</strong> The National Convener is the permanent supreme authority of the Republic under its constitution and cannot be removed through ordinary administration.</p>
                </div>
              </details>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
              {pending ? 'CREATING…' : 'CREATE MY CITIZENSHIP'}
            </button>
          </form>
      ) : (
        <form onSubmit={handleLogin} noValidate>
          <div className={'field' + (loginError ? ' invalid' : '')}>
            <label htmlFor="log-email">Email</label>
            <input
              id="log-email"
              type="email"
              placeholder="you@xyqelth.gov"
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
            />
          </div>
          <PasswordField
            id="log-pass"
            label="Password"
            placeholder="Your password"
            value={loginPassword}
            onChange={setLoginPassword}
            error={loginError}
            autoComplete="current-password"
          />
          <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
            {pending ? 'ENTERING…' : 'ENTER THE REPUBLIC'}
          </button>
        </form>
      )}

    </div>

    {/* The National Charter is public — readable before creating an account
        or logging in. It sits at the very bottom of the page, under the card. */}
    <Link href="/charter" className="auth-charter-link">
      READ THE NATIONAL CHARTER <span className="arrow">→</span>
    </Link>
    </>
  );
}
