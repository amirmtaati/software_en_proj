import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, Calendar, Stethoscope, LogOut, ChartColumn } from 'lucide-react'
import { useState } from 'react'
import api, { errorMessage } from '@/api/client'
import { Button } from './ui/button'
import { Dialog } from './ui/dialog'
import { Input } from './ui/input'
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
  const [fullName, setFullName] = useState(localStorage.getItem('full_name') || 'دکتر')
  const [name, setName] = useState<{first_name: string; last_name: string} | null>(null)
  const [busy, setBusy] = useState(false)

  async function editProfile() {
    setBusy(true)
    try {
      const response = await api.get('/auth/profile/')
      setName(response.data)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.put('/auth/profile/', name)
      const displayName = data.first_name + ' ' + data.last_name
      localStorage.setItem('full_name', displayName)
      setFullName(displayName)
      setName(null)
      toast.success('نام پزشک ذخیره شد')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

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
      <button onClick={editProfile} disabled={busy} aria-label="ویرایش نام پزشک"
        className="p-2 lg:p-5 lg:border-b border-slate-700 hover:bg-slate-800 text-right">

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 shrink-0 rounded-full bg-blue-500 flex items-center justify-center font-bold text-lg">
            {fullName[0]}
          </div>
          <div className="hidden lg:block min-w-0">
            <p className="font-semibold text-sm break-words">{fullName}</p>
            <p className="text-xs text-slate-400">{import.meta.env.VITE_CLINIC_DEMO ? 'نسخه نمایشی' : 'مطب دندانپزشکی'}</p>
          </div>
        </div>
        <span className="hidden lg:block text-xs mt-2 text-teal-200">ویرایش نام پزشک</span>
      </button>
      <Dialog open={!!name} onClose={() => { if (!busy) setName(null) }} title="ویرایش نام پزشک" className="text-slate-900">
        {name && <form className="space-y-4" onSubmit={saveProfile}>
          <label className="block">نام
            <Input required maxLength={150} value={name.first_name}
              onChange={e => setName({ ...name, first_name: e.target.value })} />
          </label>
          <label className="block">نام خانوادگی
            <Input required maxLength={150} value={name.last_name}
              onChange={e => setName({ ...name, last_name: e.target.value })} />
          </label>
          <Button disabled={busy}>ذخیره</Button>
        </form>}
      </Dialog>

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
