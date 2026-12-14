import { Outlet, Navigate } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function Layout() {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      <Sidebar />
      <main className="lg:mr-60 p-4 md:p-8 max-w-[1500px]">
        <Outlet />
      </main>
    </div>
  )
}
