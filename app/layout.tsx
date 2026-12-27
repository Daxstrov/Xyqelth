/* ==========================================================================
   REPUBLIC OF XYQELTH — app/layout.tsx
   The national shell: preserved glass header, five-item dock, footer,
   welcome gate and toast system. One header, one dock — never duplicated.
   ========================================================================== */

import type { Metadata, Viewport } from 'next';
import './globals.css';
import NationalHeader from '@/components/layout/NationalHeader';
import NationalBottomNavigation from '@/components/layout/NationalBottomNavigation';
import NationalFooter from '@/components/layout/NationalFooter';
import WelcomeGate from '@/components/layout/WelcomeGate';
import { ToastProvider } from '@/components/shared/ToastNotification';

export const metadata: Metadata = {
  title: {
    default: 'Republic of Xyqelth — One Republic. One Identity.',
    template: '%s — Republic of Xyqelth',
  },
  description: 'A digital nation built by its citizens. One Republic. One Identity.',
  icons: { icon: '/crest.png' },
};

export const viewport: Viewport = {
  themeColor: '#050505',
  width: 'device-width',
  initialScale: 1,
};

/* The welcome gate's anti-flash hiding is pure CSS now (globals.css —
   html:has(.welcome)). No script mutates <html> className before
   hydration: a pre-hydration class toggle left the SSR tree and the DOM
   out of sync, React's event delegation silently deferred, and taps on
   cards replayed onto freshly-mounted elements. Keep <html> pristine. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head />
      <body>
        <ToastProvider>
          <NationalHeader />
          <div className="app app-root">
            <main className="container">{children}</main>
          </div>
          <NationalBottomNavigation />
          <WelcomeGate />
        </ToastProvider>
      </body>
    </html>
  );
}
