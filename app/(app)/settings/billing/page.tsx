'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle, CreditCard } from 'lucide-react'

export default function BillingPage() {
  const [loading, setLoading] = useState(false)

  async function handleSubscribe() {
    setLoading(true)
    const res = await fetch('/api/stripe/create-subscription', { method: 'POST' })
    const { url } = await res.json()
    window.location.href = url
  }

  async function handleManage() {
    setLoading(true)
    const res = await fetch('/api/stripe/portal', { method: 'POST' })
    const { url } = await res.json()
    window.location.href = url
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Billing</h2>
      <Card>
        <CardHeader>
          <CardTitle>PracticeSync Pro</CardTitle>
          <CardDescription>Unlimited clients, appointments, and automations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-3xl font-bold text-teal-700">$3<span className="text-base font-normal text-gray-400">/month</span></div>
          <ul className="space-y-2 text-sm">
            {['Unlimited clients','Automated reminders (email + SMS)','Automatic billing & no-show fees','Google Calendar sync','AI scheduling agent'].map(f => (
              <li key={f} className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-teal-500" />{f}
              </li>
            ))}
          </ul>
          <div className="flex gap-3">
            <Button onClick={handleSubscribe} className="bg-teal-600 hover:bg-teal-700" disabled={loading}>
              Start Free Trial
            </Button>
            <Button onClick={handleManage} variant="outline" disabled={loading}>
              <CreditCard className="w-4 h-4 mr-2" /> Manage Billing
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
