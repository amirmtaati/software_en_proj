from django.contrib.auth.forms import UsernameField
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import (
    CommonPasswordValidator, MinimumLengthValidator, NumericPasswordValidator,
    UserAttributeSimilarityValidator, validate_password,
)
from django.db import transaction
from rest_framework import serializers
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import ClinicProfile


class ClinicSettings(serializers.ModelSerializer):
    first_name = serializers.CharField(source='doctor.first_name', max_length=150)
    last_name = serializers.CharField(source='doctor.last_name', max_length=150)
    email = serializers.EmailField(source='doctor.email', max_length=254, allow_blank=True)
    username = serializers.ReadOnlyField(source='doctor.username')

    class Meta:
        model = ClinicProfile
        fields = ('first_name', 'last_name', 'email', 'username', 'specialty',
                  'license_number', 'clinic_name', 'phone', 'address')

    def update(self, instance, validated_data):
        doctor = instance.doctor
        changes = validated_data.pop('doctor')
        for field, value in changes.items():
            setattr(doctor, field, value)
        doctor.save(update_fields=list(changes))
        return super().update(instance, validated_data)


@api_view(['GET'])
@permission_classes([AllowAny])
def branding(request):
    profile = ClinicProfile.objects.first() or ClinicProfile()
    return Response({'clinic_name': profile.clinic_name})


@api_view(['GET', 'PUT'])
@transaction.atomic
def settings_view(request):
    profile = ClinicProfile.objects.filter(doctor=request.user).first()
    if profile is None:
        profile = ClinicProfile(doctor=request.user)
    if request.method == 'PUT':
        form = ClinicSettings(profile, data=request.data)
        form.is_valid(raise_exception=True)
        form.save()
    return Response(ClinicSettings(profile).data)


class AccountChange(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    current_password = serializers.CharField(trim_whitespace=False, write_only=True)
    new_password = serializers.CharField(trim_whitespace=False, required=False, allow_blank=True, write_only=True)
    confirmation = serializers.CharField(trim_whitespace=False, required=False, allow_blank=True, write_only=True)

    def validate_username(self, value):
        username = UsernameField().clean(value)
        field = User._meta.get_field('username')
        field.run_validators(username)
        if User.objects.exclude(pk=self.instance.pk).filter(username=username).exists():
            raise serializers.ValidationError('این نام کاربری قبلاً ثبت شده است.')
        return username

    def validate(self, attrs):
        doctor = self.instance
        if not doctor.check_password(attrs['current_password']):
            raise serializers.ValidationError('رمز عبور فعلی درست نیست.')
        password = attrs.get('new_password', '')
        if password != attrs.get('confirmation', ''):
            raise serializers.ValidationError('رمز جدید و تکرار آن یکسان نیستند.')
        if not password and attrs['username'] == doctor.username:
            raise serializers.ValidationError('نام کاربری یا رمز عبور جدید را وارد کنید.')
        if password:
            if password == attrs['current_password']:
                raise serializers.ValidationError('رمز جدید باید با رمز فعلی متفاوت باشد.')
            doctor.username = attrs['username']
            validate_password(password, doctor, password_validators=[
                MinimumLengthValidator(), CommonPasswordValidator(),
                NumericPasswordValidator(), UserAttributeSimilarityValidator(),
            ])
        return attrs


@api_view(['PUT'])
@transaction.atomic
def account(request):
    doctor = User.objects.get(pk=request.user.pk)
    form = AccountChange(doctor, data=request.data)
    form.is_valid(raise_exception=True)
    changes = form.validated_data
    doctor.username = changes['username']
    if changes.get('new_password'):
        doctor.set_password(changes['new_password'])
    doctor.save(update_fields=['username', 'password'])
    Token.objects.filter(user=doctor).delete()
    return Response(status=204)
