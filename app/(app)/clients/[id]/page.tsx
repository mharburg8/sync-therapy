import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'
import { format } from 'date-fns'

function statusBadge(status: string) {
  const map: Record<string, string> = {
    succeeded: 'bg-green-100 text-green-700',
    pending: 'bg-yellow-100 text-yellow-700',
    failed: 'bg-red-100 text-red-700',
    refunded: 'bg-gray-100 text-gray-600',
  }
  return map[status] || 'bg-gray-100 text-gray-600'
}

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: practitioner } = await supabase
    .from('practitioners').select('id').eq('user_id', user.id).single()
  if (!practitioner) redirect('/onboarding')

  const { data: client } = await supabase
    .from('clients').select('*')
    .eq('id', id).eq('practitioner_id', practitioner.id).single()
  if (!client) notFound()

  const { data: payments } = await supabase
    .from('payments').select('*').eq('client_id', client.id).order('created_at', { ascending: false })

  const { data: appointments } = await supabase
    .from('appointments').select('*').eq('client_id', client.id).order('start_time', { ascending: false }).limit(5)

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/clients" className="flex items-center gap-1 text-sm text-gray-500 mb-6 hover:text-gray-700">
        <ArrowLeft className="w-4 h-4" /> Back to clients
      </Link>

      <div className="flex items-center gap-4 mb-6">
        <div className="w-14 h-14 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-xl font-bold">
          {client.name.charAt(0)}
        </div>
        <div>
          <h2 className="text-2xl font-bold">{client.name}</h2>
          <p className="text-gray-400">{client.email}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Contact Info</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div><span className="text-gray-400">Email:</span> {client.email}</div>
            <div><span className="text-gray-400">Phone:</span> {client.phone || '—'}</div>
            {client.notes && <div><span className="text-gray-400">Notes:</span> {client.notes}</div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent Appointments</CardTitle></CardHeader>
          <CardContent>
            {!appointments?.length ? <p className="text-sm text-gray-400">No appointments yet</p> : (
              <div className="space-y-2">
                {appointments.map((appt: any) => (
                  <Link key={appt.id} href={`/appointments/${appt.id}`}>
                    <div className="flex justify-between text-sm p-2 rounded hover:bg-gray-50">
                      <span>{format(new Date(appt.start_time), 'MMM d, h:mm a')}</span>
                      <span className="text-gray-400">{appt.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="text-base">Payment History</CardTitle></CardHeader>
          <CardContent>
            {!payments?.length ? <p className="text-sm text-gray-400">No payments yet</p> : (
              <div className="divide-y">
                {payments.map((payment: any) => (
                  <div key={payment.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <span className="font-medium">${(payment.amount_cents / 100).toFixed(2)}</span>
                      <span className="text-gray-400 ml-2">{payment.type}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-gray-400">{format(new Date(payment.created_at), 'MMM d, yyyy')}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${statusBadge(payment.status)}`}>
                        {payment.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
