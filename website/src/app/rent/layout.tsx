import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'To-Let & Rent Houses in Kurnool | Kurnool One',
  description:
    'Free To-Let board for 1BHK, 2BHK, 3BHK houses, portions, flats, PGs, and commercial shops in Kurnool. Direct owner contact — Kurnool One does not collect rent or deposits.',
  alternates: {
    canonical: 'https://kurnoolone.com/rent',
  },
  openGraph: {
    title: 'Houses & Rooms for Rent in Kurnool | Kurnool One',
    description:
      'Direct owner-listed houses, flats, hostels, and shops for rent across Kurnool City.',
    url: 'https://kurnoolone.com/rent',
    siteName: 'Kurnool One',
    type: 'website',
  },
};

export default function RentLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
