import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kurnool One Partner Program — Earn ₹100 per Referral | Kurnool One',
  description:
    'Join the Kurnool One Partner Program, share your KNL referral code with local businesses and professionals, and earn verified UPI commissions.',
  alternates: {
    canonical: 'https://kurnoolone.com/partner',
  },
  openGraph: {
    title: 'Kurnool One Partner Program | Kurnool One',
    description:
      'Refer Kurnool businesses & skilled professionals and track verified commission payouts directly in your dashboard.',
    url: 'https://kurnoolone.com/partner',
    siteName: 'Kurnool One',
    type: 'website',
  },
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
