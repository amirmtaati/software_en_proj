import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { persianDate } from '@/lib/dates'
import api, { errorMessage } from '@/api/client'
import type { Appointment } from '@/api/types'
import { SERVICE_LABELS } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { AppointmentStatusBadge } from '@/components/AppointmentStatusBadge'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'

import { AppointmentActions, AppointmentEditor } from '@/components/AppointmentEditor'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [params] = useSearchParams()
  const [dateFilter, setDateFilter] = useState(params.get('date') || '')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Appointment | null>(null)
  const [revision, setRevision] = useState(0)
  function refreshAppointments() {
    setLoading(true)
    setRevision(value => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const params = { date: dateFilter || undefined, status: statusFilter }
    api.get<Appointment[]>('/appointments/', { params, signal })
      .then(response => setAppointments(response.data))
      .catch(error => {
        if (!signal.aborted) {
          setAppointments([])
          toast.error(errorMessage(error))
        }
      }).finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [dateFilter, statusFilter, revision])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">نوبت‌ها</h1>
        <Button onClick={() => { setEditing(null); setDialogOpen(true) }}><Plus className="h-4 w-4 ml-1" /> ثبت نوبت</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <Label className="whitespace-nowrap">فیلتر تاریخ:</Label>
              <Input type="date" value={dateFilter} onChange={e => { setLoading(true); setDateFilter(e.target.value) }} className="w-40" />
              {dateFilter && <Button size="sm" variant="ghost" onClick={() => { setLoading(true); setDateFilter('') }}>پاک کردن</Button>}
            </div>
            <div className="flex items-center gap-2">
              <Label className="whitespace-nowrap">وضعیت:</Label>
              <Select value={statusFilter} onChange={e => { setLoading(true); setStatusFilter(e.target.value) }} className="w-40">
                <option value="">همه</option>
                <option value="scheduled">برنامه‌ریزی شده</option>
                <option value="completed">انجام شده</option>
                <option value="cancelled">لغو شده</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-gray-500">در حال بارگذاری...</div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-12 text-gray-500">نوبتی یافت نشد</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200">
                  <tr className="text-gray-600">
                    <th className="text-right py-3 px-6 font-medium">بیمار</th>
                    <th className="text-right py-3 px-6 font-medium">تاریخ</th>
                    <th className="text-right py-3 px-6 font-medium">ساعت</th>
                    <th className="text-right py-3 px-6 font-medium">خدمت</th>
                    <th className="text-right py-3 px-6 font-medium">قیمت (تومان)</th>
                    <th className="text-right py-3 px-6 font-medium">وضعیت</th>
                    <th className="py-3 px-6"></th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map(a => (
                    <tr key={a.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-6 font-medium"><Link className="text-teal-700 hover:underline" to={`/patients/${a.patient}`}>{a.patient_name}</Link></td>
                      <td className="py-3 px-6">{persianDate(a.date)}</td>
                      <td className="py-3 px-6">{a.time.substring(0, 5)}</td>
                      <td className="py-3 px-6">{SERVICE_LABELS[a.service_type]}</td>
                      <td className="py-3 px-6">{a.price == null ? '—' : Number(a.price).toLocaleString('fa-IR')}</td>
                      <td className="py-3 px-6"><AppointmentStatusBadge status={a.status} /></td>
                      <td className="py-3 px-6">
                        <AppointmentActions visit={a} onChange={refreshAppointments}
                          onEdit={visit => { setEditing(visit); setDialogOpen(true) }} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {dialogOpen && <AppointmentEditor editing={editing} date={dateFilter}
        onClose={() => setDialogOpen(false)}
        onSaved={date => {
          setDialogOpen(false)
          if (dateFilter) setDateFilter(date)
          refreshAppointments()
        }} />}
    </div>
  )
}
