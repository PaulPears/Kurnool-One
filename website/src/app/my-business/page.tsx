import { redirect } from 'next/navigation';

export default function MyBusinessRedirectPage() {
  redirect('/business/dashboard');
}
