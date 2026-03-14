import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { stripe, createOrGetStripeCustomer } from '@/lib/stripe'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { client_id } = await req.json()

  const { data: practitioner } = await supabase
    .from('practitioners').select('id').eq('user_id', user.id).single()
  if (!practitioner) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data: client } = await supabase
    .from('clients').select('*').eq('id', client_id).eq('practitioner_id', practitioner.id).single()
  if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })

  let customerId = client.stripe_customer_id
  if (!customerId) {
    const customer = await createOrGetStripeCustomer(client.email, client.name)
    customerId = customer.id
    await supabase.from('clients').update({ stripe_customer_id: customerId }).eq('id', client_id)
  }

  const setupIntent = await stripe().setupIntents.create({
    customer: customerId,
    payment_method_types: ['card'],
  })

  return NextResponse.json({ client_secret: setupIntent.client_secret, customer_id: customerId })
}
