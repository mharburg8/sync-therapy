'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CheckCircle } from 'lucide-react'

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Phoenix', 'America/Anchorage', 'Pacific/Honolulu'
]

export default function OnboardingPage() {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [timezone, setTimezone] = useState('America/New_York')
  const [cancelWindow, setCancelWindow] = useState('24')
  const [lateFee, setLateFee] = useState('50')
  const [noShowFee, setNoShowFee] = useState('50')

  async function handleStep1(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth/login'); return }

    const { error } = await supabase.from('practitioners').upsert({
      user_id: user.id, name, phone, timezone,
      email: user.email!, subscription_status: 'trialing',
    }, { onConflict: 'user_id' })

    if (error) { setError(error.message); setLoading(false); return }
    setStep(2)
    setLoading(false)
  }

  async function handleStep2(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth/login'); return }

    const { error } = await supabase.from('practitioners').update({
      cancellation_window_hours: parseInt(cancelWindow),
      late_cancel_fee_amount: Math.round(parseFloat(lateFee) * 100),
      no_show_fee_amount: Math.round(parseFloat(noShowFee) * 100),
      onboarding_complete: true,
    }).eq('user_id', user.id)

    if (error) { setError(error.message); setLoading(false); return }
    setStep(3)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-teal-800">PracticeSync</h1>
          <p className="text-teal-600 mt-1">Let&apos;s set up your practice</p>
        </div>

        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step > s ? 'bg-teal-600 text-white' : step === s ? 'bg-teal-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {step > s ? <CheckCircle className="w-4 h-4" /> : s}
              </div>
              {i < 2 && <div className={`w-12 h-0.5 mx-1 ${step > s ? 'bg-teal-600' : 'bg-gray-200'}`} />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle>Your Practice Profile</CardTitle>
              <CardDescription>This is how clients will identify you</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleStep1} className="space-y-4">
                <div className="space-y-2">
                  <Label>Full name</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="Dr. Jane Smith" required />
                </div>
                <div className="space-y-2">
                  <Label>Phone number</Label>
                  <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" />
                </div>
                <div className="space-y-2">
                  <Label>Timezone</Label>
                  <Select value={timezone} onValueChange={(v) => setTimezone(v ?? 'America/New_York')}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TIMEZONES.map(tz => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {error && <p className="text-sm text-red-500">{error}</p>}
                <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading}>
                  {loading ? 'Saving...' : 'Continue'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle>Cancellation Policy</CardTitle>
              <CardDescription>Set your fees for late cancellations and no-shows</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleStep2} className="space-y-4">
                <div className="space-y-2">
                  <Label>Cancellation window (hours)</Label>
                  <Input type="number" value={cancelWindow} onChange={e => setCancelWindow(e.target.value)} min="1" max="72" />
                  <p className="text-xs text-muted-foreground">Cancellations within this window are charged the late-cancel fee</p>
                </div>
                <div className="space-y-2">
                  <Label>Late cancellation fee ($)</Label>
                  <Input type="number" value={lateFee} onChange={e => setLateFee(e.target.value)} min="0" step="0.01" />
                </div>
                <div className="space-y-2">
                  <Label>No-show fee ($)</Label>
                  <Input type="number" value={noShowFee} onChange={e => setNoShowFee(e.target.value)} min="0" step="0.01" />
                </div>
                {error && <p className="text-sm text-red-500">{error}</p>}
                <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading}>
                  {loading ? 'Saving...' : 'Finish Setup'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-6 h-6 text-teal-600" />
                You&apos;re all set!
              </CardTitle>
              <CardDescription>Your practice is ready to go</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">You&apos;re on a 14-day free trial. No credit card needed to get started.</p>
              <Button className="w-full bg-teal-600 hover:bg-teal-700" onClick={() => router.push('/dashboard')}>
                Go to Dashboard
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
