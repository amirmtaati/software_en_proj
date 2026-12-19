import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, CalendarClock, ChevronLeft, ChevronRight, Plus, RefreshCw, Users, Wallet } from 'lucide-react'
import api, { errorMessage } from '@/api/client'
import type { Appointment, DashboardStats } from '@/api/types'
import { SERVICE_LABELS } from '@/api/types'
import { AppointmentStatusBadge } from '@/components/AppointmentStatusBadge'
import { AppointmentActions, AppointmentEditor } from '@/components/AppointmentEditor'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { clinicDate, persianDate } from '@/lib/dates'

function shiftDate(day: string, offset: number) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

export default function DashboardPage() {
  const [params, setParams] = useSearchParams()
  const today = clinicDate()
  const requested = params.get('date') || ''
  const day = /^\d{4}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(Date.parse(requested))
    ? requested : today
  const [revision, setRevision] = useState(0)
  const [editor, setEditor] = useState<Appointment | null | undefined>()
  const refresh = () => setRevision(value => value + 1)
  function selectDay(date: string) {
    setParams(date && date !== today ? { date } : {})
  }

  return <section className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">برنامه مطب</h1>
        <p className="mt-1 text-slate-600">{persianDate(day)}</p>
      </div>
      <Button onClick={() => setEditor(null)}><Plus size={18} className="ml-2" />ثبت نوبت</Button>
    </header>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="icon" aria-label="روز قبل" onClick={() => selectDay(shiftDate(day, -1))}><ChevronRight /></Button>
      <input aria-label="تاریخ برنامه" type="date" dir="ltr" className="rounded-lg border border-slate-300 bg-white px-2 h-10"
        value={day} onChange={e => selectDay(e.target.value)} />
      <Button variant="outline" size="icon" aria-label="روز بعد" onClick={() => selectDay(shiftDate(day, 1))}><ChevronLeft /></Button>
      <Button variant="outline" disabled={day === today} onClick={() => selectDay(today)}>امروز</Button>
      <Button variant="ghost" size="icon" aria-label="به‌روزرسانی" onClick={refresh}><RefreshCw size={17} /></Button>
    </div>
    <DailySchedule key={day + ':' + revision} day={day} onEdit={setEditor} onRefresh={refresh} onDay={selectDay} />
    {editor !== undefined && <AppointmentEditor editing={editor} date={day}
      onClose={() => setEditor(undefined)}
      onSaved={date => {
        setEditor(undefined)
        selectDay(date)
        refresh()
      }} />}
  </section>
}

interface ScheduleProps {
  day: string
  onRefresh: () => void
  onEdit: (visit: Appointment) => void
  onDay: (day: string) => void
}

function DailySchedule({ day, onRefresh, onEdit, onDay }: ScheduleProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [error, setError] = useState('')
  const [patientsOnly, setPatientsOnly] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    api.get<DashboardStats>('/dashboard/stats/', { params: { date: day }, signal: controller.signal })
      .then(response => setStats(response.data))
      .catch(error => {
        if (!controller.signal.aborted) setError(errorMessage(error))
      })
    return () => controller.abort()
  }, [day])

  if (error) return <p role="alert">{error} <Button variant="link" onClick={onRefresh}>تلاش دوباره</Button></p>
  if (!stats) return <p role="status">در حال دریافت برنامه…</p>
  const visits = stats.today_appointments_list
  const patients = new Map<number, Appointment[]>()
  for (const visit of visits) {
    if (!patients.has(visit.patient)) patients.set(visit.patient, [])
    patients.get(visit.patient)!.push(visit)
  }
  const isToday = day === clinicDate()
  const next = visits.find(visit => visit.status === 'scheduled')

  return <>
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      <button className="metric" aria-pressed={!patientsOnly} onClick={() => setPatientsOnly(false)}>
        <CalendarDays />نوبت‌های {isToday ? 'امروز' : 'روز'}<strong>{stats.today_appointments.toLocaleString('fa-IR')}</strong>
      </button>
      <button className="metric" aria-pressed={patientsOnly} onClick={() => setPatientsOnly(true)}>
        <Users />بیماران {isToday ? 'امروز' : 'روز'}<strong>{stats.today_patients.toLocaleString('fa-IR')}</strong>
      </button>
      <button className="metric" onClick={() => onDay(shiftDate(day, 1))}>
        <CalendarClock />نوبت‌های {isToday ? 'فردا' : 'روز بعد'}<strong>{stats.tomorrow_appointments.toLocaleString('fa-IR')}</strong>
      </button>
      <Link className="metric" to={'/treatments?date=' + day}>
        <Wallet />درآمد درمان‌ها (تومان)<strong>{stats.today_income.toLocaleString('fa-IR')}</strong>
      </Link>
    </div>
    {next && !patientsOnly && <div className="bg-teal-900 text-white rounded-2xl p-5 flex flex-wrap justify-between gap-3 items-center">
      <div>
        <p className="text-teal-100 text-sm">اولین نوبت باز • ساعت {next.time.slice(0, 5)}</p>
        <Link className="inline-block text-xl font-bold mt-2 hover:underline" to={'/patients/' + next.patient}>
          {next.patient_name} · {SERVICE_LABELS[next.service_type]}
        </Link>
        {next.notes && <p className="mt-2 text-teal-100 break-words">{next.notes}</p>}
      </div>
      <Button variant="outline" className="text-teal-900" onClick={() => onEdit(next)}>ویرایش نوبت</Button>
    </div>}
    <Card className="p-4">
      <header className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="font-bold">{patientsOnly ? 'بیماران دارای نوبت' : 'برنامه نوبت‌ها'}</h2>
        <Link className="text-sm text-teal-700 hover:underline" to={'/appointments?date=' + day}>همه نوبت‌ها و لغوشده‌ها</Link>
      </header>
      {!visits.length ? <p className="py-6 text-center text-slate-500">برای این روز نوبت فعالی ثبت نشده است.</p> :
        patientsOnly ? Array.from(patients, ([patient, entries]) =>
          <Link key={patient} to={'/patients/' + patient} className="flex justify-between gap-3 py-4 border-t border-slate-100 text-teal-800 hover:underline">
            {entries[0].patient_name}<span dir="ltr">{entries.map(v => v.time.slice(0, 5)).join(' · ')}</span>
          </Link>) :
          visits.map(visit => <div key={visit.id} className="flex flex-wrap gap-3 items-center border-t border-slate-100 py-3 text-sm">
            <time dir="ltr" className="font-bold text-teal-800">{visit.time.slice(0, 5)}</time>
            <Link className="font-semibold hover:underline min-w-32" to={'/patients/' + visit.patient}>{visit.patient_name}</Link>
            <span className="min-w-20">{SERVICE_LABELS[visit.service_type]}
              {visit.price != null && <span className="block text-xs text-slate-500">{Number(visit.price).toLocaleString('fa-IR')} تومان</span>}
            </span>
            <AppointmentStatusBadge status={visit.status} />
            <div className="mr-auto flex items-center">
              {visit.status === 'completed' && <Link className="text-teal-700 hover:underline" to={'/patients/' + visit.patient}>پرونده و درمان</Link>}
              <AppointmentActions visit={visit} onEdit={onEdit} onChange={onRefresh} />
            </div>
          </div>)}
    </Card>
  </>
}
