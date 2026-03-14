import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: practitioner } = await supabase
    .from('practitioners').select('id, cancellation_window_hours, no_show_fee_amount, late_cancel_fee_amount')
    .eq('user_id', user.id).single()
  if (!practitioner) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await req.json()
  const { status } = body

  const { data: appt } = await supabase
    .from('appointments').select('*')
    .eq('id', id).eq('practitioner_id', practitioner.id).single()
  if (!appt) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updates: Record<string, unknown> = { status }
  if (['completed', 'no_show', 'late_canceled'].includes(status)) {
    updates.charge_status = 'pending'
  }

  const { data, error } = await supabase
    .from('appointments').update(updates)
    .eq('id', id).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
