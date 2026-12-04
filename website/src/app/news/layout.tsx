import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kurnool City Updates & Local Alerts | Kurnool One',
  description:
    'Stay updated with Kurnool City announcements, municipal alerts, local events, and community notices in English and Telugu.',
  alternates: {
    canonical: 'https://kurnoolone.com/news',
  },
  openGraph: {
    title: 'Kurnool City Updates & Local Alerts | Kurnool One',
    description:
      'Latest city updates, civic notices, and local events across Kurnool.',
    url: 'https://kurnoolone.com/news',
    siteName: 'Kurnool One',
    type: 'website',
  },
};

export default function NewsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
