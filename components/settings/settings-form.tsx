'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const TIMEZONES = ['America/New_York','America/Chicago','America/Denver','America/Los_Angeles','America/Phoenix','America/Anchorage','Pacific/Honolulu']

export function SettingsForm({ practitioner }: { practitioner: any }) {
  const [form, setForm] = useState({
    name: practitioner.name,
    phone: practitioner.phone || '',
    timezone: practitioner.timezone,
    cancellation_window_hours: String(practitioner.cancellation_window_hours),
    late_cancel_fee_amount: String(practitioner.late_cancel_fee_amount / 100),
    no_show_fee_amount: String(practitioner.no_show_fee_amount / 100),
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('practitioners').update({
      name: form.name, phone: form.phone, timezone: form.timezone,
      cancellation_window_hours: parseInt(form.cancellation_window_hours),
      late_cancel_fee_amount: Math.round(parseFloat(form.late_cancel_fee_amount) * 100),
      no_show_fee_amount: Math.round(parseFloat(form.no_show_fee_amount) * 100),
    }).eq('id', practitioner.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    router.refresh()
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} required /></div>
          <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={e => setForm(p => ({...p, phone: e.target.value}))} /></div>
          <div className="space-y-2">
            <Label>Timezone</Label>
            <Select value={form.timezone} onValueChange={(v) => setForm(p => ({...p, timezone: v ?? p.timezone}))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TIMEZONES.map(tz => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Cancellation Policy</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Cancellation window (hours)</Label>
            <Input type="number" value={form.cancellation_window_hours} onChange={e => setForm(p => ({...p, cancellation_window_hours: e.target.value}))} min="1" />
          </div>
          <div className="space-y-2">
            <Label>Late cancel fee ($)</Label>
            <Input type="number" value={form.late_cancel_fee_amount} onChange={e => setForm(p => ({...p, late_cancel_fee_amount: e.target.value}))} min="0" step="0.01" />
          </div>
          <div className="space-y-2">
            <Label>No-show fee ($)</Label>
            <Input type="number" value={form.no_show_fee_amount} onChange={e => setForm(p => ({...p, no_show_fee_amount: e.target.value}))} min="0" step="0.01" />
          </div>
        </CardContent>
      </Card>
      <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={saving}>
        {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Changes'}
      </Button>
    </form>
  )
}
