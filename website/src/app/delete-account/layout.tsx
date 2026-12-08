import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Delete Account & Associated Data | Kurnool One',
  description:
    'Request permanent deletion of your Kurnool One account and personal data (Operated by Virtual Net Hub, Proprietor: M Paul Pears) under India DPDP Act 2023 and Google Play policies.',
  alternates: {
    canonical: 'https://kurnoolone.com/delete-account',
  },
};

export default function DeleteAccountLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
