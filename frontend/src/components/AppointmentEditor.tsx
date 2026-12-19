import { useEffect, useState } from 'react'
import { clinicDate } from '@/lib/dates'
import api, { errorMessage } from '@/api/client'
import type { Appointment, Patient } from '@/api/types'
import { SERVICE_LABELS, STATUS_LABELS } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Dialog } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Pencil, CheckCircle, XCircle } from 'lucide-react'

const emptyForm = {
  patient: '', date: '',
  time: '09:00', service_type: 'checkup', price: '', status: 'scheduled', notes: ''
}

interface EditorProps {
  editing: Appointment | null
  date: string
  onClose: () => void
  onSaved: (date: string) => void
}

export function AppointmentEditor({ editing, date, onClose, onSaved }: EditorProps) {
  const [patients, setPatients] = useState<Patient[]>([])
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(editing ? {
    patient: String(editing.patient), date: editing.date, time: editing.time.slice(0, 5),
    service_type: editing.service_type, price: editing.price ?? '', status: editing.status, notes: editing.notes,
  } : { ...emptyForm, date: date || clinicDate() })

  useEffect(() => {
    api.get<Patient[]>('/patients/').then(r => setPatients(r.data))
      .catch(error => toast.error(errorMessage(error)))
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.patient) { toast.error('بیمار را انتخاب کنید'); return }
    setSaving(true)
    try {
      const payload = { ...form, price: form.price || null }
      if (editing) {
        await api.put(`/appointments/${editing.id}/`, payload)
        toast.success('نوبت ویرایش شد')
      } else {
        await api.post('/appointments/', payload)
        toast.success('نوبت ثبت شد')
      }
      onSaved(form.date)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
      <Dialog open onClose={() => { if (!saving) onClose() }} title={editing ? 'ویرایش نوبت' : 'ثبت نوبت جدید'}>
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
            <Label htmlFor="service-price">قیمت خدمت (تومان)</Label>
            <Input id="service-price" dir="ltr" inputMode="numeric" pattern="[0-9]{0,12}"
              title="حداکثر ۱۲ رقم، بدون اعشار" placeholder="اختیاری" value={form.price}
              onChange={event => {
                const price = event.target.value.replace(/[,٬ ]/g, '')
                  .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
                  .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
                setForm(previous => ({ ...previous, price }))
              }} />
            {form.price && <p className="text-sm text-teal-700" aria-live="polite">
              {/^[0-9]{1,12}$/.test(form.price)
                ? Number(form.price).toLocaleString('fa-IR') + ' تومان'
                : 'مبلغ را با حداکثر ۱۲ رقم و بدون اعشار وارد کنید.'}
            </p>}
          </div>
          <div className="space-y-1">
            <Label>وضعیت</Label>
            <Select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {Object.entries(STATUS_LABELS).filter(([key]) => editing?.status !== 'cancelled' || key !== 'completed').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <Label>یادداشت</Label>
            <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>انصراف</Button>
            <Button type="submit" disabled={saving}>{saving ? 'در حال ذخیره...' : 'ذخیره'}</Button>
          </div>
        </form>
      </Dialog>
  )
}

interface ActionsProps {
  visit: Appointment
  onEdit: (visit: Appointment) => void
  onChange: () => void
}

export function AppointmentActions({ visit, onEdit, onChange }: ActionsProps) {
  const [busy, setBusy] = useState(false)
  async function update(status: 'completed' | 'cancelled') {
    if (status === 'cancelled' && !confirm('آیا می‌خواهید این نوبت را لغو کنید؟')) return
    setBusy(true)
    try {
      await api.patch(`/appointments/${visit.id}/`, { status })
      toast.success(status === 'completed' ? 'نوبت تکمیل شد' : 'نوبت لغو شد')
      onChange()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <div className="flex gap-1 items-center">
    <Button disabled={busy} size="icon" variant="ghost" onClick={() => onEdit(visit)} aria-label="ویرایش نوبت" title="ویرایش">
      <Pencil size={17} />
    </Button>
    {visit.status === 'scheduled' && <>
      <Button disabled={busy} size="sm" variant="ghost" className="text-teal-700 gap-1" onClick={() => update('completed')}>
        <CheckCircle size={16} /> تکمیل
      </Button>
      <Button disabled={busy} size="sm" variant="ghost" className="text-red-600 gap-1" onClick={() => update('cancelled')}>
        <XCircle size={16} /> لغو
      </Button>
    </>}
  </div>
}
