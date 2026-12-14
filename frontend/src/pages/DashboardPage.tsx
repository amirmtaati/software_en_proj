import { useEffect, useState } from 'react'
import api from '@/api/client'
import type { DashboardStats, Appointment } from '@/api/types'
import { SERVICE_LABELS, STATUS_LABELS } from '@/api/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, Calendar, CalendarCheck, Banknote } from 'lucide-react'

function StatCard({ title, value, icon: Icon, color }: { title: string; value: string | number; icon: any; color: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{title}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
          </div>
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${color}`}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function statusBadge(status: string) {
  const map: Record<string, any> = { scheduled: 'default', completed: 'success', cancelled: 'destructive' }
  return <Badge variant={map[status] || 'default'}>{STATUS_LABELS[status]}</Badge>
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/stats/').then(r => setStats(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">در حال بارگذاری...</div>
  if (!stats) return <div className="text-red-500">خطا در بارگذاری داده‌ها</div>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">داشبورد</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="بیماران امروز" value={stats.today_patients} icon={Users} color="bg-blue-500" />
        <StatCard title="نوبت‌های امروز" value={stats.today_appointments} icon={Calendar} color="bg-green-500" />
        <StatCard title="نوبت‌های فردا" value={stats.tomorrow_appointments} icon={CalendarCheck} color="bg-orange-500" />
        <StatCard
          title="درآمد امروز (تومان)"
          value={Number(stats.today_income).toLocaleString('fa-IR')}
          icon={Banknote}
          color="bg-purple-500"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>نوبت‌های امروز</CardTitle>
        </CardHeader>
        <CardContent>
          {stats.today_appointments_list.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-8">نوبتی برای امروز ثبت نشده است</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-600">
                    <th className="text-right pb-3 font-medium">بیمار</th>
                    <th className="text-right pb-3 font-medium">ساعت</th>
                    <th className="text-right pb-3 font-medium">نوع خدمت</th>
                    <th className="text-right pb-3 font-medium">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.today_appointments_list.map((appt: Appointment) => (
                    <tr key={appt.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3">{appt.patient_name}</td>
                      <td className="py-3">{appt.time.substring(0, 5)}</td>
                      <td className="py-3">{SERVICE_LABELS[appt.service_type]}</td>
                      <td className="py-3">{statusBadge(appt.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
