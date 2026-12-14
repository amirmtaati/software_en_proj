from collections import Counter
from datetime import timedelta

from django.db.models import Sum
from django.utils import timezone
from rest_framework import serializers

from .models import Appointment, Treatment


def by_service(visit):
    return visit.get_service_type_display()


def by_shift(visit):
    return 'صبح' if visit.time.hour < 12 else 'بعدازظهر'


GROUPS = {'service': by_service, 'shift': by_shift}


class ReportRange(serializers.Serializer):
    days = serializers.ChoiceField(choices=[1, 7, 30], default=7)
    group = serializers.ChoiceField(choices=list(GROUPS), default='service')


def activity_report(days, group):
    end = timezone.localdate()
    start = end - timedelta(days=days - 1)
    visits = Appointment.objects.filter(date__range=(start, end), status='completed')
    treatments = Treatment.objects.filter(date__range=(start, end))
    group_key = GROUPS[group]
    counts = Counter(group_key(visit) for visit in visits)
    return {
        'start': start,
        'end': end,
        'patients': len({visit.patient_id for visit in visits}),
        'completed': len(visits),
        'income': treatments.aggregate(total=Sum('cost'))['total'] or 0,
        'groups': [{'label': key, 'count': count} for key, count in counts.most_common()],
    }
