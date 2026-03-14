import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event
  try {
    event = stripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err: any) {
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const pi = event.data.object as any
      await supabase.from('payments').update({ status: 'succeeded' }).eq('stripe_payment_intent_id', pi.id)
      break
    }
    case 'payment_intent.payment_failed': {
      const pi = event.data.object as any
      await supabase.from('payments').update({ status: 'failed' }).eq('stripe_payment_intent_id', pi.id)
      break
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object as any
      const status = ['active', 'trialing'].includes(sub.status) ? sub.status : 'canceled'
      await supabase.from('practitioners')
        .update({ subscription_status: status, stripe_subscription_id: sub.id })
        .eq('stripe_subscription_id', sub.id)
      break
    }
  }

  return NextResponse.json({ received: true })
}
