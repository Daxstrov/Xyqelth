/* ==========================================================================
   REPUBLIC OF XYQELTH — app/api/setup/founder/route.ts
   The one-time constitutional Founder setup.

   HOW TO RUN (once, after Supabase is connected — see README):
     1. Register your account through /join and note your citizen number.
     2. Set FOUNDER_SETUP_TOKEN in .env.local (a long random secret).
     3. Restart the server and call:

        curl -X POST http://localhost:3000/api/setup/founder \
          -H "content-type: application/json" \
          -H "x-setup-token: <FOUNDER_SETUP_TOKEN>" \
          -d '{"citizenNumber": 1}'

   The endpoint requires the secret header and is refused entirely when no
   token is configured. The database function only executes through the
   service role and refuses if a Founder already exists — the Founder is
   permanent and cannot be replaced by anyone, ever.
   ========================================================================== */

import { NextResponse, type NextRequest } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { FOUNDER_SETUP_TOKEN, hasServiceRoleKey } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!FOUNDER_SETUP_TOKEN || !hasServiceRoleKey()) {
    return NextResponse.json(
      { error: 'Founder setup is disabled. Configure FOUNDER_SETUP_TOKEN and SUPABASE_SERVICE_ROLE_KEY first.' },
      { status: 503 }
    );
  }

  const token = request.headers.get('x-setup-token');
  if (!token || token !== FOUNDER_SETUP_TOKEN) {
    return NextResponse.json({ error: 'Invalid setup token.' }, { status: 401 });
  }

  let citizenNumber: number;
  try {
    const body = (await request.json()) as { citizenNumber?: number };
    citizenNumber = Number(body.citizenNumber);
  } catch {
    return NextResponse.json({ error: 'Body must be JSON: { "citizenNumber": N }' }, { status: 400 });
  }
  if (!Number.isInteger(citizenNumber) || citizenNumber < 1) {
    return NextResponse.json({ error: 'Provide the citizen number of the Founder-to-be (e.g. 1).' }, { status: 400 });
  }

  try {
    const service = createServiceClient();

    // Resolve the citizen by their permanent number.
    const { data: citizen, error: findError } = await service
      .from('citizens')
      .select('id, username, role')
      .eq('citizen_number', citizenNumber)
      .maybeSingle();

    if (findError || !citizen) {
      return NextResponse.json(
        { error: 'No citizen with that number exists yet. Register through /join first.' },
        { status: 404 }
      );
    }

    const { data: result, error } = await service.rpc('setup_founder', { p_citizen_id: citizen.id });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      result: Array.isArray(result) ? result[0] : result,
      founder: citizen.username,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Setup failed.' },
      { status: 500 }
    );
  }
}
