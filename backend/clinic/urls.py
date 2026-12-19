from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import preferences, views

router = DefaultRouter()
router.register('patients', views.PatientViewSet, basename='patient')
router.register('appointments', views.AppointmentViewSet, basename='appointment')
router.register('treatments', views.TreatmentViewSet, basename='treatment')

urlpatterns = [
    path('branding/', preferences.branding),
    path('settings/', preferences.settings_view),
    path('auth/account/', preferences.account),
    path('auth/login/', views.login_view),
    path('auth/profile/', views.profile),
    path('auth/logout/', views.logout_view),
    path('report/', views.report),
    path('dashboard/stats/', views.dashboard_stats),
    path('', include(router.urls)),
]
