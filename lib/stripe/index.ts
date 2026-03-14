import Stripe from 'stripe'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2024-11-20.acacia' as any,
  })
}

// Lazy singleton
let _stripe: Stripe | null = null
export function stripe() {
  if (!_stripe) _stripe = getStripe()
  return _stripe
}

export async function createOrGetStripeCustomer(email: string, name: string) {
  const s = stripe()
  const existing = await s.customers.list({ email, limit: 1 })
  if (existing.data.length > 0) return existing.data[0]
  return s.customers.create({ email, name })
}

export async function chargePaymentMethod(
  customerId: string,
  paymentMethodId: string,
  amountCents: number,
  description: string
) {
  return stripe().paymentIntents.create({
    amount: amountCents,
    currency: 'usd',
    customer: customerId,
    payment_method: paymentMethodId,
    description,
    confirm: true,
    off_session: true,
  })
}
