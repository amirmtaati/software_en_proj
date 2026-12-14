import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, Calendar, Stethoscope, LogOut, ChartColumn } from 'lucide-react'
import api from '@/api/client'
import { toast } from 'sonner'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'داشبورد' },
  { to: '/patients', icon: Users, label: 'بیماران' },
  { to: '/appointments', icon: Calendar, label: 'نوبت‌ها' },
  { to: '/treatments', icon: Stethoscope, label: 'سوابق درمان' },
  { to: '/reports', icon: ChartColumn, label: 'گزارش عملکرد' },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const fullName = localStorage.getItem('full_name') || 'دکتر'

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout/')
    } catch {}
    localStorage.removeItem('token')
    localStorage.removeItem('full_name')
    toast.success('خروج موفق')
    navigate('/login')
  }

  return (
    <aside className="bg-slate-900 text-white flex lg:flex-col lg:fixed lg:w-60 right-0 inset-y-0 z-40">
      <div className="hidden lg:block p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center font-bold text-lg">
            د
          </div>
          <div>
            <p className="font-semibold text-sm">{fullName}</p>
            <p className="text-xs text-slate-400">{import.meta.env.VITE_CLINIC_DEMO ? 'نسخه نمایشی' : 'مطب دندانپزشکی'}</p>
          </div>
        </div>
      </div>

      <nav className="flex flex-1 overflow-x-auto lg:block p-2 lg:p-4 lg:space-y-1 whitespace-nowrap">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive ? 'bg-teal-700 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-1 lg:p-4 lg:border-t border-slate-700">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors w-full"
        >
          <LogOut className="h-5 w-5" />
          خروج
        </button>
      </div>
    </aside>
  )
}
