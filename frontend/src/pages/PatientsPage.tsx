import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { errorMessage } from '@/api/client'
import type { Patient } from '@/api/types'
import { GENDER_LABELS } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Plus, Search, Eye, Pencil, Trash2 } from 'lucide-react'

const emptyForm = { first_name: '', last_name: '', phone: '', gender: 'male', birth_date: '', address: '', notes: '' }

function PatientForm({ form, onChange }: { form: typeof emptyForm; onChange: (f: typeof emptyForm) => void }) {
  const field = (key: keyof typeof emptyForm, label: string, type = 'text', required = false) => (
    <div className="space-y-1">
      <Label>{label}{required && ' *'}</Label>
      <Input type={type} value={form[key]} onChange={e => onChange({ ...form, [key]: e.target.value })} required={required} />
    </div>
  )
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {field('first_name', 'نام', 'text', true)}
        {field('last_name', 'نام خانوادگی', 'text', true)}
      </div>
      {field('phone', 'شماره تماس', 'tel', true)}
      <div className="space-y-1">
        <Label>جنسیت *</Label>
        <Select value={form.gender} onChange={e => onChange({ ...form, gender: e.target.value })} required>
          <option value="male">مرد</option>
          <option value="female">زن</option>
          <option value="other">سایر</option>
        </Select>
      </div>
      {field('birth_date', 'تاریخ تولد', 'date')}
      <div className="space-y-1">
        <Label>آدرس</Label>
        <Textarea value={form.address} onChange={e => onChange({ ...form, address: e.target.value })} rows={2} />
      </div>
      <div className="space-y-1">
        <Label>توضیحات / سابقه پزشکی</Label>
        <Textarea value={form.notes} onChange={e => onChange({ ...form, notes: e.target.value })} rows={3} />
      </div>
    </div>
  )
}

export default function PatientsPage() {
  const navigate = useNavigate()
  const [patients, setPatients] = useState<Patient[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Patient | null>(null)
  const [form, setForm] = useState({ ...emptyForm })
  const [saving, setSaving] = useState(false)

  const fetchPatients = async (q: string, signal?: AbortSignal) => {
    setLoading(true)
    try {
      const res = await api.get<Patient[]>('/patients/', { params: { search: q }, signal })
      setPatients(res.data)
    } catch (error) {
      if (!signal?.aborted) toast.error(errorMessage(error))
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => fetchPatients(search, controller.signal), 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search])

  const openCreate = () => { setEditing(null); setForm({ ...emptyForm }); setDialogOpen(true) }
  const openEdit = (p: Patient) => {
    setEditing(p)
    setForm({ first_name: p.first_name, last_name: p.last_name, phone: p.phone, gender: p.gender, birth_date: p.birth_date || '', address: p.address, notes: p.notes })
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/patients/${editing.id}/`, form)
        toast.success('بیمار ویرایش شد')
      } else {
        await api.post('/patients/', form)
        toast.success('بیمار اضافه شد')
      }
      setDialogOpen(false)
      fetchPatients(search)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (p: Patient) => {
    if (!confirm(`پرونده ${p.full_name} بایگانی و نوبت‌های باز او لغو شود؟`)) return
    try {
      await api.delete(`/patients/${p.id}/`)
      toast.success('پرونده بایگانی شد')
      fetchPatients(search)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">بیماران</h1>
        <Button onClick={openCreate}><Plus className="h-4 w-4 ml-1" /> افزودن بیمار</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="جستجو بر اساس نام یا تلفن..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pr-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-gray-500">در حال بارگذاری...</div>
          ) : patients.length === 0 ? (
            <div className="text-center py-12 text-gray-500">بیماری یافت نشد</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200">
                  <tr className="text-gray-600">
                    <th className="text-right py-3 px-6 font-medium">نام و نام خانوادگی</th>
                    <th className="text-right py-3 px-6 font-medium">تلفن</th>
                    <th className="text-right py-3 px-6 font-medium">جنسیت</th>
                    <th className="text-right py-3 px-6 font-medium">تاریخ ثبت</th>
                    <th className="py-3 px-6"></th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map(p => (
                    <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-4 px-6 text-gray-700">
                        <span className="font-semibold text-gray-900">{p.first_name} {p.last_name}</span>
                      </td>
                      <td className="py-4 px-6 text-gray-600">{p.phone}</td>
                      <td className="py-3 px-6 text-gray-600">{GENDER_LABELS[p.gender]}</td>
                      <td className="py-3 px-6 text-gray-500">{new Date(p.created_at).toLocaleDateString('fa-IR')}</td>
                      <td className="py-3 px-6">
                        <div className="flex items-center gap-2 justify-end">
                          <Button size="icon" variant="ghost" onClick={() => navigate(`/patients/${p.id}`)} title="مشاهده">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => openEdit(p)} title="ویرایش">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => handleDelete(p)} title="بایگانی" className="text-red-500 hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </Button>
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

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title={editing ? 'ویرایش بیمار' : 'افزودن بیمار جدید'}>
        <form onSubmit={handleSave} className="space-y-4">
          <PatientForm form={form} onChange={setForm} />
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>انصراف</Button>
            <Button type="submit" disabled={saving}>{saving ? 'در حال ذخیره...' : 'ذخیره'}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
