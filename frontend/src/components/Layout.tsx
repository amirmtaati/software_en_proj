import { Outlet, Navigate } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function Layout() {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />

  return (
    <div className="flex min-h-screen bg-gray-50" dir="rtl">
      <Sidebar />
      <main className="flex-1 mr-64 p-8">
        <Outlet />
      </main>
    </div>
  )
}
