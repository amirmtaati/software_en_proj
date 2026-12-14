import { useEffect, useState } from 'react'
import { Printer } from 'lucide-react'
import api from '@/api/client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { persianDate } from '@/lib/dates'

interface Report {
  start: string
  end: string
  patients: number
  completed: number
  income: number
  groups: { label: string; count: number }[]
}

export default function ReportsPage() {
  const [group, setGroup] = useState('service')
  const [days, setDays] = useState(7)
  const [report, setReport] = useState<Report | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    api.get<Report>('/report/', { params: { days, group }, signal: controller.signal })
      .then(response => setReport(response.data))
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [days, group])

  return <section className="space-y-6">
    <header className="flex justify-between items-center">
      <h1 className="text-2xl font-bold">گزارش عملکرد مطب</h1>
      <Button disabled={!report} onClick={() => window.print()}><Printer size={17} className="ml-2" />چاپ گزارش</Button>
    </header>
    <div className="flex gap-2">
      {[1, 7, 30].map(n => <Button key={n} variant={days === n ? 'default' : 'outline'}
        onClick={() => {
          if (days !== n) {
            setReport(null)
            setFailed(false)
            setDays(n)
          }
        }}>{n === 1 ? 'امروز' : n.toLocaleString('fa-IR') + ' روز اخیر'}</Button>)}
    </div>
    {!report ? <p>{failed ? 'خطا در دریافت گزارش' : 'در حال تهیه گزارش…'}</p> :
      <Card className="p-6 space-y-6">
        <h2>{persianDate(report.start)} تا {persianDate(report.end)}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="metric">بیماران ویزیت‌شده<strong>{report.patients.toLocaleString('fa-IR')}</strong></div>
          <div className="metric">نوبت انجام‌شده<strong>{report.completed.toLocaleString('fa-IR')}</strong></div>
          <div className="metric">درآمد درمان‌ها (تومان)<strong>{report.income.toLocaleString('fa-IR')}</strong></div>
        </div>
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <h3 className="font-bold">نوبت‌های انجام‌شده بر اساس {group === 'service' ? 'نوع خدمت' : 'زمان مراجعه'}</h3>
          <select className="border rounded-lg p-2 print:hidden" aria-label="گروه‌بندی"
            value={group} onChange={event => {
              setReport(null)
              setGroup(event.target.value)
            }}>
            <option value="service">نوع خدمت</option>
            <option value="shift">صبح و بعدازظهر</option>
          </select>
        </div>
        {report.groups.length === 0 && <p>در این بازه نوبتی انجام نشده است.</p>}
        {report.groups.map(item => <div key={item.label} className="flex items-center gap-4">
          <span className="w-24">{item.label}</span>
          <progress className="flex-1 min-w-0 accent-teal-600" value={item.count} max={report.completed} />
          <span>{item.count.toLocaleString('fa-IR')}</span>
        </div>)}
        <p className="text-sm text-slate-500">هر بیمار در این بازه یک بار شمرده می‌شود. درآمد برابر مجموع هزینه‌های ثبت‌شده بر اساس تاریخ درمان است.</p>
      </Card>}
  </section>
}
