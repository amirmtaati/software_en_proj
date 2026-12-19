from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Appointment, Patient, Treatment


class ClinicTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(User.objects.create_user('doctor'))
        self.today = timezone.localdate()
        self.patient = Patient.objects.create(first_name='علی', last_name='رضایی', phone='123', gender='male')
        self.booking = dict(patient=self.patient.pk, date=self.today, time='10:00', service_type='checkup')

    def visit(self, **changes):
        response = self.client.post('/api/appointments/', {**self.booking, **changes}, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        return response.data['id']

    def test_optional_birth_and_persian_search(self):
        data = dict(first_name='مینا', last_name='کریمی', gender='female', phone='۰۹۱۲۳', birth_date='')
        result = self.client.post('/api/patients/', data, format='json')
        self.assertEqual(result.status_code, 201)
        self.assertIsNone(result.data['birth_date'])
        for term in ('مینا کریمی', '۰۹۱۲۳', '09123'):
            self.assertEqual(len(self.client.get('/api/patients/', {'search': term}).data), 1)

    def test_conflict_cancel_and_rebook(self):
        pk = self.visit()
        self.assertEqual(self.client.post('/api/appointments/', self.booking).status_code, 400)
        url = f'/api/appointments/{pk}/'
        self.assertEqual(self.client.patch(url, {'status': 'cancelled'}).status_code, 200)
        self.assertEqual(self.client.patch(url + 'complete/').status_code, 400)
        self.visit()

    def test_booking_price_is_optional_and_separate_from_income(self):
        pk = self.visit(price='1250000')
        url = f'/api/appointments/{pk}/'
        self.assertEqual(self.client.get(url).data['price'], '1250000')
        for invalid in ('-1', '2.5', '1000000000000'):
            self.assertEqual(self.client.patch(url, {'price': invalid}).status_code, 400)
        self.client.patch(url + 'complete/')
        self.assertEqual(self.client.get(url).data['price'], '1250000')
        self.assertEqual(self.client.get('/api/dashboard/stats/').data['today_income'], 0)
        for value in ('0', None):
            response = self.client.patch(url, {'price': value}, format='json')
            self.assertEqual(response.data['price'], value)

    def test_distinct_daily_patients(self):
        self.visit()
        self.visit(time='11:00')
        self.visit(time='12:00', status='cancelled')
        stats = self.client.get('/api/dashboard/stats/').data
        self.assertEqual((stats['today_patients'], stats['today_appointments']), (1, 2))

    def test_link_to_completed_visit_and_validate_tooth(self):
        pk = self.visit()
        data = dict(patient=self.patient.pk, appointment=pk, description='ترمیم', tooth=26, cost=300, date=self.today)
        url = '/api/treatments/'
        self.assertEqual(self.client.post(url, data).status_code, 400)
        self.client.patch(f'/api/appointments/{pk}/complete/')
        other = Patient.objects.create(first_name='رضا', last_name='کریمی', gender='male', phone='456')
        for change in ({'patient': other.pk}, {'cost': -1}, {'tooth': 19}):
            self.assertEqual(self.client.post(url, {**data, **change}).status_code, 400)
        self.assertEqual(self.client.post(url, data).status_code, 201)
        self.assertEqual(Treatment.objects.get().tooth, 26)
        self.assertEqual(self.client.patch(f'/api/appointments/{pk}/', {'patient': other.pk}).status_code, 400)

    def test_report_period_and_grouping(self):
        self.visit(status='completed')
        self.visit(status='completed', time='15:00')
        self.visit(status='completed', date=self.today - timedelta(days=7))
        Treatment.objects.create(patient=self.patient, description='معاینه', cost=300, date=self.today)
        report = self.client.get('/api/report/?days=7').data
        self.assertEqual((report['patients'], report['completed'], report['income']), (1, 2, 300))
        self.assertEqual(len(report['groups']), 1)
        shifts = self.client.get('/api/report/?group=shift').data
        self.assertEqual(len(shifts['groups']), 2)
        self.assertEqual(self.client.get('/api/report/?days=30').data['completed'], 3)
        self.assertEqual(self.client.get('/api/report/?days=0').status_code, 400)

    def test_archive_releases_open_slots(self):
        pk = self.visit()
        self.client.delete(f'/api/patients/{self.patient.pk}/')
        self.assertEqual(Appointment.objects.get(pk=pk).status, 'cancelled')
        self.assertEqual(self.client.get('/api/appointments/').data, [])

    def test_reports_require_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/report/').status_code, 401)

    def test_cancelled_visit_must_be_rescheduled_before_completion(self):
        pk = self.visit(status='cancelled')
        url = f'/api/appointments/{pk}/'
        change = {**self.booking, 'status': 'completed'}
        self.assertEqual(self.client.put(url, change, format='json').status_code, 400)
        self.assertEqual(self.client.patch(url, {'status': 'completed'}).status_code, 400)
        self.assertEqual(self.client.patch(url, {'status': 'scheduled'}).status_code, 200)
        self.assertEqual(self.client.patch(url + 'complete/').status_code, 200)

    def test_patient_edit_cannot_skip_archive(self):
        pk = self.visit()
        url = f'/api/patients/{self.patient.pk}/'
        result = self.client.patch(url, {'is_active': False, 'first_name': 'سارا'}, format='json')
        self.assertTrue(result.data['is_active'])
        self.assertEqual(result.data['first_name'], 'سارا')
        self.client.delete(url)
        self.assertEqual(Appointment.objects.get(pk=pk).status, 'cancelled')

    def test_selected_day_and_cost_correction(self):
        day = self.today - timedelta(days=1)
        self.visit(date=day)
        self.visit(date=day, time='11:00', status='completed')
        self.visit(date=day, time='12:00', status='cancelled')
        self.visit()
        treatment = Treatment.objects.create(patient=self.patient, description='ترمیم', date=day, cost=100)
        Treatment.objects.create(patient=self.patient, description='معاینه', date=self.today, cost=500)
        url = '/api/dashboard/stats/'
        stats = self.client.get(url, {'date': day}).data
        self.assertEqual(stats['today_patients'], 1)
        self.assertEqual(stats['today_appointments'], 2)
        self.assertEqual(stats['tomorrow_appointments'], 1)
        self.assertEqual(stats['today_income'], 100)
        rows = self.client.get('/api/treatments/', {'date': day}).data
        self.assertEqual([row['id'] for row in rows], [treatment.pk])
        self.client.patch(f'/api/treatments/{treatment.pk}/', {'cost': 200}, format='json')
        self.assertEqual(self.client.get(url, {'date': day}).data['today_income'], 200)
        self.assertEqual(self.client.get(url).data['today_income'], 500)
        self.assertEqual(self.client.get('/api/report/').data['income'], 700)

    def test_invalid_date_filter(self):
        for path in ('dashboard/stats', 'appointments', 'treatments'):
            response = self.client.get(f'/api/{path}/', {'date': '2026-02-31'})
            self.assertEqual(response.status_code, 400)

    def test_doctor_name_persists_without_changing_login(self):
        url = '/api/auth/profile/'
        name = {'first_name': 'مینا', 'last_name': 'کریمی'}
        self.assertEqual(self.client.put(url, {**name, 'username': 'other'}).status_code, 200)
        self.assertEqual(self.client.get(url).data, name)
        self.assertEqual(User.objects.get().username, 'doctor')
        self.assertEqual(self.client.put(url, {**name, 'first_name': ' '}).status_code, 400)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(url).status_code, 401)


class SettingsTests(APITestCase):
    def setUp(self):
        self.doctor = User.objects.create_user('doctor', password='initial-course-login')
        self.client.force_authenticate(self.doctor)

    def test_profile_and_public_name(self):
        url = '/api/settings/'
        data = self.client.get(url).data
        self.assertEqual(data['clinic_name'], 'مطب دندانپزشکی')
        data.update(first_name='علی', last_name='رضایی', clinic_name='لبخند',
                    phone='۰۲۱', specialty='ارتودنسی', license_number='123',
                    address='تهران', email='example@example.org')
        self.assertEqual(self.client.put(url, data, format='json').status_code, 200)
        self.assertEqual(self.client.get(url).data, data)
        invalid = {**data, 'clinic_name': ' ', 'first_name': 'سارا'}
        self.assertEqual(self.client.put(url, invalid, format='json').status_code, 400)
        self.assertEqual(self.client.get(url).data, data)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/branding/').data, {'clinic_name': 'لبخند'})
        self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(self.client.put('/api/auth/account/', {}).status_code, 401)

    def test_credentials_require_confirmation_and_new_login(self):
        from rest_framework.authtoken.models import Token

        token = Token.objects.create(user=self.doctor)
        self.client.force_authenticate(None)
        self.client.credentials(HTTP_AUTHORIZATION='Token ' + token.key)
        url = '/api/auth/account/'
        data = dict(username='dentist', current_password='initial-course-login',
                    new_password='fresh-course-login', confirmation='fresh-course-login')
        for change in ({'current_password': 'wrong'}, {'confirmation': 'different'},
                       {'new_password': 'abc', 'confirmation': 'abc'}, {'username': 'bad name'}):
            self.assertEqual(self.client.put(url, {**data, **change}, format='json').status_code, 400)
        self.assertEqual(self.client.put(url, data, format='json').status_code, 204)
        self.assertEqual(self.client.get('/api/settings/').status_code, 401)
        self.client.credentials()
        login = {'username': 'dentist', 'password': data['new_password']}
        self.assertEqual(self.client.post('/api/auth/login/', login).status_code, 200)

    def test_rename_and_reseed_keep_single_doctor(self):
        from django.core.management import call_command
        from io import StringIO

        data = {'username': 'dentist', 'current_password': 'initial-course-login'}
        self.assertEqual(self.client.put('/api/auth/account/', data, format='json').status_code, 204)
        call_command('seed', stdout=StringIO())
        doctor = User.objects.get()
        self.assertEqual(doctor.username, 'dentist')
        self.assertTrue(doctor.check_password(data['current_password']))
