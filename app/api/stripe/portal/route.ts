import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: practitioner } = await supabase
    .from('practitioners').select('stripe_customer_id').eq('user_id', user.id).single()
  if (!practitioner?.stripe_customer_id) return NextResponse.json({ error: 'No billing account' }, { status: 400 })

  const session = await stripe().billingPortal.sessions.create({
    customer: practitioner.stripe_customer_id,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing`,
  })

  return NextResponse.json({ url: session.url })
}
