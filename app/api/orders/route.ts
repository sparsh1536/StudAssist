import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (typeof body.phone !== 'string' || !/^[6-9][0-9]{9}$/.test(body.phone)) {
      return NextResponse.json({ error: 'Enter a valid 10-digit Indian mobile number.' }, { status: 400 });
    }
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || !user.phone || user.phone !== '+91' + body.phone || !user.phone_confirmed_at) {
      return NextResponse.json({ error: 'Verify this phone number with the SMS code before creating an order.' }, { status: 401 });
    }
    const { data, error } = await supabase.rpc('create_student_order', {
      p_student_name: body.name,
      p_student_phone: body.phone,
      p_student_identifier: body.studentId || '',
      p_service_code: body.service,
      p_subject: body.subject,
      p_topic: body.topic,
      p_deadline: body.deadline,
      p_instructions: body.instructions || '',
    });
    if (error) {
      const message = error.message || 'Unable to create order.';
      const status = message.includes('slots') ? 409 : message.includes('Too many') ? 429 : 400;
      return NextResponse.json({ error: message }, { status });
    }
    const order = Array.isArray(data) ? data[0] : data;
    if (!order?.public_id || !order?.access_token) return NextResponse.json({ error: 'Order could not be confirmed.' }, { status: 500 });
    return NextResponse.json({ order }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request. Please check your details.' }, { status: 400 });
  }
}
