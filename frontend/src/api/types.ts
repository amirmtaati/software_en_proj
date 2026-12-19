export interface Patient {
  id: number
  first_name: string
  last_name: string
  full_name: string
  phone: string
  gender: 'male' | 'female' | 'other'
  birth_date: string | null
  address: string
  notes: string
  created_at: string
  is_active: boolean
}

export interface Appointment {
  id: number
  patient: number
  patient_name: string
  date: string
  time: string
  service_type: string
  price: string | null
  status: 'scheduled' | 'completed' | 'cancelled'
  notes: string
  created_at: string
}

export interface Treatment {
  tooth: number | null
  id: number
  patient: number
  patient_name: string
  appointment: number | null
  description: string
  cost: string
  date: string
  created_at: string
}

export interface DashboardStats {
  today_patients: number
  today_appointments: number
  tomorrow_appointments: number
  today_income: number
  today_appointments_list: Appointment[]
}

export const SERVICE_LABELS: Record<string, string> = {
  checkup: 'معاینه',
  cleaning: 'جرم‌گیری',
  filling: 'ترمیم',
  root_canal: 'عصب‌کشی',
  surgery: 'جراحی',
  other: 'سایر',
}

export const STATUS_LABELS: Record<string, string> = {
  scheduled: 'برنامه‌ریزی شده',
  completed: 'انجام شده',
  cancelled: 'لغو شده',
}

export const GENDER_LABELS: Record<string, string> = {
  male: 'مرد',
  female: 'زن',
  other: 'سایر',
}
