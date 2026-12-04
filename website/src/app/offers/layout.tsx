import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kurnool Offers & Local Deals | Kurnool One',
  description:
    'Discover active discounts, festive offers, and local deals from verified businesses and skilled professionals across Kurnool City.',
  alternates: {
    canonical: 'https://kurnoolone.com/offers',
  },
  openGraph: {
    title: 'Kurnool Offers & Local Deals | Kurnool One',
    description:
      'Active discounts and local offers from verified shops, restaurants, clinics, and services in Kurnool.',
    url: 'https://kurnoolone.com/offers',
    siteName: 'Kurnool One',
    type: 'website',
  },
};

export default function OffersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
