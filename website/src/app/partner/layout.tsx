import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Partner Account | Kurnool One',
  description:
    'Manage your Kurnool One partner account and referral code. Partner payouts are settled separately by Virtual Net Hub from its own revenue.',
  robots: {
    index: false,
    follow: false,
  },
  alternates: {
    canonical: 'https://kurnoolone.com/partner',
  },
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
