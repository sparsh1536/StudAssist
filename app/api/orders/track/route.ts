import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { orderId, accessToken } = await request.json();
    if (typeof orderId !== 'string' || typeof accessToken !== 'string' || accessToken.length !== 64) {
      return NextResponse.json({ error: 'Enter a valid order reference and private tracking key.' }, { status: 400 });
    }
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('track_student_order', {
      p_public_id: orderId.trim().toUpperCase(),
      p_access_token: accessToken,
    });
    if (error) return NextResponse.json({ error: 'Unable to retrieve order status.' }, { status: 400 });
    const order = Array.isArray(data) ? data[0] : data;
    if (!order) return NextResponse.json({ error: 'Order not found, or the private tracking key is incorrect.' }, { status: 404 });
    return NextResponse.json({ order });
  } catch {
    return NextResponse.json({ error: 'Invalid tracking request.' }, { status: 400 });
  }
}
