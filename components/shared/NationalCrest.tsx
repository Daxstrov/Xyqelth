/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/NationalCrest.tsx
   The national emblem — the citizen-designed laurel-and-monogram mark
   (public/crest.png, compressed losslessly from the original upload).
   ========================================================================== */

import Image from 'next/image';

export default function NationalCrest({
  className = 'brand-emblem',
  alt = 'National emblem',
}: {
  className?: string;
  alt?: string;
}) {
  return <Image src="/crest.png" alt={alt} className={className} width={96} height={96} unoptimized />;
}
