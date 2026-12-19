from django.conf import settings
from django.http import FileResponse
from django.urls import re_path

from .urls import urlpatterns as backend_urls


def frontend(request):
    return FileResponse((settings.BASE_DIR / 'dist' / 'index.html').open('rb'))


urlpatterns = [
    *backend_urls,
    re_path(r'^(?!(?:api|admin|assets|static)(?:/|$)).*$', frontend),
]
