import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '@/api/client'
import type { Patient, Appointment, Treatment } from '@/api/types'
import { GENDER_LABELS, SERVICE_LABELS, STATUS_LABELS } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { ArrowRight, Plus } from 'lucide-react'

function statusBadge(s: string) {
  const map: Record<string, any> = { scheduled: 'default', completed: 'success', cancelled: 'destructive' }
  return <Badge variant={map[s]}>{STATUS_LABELS[s]}</Badge>
}

const emptyTreatment = { description: '', cost: '', date: new Date().toISOString().slice(0, 10), appointment: '' }

export default function PatientDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState<Patient | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [loading, setLoading] = useState(true)
  const [treatmentDialog, setTreatmentDialog] = useState(false)
  const [tForm, setTForm] = useState({ ...emptyTreatment })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    const [pRes, aRes, tRes] = await Promise.all([
      api.get(`/patients/${id}/`),
      api.get('/appointments/', { params: { patient: id } }),
      api.get('/treatments/', { params: { patient: id } }),
    ])
    setPatient(pRes.data)
    setAppointments(aRes.data.results ?? aRes.data)
    setTreatments(tRes.data.results ?? tRes.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  const handleAddTreatment = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/treatments/', { ...tForm, patient: id, appointment: tForm.appointment || null })
      toast.success('درمان ثبت شد')
      setTreatmentDialog(false)
      setTForm({ ...emptyTreatment })
      load()
    } catch {
      toast.error('خطا در ثبت درمان')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-center py-16 text-gray-500">در حال بارگذاری...</div>
  if (!patient) return <div className="text-red-500">بیمار یافت نشد</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button onClick={() => window.print()} variant="outline">
          <span className="ml-2">پرینت سوابق</span>
        </Button>
        <Button variant="ghost" size="icon" onClick={() => navigate('/patients')}>
          <ArrowRight className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">{patient.first_name} {patient.last_name}</h1>
      </div>

      {/* Patient Info */}
      <Card>
        <CardHeader><CardTitle>اطلاعات بیمار</CardTitle></CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['تلفن', patient.phone],
              ['جنسیت', GENDER_LABELS[patient.gender]],
              ['تاریخ تولد', patient.birth_date || '—'],
              ['تاریخ ثبت', new Date(patient.created_at).toLocaleDateString('fa-IR')],
              ['آدرس', patient.address || '—'],
              ['توضیحات', patient.notes || '—'],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-gray-500 font-medium">{k}</dt>
                <dd className="mt-0.5">{v}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {/* Appointments */}
      <Card>
        <CardHeader><CardTitle>تاریخچه نوبت‌ها</CardTitle></CardHeader>
        <CardContent className="p-0">
          {appointments.length === 0 ? (
            <p className="text-center text-gray-500 py-6 text-sm">نوبتی ثبت نشده</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200">
                <tr className="text-gray-600">
                  <th className="text-right py-3 px-6 font-medium">تاریخ</th>
                  <th className="text-right py-3 px-6 font-medium">ساعت</th>
                  <th className="text-right py-3 px-6 font-medium">خدمت</th>
                  <th className="text-right py-3 px-6 font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map(a => (
                  <tr key={a.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-6">{a.date}</td>
                    <td className="py-3 px-6">{a.time.substring(0, 5)}</td>
                    <td className="py-3 px-6">{SERVICE_LABELS[a.service_type]}</td>
                    <td className="py-3 px-6">{statusBadge(a.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Treatments */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>سوابق درمان</CardTitle>
          <Button size="sm" onClick={() => setTreatmentDialog(true)}>
            <Plus className="h-4 w-4 ml-1" /> افزودن درمان
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {treatments.length === 0 ? (
            <p className="text-center text-gray-500 py-6 text-sm">درمانی ثبت نشده</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200">
                <tr className="text-gray-600">
                  <th className="text-right py-3 px-6 font-medium">تاریخ</th>
                  <th className="text-right py-3 px-6 font-medium">شرح درمان</th>
                  <th className="text-right py-3 px-6 font-medium">هزینه (تومان)</th>
                </tr>
              </thead>
              <tbody>
                {treatments.map(t => (
                  <tr key={t.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-6">{t.date}</td>
                    <td className="py-3 px-6">{t.description}</td>
                    <td className="py-3 px-6">{Number(t.cost).toLocaleString('fa-IR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Dialog open={treatmentDialog} onClose={() => setTreatmentDialog(false)} title="ثبت درمان جدید">
        <form onSubmit={handleAddTreatment} className="space-y-4">
          <div className="space-y-1">
            <Label>تاریخ *</Label>
            <Input type="date" value={tForm.date} onChange={e => setTForm(f => ({ ...f, date: e.target.value }))} required />
          </div>
          <div className="space-y-1">
            <Label>شرح درمان *</Label>
            <Textarea value={tForm.description} onChange={e => setTForm(f => ({ ...f, description: e.target.value }))} required rows={3} />
          </div>
          <div className="space-y-1">
            <Label>هزینه (تومان) *</Label>
            <Input type="number" value={tForm.cost} onChange={e => setTForm(f => ({ ...f, cost: e.target.value }))} required min="0" />
          </div>
          {appointments.length > 0 && (
            <div className="space-y-1">
              <Label>نوبت مرتبط (اختیاری)</Label>
              <select
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-[Vazirmatn]"
                value={tForm.appointment}
                onChange={e => setTForm(f => ({ ...f, appointment: e.target.value }))}
              >
                <option value="">بدون نوبت</option>
                {appointments.map(a => (
                  <option key={a.id} value={a.id}>{a.date} — {SERVICE_LABELS[a.service_type]}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => setTreatmentDialog(false)}>انصراف</Button>
            <Button type="submit" disabled={saving}>{saving ? 'در حال ذخیره...' : 'ذخیره'}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
