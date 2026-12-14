import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { clinicDate, persianDate } from '@/lib/dates'
import api, { errorMessage } from '@/api/client'
import type { Appointment, Patient } from '@/api/types'
import { SERVICE_LABELS, STATUS_LABELS } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { AppointmentStatusBadge } from '@/components/AppointmentStatusBadge'
import { Dialog } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Plus, Pencil, CheckCircle, XCircle } from 'lucide-react'

const emptyForm = {
  patient: '', date: '',
  time: '09:00', service_type: 'checkup', status: 'scheduled', notes: ''
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [patients, setPatients] = useState<Patient[]>([])
  const [params] = useSearchParams()
  const [dateFilter, setDateFilter] = useState(params.get('date') || '')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Appointment | null>(null)
  const [form, setForm] = useState({ ...emptyForm })
  const [saving, setSaving] = useState(false)

  const [revision, setRevision] = useState(0)
  function refreshAppointments() {
    setRevision(value => value + 1)
  }

  useEffect(() => {
    api.get<Patient[]>('/patients/').then(r => setPatients(r.data))
      .catch(error => toast.error(errorMessage(error)))
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const params = { date: dateFilter, status: statusFilter }
    api.get<Appointment[]>('/appointments/', { params, signal })
      .then(response => setAppointments(response.data))
      .catch(error => {
        if (!signal.aborted) toast.error(errorMessage(error))
      }).finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [dateFilter, statusFilter, revision])

  const openCreate = () => { setEditing(null); setForm({ ...emptyForm, date: dateFilter || clinicDate() }); setDialogOpen(true) }
  const openEdit = (a: Appointment) => {
    setEditing(a)
    setForm({ patient: String(a.patient), date: a.date, time: a.time.substring(0, 5), service_type: a.service_type, status: a.status, notes: a.notes })
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.patient) { toast.error('بیمار را انتخاب کنید'); return }
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/appointments/${editing.id}/`, form)
        toast.success('نوبت ویرایش شد')
      } else {
        await api.post('/appointments/', form)
        toast.success('نوبت ثبت شد')
      }
      setDialogOpen(false)
      refreshAppointments()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const markComplete = async (a: Appointment) => {
    await api.patch(`/appointments/${a.id}/complete/`)
    toast.success('نوبت تکمیل شد')
    refreshAppointments()
  }

  const markCancelled = async (a: Appointment) => {
    if (!confirm('آیا می‌خواهید این نوبت را لغو کنید؟')) return
    await api.patch(`/appointments/${a.id}/`, { status: 'cancelled' })
    toast.success('نوبت لغو شد')
    refreshAppointments()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">نوبت‌ها</h1>
        <Button onClick={openCreate}><Plus className="h-4 w-4 ml-1" /> ثبت نوبت</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <Label className="whitespace-nowrap">فیلتر تاریخ:</Label>
              <Input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="w-40" />
              {dateFilter && <Button size="sm" variant="ghost" onClick={() => setDateFilter('')}>پاک کردن</Button>}
            </div>
            <div className="flex items-center gap-2">
              <Label className="whitespace-nowrap">وضعیت:</Label>
              <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-40">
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
                      <td className="py-3 px-6"><AppointmentStatusBadge status={a.status} /></td>
                      <td className="py-3 px-6">
                        <div className="flex items-center gap-1 justify-end">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(a)} title="ویرایش">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {a.status === 'scheduled' && (
                            <>
                              <Button size="icon" variant="ghost" onClick={() => markComplete(a).catch(error => toast.error(errorMessage(error)))} title="تکمیل" className="text-green-600">
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => markCancelled(a).catch(error => toast.error(errorMessage(error)))} title="لغو" className="text-red-500">
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title={editing ? 'ویرایش نوبت' : 'ثبت نوبت جدید'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1">
            <Label>بیمار *</Label>
            <select
              className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-[Vazirmatn]"
              value={form.patient}
              onChange={e => setForm(f => ({ ...f, patient: e.target.value }))}
              required
            >
              <option value="">انتخاب بیمار...</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>تاریخ *</Label>
              <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <Label>ساعت *</Label>
              <Input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} required />
            </div>
          </div>
          <div className="space-y-1">
            <Label>نوع خدمت *</Label>
            <Select value={form.service_type} onChange={e => setForm(f => ({ ...f, service_type: e.target.value }))}>
              {Object.entries(SERVICE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <Label>وضعیت</Label>
            <Select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <Label>یادداشت</Label>
            <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>انصراف</Button>
            <Button type="submit" disabled={saving}>{saving ? 'در حال ذخیره...' : 'ذخیره'}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
