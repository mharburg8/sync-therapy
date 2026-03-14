export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-teal-800">PracticeSync</h1>
          <p className="text-teal-600 mt-1">Practice management, simplified</p>
        </div>
        {children}
      </div>
    </div>
  )
}
