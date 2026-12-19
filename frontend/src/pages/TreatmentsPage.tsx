import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { persianDate } from '@/lib/dates'
import { toast } from 'sonner'
import api, { errorMessage } from '@/api/client'
import type { Treatment } from '@/api/types'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

export default function TreatmentsPage() {
  const [params, setParams] = useSearchParams()
  const date = params.get('date') || ''
  return <TreatmentList key={date} date={date} onDate={value => setParams(value ? { date: value } : {})} />
}

function TreatmentList({ date, onDate }: { date: string; onDate: (date: string) => void }) {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [editing, setEditing] = useState<Treatment | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    api.get<Treatment[]>('/treatments/', { params: { date: date || undefined }, signal })
      .then(response => setTreatments(response.data))
      .catch(error => { if (!signal.aborted) setError(errorMessage(error)) })
      .finally(() => { if (!signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [date])

  async function saveCost(event: React.FormEvent) {
    event.preventDefault()
    if (!editing) return
    setSaving(true)
    try {
      const { data } = await api.patch<Treatment>(`/treatments/${editing.id}/`, { cost: editing.cost })
      setTreatments(rows => rows.map(row => row.id === data.id ? data : row))
      setEditing(null)
      toast.success('هزینه درمان اصلاح شد')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const digits = search.replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
  const filtered = treatments.filter(t => t.patient_name.includes(search) || t.description.includes(search) || String(t.tooth ?? '').includes(digits))

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">سوابق درمان</h1>
      <div className="flex flex-wrap gap-3 items-center">
        <label>تاریخ درمان
          <input type="date" dir="ltr" value={date} className="mr-2 bg-white p-2 rounded-lg border border-gray-300"
            onChange={event => onDate(event.target.value)} />
        </label>
        {date && <Button variant="outline" onClick={() => onDate('')}>همه تاریخ‌ها</Button>}
        {!loading && !error && <strong className="mr-auto text-teal-800">
          جمع نتایج: {filtered.reduce((sum, row) => sum + Number(row.cost), 0).toLocaleString('fa-IR')} تومان
        </strong>}
      </div>
      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="جستجو بر اساس بیمار، شرح درمان یا شماره دندان" value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="text-center py-12 text-gray-500">در حال بارگذاری...</div>
          ) : error ? <p role="alert" className="p-6">{error}</p> : filtered.length === 0 ? <p className="p-6">درمانی پیدا نشد.</p> : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200">
                <tr className="text-gray-600">
                  <th className="text-right py-3 px-6">تاریخ</th>
                  <th className="text-right py-3 px-6">بیمار</th>
                  <th className="text-right py-3 px-6">شرح درمان</th>
                  <th className="text-right py-3 px-6">هزینه (تومان)</th>
                  <th>اصلاح</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-6">{persianDate(t.date)}</td>
                    <td className="py-3 px-6">{t.patient_name}</td>
                    <td className="py-3 px-6">{t.tooth && <b className="ml-2 text-teal-700">دندان {t.tooth}</b>}{t.description}</td>
                    <td className="py-3 px-6">{Number(t.cost).toLocaleString('fa-IR')}</td>
                    <td><Button size="sm" variant="outline" onClick={() => setEditing(t)}>ویرایش هزینه</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
      <Dialog open={!!editing} onClose={() => { if (!saving) setEditing(null) }} title="ویرایش هزینه درمان">
        {editing && <form className="space-y-4" onSubmit={saveCost}>
          <p>{editing.patient_name} · {persianDate(editing.date)}</p>
          <p>{editing.description}</p>
          <label className="block">هزینه (تومان)
            <Input type="number" required min="0" max="999999999999" value={editing.cost}
              onChange={event => setEditing({ ...editing, cost: event.target.value })} />
          </label>
          <Button disabled={saving}>ذخیره</Button>
        </form>}
      </Dialog>
    </div>
  )
}
