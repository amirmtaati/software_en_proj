from django.contrib import admin
from .models import Patient, Appointment, Treatment

admin.site.register(Patient)
admin.site.register(Appointment)
admin.site.register(Treatment)
