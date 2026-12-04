import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kurnool Business & Professionals Directory | Kurnool One',
  description:
    'Browse 36+ categories of verified businesses, shops, doctors, electricians, plumbers, and skilled professionals in Kurnool with direct Call & WhatsApp.',
  alternates: {
    canonical: 'https://kurnoolone.com/directory',
  },
  openGraph: {
    title: 'Kurnool Business & Professionals Directory | Kurnool One',
    description:
      'Find trusted local businesses and skilled professionals across every colony in Kurnool City.',
    url: 'https://kurnoolone.com/directory',
    siteName: 'Kurnool One',
    type: 'website',
  },
};

export default function DirectoryLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
