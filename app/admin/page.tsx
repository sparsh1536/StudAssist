import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');

  const { data: membership, error: membershipError } = await supabase
    .from('admin_users').select('role,is_active').eq('user_id', user.id).maybeSingle();
  if (membershipError || !membership || !membership.is_active) redirect('/admin/login?error=unauthorized');

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== 'aal2') redirect('/admin/mfa');

  return <main className="adminShell">
    <header className="adminTop"><a href="/" className="adminBrand">StudAssist <span>ADMIN</span></a><form action="/admin/logout" method="post"><button className="adminSignOut">Sign out</button></form></header>
    <section className="adminContent">
      <p className="adminEyebrow">SECURE WORKSPACE · {membership.role.toUpperCase()}</p>
      <h1>Admin dashboard</h1>
      <p className="adminMuted">You're signed in with verified two-factor authentication.</p>
      <div className="adminNotice"><strong>Access control is active.</strong><br/>Only authorized, active admin accounts with an AAL2 session can enter this workspace.</div>
      <div className="adminGrid">
        <article><span>ORDERS</span><h2>Not connected</h2><p>Order management will appear here after its server actions and policies are implemented.</p></article>
        <article><span>PAYMENTS</span><h2>Not connected</h2><p>Payment status will only be changed by verified gateway webhooks.</p></article>
        <article><span>DELIVERABLES</span><h2>Not connected</h2><p>Private file delivery will be enabled after signed-download authorization is built.</p></article>
      </div>
    </section>
  </main>;
}
