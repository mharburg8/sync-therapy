import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'
import { format } from 'date-fns'
import { AppointmentActions } from '@/components/appointments/appointment-actions'

export default async function AppointmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: practitioner } = await supabase
    .from('practitioners').select('*').eq('user_id', user.id).single()
  if (!practitioner) redirect('/onboarding')

  const { data: appt } = await supabase
    .from('appointments')
    .select('*, clients(name, email, phone)')
    .eq('id', id).eq('practitioner_id', practitioner.id).single()
  if (!appt) notFound()

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <Link href="/appointments" className="flex items-center gap-1 text-sm text-gray-500 mb-6 hover:text-gray-700">
        <ArrowLeft className="w-4 h-4" /> Back to appointments
      </Link>

      <div className="grid gap-6">
        <Card>
          <CardHeader><CardTitle>Session Details</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div><span className="text-gray-400 block">Client</span><span className="font-medium">{(appt.clients as any)?.name}</span></div>
              <div><span className="text-gray-400 block">Status</span><span className="font-medium capitalize">{appt.status.replace('_', ' ')}</span></div>
              <div><span className="text-gray-400 block">Date</span><span className="font-medium">{format(new Date(appt.start_time), 'EEEE, MMMM d, yyyy')}</span></div>
              <div><span className="text-gray-400 block">Time</span><span className="font-medium">{format(new Date(appt.start_time), 'h:mm a')} – {format(new Date(appt.end_time), 'h:mm a')}</span></div>
              <div><span className="text-gray-400 block">Session Fee</span><span className="font-medium">${(appt.session_fee_cents / 100).toFixed(2)}</span></div>
              <div><span className="text-gray-400 block">Charge Status</span><span className="font-medium capitalize">{appt.charge_status}</span></div>
            </div>
          </CardContent>
        </Card>

        <AppointmentActions appointment={appt} />
      </div>
    </div>
  )
}
