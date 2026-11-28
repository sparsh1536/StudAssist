'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

export default function AdminMfaPage() {
  const router = useRouter();
  const [factorId, setFactorId] = useState('');
  const [qr, setQr] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace('/admin/login'); return; }
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verified = factors?.totp?.find(f => f.status === 'verified');
      if (verified) { router.replace('/admin'); return; }
      const pending = factors?.totp?.find(f => f.status === 'unverified');
      if (pending) await supabase.auth.mfa.unenroll({ factorId: pending.id });
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'StudAssist Admin' });
      if (!alive) return;
      if (error || !data) { setMessage('Could not start MFA enrollment. Refresh and try again.'); return; }
      setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret);
    })();
    return () => { alive = false; };
  }, [router]);

  async function verify(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('');
    const supabase = createClient();
    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
    if (challengeError || !challenge) { setMessage('Could not start verification. Try again.'); setBusy(false); return; }
    const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code: code.replace(/\s/g, '') });
    if (error) { setMessage('That code was not accepted. Check your authenticator app and try again.'); setBusy(false); return; }
    router.replace('/admin'); router.refresh();
  }

  return <main className="adminAuth"><section className="adminAuthCard">
    <a href="/" className="adminBrand">StudAssist <span>ADMIN</span></a>
    <p className="adminEyebrow">REQUIRED SECURITY STEP</p>
    <h1>Set up two-factor authentication</h1>
    <p className="adminMuted">Scan this QR code with an authenticator app, then enter the 6-digit code. Admin access stays locked until this factor is verified.</p>
    {qr ? <div className="adminQr"><img src={qr} alt="Authenticator enrollment QR code" /></div> : <p className="adminMuted">Preparing secure enrollment…</p>}
    {secret && <details className="adminSecret"><summary>Can't scan? Show setup key</summary><code>{secret}</code></details>}
    <form onSubmit={verify}>
      <label>6-digit authenticator code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} /></label>
      {message && <p className="adminError" role="alert">{message}</p>}
      <button className="adminPrimary" disabled={busy || !factorId}>{busy ? 'Verifying…' : 'Verify and continue'}</button>
    </form>
    <p className="adminFoot">Keep your authenticator app available for future admin sign-ins.</p>
  </section></main>;
}
