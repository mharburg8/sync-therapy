-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Practitioners table
CREATE TABLE practitioners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  stripe_account_id TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  subscription_status TEXT NOT NULL DEFAULT 'trialing' CHECK (subscription_status IN ('active','trialing','canceled','past_due')),
  cancellation_window_hours INTEGER NOT NULL DEFAULT 24,
  late_cancel_fee_amount INTEGER NOT NULL DEFAULT 5000,
  no_show_fee_amount INTEGER NOT NULL DEFAULT 5000,
  timezone TEXT NOT NULL DEFAULT 'America/New_York',
  onboarding_complete BOOLEAN NOT NULL DEFAULT false,
  google_refresh_token TEXT,
  reminder_email_template TEXT,
  reminder_sms_template TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Clients table
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  practitioner_id UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  stripe_customer_id TEXT,
  stripe_payment_method_id TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Appointments table
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  practitioner_id UUID NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id),
  google_calendar_event_id TEXT,
  title TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','confirmed','completed','no_show','late_canceled','canceled')),
  session_fee_cents INTEGER NOT NULL DEFAULT 0,
  reminder_24h_sent BOOLEAN NOT NULL DEFAULT false,
  reminder_1h_sent BOOLEAN NOT NULL DEFAULT false,
  payment_intent_id TEXT,
  charge_status TEXT NOT NULL DEFAULT 'pending' CHECK (charge_status IN ('pending','charged','waived','failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payments table
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES appointments(id),
  client_id UUID NOT NULL REFERENCES clients(id),
  practitioner_id UUID NOT NULL REFERENCES practitioners(id),
  amount_cents INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('session','no_show','late_cancel')),
  stripe_payment_intent_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('succeeded','failed','pending','refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE practitioners ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "practitioners_own" ON practitioners USING (user_id = auth.uid());
CREATE POLICY "clients_own" ON clients USING (practitioner_id IN (SELECT id FROM practitioners WHERE user_id = auth.uid()));
CREATE POLICY "appointments_own" ON appointments USING (practitioner_id IN (SELECT id FROM practitioners WHERE user_id = auth.uid()));
CREATE POLICY "payments_own" ON payments USING (practitioner_id IN (SELECT id FROM practitioners WHERE user_id = auth.uid()));

CREATE INDEX idx_clients_practitioner ON clients(practitioner_id);
CREATE INDEX idx_appointments_practitioner ON appointments(practitioner_id);
CREATE INDEX idx_appointments_start_time ON appointments(start_time);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_payments_practitioner ON payments(practitioner_id);
CREATE INDEX idx_payments_appointment ON payments(appointment_id);
