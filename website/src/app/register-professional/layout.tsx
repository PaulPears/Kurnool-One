import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Register as a Skilled Professional in Kurnool | Kurnool One',
  description:
    'List your services as a doctor, lawyer, technician, tutor, or freelancer on Kurnool One and connect directly with Kurnool clients.',
  alternates: { canonical: 'https://kurnoolone.com/register-professional' },
};

export default function RegisterProfessionalLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
