import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { chargePaymentMethod } from '@/lib/stripe'

function verifyCronSecret(req: Request) {
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${process.env.CRON_SECRET}`
}

export async function GET(req: Request) {
  if (!verifyCronSecret(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const { data: pendingAppts } = await supabase
    .from('appointments')
    .select('*, clients(*), practitioners(*)')
    .in('status', ['completed', 'no_show', 'late_canceled'])
    .eq('charge_status', 'pending')
    .lte('start_time', yesterday.toISOString())

  let charged = 0
  for (const appt of pendingAppts || []) {
    const client = appt.clients as any
    const practitioner = appt.practitioners as any
    if (!client.stripe_customer_id || !client.stripe_payment_method_id) continue

    const feeType = appt.status === 'no_show' ? 'no_show' : appt.status === 'late_canceled' ? 'late_cancel' : 'session'
    let amount = appt.session_fee_cents
    if (feeType === 'no_show') amount = practitioner.no_show_fee_amount
    if (feeType === 'late_cancel') amount = practitioner.late_cancel_fee_amount

    try {
      const pi = await chargePaymentMethod(client.stripe_customer_id, client.stripe_payment_method_id, amount, `${feeType} - ${appt.title}`)
      await supabase.from('payments').insert({
        appointment_id: appt.id, client_id: client.id, practitioner_id: practitioner.id,
        amount_cents: amount, type: feeType, stripe_payment_intent_id: pi.id, status: 'pending',
      })
      await supabase.from('appointments').update({ charge_status: 'charged', payment_intent_id: pi.id }).eq('id', appt.id)
      charged++
    } catch {
      await supabase.from('appointments').update({ charge_status: 'failed' }).eq('id', appt.id)
    }
  }

  return NextResponse.json({ charged })
}
