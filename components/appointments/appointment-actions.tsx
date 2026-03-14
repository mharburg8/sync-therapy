'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react'

interface Props {
  appointment: {
    id: string
    status: string
    charge_status: string
    session_fee_cents: number
  }
}

export function AppointmentActions({ appointment }: Props) {
  const [loading, setLoading] = useState<string | null>(null)
  const router = useRouter()

  async function updateStatus(status: string) {
    setLoading(status)
    await fetch(`/api/appointments/${appointment.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setLoading(null)
    router.refresh()
  }

  async function chargeSession() {
    setLoading('charge')
    await fetch(`/api/payments/charge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointment_id: appointment.id }),
    })
    setLoading(null)
    router.refresh()
  }

  const isActive = ['scheduled', 'confirmed'].includes(appointment.status)
  const canCharge = ['completed', 'no_show', 'late_canceled'].includes(appointment.status) && appointment.charge_status === 'pending'

  return (
    <Card>
      <CardHeader><CardTitle>Actions</CardTitle></CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-3">
          {isActive && (
            <>
              {appointment.status === 'scheduled' && (
                <Button onClick={() => updateStatus('confirmed')} className="bg-green-600 hover:bg-green-700" disabled={!!loading}>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {loading === 'confirmed' ? 'Confirming...' : 'Confirm Session'}
                </Button>
              )}
              <Button onClick={() => updateStatus('completed')} className="bg-teal-600 hover:bg-teal-700" disabled={!!loading}>
                <CheckCircle className="w-4 h-4 mr-2" />
                {loading === 'completed' ? 'Marking...' : 'Mark Completed'}
              </Button>
              <Button onClick={() => updateStatus('no_show')} variant="outline" className="border-red-200 text-red-600 hover:bg-red-50" disabled={!!loading}>
                <XCircle className="w-4 h-4 mr-2" />
                {loading === 'no_show' ? 'Marking...' : 'No Show'}
              </Button>
              <Button onClick={() => updateStatus('late_canceled')} variant="outline" className="border-orange-200 text-orange-600 hover:bg-orange-50" disabled={!!loading}>
                <AlertCircle className="w-4 h-4 mr-2" />
                {loading === 'late_canceled' ? 'Marking...' : 'Late Cancel'}
              </Button>
            </>
          )}
          {canCharge && (
            <Button onClick={chargeSession} className="bg-green-600 hover:bg-green-700" disabled={!!loading}>
              <CheckCircle className="w-4 h-4 mr-2" />
              {loading === 'charge' ? 'Charging...' : `Charge $${(appointment.session_fee_cents / 100).toFixed(2)}`}
            </Button>
          )}
          {appointment.status === 'scheduled' && (
            <Button onClick={() => updateStatus('canceled')} variant="ghost" className="text-gray-500" disabled={!!loading}>
              Cancel
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
