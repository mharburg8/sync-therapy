import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { UserPlus, ChevronRight } from 'lucide-react'

export default async function ClientsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: practitioner } = await supabase
    .from('practitioners').select('id').eq('user_id', user.id).single()
  if (!practitioner) redirect('/onboarding')

  const { data: clients } = await supabase
    .from('clients').select('*').eq('practitioner_id', practitioner.id).order('name')

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Clients</h2>
        <Link href="/clients/new">
          <Button className="bg-teal-600 hover:bg-teal-700">
            <UserPlus className="w-4 h-4 mr-2" /> Add Client
          </Button>
        </Link>
      </div>

      {!clients?.length ? (
        <div className="bg-white rounded-xl border p-12 text-center">
          <p className="text-gray-400 mb-4">No clients yet</p>
          <Link href="/clients/new">
            <Button className="bg-teal-600 hover:bg-teal-700">Add your first client</Button>
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border divide-y">
          {clients.map((client: any) => (
            <Link key={client.id} href={`/clients/${client.id}`}>
              <div className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-semibold">
                    {client.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{client.name}</p>
                    <p className="text-sm text-gray-400">{client.email}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
