import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { CalendarPlus } from 'lucide-react'
import { format } from 'date-fns'

function statusStyle(status: string) {
  const map: Record<string, string> = {
    scheduled: 'bg-yellow-100 text-yellow-700',
    confirmed: 'bg-green-100 text-green-700',
    completed: 'bg-green-100 text-green-700',
    no_show: 'bg-red-100 text-red-700',
    late_canceled: 'bg-red-100 text-red-700',
    canceled: 'bg-gray-100 text-gray-600',
  }
  return map[status] || 'bg-gray-100 text-gray-600'
}

export default async function AppointmentsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: practitioner } = await supabase
    .from('practitioners').select('id').eq('user_id', user.id).single()
  if (!practitioner) redirect('/onboarding')

  const { data: appointments } = await supabase
    .from('appointments')
    .select('*, clients(name)')
    .eq('practitioner_id', practitioner.id)
    .order('start_time', { ascending: false })
    .limit(50)

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Appointments</h2>
        <Link href="/appointments/new">
          <Button className="bg-teal-600 hover:bg-teal-700">
            <CalendarPlus className="w-4 h-4 mr-2" /> New Appointment
          </Button>
        </Link>
      </div>

      <div className="bg-white rounded-xl border divide-y">
        {!appointments?.length ? (
          <div className="p-12 text-center text-gray-400">No appointments yet</div>
        ) : appointments.map((appt: any) => (
          <Link key={appt.id} href={`/appointments/${appt.id}`}>
            <div className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
              <div>
                <p className="font-medium">{appt.clients?.name}</p>
                <p className="text-sm text-gray-400">
                  {format(new Date(appt.start_time), 'MMM d, yyyy h:mm a')} — {appt.title}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {appt.session_fee_cents > 0 && (
                  <span className="text-sm text-gray-500">${(appt.session_fee_cents / 100).toFixed(2)}</span>
                )}
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusStyle(appt.status)}`}>
                  {appt.status.replace('_', ' ')}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
