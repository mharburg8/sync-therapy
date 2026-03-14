'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function NewAppointmentPage() {
  const [clients, setClients] = useState<any[]>([])
  const [form, setForm] = useState({
    client_id: '', title: 'Therapy Session',
    start_time: '', end_time: '', session_fee_cents: '0'
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    fetch('/api/clients').then(r => r.json()).then(setClients)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        session_fee_cents: Math.round(parseFloat(form.session_fee_cents) * 100),
      }),
    })
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || 'Failed to create appointment')
      setLoading(false)
      return
    }
    router.push('/appointments')
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Link href="/appointments" className="flex items-center gap-1 text-sm text-gray-500 mb-6 hover:text-gray-700">
        <ArrowLeft className="w-4 h-4" /> Back to appointments
      </Link>
      <Card>
        <CardHeader><CardTitle>New Appointment</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Client *</Label>
              <Select value={form.client_id} onValueChange={(v) => setForm(p => ({ ...p, client_id: v ?? '' }))}>
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>
                  {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Session title</Label>
              <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start time *</Label>
                <Input type="datetime-local" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>End time *</Label>
                <Input type="datetime-local" value={form.end_time} onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Session fee ($)</Label>
              <Input type="number" min="0" step="0.01" value={form.session_fee_cents}
                onChange={e => setForm(p => ({ ...p, session_fee_cents: e.target.value }))} />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-3">
              <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={loading || !form.client_id}>
                {loading ? 'Creating...' : 'Create Appointment'}
              </Button>
              <Link href="/appointments">
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
