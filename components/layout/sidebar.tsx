'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, Calendar, Settings, CreditCard } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/clients', icon: Users, label: 'Clients' },
  { href: '/appointments', icon: Calendar, label: 'Appointments' },
  { href: '/settings', icon: Settings, label: 'Settings' },
  { href: '/settings/billing', icon: CreditCard, label: 'Billing' },
]

export function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="w-64 bg-white border-r min-h-screen hidden md:flex flex-col">
      <div className="p-6 border-b">
        <h1 className="text-xl font-bold text-teal-800">PracticeSync</h1>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {NAV.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href} className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
            pathname === href || pathname.startsWith(href + '/')
              ? 'bg-teal-50 text-teal-700'
              : 'text-gray-600 hover:bg-gray-50'
          )}>
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  )
}
