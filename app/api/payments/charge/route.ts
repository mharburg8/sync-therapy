import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { chargePaymentMethod } from '@/lib/stripe'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { appointment_id } = await req.json()

  const { data: practitioner } = await supabase
    .from('practitioners').select('id, no_show_fee_amount, late_cancel_fee_amount').eq('user_id', user.id).single()
  if (!practitioner) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data: appt } = await supabase
    .from('appointments').select('*, clients(*)')
    .eq('id', appointment_id).eq('practitioner_id', practitioner.id).single()
  if (!appt) return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })

  const client = appt.clients as any
  if (!client.stripe_customer_id || !client.stripe_payment_method_id) {
    return NextResponse.json({ error: 'Client has no payment method on file' }, { status: 400 })
  }

  const feeType = appt.status === 'no_show' ? 'no_show' : appt.status === 'late_canceled' ? 'late_cancel' : 'session'
  let amount = appt.session_fee_cents
  if (feeType === 'no_show') amount = practitioner.no_show_fee_amount
  if (feeType === 'late_cancel') amount = practitioner.late_cancel_fee_amount

  try {
    const pi = await chargePaymentMethod(
      client.stripe_customer_id,
      client.stripe_payment_method_id,
      amount,
      `${feeType} - ${appt.title}`
    )

    await supabase.from('payments').insert({
      appointment_id: appt.id, client_id: client.id,
      practitioner_id: practitioner.id, amount_cents: amount,
      type: feeType, stripe_payment_intent_id: pi.id,
      status: pi.status === 'succeeded' ? 'succeeded' : 'pending',
    })

    await supabase.from('appointments')
      .update({ charge_status: 'charged', payment_intent_id: pi.id })
      .eq('id', appointment_id)

    return NextResponse.json({ success: true })
  } catch (err: any) {
    await supabase.from('payments').insert({
      appointment_id: appt.id, client_id: client.id,
      practitioner_id: practitioner.id, amount_cents: amount,
      type: feeType, status: 'failed',
    })
    await supabase.from('appointments').update({ charge_status: 'failed' }).eq('id', appointment_id)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
