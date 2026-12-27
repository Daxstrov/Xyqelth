/* ==========================================================================
   REPUBLIC OF XYQELTH — app/citizens/page.tsx (CITIZENS DIRECTORY)
   A real citizen registry: username / name / citizen-number search, role
   filtering and server-side pagination. Only public profile fields are
   ever displayed — emails and auth ids never leave the server.
   ========================================================================== */

import type { Metadata } from 'next';
import Link from 'next/link';
import CitizenCard from '@/components/shared/CitizenCard';
import SetupNotice from '@/components/shared/SetupNotice';
import EmptyState from '@/components/shared/EmptyState';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getDirectoryPage, getLeadership, designationFor } from '@/lib/queries';
import { formatNumber } from '@/lib/format';

export const metadata: Metadata = { title: 'Citizens' };
export const dynamic = 'force-dynamic';

const ROLE_FILTERS = [
  { key: 'All', label: 'ALL' },
  { key: 'Citizen', label: 'CITIZENS' },
  { key: 'Administrator', label: 'ADMINISTRATORS' },
  { key: 'Founder', label: 'NATIONAL CONVENER' },
];

const PAGE_SIZE = 12;

interface PageProps {
  searchParams: Promise<{ q?: string; role?: string; page?: string }>;
}

function buildHref(params: { q?: string; role?: string; page?: number }): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.role && params.role !== 'All') sp.set('role', params.role);
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  const qs = sp.toString();
  return '/citizens' + (qs ? '?' + qs : '');
}

export default async function CitizensPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const q = sp.q ?? '';
  const role = sp.role ?? 'All';
  const page = Number.parseInt(sp.page ?? '1', 10) || 1;

  const configured = isSupabaseConfigured();

  let result: Awaited<ReturnType<typeof getDirectoryPage>> | null = null;
  let leadership: Awaited<ReturnType<typeof getLeadership>> | null = null;
  let dbError: string | null = null;

  if (configured) {
    try {
      [result, leadership] = await Promise.all([
        getDirectoryPage({ q, role, page, pageSize: PAGE_SIZE }),
        getLeadership(),
      ]);
    } catch (err) {
      dbError = err instanceof Error ? err.message : 'Database unavailable';
    }
  }

  return (
    <section>
      <div className="page-head">
        <p className="page-label">THE PEOPLE</p>
        <h1 className="page-title">CITIZENS OF THE REPUBLIC</h1>
        <p className="page-desc">
          The national registry — search by name, username or citizen number, or browse by role.
        </p>
        {result && (
          <p className="count-chip">
            {formatNumber(result.total)} REGISTERED CITIZEN{result.total === 1 ? '' : 'S'}
          </p>
        )}
      </div>

      {!configured ? (
        <SetupNotice what="The citizen registry appears here once Supabase is connected." />
      ) : (
        <>
          <div className="toolbar">
            <form className="search-box" action="/citizens" method="get">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search by name or @username"
                autoComplete="off"
                aria-label="Search the citizen registry"
              />
              {role !== 'All' && <input type="hidden" name="role" value={role} />}
              {page > 1 && <input type="hidden" name="page" value="1" />}
            </form>
            <div className="chips">
              {ROLE_FILTERS.map((f) => (
                <Link
                  key={f.key}
                  href={buildHref({ q, role: f.key, page: 1 })}
                  className={'chip' + (role === f.key ? ' is-active' : '')}
                >
                  {f.label}
                </Link>
              ))}
            </div>
          </div>

          {dbError ? (
            <p className="form-feedback is-error">Database error: {dbError}</p>
          ) : result && result.citizens.length > 0 ? (
            <>
              <div className="citizen-grid">
                {result.citizens.map((c) => (
                  <CitizenCard
                    key={c.id}
                    citizen={c}
                    designation={leadership ? designationFor(c, leadership) : c.role}
                  />
                ))}
              </div>
              {result.totalPages > 1 && (
                <div className="pagination">
                  {page > 1 ? (
                    <Link className="btn btn-ghost btn-sm" href={buildHref({ q, role, page: page - 1 })}>
                      ← PREVIOUS
                    </Link>
                  ) : (
                    <span className="btn btn-sm" style={{ opacity: 0.4 }}>← PREVIOUS</span>
                  )}
                  <span className="pagination-info">
                    PAGE {result.page} OF {result.totalPages}
                  </span>
                  {page < result.totalPages ? (
                    <Link className="btn btn-ghost btn-sm" href={buildHref({ q, role, page: page + 1 })}>
                      NEXT →
                    </Link>
                  ) : (
                    <span className="btn btn-sm" style={{ opacity: 0.4 }}>NEXT →</span>
                  )}
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title={q
                ? `No citizen found for “${q}”. Try a different name, @username or citizen number.`
                : 'No citizens in the registry yet — take citizenship to be the first.'}
            />
          )}
        </>
      )}
    </section>
  );
}
