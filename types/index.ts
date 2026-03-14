export * from './database'

export interface DashboardStats {
  todayAppointments: number
  pendingConfirmations: number
  outstandingPayments: number
  monthRevenue: number
}
