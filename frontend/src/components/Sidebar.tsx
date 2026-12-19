import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, Calendar, Stethoscope, LogOut, ChartColumn, Settings } from 'lucide-react'
import api from '@/api/client'
import { toast } from 'sonner'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'داشبورد' },
  { to: '/patients', icon: Users, label: 'بیماران' },
  { to: '/appointments', icon: Calendar, label: 'نوبت‌ها' },
  { to: '/treatments', icon: Stethoscope, label: 'سوابق درمان' },
  { to: '/reports', icon: ChartColumn, label: 'گزارش عملکرد' },
  { to: '/settings', icon: Settings, label: 'تنظیمات' },
]

interface SidebarProps {
  fullName: string
  clinicName?: string
}

export default function Sidebar({ fullName, clinicName }: SidebarProps) {
  const navigate = useNavigate()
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
      <NavLink to="/settings" aria-label="تنظیمات مطب" className="p-2 lg:p-5 lg:border-b border-slate-700 hover:bg-slate-800">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 shrink-0 rounded-full bg-teal-700 grid place-items-center font-bold">{fullName[0]}</span>
          <div className="hidden lg:block min-w-0">
            <p className="font-semibold text-sm truncate">{clinicName || 'مطب دندانپزشکی'}</p>
            <p className="text-xs mt-1 text-slate-300 truncate">{fullName}</p>
            {import.meta.env.VITE_CLINIC_DEMO && <p className="text-xs text-teal-200">نسخه نمایشی</p>}
          </div>
        </div>
      </NavLink>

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
