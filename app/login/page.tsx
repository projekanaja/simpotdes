import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { LoginForm } from './_components/LoginForm';

export default async function LoginPage() {
  const session = await getSession();

  if (session) {
    redirect('/admin');
  }

  return <LoginForm />;
}
