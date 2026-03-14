export type SubscriptionStatus = 'active' | 'trialing' | 'canceled' | 'past_due'
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'completed' | 'no_show' | 'late_canceled' | 'canceled'
export type ChargeStatus = 'pending' | 'charged' | 'waived' | 'failed'
export type PaymentType = 'session' | 'no_show' | 'late_cancel'
export type PaymentStatus = 'succeeded' | 'failed' | 'pending' | 'refunded'

export interface Practitioner {
  id: string
  user_id: string
  name: string
  email: string
  phone: string | null
  stripe_account_id: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  subscription_status: SubscriptionStatus
  cancellation_window_hours: number
  late_cancel_fee_amount: number
  no_show_fee_amount: number
  timezone: string
  onboarding_complete: boolean
  google_refresh_token: string | null
  created_at: string
}

export interface Client {
  id: string
  practitioner_id: string
  name: string
  email: string
  phone: string | null
  stripe_customer_id: string | null
  stripe_payment_method_id: string | null
  notes: string | null
  created_at: string
}

export interface Appointment {
  id: string
  practitioner_id: string
  client_id: string
  google_calendar_event_id: string | null
  title: string
  start_time: string
  end_time: string
  status: AppointmentStatus
  session_fee_cents: number
  reminder_24h_sent: boolean
  reminder_1h_sent: boolean
  payment_intent_id: string | null
  charge_status: ChargeStatus
  created_at: string
  clients?: Client
}

export interface Payment {
  id: string
  appointment_id: string
  client_id: string
  practitioner_id: string
  amount_cents: number
  type: PaymentType
  stripe_payment_intent_id: string | null
  status: PaymentStatus
  created_at: string
}
