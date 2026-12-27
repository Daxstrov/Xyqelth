/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/format.ts
   Formatting helpers preserved from the original application (dates,
   countdowns) plus DiceBear avatar generation for new citizens.
   ========================================================================== */

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeLeft(endsAt: string, now: number = Date.now()): string | null {
  const diff = new Date(endsAt).getTime() - now;
  if (diff <= 0) return null;
  const s = Math.floor(diff / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return d + 'D ' + String(h).padStart(2, '0') + 'H ' + String(m).padStart(2, '0') + 'M ' + String(sec).padStart(2, '0') + 'S';
}

export function startsIn(startsAt: string, now: number = Date.now()): string | null {
  const diff = new Date(startsAt).getTime() - now;
  if (diff <= 0) return null;
  const s = Math.floor(diff / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return d + 'D ' + String(h).padStart(2, '0') + 'H ' + String(m).padStart(2, '0') + 'M ' + String(sec).padStart(2, '0') + 'S';
}

export function countdownText(startsAt: string, endsAt: string, now: number = Date.now()): string {
  const upcoming = startsIn(startsAt, now);
  if (upcoming) return 'STARTS IN ' + upcoming;
  const left = timeLeft(endsAt, now);
  return left ? 'ENDS IN ' + left : 'VOTING CLOSED';
}

/* The five national avatar styles. The style name travels in the URL and
   /api/avatar renders it LOCALLY (same-origin SVG, no external call).
   bears and voxel have no generator in the installed DiceBear npm
   collection, so the route renders them as their closest local cousins
   (toonHead / pixelArt) — the names stay as the Republic defined them. */
export const AVATAR_STYLES = ['bears', 'lorelei', 'notionists', 'micah', 'voxel'] as const;

export type AvatarStyle = (typeof AVATAR_STYLES)[number];

function hashSeed(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

/* DiceBear avatar — deterministic per username so every citizen has a
   stable identity image: same username, same style, same face, everywhere
   (cards, search, profile, ID card and its PNG export). The style is
   chosen by hashing the username, so the Republic's five styles spread
   evenly across citizens. */
export function diceBearAvatar(seed: string): string {
  const style = AVATAR_STYLES[hashSeed(seed) % AVATAR_STYLES.length];
  return '/api/avatar?seed=' + encodeURIComponent(seed) + '&style=' + style;
}

/* The → button: deals a fresh RANDOM face — random style + random seed —
   independent of the username. Saving stores exactly this URL. */
export function newRandomAvatar(username: string): string {
  const style = AVATAR_STYLES[Math.floor(Math.random() * AVATAR_STYLES.length)];
  const suffix = Math.random().toString(36).slice(2, 7);
  return '/api/avatar?seed=' + encodeURIComponent(username + '-' + suffix) + '&style=' + style;
}

/* Public seat label for a constitutional role — the internal role name
   never reaches the public UI ("Founder" reads as its constitutional
   title, per the Republic's public language). */
export function roleLabel(role: string): string {
  if (role === 'Founder') return 'National Convener of the Republic';
  if (role === 'Administrator') return 'Administrator of the Republic';
  return 'Citizen of the Republic';
}

/* Stored avatar URLs are only ever system-generated local ones. An older
   value (a pasted or legacy external address) is discarded in favour of
   the local avatar — external images must never be able to break the
   card, the ID card or the ID-card PNG export. */
export function normalizeAvatarUrl(url: string | null | undefined, username: string): string {
  if (url && url.startsWith('/')) return url;
  return diceBearAvatar(username);
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}
