'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');
  const [{ data: member }, { data: aal }] = await Promise.all([
    supabase.from('admin_users').select('role,is_active').eq('user_id', user.id).maybeSingle(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);
  if (!member?.is_active || aal?.currentLevel !== 'aal2') redirect('/admin/login');
  return { supabase, user, member };
}

export async function updateOrder(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const id = String(formData.get('id') || '');
  const status = String(formData.get('status') || '');
  const note = String(formData.get('note') || '').slice(0, 500);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !['awaiting_advance','in_progress','ready_for_delivery','completed','cancelled'].includes(status)) {
    throw new Error('Invalid order update.');
  }
  const { data: order, error: orderError } = await supabase.from('orders').select('total_amount_paise,advance_amount_paise').eq('id',id).maybeSingle();
  if (orderError || !order) throw new Error('Order not found.');
  const { data: verifiedPayments, error: paymentError } = await supabase.from('payments').select('amount_paise').eq('order_id',id).eq('status','succeeded');
  if (paymentError) throw new Error('Could not verify payment ledger.');
  const paid = (verifiedPayments || []).reduce((sum,p) => sum + p.amount_paise,0);
  if (['in_progress','ready_for_delivery'].includes(status) && paid < order.advance_amount_paise) throw new Error('The booking advance must be verified before work starts.');
  if (status === 'completed' && paid < order.total_amount_paise) throw new Error('The full payment must be verified before completing an order.');
  const { error } = await supabase.from('orders').update({ status, last_status_note: note || null, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error('Order update failed.');
  await supabase.from('audit_logs').insert({ actor_user_id: user.id, action: 'order_status_updated', entity_type: 'order', entity_id: id, metadata: { status } });
  revalidatePath('/admin');
}

export async function addDeliverable(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const orderId = String(formData.get('orderId') || '');
  const file = formData.get('file');
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !(file instanceof File) || file.size < 1 || file.size > 20 * 1024 * 1024) {
    throw new Error('Choose a valid file under 20 MB.');
  }
  const allowed = new Set(['application/pdf','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/msword']);
  if (!allowed.has(file.type)) throw new Error('Only PDF, PPT, and Word files are accepted.');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
  const path = orderId + '/' + crypto.randomUUID() + '-' + safeName;
  const { error: uploadError } = await supabase.storage.from('studassist-private').upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) throw new Error('Private file upload failed.');
  const { error } = await supabase.from('deliverables').insert({
    order_id: orderId, storage_bucket: 'studassist-private', storage_path: path,
    file_name: safeName, mime_type: file.type, file_size_bytes: file.size, uploaded_by: user.id
  });
  if (error) {
    await supabase.storage.from('studassist-private').remove([path]);
    throw new Error('Could not register the uploaded file.');
  }
  await supabase.from('audit_logs').insert({ actor_user_id: user.id, action: 'deliverable_uploaded', entity_type: 'order', entity_id: orderId, metadata: { file_name: safeName, file_size_bytes: file.size } });
  revalidatePath('/admin');
}

export async function createDownloadLink(formData: FormData) {
  const { supabase } = await requireAdmin();
  const path = String(formData.get('path') || '');
  if (!path || path.includes('..')) throw new Error('Invalid file reference.');
  const { data, error } = await supabase.storage.from('studassist-private').createSignedUrl(path, 60);
  if (error || !data?.signedUrl) throw new Error('Could not create a secure download link.');
  redirect(data.signedUrl);
}
