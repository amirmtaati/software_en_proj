import { useEffect, useState } from 'react'
import { Outlet, Navigate } from 'react-router-dom'
import api, { errorMessage } from '@/api/client'
import Sidebar from './Sidebar'

export interface ClinicSettings {
  username: string
  first_name: string
  last_name: string
  specialty: string
  license_number: string
  email: string
  clinic_name: string
  phone: string
  address: string
}

export interface SettingsContext {
  settings: ClinicSettings | null
  setSettings: (settings: ClinicSettings) => void
  error: string
}

export default function Layout() {
  const token = localStorage.getItem('token')
  const [settings, setSettings] = useState<ClinicSettings | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    api.get<ClinicSettings>('/settings/', { signal: controller.signal })
      .then(response => setSettings(response.data))
      .catch(err => { if (!controller.signal.aborted) setError(errorMessage(err)) })
    return () => controller.abort()
  }, [token])

  if (!token) return <Navigate to="/login" replace />
  const fullName = settings ? [settings.first_name, settings.last_name].join(' ').trim() : ''
  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      <Sidebar fullName={fullName || settings?.username || 'پزشک'} clinicName={settings?.clinic_name} />
      <main className="lg:mr-60 p-4 md:p-8 max-w-[1500px]">
        {settings && <header className="hidden print:block border-b pb-4 mb-5">
          <h2 className="text-xl font-bold">{settings.clinic_name}</h2>
          <p>{[fullName, settings.specialty, settings.license_number && 'نظام پزشکی ' + settings.license_number].filter(Boolean).join(' · ')}</p>
          <p>{[settings.address, settings.phone].filter(Boolean).join(' · ')}</p>
        </header>}
        <Outlet context={{ settings, setSettings, error }} />
      </main>
    </div>
  )
}
