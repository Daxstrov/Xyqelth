/* ==========================================================================
   REPUBLIC OF XYQELTH — app/api/citizens-search/route.ts
   Search-first citizen lookup for the Government page. Public profile
   fields only; the full registry is never returned (hard limit).
   ========================================================================== */

import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { searchCitizens } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ citizens: [], configured: false });
  }
  const q = request.nextUrl.searchParams.get('q') ?? '';
  if (!q.trim()) return NextResponse.json({ citizens: [] });
  try {
    const citizens = await searchCitizens(q, 8);
    return NextResponse.json({ citizens });
  } catch {
    return NextResponse.json({ citizens: [] }, { status: 500 });
  }
}
