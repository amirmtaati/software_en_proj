import { STATUS_LABELS } from '@/api/types'
import type { Appointment } from '@/api/types'
import { Badge } from '@/components/ui/badge'

const variants = {
  scheduled: 'default',
  completed: 'success',
  cancelled: 'destructive',
} as const

export function AppointmentStatusBadge({ status }: { status: Appointment['status'] }) {
  return <Badge variant={variants[status]}>{STATUS_LABELS[status]}</Badge>
}
