'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setError('Sign-in failed. Check your credentials and try again.'); setBusy(false); return; }
    router.replace('/admin');
    router.refresh();
  }

  return <main className="adminAuth">
    <form className="adminAuthCard" onSubmit={submit}>
      <a href="/" className="adminBrand">StudAssist <span>ADMIN</span></a>
      <p className="adminEyebrow">RESTRICTED ACCESS</p>
      <h1>Admin sign in</h1>
      <p className="adminMuted">Use your authorized StudAssist account.</p>
      <label>Email address<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      {error && <p className="adminError" role="alert">{error}</p>}
      <button className="adminPrimary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'}</button>
      <p className="adminFoot">Access is restricted to accounts explicitly authorized by StudAssist.</p>
    </form>
  </main>;
}
