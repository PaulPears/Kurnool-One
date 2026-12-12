import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Add Your Business in Kurnool | Kurnool One',
  description:
    'Register your shop, restaurant, clinic, or local service on Kurnool One. Get direct customer phone calls, WhatsApp inquiries, and 7-day working hours.',
  alternates: { canonical: 'https://kurnoolone.com/register-business' },
};

export default function RegisterBusinessLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
