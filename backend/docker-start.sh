#!/bin/sh
set -eu

if [ "${CLINIC_DEMO:-}" = "1" ]; then
    export CLINIC_DATABASE="/data/demo-$(TZ=Asia/Tehran date +%F).sqlite3"
fi

python manage.py migrate --noinput
python manage.py shell -c '
import os
from django.contrib.auth.models import User
from django.core.management import call_command
if not User.objects.exists():
    call_command("seed", demo=os.environ.get("CLINIC_DEMO") == "1")
'
exec gunicorn config.wsgi:application --bind "${CLINIC_BIND:-0.0.0.0:8000}" --workers 1 --threads 4
