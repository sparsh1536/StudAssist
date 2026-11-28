import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { updateOrder, addDeliverable, createDownloadLink } from './actions';

const statuses=['awaiting_advance','in_progress','ready_for_delivery','completed','cancelled'];

export default async function AdminDashboard() {
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect('/admin/login');
  const [{data:member,error:memberError},{data:aal},{data:orders,error:ordersError},{data:payments},{data:files}] = await Promise.all([
    supabase.from('admin_users').select('role,is_active').eq('user_id',user.id).maybeSingle(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.from('orders').select('*').order('created_at',{ascending:false}).limit(100),
    supabase.from('payments').select('order_id,amount_paise,status'),
    supabase.from('deliverables').select('*').order('created_at',{ascending:false}).limit(100)
  ]);
  if(memberError||!member?.is_active) redirect('/admin/login?error=unauthorized');
  if(aal?.currentLevel!=='aal2') redirect('/admin/mfa');
  const active=(orders||[]).filter(o=>['awaiting_advance','in_progress','ready_for_delivery'].includes(o.status)).length;
  const paid=(payments||[]).filter(p=>p.status==='succeeded').reduce((sum,p)=>sum+p.amount_paise,0);
  const byOrder=new Map<string,number>();
  for(const p of payments||[]) if(p.status==='succeeded') byOrder.set(p.order_id,(byOrder.get(p.order_id)||0)+p.amount_paise);

  return <main className="adminShell">
    <header className="adminTop"><a href="/" className="adminBrand">StudAssist <span>ADMIN</span></a><div className="adminTopRight"><span>{user.email}</span><form action="/admin/logout" method="post"><button className="adminSignOut">Sign out</button></form></div></header>
    <section className="adminContent">
      <p className="adminEyebrow">SECURE WORKSPACE · {member.role.toUpperCase()}</p>
      <h1>Orders & operations</h1><p className="adminMuted">Every operation is checked against your active admin membership and MFA session.</p>
      <div className="adminStats"><article><span>ACTIVE ORDERS</span><strong>{active} / 5</strong></article><article><span>TOTAL ORDERS</span><strong>{orders?.length||0}</strong></article><article><span>VERIFIED PAYMENTS</span><strong>₹{(paid/100).toLocaleString('en-IN')}</strong></article></div>
      <div className="adminSectionHead"><h2>Order queue</h2><span>{orders?.length||0} latest records</span></div>
      {ordersError&&<div className="adminError">Could not load orders. Check database policies.</div>}
      {!orders?.length&&!ordersError&&<div className="adminEmpty">No orders yet. New student requests will appear here.</div>}
      <div className="adminOrders">{(orders||[]).map(order=><article className="adminOrder" key={order.id}>
        <div className="adminOrderHead"><div><strong>{order.public_id}</strong><span>{new Date(order.created_at).toLocaleString('en-IN')}</span></div><b className={'adminStatus '+order.status}>{order.status.replaceAll('_',' ')}</b></div>
        <div className="adminOrderGrid"><div><small>STUDENT</small><b>{order.student_name}</b><span>{order.student_phone}</span><span>{order.student_identifier||'No student ID'}</span></div><div><small>REQUEST</small><b>{order.service_code} · {order.subject}</b><span>{order.topic}</span><span>Due {order.deadline}</span></div><div><small>PAYMENT</small><b>₹{(order.total_amount_paise/100).toFixed(0)} total</b><span>₹{((byOrder.get(order.id)||0)/100).toFixed(0)} verified paid</span><span>₹{(Math.max(0,order.total_amount_paise-(byOrder.get(order.id)||0))/100).toFixed(0)} remaining</span></div></div>
        {order.instructions&&<p className="adminInstructions">{order.instructions}</p>}
        <form action={updateOrder} className="adminUpdateForm"><input type="hidden" name="id" value={order.id}/><select name="status" defaultValue={order.status}>{statuses.map(s=><option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select><input name="note" maxLength={500} defaultValue={order.last_status_note||''} placeholder="Optional status note for student"/><button className="adminSmallButton">Save update</button></form>
        <form action={addDeliverable} className="adminUpload"><input type="hidden" name="orderId" value={order.id}/><label>Attach deliverable <input type="file" name="file" required accept=".pdf,.ppt,.pptx,.doc,.docx"/></label><button className="adminSmallButton">Upload privately</button></form>
        {(files||[]).filter(f=>f.order_id===order.id).map(f=><form action={createDownloadLink} className="adminFile" key={f.id}><span>{f.file_name} · {(f.file_size_bytes/1024).toFixed(0)} KB</span><input type="hidden" name="path" value={f.storage_path}/><button className="adminSmallButton secondary">Download (60 sec link)</button></form>)}
      </article>)}</div>
      <p className="adminFoot">Payment verification is not enabled yet. Do not mark payments as paid manually. The payment ledger only counts gateway-verified transactions.</p>
    </section>
  </main>;
}
