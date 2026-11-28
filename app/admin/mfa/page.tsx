'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

export default function AdminMfaPage() {
  const router = useRouter();
  const [factorId, setFactorId] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [qr, setQr] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'loading'|'enroll'|'challenge'>('loading');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace('/admin/login'); return; }
      const { data: membership, error: membershipError } = await supabase
        .from('admin_users').select('is_active').eq('user_id', user.id).maybeSingle();
      if (!alive) return;
      if (membershipError || !membership?.is_active) { router.replace('/admin/login'); return; }

      const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
      if (!alive) return;
      if (factorsError) { setMessage('Unable to check MFA status. Refresh and try again.'); return; }
      const verified = factors?.totp?.find(f => f.status === 'verified');
      if (verified) {
        const { data: challenge, error } = await supabase.auth.mfa.challenge({ factorId: verified.id });
        if (!alive) return;
        if (error || !challenge) { setMessage('Could not start the authenticator challenge. Try again.'); return; }
        setFactorId(verified.id); setChallengeId(challenge.id); setMode('challenge');
        return;
      }

      const pending = factors?.all?.find(f => f.factor_type === 'totp' && f.status === 'unverified');
      if (pending) await supabase.auth.mfa.unenroll({ factorId: pending.id });
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'StudAssist Admin' });
      if (!alive) return;
      if (error || !data) { setMessage('Could not start MFA enrollment. Refresh and try again.'); return; }
      setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret); setMode('enroll');
    })();
    return () => { alive = false; };
  }, [router]);

  async function verify(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('');
    const supabase = createClient();
    let activeChallenge = challengeId;
    if (mode === 'enroll') {
      const { data: challenge, error } = await supabase.auth.mfa.challenge({ factorId });
      if (error || !challenge) { setMessage('Could not start verification. Try again.'); setBusy(false); return; }
      activeChallenge = challenge.id;
    }
    const { error } = await supabase.auth.mfa.verify({
      factorId, challengeId: activeChallenge, code: code.replace(/\\s/g, '')
    });
    if (error) { setMessage('That code was not accepted. Check your authenticator app and try again.'); setBusy(false); return; }
    router.replace('/admin'); router.refresh();
  }

  return <main className="adminAuth"><section className="adminAuthCard">
    <a href="/" className="adminBrand">StudAssist <span>ADMIN</span></a>
    <p className="adminEyebrow">REQUIRED SECURITY STEP</p>
    <h1>{mode === 'challenge' ? 'Verify it’s you' : 'Set up two-factor authentication'}</h1>
    <p className="adminMuted">{mode === 'challenge'
      ? 'Enter the current 6-digit code from your enrolled authenticator app.'
      : 'Scan this QR code with an authenticator app, then enter the 6-digit code. Admin access stays locked until this factor is verified.'}</p>
    {mode === 'loading' && <p className="adminMuted">Preparing secure verification…</p>}
    {mode === 'enroll' && qr && <div className="adminQr"><img src={qr} alt="Authenticator enrollment QR code" /></div>}
    {mode === 'enroll' && secret && <details className="adminSecret"><summary>Can’t scan? Show setup key</summary><code>{secret}</code></details>}
    {mode !== 'loading' && <form onSubmit={verify}>
      <label>6-digit authenticator code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} /></label>
      {message && <p className="adminError" role="alert">{message}</p>}
      <button className="adminPrimary" disabled={busy || !factorId || (mode === 'challenge' && !challengeId)}>{busy ? 'Verifying…' : mode === 'challenge' ? 'Verify and sign in' : 'Verify and continue'}</button>
    </form>}
    {mode === 'loading' && message && <p className="adminError" role="alert">{message}</p>}
    <p className="adminFoot">Keep your authenticator app available for future admin sign-ins.</p>
  </section></main>;
}
