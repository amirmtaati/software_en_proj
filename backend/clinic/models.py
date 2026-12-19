from django.core.validators import MinValueValidator
from django.db import models


class Patient(models.Model):
    GENDER_CHOICES = [('male', 'مرد'), ('female', 'زن'), ('other', 'سایر')]

    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    birth_date = models.DateField(null=True, blank=True)
    address = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.first_name} {self.last_name}"


class Appointment(models.Model):
    STATUS_CHOICES = [
        ('scheduled', 'برنامه‌ریزی شده'),
        ('completed', 'انجام شده'),
        ('cancelled', 'لغو شده'),
    ]
    SERVICE_CHOICES = [
        ('checkup', 'معاینه'),
        ('cleaning', 'جرم‌گیری'),
        ('filling', 'ترمیم'),
        ('root_canal', 'عصب‌کشی'),
        ('surgery', 'جراحی'),
        ('other', 'سایر'),
    ]

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='appointments')
    date = models.DateField()
    time = models.TimeField()
    service_type = models.CharField(max_length=20, choices=SERVICE_CHOICES)
    price = models.DecimalField(
        max_digits=12, decimal_places=0, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date', 'time']

    def __str__(self):
        return f"{self.patient} - {self.date} {self.time}"


class Treatment(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='treatments')
    appointment = models.ForeignKey(
        Appointment, on_delete=models.SET_NULL, null=True, blank=True, related_name='treatments'
    )
    tooth = models.PositiveSmallIntegerField(null=True, blank=True)
    description = models.TextField()
    cost = models.DecimalField(max_digits=12, decimal_places=0)
    date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date']

    def __str__(self):
        return f"{self.patient} - {self.date} - {self.cost}"


class ClinicProfile(models.Model):
    doctor = models.OneToOneField('auth.User', on_delete=models.CASCADE)
    clinic_name = models.CharField(max_length=120, default='مطب دندانپزشکی')
    phone = models.CharField(max_length=30, blank=True)
    address = models.CharField(max_length=300, blank=True)
    specialty = models.CharField(max_length=100, blank=True)
    license_number = models.CharField(max_length=40, blank=True)
