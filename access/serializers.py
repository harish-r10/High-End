from rest_framework import serializers
from .models import RolePermission


class RolePermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model  = RolePermission
        fields = ['id', 'role', 'permissions', 'full_access']
        read_only_fields = ['role', 'full_access']
