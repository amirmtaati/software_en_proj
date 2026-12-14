import { useEffect, useState } from 'react'
import { persianDate } from '@/lib/dates'
import { toast } from 'sonner'
import api, { errorMessage } from '@/api/client'
import type { Treatment } from '@/api/types'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.get('/treatments/').then(r => setTreatments(r.data.results ?? r.data)).catch(error => toast.error(errorMessage(error))).finally(() => setLoading(false))
  }, [])

  const filtered = treatments.filter(t => t.patient_name.includes(search) || t.description.includes(search) || String(t.tooth ?? '').includes(search))

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">سوابق درمان</h1>
      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="جستجو در بیماران یا شرح درمان..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="text-center py-12 text-gray-500">در حال بارگذاری...</div>
          ) : filtered.length === 0 ? <p className="p-6">درمانی پیدا نشد.</p> : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200">
                <tr className="text-gray-600">
                  <th className="text-right py-3 px-6">تاریخ</th>
                  <th className="text-right py-3 px-6">بیمار</th>
                  <th className="text-right py-3 px-6">شرح درمان</th>
                  <th className="text-right py-3 px-6">هزینه (تومان)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-6">{persianDate(t.date)}</td>
                    <td className="py-3 px-6">{t.patient_name}</td>
                    <td className="py-3 px-6">{t.tooth && <b className="ml-2 text-teal-700">دندان {t.tooth}</b>}{t.description}</td>
                    <td className="py-3 px-6">{Number(t.cost).toLocaleString('fa-IR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
