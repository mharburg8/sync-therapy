import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { sendReminderEmail } from '@/lib/resend'
import { sendSMS, reminderMessage } from '@/lib/twilio'
import { formatInTimeZone } from 'date-fns-tz'

function verifyCronSecret(req: Request) {
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${process.env.CRON_SECRET}`
}

export async function GET(req: Request) {
  if (!verifyCronSecret(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const now = new Date()
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  const in25h = new Date(now.getTime() + 25 * 60 * 60 * 1000)
  const in1h = new Date(now.getTime() + 60 * 60 * 1000)
  const in65min = new Date(now.getTime() + 65 * 60 * 1000)

  const { data: appts24h } = await supabase
    .from('appointments')
    .select('*, clients(*), practitioners(*)')
    .in('status', ['scheduled', 'confirmed'])
    .eq('reminder_24h_sent', false)
    .gte('start_time', in24h.toISOString())
    .lte('start_time', in25h.toISOString())

  for (const appt of appts24h || []) {
    const client = appt.clients as any
    const practitioner = appt.practitioners as any
    const timeStr = formatInTimeZone(new Date(appt.start_time), practitioner.timezone, 'EEEE, MMMM d at h:mm a')
    try {
      if (client.email) {
        await sendReminderEmail({ to: client.email, clientName: client.name, practitionerName: practitioner.name, sessionTitle: appt.title, sessionTime: timeStr })
      }
      if (client.phone) {
        await sendSMS(client.phone, reminderMessage(client.name, practitioner.name, appt.title, timeStr))
      }
      await supabase.from('appointments').update({ reminder_24h_sent: true }).eq('id', appt.id)
    } catch (err) {
      console.error(`Failed to send 24h reminder for ${appt.id}:`, err)
    }
  }

  const { data: appts1h } = await supabase
    .from('appointments')
    .select('*, clients(*), practitioners(*)')
    .in('status', ['scheduled', 'confirmed'])
    .eq('reminder_1h_sent', false)
    .gte('start_time', in1h.toISOString())
    .lte('start_time', in65min.toISOString())

  for (const appt of appts1h || []) {
    const client = appt.clients as any
    const practitioner = appt.practitioners as any
    const timeStr = formatInTimeZone(new Date(appt.start_time), practitioner.timezone, 'h:mm a')
    try {
      if (client.phone) {
        await sendSMS(client.phone, `Reminder: ${appt.title} with ${practitioner.name} is in 1 hour at ${timeStr}.`)
      }
      await supabase.from('appointments').update({ reminder_1h_sent: true }).eq('id', appt.id)
    } catch (err) {
      console.error(`Failed to send 1h reminder for ${appt.id}:`, err)
    }
  }

  return NextResponse.json({ sent_24h: appts24h?.length ?? 0, sent_1h: appts1h?.length ?? 0 })
}
