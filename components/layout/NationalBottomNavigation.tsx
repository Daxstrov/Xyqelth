/* ==========================================================================
   REPUBLIC OF XYQELTH — components/layout/NationalBottomNavigation.tsx
   The preserved five-item floating glass dock. Exactly five items:
   Home · Map · Government · Elections · Profile. Never duplicated.
   The National Charter lives on the welcome screen, the join page and the
   profile page — not in the dock.
   ========================================================================== */

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  {
    href: '/',
    label: 'Home',
    icon: (
      <svg className="dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h5v-6h4v6h5V9.5" />
      </svg>
    ),
  },
  {
    href: '/map',
    label: 'Map',
    icon: (
      <svg className="dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
        <path d="M9 4v14" />
        <path d="M15 6v14" />
      </svg>
    ),
  },
  {
    href: '/government',
    label: 'Government',
    icon: (
      <svg className="dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 21h18M4 18h16M6 18v-7M10 18v-7M14 18v-7M18 18v-7M3 11h18L12 3 3 11Z" />
      </svg>
    ),
  },
  {
    href: '/elections',
    label: 'Elections',
    icon: (
      <svg className="dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" />
      </svg>
    ),
  },
  {
    href: '/profile',
    label: 'Profile',
    icon: (
      <svg className="dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
      </svg>
    ),
  },
] as const;

export default function NationalBottomNavigation() {
  const pathname = usePathname();

  return (
    <nav className="dock" aria-label="Primary navigation">
      {ITEMS.map((item) => {
        const active = pathname === item.href || (item.href === '/map' && pathname.startsWith('/map'));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={'dock-item' + (active ? ' is-active' : '')}
            aria-current={active ? 'page' : undefined}
          >
            {item.icon}
            <span className="dock-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
