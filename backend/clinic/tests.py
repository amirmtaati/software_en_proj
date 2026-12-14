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
