from datetime import date, timedelta
from django.contrib.auth import authenticate
from django.db.models import Sum, Q
from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token

from .models import Patient, Appointment, Treatment
from .serializers import PatientSerializer, AppointmentSerializer, TreatmentSerializer


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    username = request.data.get('username')
    password = request.data.get('password')
    user = authenticate(username=username, password=password)
    if user:
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'full_name': user.get_full_name() or user.username})
    return Response({'error': 'نام کاربری یا رمز عبور اشتباه است'}, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['POST'])
def logout_view(request):
    request.user.auth_token.delete()
    return Response({'message': 'خروج موفق'})


@api_view(['GET'])
def dashboard_stats(request):
    today = date.today()
    tomorrow = today + timedelta(days=1)

    today_appointments = Appointment.objects.filter(date=today, patient__is_active=True)
    today_patient_ids = today_appointments.values_list('patient_id', flat=True).distinct()
    today_income = Treatment.objects.filter(date=today).aggregate(total=Sum('cost'))['total'] or 0

    return Response({
        'today_patients': today_patient_ids.count(),
        'today_appointments': today_appointments.count(),
        'tomorrow_appointments': Appointment.objects.filter(date=tomorrow).count(),
        'today_income': today_income,
        'today_appointments_list': AppointmentSerializer(today_appointments, many=True).data,
    })


class PatientViewSet(viewsets.ModelViewSet):
    serializer_class = PatientSerializer

    def get_queryset(self):
        qs = Patient.objects.filter(is_active=True)
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(phone__icontains=search)
            )
        return qs

    def destroy(self, request, *args, **kwargs):
        patient = self.get_object()
        patient.is_active = False
        patient.save()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AppointmentViewSet(viewsets.ModelViewSet):
    serializer_class = AppointmentSerializer

    def get_queryset(self):
        qs = Appointment.objects.select_related('patient')
        date_filter = self.request.query_params.get('date')
        patient_id = self.request.query_params.get('patient')
        status_filter = self.request.query_params.get('status')
        if date_filter:
            qs = qs.filter(date=date_filter)
        if patient_id:
            qs = qs.filter(patient_id=patient_id)
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    @action(detail=True, methods=['patch'])
    def complete(self, request, pk=None):
        appt = self.get_object()
        appt.status = 'completed'
        appt.save()
        return Response(AppointmentSerializer(appt).data)


class TreatmentViewSet(viewsets.ModelViewSet):
    serializer_class = TreatmentSerializer

    def get_queryset(self):
        qs = Treatment.objects.select_related('patient', 'appointment')
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            qs = qs.filter(patient_id=patient_id)
        return qs
