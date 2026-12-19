#!/bin/sh
set -eu

python manage.py migrate --noinput
python manage.py shell -c '
from django.contrib.auth.models import User
from django.core.management import call_command
if not User.objects.exists():
    call_command("seed")
'
exec gunicorn config.wsgi:application --bind "${CLINIC_BIND:-0.0.0.0:8000}" --workers 1 --threads 4
