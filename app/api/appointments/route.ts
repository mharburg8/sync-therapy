import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: practitioner } = await supabase
    .from('practitioners').select('id').eq('user_id', user.id).single()
  if (!practitioner) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('appointments')
    .select('*, clients(name, email, phone)')
    .eq('practitioner_id', practitioner.id)
    .order('start_time', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: practitioner } = await supabase
    .from('practitioners').select('id').eq('user_id', user.id).single()
  if (!practitioner) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await req.json()
  const { client_id, title, start_time, end_time, session_fee_cents } = body

  const { data, error } = await supabase.from('appointments').insert({
    practitioner_id: practitioner.id,
    client_id, title, start_time, end_time,
    session_fee_cents: session_fee_cents || 0,
    status: 'scheduled',
  }).select('*, clients(name)').single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
