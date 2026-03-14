import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'

function getAnthropic() {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
}

export async function runSchedulingAgent(practitionerId: string, userMessage: string) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const [{ data: clients }, { data: upcomingAppts }] = await Promise.all([
    supabase.from('clients').select('id, name, email').eq('practitioner_id', practitionerId),
    supabase.from('appointments').select('*, clients(name)')
      .eq('practitioner_id', practitionerId)
      .gte('start_time', new Date().toISOString())
      .order('start_time').limit(10),
  ])

  const context = `You are a scheduling assistant for a therapy practice.
Clients: ${JSON.stringify(clients?.map((c: any) => ({ id: c.id, name: c.name })))}
Upcoming appointments: ${JSON.stringify(upcomingAppts?.map((a: any) => ({ id: a.id, client: (a.clients as any)?.name, start: a.start_time, title: a.title, status: a.status })))}
Today: ${new Date().toISOString()}
You can help with: checking availability, scheduling, finding client info, summarizing sessions.
To create an appointment, return JSON: {"action":"create_appointment","client_id":"...","title":"...","start_time":"ISO8601","end_time":"ISO8601","fee_cents":0}`

  const response = await getAnthropic().messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: context,
    messages: [{ role: 'user', content: userMessage }],
  })

  return response.content[0].type === 'text' ? response.content[0].text : ''
}
