import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { StatCard } from '@/components/dashboard/stat-card'
import { Calendar, Users, DollarSign, AlertCircle } from 'lucide-react'
import { format, startOfDay, endOfDay, startOfMonth } from 'date-fns'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

function statusColor(status: string) {
  if (['confirmed', 'completed'].includes(status)) return 'bg-green-100 text-green-700'
  if (status === 'scheduled') return 'bg-yellow-100 text-yellow-700'
  if (['no_show', 'late_canceled'].includes(status)) return 'bg-red-100 text-red-700'
  return 'bg-gray-100 text-gray-600'
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: practitioner } = await supabase
    .from('practitioners').select('*').eq('user_id', user.id).single()

  if (!practitioner) redirect('/onboarding')
  if (!practitioner.onboarding_complete) redirect('/onboarding')

  const now = new Date()
  const todayStart = startOfDay(now).toISOString()
  const todayEnd = endOfDay(now).toISOString()
  const monthStart = startOfMonth(now).toISOString()

  const [{ data: todayAppts }, { data: pendingAppts }, { data: monthPayments }, { data: outstandingAppts }] = await Promise.all([
    supabase.from('appointments').select('*, clients(name)').eq('practitioner_id', practitioner.id)
      .gte('start_time', todayStart).lte('start_time', todayEnd).order('start_time'),
    supabase.from('appointments').select('id').eq('practitioner_id', practitioner.id).eq('status', 'scheduled'),
    supabase.from('payments').select('amount_cents').eq('practitioner_id', practitioner.id)
      .eq('status', 'succeeded').gte('created_at', monthStart),
    supabase.from('appointments').select('id').eq('practitioner_id', practitioner.id)
      .eq('charge_status', 'pending').in('status', ['completed', 'no_show', 'late_canceled']),
  ])

  const monthRevenue = (monthPayments || []).reduce((sum: number, p: { amount_cents: number }) => sum + p.amount_cents, 0) / 100

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Good {now.getHours() < 12 ? 'morning' : 'afternoon'}, {practitioner.name.split(' ')[0]}</h2>
        <p className="text-gray-500">{format(now, 'EEEE, MMMM d')}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Today's Sessions" value={todayAppts?.length ?? 0} icon={Calendar} color="teal" />
        <StatCard title="Pending Confirmations" value={pendingAppts?.length ?? 0} icon={AlertCircle} color="yellow" />
        <StatCard title="Outstanding Payments" value={outstandingAppts?.length ?? 0} icon={DollarSign} color="red" />
        <StatCard title="Month Revenue" value={`$${monthRevenue.toFixed(2)}`} icon={DollarSign} color="green" />
      </div>

      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Today&apos;s Appointments</h3>
          <Link href="/appointments">
            <Button variant="outline" size="sm">View all</Button>
          </Link>
        </div>
        {!todayAppts?.length ? (
          <p className="text-gray-400 text-sm text-center py-8">No appointments today</p>
        ) : (
          <div className="space-y-3">
            {todayAppts.map((appt: any) => (
              <Link key={appt.id} href={`/appointments/${appt.id}`}>
                <div className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="font-medium text-sm">{appt.clients?.name}</p>
                    <p className="text-xs text-gray-400">{format(new Date(appt.start_time), 'h:mm a')} — {appt.title}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(appt.status)}`}>
                    {appt.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
