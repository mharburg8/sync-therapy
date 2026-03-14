import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: practitioner } = await supabase
    .from('practitioners').select('*').eq('user_id', user.id).single()
  if (!practitioner) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  let customerId = practitioner.stripe_customer_id
  if (!customerId) {
    const customer = await stripe().customers.create({ email: practitioner.email, name: practitioner.name })
    customerId = customer.id
    await supabase.from('practitioners').update({ stripe_customer_id: customerId }).eq('id', practitioner.id)
  }

  const session = await stripe().checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: process.env.STRIPE_PRACTITIONER_PRICE_ID!, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing?success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing`,
    subscription_data: { trial_period_days: 14 },
  })

  return NextResponse.json({ url: session.url })
}
