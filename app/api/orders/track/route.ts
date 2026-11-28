import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { orderId } = await request.json();
    if (typeof orderId !== 'string' || !/^SA-[A-Z0-9]{10}$/.test(orderId.trim().toUpperCase())) {
      return NextResponse.json({ error: 'Enter a valid order reference.' }, { status: 400 });
    }
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user?.phone || !user.phone_confirmed_at) {
      return NextResponse.json({ error: 'Verify the phone number used for this order first.' }, { status: 401 });
    }
    const { data, error } = await supabase.rpc('track_student_order_by_verified_phone', {
      p_public_id: orderId.trim().toUpperCase(),
    });
    if (error) return NextResponse.json({ error: 'Unable to retrieve this order. Verify you used the same phone number.' }, { status: 404 });
    const order = Array.isArray(data) ? data[0] : data;
    if (!order) return NextResponse.json({ error: 'No order found for this reference and verified phone number.' }, { status: 404 });
    return NextResponse.json({ order });
  } catch {
    return NextResponse.json({ error: 'Invalid tracking request.' }, { status: 400 });
  }
}
