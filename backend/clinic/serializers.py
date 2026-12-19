from rest_framework import serializers
from django.utils import timezone
from .models import Patient, Appointment, Treatment


class PatientSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source='__str__', read_only=True)

    def validate_birth_date(self, value):
        if value and value > timezone.localdate():
            raise serializers.ValidationError('تاریخ تولد نمی‌تواند در آینده باشد.')
        return value

    def validate_phone(self, value):
        digits = value.translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789'))
        phone = digits.replace(' ', '').replace('-', '')
        if not phone.removeprefix('+').isdigit():
            raise serializers.ValidationError('شماره تماس را با رقم وارد کنید.')
        return phone

    class Meta:
        model = Patient
        read_only_fields = ['is_active']
        fields = '__all__'

    def to_internal_value(self, data):
        if hasattr(data, "get") and data.get('birth_date') == '':
            data = data.copy()
            data['birth_date'] = None
        return super().to_internal_value(data)


class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.StringRelatedField(source='patient')
    patient = serializers.PrimaryKeyRelatedField(queryset=Patient.objects.filter(is_active=True))

    class Meta:
        model = Appointment
        fields = '__all__'

    def validate(self, attrs):
        current = self.instance
        patient = attrs.get('patient', getattr(current, 'patient', None))
        day = attrs.get('date', getattr(current, 'date', None))
        time = attrs.get('time', getattr(current, 'time', None))
        state = attrs.get('status', getattr(current, 'status', 'scheduled'))
        if current and current.status == 'cancelled' and state == 'completed':
            raise serializers.ValidationError('برای تکمیل، ابتدا نوبت لغوشده را دوباره برنامه‌ریزی کنید.')
        if current and current.treatments.exists():
            if patient != current.patient or state != 'completed':
                raise serializers.ValidationError('برای این نوبت درمان ثبت شده است.')
        if state != 'cancelled':
            reserved = Appointment.objects.filter(date=day, time=time, patient__is_active=True)
            if current:
                reserved = reserved.exclude(pk=current.pk)
            if reserved.exclude(status='cancelled').exists():
                raise serializers.ValidationError('این ساعت قبلاً رزرو شده است. ساعت دیگری انتخاب کنید.')
        return attrs


class TreatmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.StringRelatedField(source='patient')
    patient = serializers.PrimaryKeyRelatedField(queryset=Patient.objects.filter(is_active=True))

    class Meta:
        model = Treatment
        fields = '__all__'

    def validate_tooth(self, value):
        if value is not None and not (1 <= value // 10 <= 4 and 1 <= value % 10 <= 8):
            raise serializers.ValidationError('شماره دندان معتبر نیست.')
        return value

    def validate_cost(self, value):
        if value < 0:
            raise serializers.ValidationError('هزینه نمی‌تواند منفی باشد.')
        return value

    def validate(self, attrs):
        visit = attrs.get('appointment', getattr(self.instance, 'appointment', None))
        patient = attrs.get('patient', getattr(self.instance, 'patient', None))
        if visit and (visit.patient != patient or visit.status != 'completed'):
            raise serializers.ValidationError('یک نوبت انجام‌شده از همین بیمار را انتخاب کنید.')
        return attrs
