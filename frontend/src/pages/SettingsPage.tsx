import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { Building2, KeyRound, Stethoscope } from 'lucide-react'
import { toast } from 'sonner'
import api, { errorMessage } from '@/api/client'
import type { ClinicSettings, SettingsContext } from '@/components/Layout'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export default function SettingsPage() {
  const { settings, setSettings, error } = useOutletContext<SettingsContext>()
  if (error) return <p role="alert">{error} <Button variant="link" onClick={() => window.location.reload()}>تلاش دوباره</Button></p>
  if (!settings) return <p role="status">در حال دریافت تنظیمات…</p>
  return <section className="max-w-5xl space-y-6">
    <h1 className="text-2xl font-bold">تنظیمات</h1>
    <div className="grid xl:grid-cols-[3fr_2fr] items-start gap-5">
      <Profile settings={settings} onSave={setSettings} />
      <Account username={settings.username} />
    </div>
  </section>
}

interface ProfileProps {
  settings: ClinicSettings
  onSave: (value: ClinicSettings) => void
}

function Profile({ settings, onSave }: ProfileProps) {
  const [saving, setSaving] = useState(false)
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setSaving(true)
    try {
      const { data } = await api.put<ClinicSettings>('/settings/', values)
      onSave(data)
      localStorage.setItem('full_name', data.first_name + ' ' + data.last_name)
      toast.success('اطلاعات پزشک و مطب ذخیره شد')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  function field(name: keyof ClinicSettings, title: string, maxLength: number, type = 'text') {
    return <label className="block space-y-1.5 text-sm">
      <span>{title}</span>
      <Input name={name} defaultValue={settings[name]} type={type} dir="auto" maxLength={maxLength}
        required={['first_name', 'last_name', 'clinic_name'].includes(name)} />
    </label>
  }

  return <Card className="p-5 sm:p-6">
    <form onSubmit={save}>
      <fieldset disabled={saving} className="space-y-5">
        <CardTitle className="flex items-center gap-2"><Stethoscope className="text-teal-700" />اطلاعات پزشک</CardTitle>
        <div className="grid sm:grid-cols-2 gap-4">
          {field('first_name', 'نام', 150)}
          {field('last_name', 'نام خانوادگی', 150)}
          {field('specialty', 'تخصص', 100)}
          {field('license_number', 'شماره نظام پزشکی', 40)}
        </div>
        {field('email', 'ایمیل پزشک', 254, 'email')}
        <CardTitle className="flex items-center gap-2 border-t pt-5"><Building2 className="text-teal-700" />اطلاعات مطب</CardTitle>
        <div className="grid sm:grid-cols-2 gap-4">
          {field('clinic_name', 'نام مطب', 120)}
          {field('phone', 'تلفن مطب', 30, 'tel')}
        </div>
        {field('address', 'نشانی مطب', 300)}
        <p className="text-xs leading-6 text-slate-500">نام مطب در صفحه ورود نمایش داده می‌شود. مشخصات پزشک و اطلاعات تماس مطب روی گزارش چاپی و پرونده چاپی بیمار درج می‌شود.</p>
        <Button>{saving ? 'در حال ذخیره…' : 'ذخیره اطلاعات'}</Button>
      </fieldset>
    </form>
  </Card>
}

function Account({ username }: { username: string }) {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setSaving(true)
    try {
      await api.put('/auth/account/', fields)
      localStorage.removeItem('token')
      localStorage.removeItem('full_name')
      toast.success('حساب به‌روز شد. دوباره وارد شوید.')
      navigate('/login', { replace: true })
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return <Card className="p-5 sm:p-6">
    <form onSubmit={save}>
      <fieldset disabled={saving} className="space-y-5 text-sm">
        <CardTitle className="flex items-center gap-2"><KeyRound className="text-teal-700" />حساب مدیر</CardTitle>
        <label className="block">نام کاربری
          <Input className="mt-1.5" dir="auto" required name="username" maxLength={150} autoComplete="username" defaultValue={username} />
        </label>
        <label className="block">رمز عبور فعلی
          <Input className="mt-1.5" dir="ltr" required name="current_password" type="password" autoComplete="current-password" />
        </label>
        <label className="block">رمز عبور جدید
          <Input className="mt-1.5" dir="ltr" name="new_password" type="password" minLength={8} autoComplete="new-password" />
        </label>
        <label className="block">تکرار رمز عبور جدید
          <Input className="mt-1.5" dir="ltr" name="confirmation" type="password" autoComplete="new-password" />
        </label>
        <p className="text-xs leading-6 text-slate-500">رمز جدید باید دست‌کم ۸ نویسه داشته باشد. برای تغییر نام کاربری به‌تنهایی، دو کادر آخر را خالی بگذارید. پس از ذخیره باید دوباره وارد شوید.</p>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <Button variant="outline">{saving ? 'در حال ذخیره…' : 'ذخیره و ورود دوباره'}</Button>
      </fieldset>
    </form>
  </Card>
}
