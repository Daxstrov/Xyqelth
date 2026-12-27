/* ==========================================================================
   REPUBLIC OF XYQELTH — app/api/avatar/route.ts
   LOCAL DiceBear avatar generation — the Republic's five avatar styles,
   served from this app's own origin. No external API call from any
   browser, so avatars load on every device and inside the ID-card PNG
   export. Deterministic per seed+style: the same URL always draws the
   same face.
   Style map: bears → toonHead, voxel → pixelArt (the installed DiceBear
   npm collection has no native bears/voxel generators; these are their
   closest local cousins). A URL without a style param keeps the legacy
   avataaars-neutral look, so older stored avatars never change.
   ========================================================================== */

import { NextResponse, type NextRequest } from 'next/server';
import { createAvatar } from '@dicebear/core';
import { avataaarsNeutral, toonHead, lorelei, notionists, micah, pixelArt } from '@dicebear/collection';

export const dynamic = 'force-dynamic';

/* Whitelist — an unknown style falls back to the legacy look. Every entry
   calls createAvatar with its OWN concrete preset: DiceBear styles have
   per-style option types, so any shared preset union does not typecheck.
   All five share the common core options (seed, dark background, square). */
const STYLES: Record<string, (seed: string) => string> = {
  bears: (seed) =>
    createAvatar(toonHead, { seed, backgroundColor: ['1a1a1d'], backgroundType: ['solid'], radius: 0 }).toString(),
  lorelei: (seed) =>
    createAvatar(lorelei, { seed, backgroundColor: ['1a1a1d'], backgroundType: ['solid'], radius: 0 }).toString(),
  notionists: (seed) =>
    createAvatar(notionists, { seed, backgroundColor: ['1a1a1d'], backgroundType: ['solid'], radius: 0 }).toString(),
  micah: (seed) =>
    createAvatar(micah, { seed, backgroundColor: ['1a1a1d'], backgroundType: ['solid'], radius: 0 }).toString(),
  voxel: (seed) =>
    createAvatar(pixelArt, { seed, backgroundColor: ['1a1a1d'], backgroundType: ['solid'], radius: 0 }).toString(),
};

export async function GET(request: NextRequest) {
  const seed = (request.nextUrl.searchParams.get('seed') ?? 'xyqelth').slice(0, 64);
  const styleParam = request.nextUrl.searchParams.get('style') ?? '';
  const render =
    STYLES[styleParam] ??
    ((s: string) =>
      createAvatar(avataaarsNeutral, { seed: s, backgroundColor: ['1a1a1d'], backgroundType: ['solid'], radius: 0 }).toString());
  const svg = render(seed);

  /* Deterministic per seed+style — safe to cache hard on every device. */
  return new NextResponse(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
