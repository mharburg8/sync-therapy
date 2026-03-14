import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { runSchedulingAgent } from '@/lib/anthropic'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: practitioner } = await supabase
    .from('practitioners').select('id').eq('user_id', user.id).single()
  if (!practitioner) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { message } = await req.json()
  const reply = await runSchedulingAgent(practitioner.id, message)

  const actionMatch = reply.match(/\{"action":[^}]+\}/)
  if (actionMatch) {
    try {
      const action = JSON.parse(actionMatch[0])
      if (action.action === 'create_appointment') {
        await supabase.from('appointments').insert({
          practitioner_id: practitioner.id,
          client_id: action.client_id, title: action.title,
          start_time: action.start_time, end_time: action.end_time,
          session_fee_cents: action.fee_cents || 0, status: 'scheduled',
        })
      }
    } catch {}
  }

  return NextResponse.json({ reply })
}
