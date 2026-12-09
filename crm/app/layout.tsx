import type { Metadata } from 'next';
import { Instrument_Sans, Newsreader } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import AppShell from '@/components/layout/AppShell';

const landingSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-landing-sans',
  display: 'swap',
});

const landingSerif = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  variable: '--font-landing-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Recovra | A workspace for collection calls',
  description: 'Add accounts, place LiveKit calls, and save a promise, a payment plan, or a review flag. The assistant says it is automated.',
  icons: {
    icon: '/icon_logo.png',
    shortcut: '/icon_logo.png',
    apple: '/icon_logo.png',
  },
};

const THEME_SCRIPT = `
(function() {
  try {
    var stored = localStorage.getItem('recovra-theme');
    var dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'light') dark = false;
    if (stored === 'dark') dark = true;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${landingSans.variable} ${landingSerif.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-[#f8f9fa] text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100 transition-colors duration-200 antialiased">
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
        />
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
