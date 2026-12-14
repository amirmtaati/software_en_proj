import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Users, Wallet, CalendarClock, ArrowLeft } from 'lucide-react'
import api, { errorMessage } from '@/api/client'
import type { DashboardStats } from '@/api/types'
import { SERVICE_LABELS } from '@/api/types'
import { AppointmentStatusBadge } from '@/components/AppointmentStatusBadge'
import { Card } from '@/components/ui/card'
import { clinicDate, persianDate } from '@/lib/dates'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get<DashboardStats>('/dashboard/stats/').then(r => setStats(r.data))
      .catch(error => setError(errorMessage(error)))
  }, [])

  if (!stats) return <p>{error || 'در حال دریافت برنامه…'}</p>
  const today = '/appointments?date=' + clinicDate()
  const visits = stats.today_appointments_list
  const next = visits.find(visit => visit.status === 'scheduled')
  const metrics = [
    { title: 'بیماران امروز', value: stats.today_patients, icon: Users, link: '/patients' },
    { title: 'نوبت‌های امروز', value: stats.today_appointments, icon: CalendarDays, link: today },
    { title: 'نوبت‌های فردا', value: stats.tomorrow_appointments, icon: CalendarClock, link: '/appointments?date=' + clinicDate(1) },
    { title: 'درآمد امروز (تومان)', value: stats.today_income, icon: Wallet, link: '/reports' },
  ]

  return <section className="space-y-6">
    <header className="flex flex-wrap gap-3 items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold">برنامه مطب</h1>
        <p className="text-slate-500 mt-2">{persianDate(clinicDate())}</p>
      </div>
      <Link to={today} className="bg-teal-700 text-white rounded-xl px-5 py-3 text-sm">مدیریت نوبت‌های امروز</Link>
    </header>
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      {metrics.map(({ title, value, icon: Icon, link }) =>
        <Link key={title} to={link} className="metric hover:border-teal-500">
          <Icon size={21} className="mb-3 text-teal-700" />{title}
          <strong>{value.toLocaleString('fa-IR')}</strong>
        </Link>)}
    </div>
    {next && <Link className="block bg-teal-900 rounded-2xl text-white p-6" to={'/patients/' + next.patient}>
      <p className="text-teal-200 text-sm">اولین نوبت باز • ساعت {next.time.slice(0, 5)}</p>
      <div className="flex items-center justify-between gap-3 mt-3">
        <h2 className="text-xl font-bold">{next.patient_name} · {SERVICE_LABELS[next.service_type]}</h2>
        <span className="flex items-center gap-2 text-sm">پرونده بیمار <ArrowLeft size={18} /></span>
      </div>
      {next.notes && <p className="mt-3 text-teal-100">{next.notes}</p>}
    </Link>}
    <Card className="p-5 overflow-x-auto">
      <h2 className="font-bold mb-4">نوبت‌های امروز</h2>
      {!visits.length ? <p>برای امروز نوبتی ثبت نشده است.</p> :
        <table className="w-full text-right text-sm">
          <thead><tr>{['ساعت','بیمار','خدمت','وضعیت','پرونده'].map(label => <th key={label}>{label}</th>)}</tr></thead>
          <tbody>{visits.map(visit => <tr key={visit.id}>
            <td dir="ltr" className="text-right">{visit.time.slice(0, 5)}</td>
            <td>{visit.patient_name}</td>
            <td>{SERVICE_LABELS[visit.service_type]}</td>
            <td><AppointmentStatusBadge status={visit.status} /></td>
            <td><Link className="text-teal-700" to={'/patients/' + visit.patient}>مشاهده</Link></td>
          </tr>)}</tbody>
        </table>}
    </Card>
  </section>
}
