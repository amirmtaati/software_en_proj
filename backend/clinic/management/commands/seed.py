from datetime import timedelta, time
from django.db import transaction
from django.utils import timezone
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from clinic.models import Patient, Appointment, Treatment


class Command(BaseCommand):
    help = 'Seed initial data: doctor account + sample patients/appointments'

    def add_arguments(self, parser):
        parser.add_argument('--demo', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        # Create doctor user
        if not User.objects.filter(username='doctor').exists():
            User.objects.create_superuser(
                username='doctor',
                password='doctor123',
                first_name='دکتر',
                last_name='دندانپزشک',
                email='doctor@clinic.local',
            )
            self.stdout.write(self.style.SUCCESS('کاربر doctor ساخته شد'))
        else:
            self.stdout.write('کاربر doctor از قبل وجود دارد')

        # Sample patients
        patients_data = [
            {'first_name': 'علی', 'last_name': 'احمدی', 'phone': '09121234567', 'gender': 'male', 'notes': 'حساسیت به پنی‌سیلین'},
            {'first_name': 'فاطمه', 'last_name': 'محمدی', 'phone': '09351234567', 'gender': 'female', 'notes': ''},
            {'first_name': 'رضا', 'last_name': 'کریمی', 'phone': '09031234567', 'gender': 'male', 'notes': 'فشار خون بالا'},
            {'first_name': 'مریم', 'last_name': 'حسینی', 'phone': '09131234567', 'gender': 'female', 'notes': ''},
            {'first_name': 'حسن', 'last_name': 'رضایی', 'phone': '09221234567', 'gender': 'male', 'notes': 'دیابت نوع ۲'},
        ]

        patients = []
        for pd in patients_data:
            p, created = Patient.objects.get_or_create(phone=pd['phone'], defaults=pd)
            patients.append(p)
            if created:
                self.stdout.write(f"  بیمار {p} ساخته شد")

        today = timezone.localdate()
        tomorrow = today + timedelta(days=1)

        # Today appointments
        appt_data = [
            {'patient': patients[0], 'date': today, 'time': time(9, 0), 'service_type': 'checkup', 'status': 'scheduled'},
            {'patient': patients[1], 'date': today, 'time': time(10, 30), 'service_type': 'cleaning', 'status': 'completed'},
            {'patient': patients[2], 'date': today, 'time': time(14, 0), 'service_type': 'filling', 'status': 'scheduled'},
            {'patient': patients[3], 'date': tomorrow, 'time': time(9, 30), 'service_type': 'root_canal', 'status': 'scheduled'},
            {'patient': patients[4], 'date': tomorrow, 'time': time(11, 0), 'service_type': 'surgery', 'status': 'scheduled'},
        ]

        appointments = []
        for ad in appt_data:
            a, created = Appointment.objects.get_or_create(
                patient=ad['patient'], date=ad['date'], time=ad['time'],
                defaults=ad
            )
            appointments.append(a)
            if created:
                self.stdout.write(f"  نوبت {a} ساخته شد")

        # Sample treatment for completed appointment
        if not Treatment.objects.filter(appointment=appointments[1]).exists():
            Treatment.objects.create(
                patient=patients[1],
                appointment=appointments[1],
                description='جرم‌گیری کامل دندان‌های بالا و پایین',
                cost=800000,
                date=today,
            )
            self.stdout.write('  درمان نمونه ثبت شد')

        if options['demo']:
            self.add_history(patients, today)

        self.stdout.write(self.style.SUCCESS('داده‌های اولیه با موفقیت ثبت شدند'))
        self.stdout.write('  نام کاربری: doctor')
        self.stdout.write('  رمز عبور: doctor123')

    def add_history(self, patients, today):
        examples = [
            (2, 0, 16, 'filling', 26, 'ترمیم دندان', 950000),
            (4, 1, 9, 'checkup', 11, 'معاینه دوره‌ای', 250000),
            (6, 0, 10, 'checkup', 26, 'معاینه اولیه', 250000),
            (10, 2, 15, 'root_canal', 36, 'عصب‌کشی', 2400000),
            (18, 0, 11, 'filling', 14, 'ترمیم دندان', 850000),
        ]
        for days, index, hour, service, tooth, description, cost in examples:
            patient = patients[index]
            day = today - timedelta(days=days)
            visit, created = Appointment.objects.get_or_create(
                date=day, time=time(hour),
                defaults={'patient': patient, 'service_type': service, 'status': 'completed'},
            )
            if created:
                Treatment.objects.create(
                    patient=patient, appointment=visit, date=day,
                    tooth=tooth, description=description, cost=cost,
                )
