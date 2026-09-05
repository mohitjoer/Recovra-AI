import type { Metadata } from 'next';
import './globals.css';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Apex Collect AI | Autonomous Voice Recovery Platform & SaaS CRM',
  description: 'Enterprise debt recovery platform powered by empathetic conversational voice agents, FDCPA compliance auditing, and debtor lifecycle management.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#09090b] text-zinc-100 antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
