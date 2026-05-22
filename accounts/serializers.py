from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Profile


class RegisterSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=80)
    last_name  = serializers.CharField(max_length=80, allow_blank=True, default='')
    email      = serializers.EmailField()
    password   = serializers.CharField(min_length=8, write_only=True)
    role       = serializers.ChoiceField(
        choices=['Super Admin', 'Admin', 'Executive', 'User'], default='User'
    )

    def validate_email(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def create(self, validated_data):
        role = validated_data.pop('role', 'User')
        user = User.objects.create_user(
            username   = validated_data['email'],
            email      = validated_data['email'],
            password   = validated_data['password'],
            first_name = validated_data['first_name'],
            last_name  = validated_data.get('last_name', ''),
        )
        # Signal already created the profile on post_save — just update the role
        user.profile.role = role
        user.profile.save()
        return user


class ProfileSerializer(serializers.ModelSerializer):
    name  = serializers.SerializerMethodField()
    email = serializers.EmailField(source='user.email', read_only=True)
    role  = serializers.SerializerMethodField()

    class Meta:
        model  = Profile
        fields = ['name', 'email', 'role']

    def get_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def get_role(self, obj):
        return obj.role


class UpdateProfileSerializer(serializers.Serializer):
    name  = serializers.CharField(required=False)
    email = serializers.EmailField(required=False)

    def validate_email(self, value):
        user = self.context['request'].user
        if User.objects.filter(username=value).exclude(pk=user.pk).exists():
            raise serializers.ValidationError('This email is already in use.')
        return value

    def update(self, instance, validated_data):
        user = instance.user
        if 'name' in validated_data:
            parts = validated_data['name'].split(' ', 1)
            user.first_name = parts[0]
            user.last_name  = parts[1] if len(parts) > 1 else ''
        if 'email' in validated_data:
            user.email    = validated_data['email']
            user.username = validated_data['email']
        user.save()
        return instance


class ChangePasswordSerializer(serializers.Serializer):
    old_password     = serializers.CharField(write_only=True)
    new_password     = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        return data


class AccountListSerializer(serializers.ModelSerializer):
    """
    Lists all PulseHR login accounts for the Access Control panel.
    Returns id (Django User id), name, email, role and suspended status.
    """
    id           = serializers.IntegerField(source='user.id', read_only=True)
    name         = serializers.SerializerMethodField()
    email        = serializers.EmailField(source='user.email', read_only=True)
    is_suspended = serializers.BooleanField(read_only=True)

    class Meta:
        model  = Profile
        fields = ['id', 'name', 'email', 'role', 'is_suspended']

    def get_name(self, obj):
        return obj.user.get_full_name() or obj.user.username


class AccountRoleSerializer(serializers.Serializer):
    """Validates the role value when updating an account's role."""
    role = serializers.ChoiceField(choices=['Super Admin', 'Admin', 'Executive', 'User'])