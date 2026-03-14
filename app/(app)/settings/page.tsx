import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { SettingsForm } from '@/components/settings/settings-form'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: practitioner } = await supabase
    .from('practitioners').select('*').eq('user_id', user.id).single()
  if (!practitioner) redirect('/onboarding')

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Settings</h2>
      <SettingsForm practitioner={practitioner} />
    </div>
  )
}
