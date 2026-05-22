from urllib.parse import unquote

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .models import RolePermission, ALL_PERMISSIONS, ROLE_CHOICES
from .serializers import RolePermissionSerializer

# Default permissions per role (used to seed DB on first request)
DEFAULTS = {
    'Super Admin': {'full_access': True,  'permissions': []},
    'Admin':       {'full_access': False, 'permissions': [
        'Manage Users', 'Create Users', 'Delete Users',
        'Block Users', 'New Joinee', 'View Reports', 'Manage SaaS',
    ]},
    'Executive':   {'full_access': False, 'permissions': ['View Reports']},
    'User':        {'full_access': False, 'permissions': []},
}

# Roles permitted to read and modify Access Control
ACCESS_CONTROL_ROLES = ['Super Admin', 'Admin', 'Executive']


def ensure_defaults():
    """Create RolePermission rows from defaults if they don't exist yet."""
    for role, data in DEFAULTS.items():
        RolePermission.objects.get_or_create(
            role=role,
            defaults={'permissions': data['permissions'], 'full_access': data['full_access']},
        )


def get_requester_role(request):
    """Return the role of the currently authenticated user, or empty string."""
    profile = getattr(request.user, 'profile', None)
    return profile.role if profile else ''


def check_access_permission(request):
    """
    Return None if the requester is allowed to use Access Control,
    or a 403 Response if not.
    """
    role = get_requester_role(request)
    if role not in ACCESS_CONTROL_ROLES:
        return Response(
            {'error': f'Role "{role}" does not have permission to access Access Control.'},
            status=status.HTTP_403_FORBIDDEN,
        )
    return None


class RolePermissionsView(APIView):
    """GET all role permissions / PATCH a single role's permissions."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        denied = check_access_permission(request)
        if denied:
            return denied
        ensure_defaults()
        perms = RolePermission.objects.all()
        return Response(RolePermissionSerializer(perms, many=True).data)

    def patch(self, request, role):
        denied = check_access_permission(request)
        if denied:
            return denied
        role = unquote(role)  # decode %20 → space (e.g. "Super%20Admin" → "Super Admin")
        ensure_defaults()
        try:
            rp = RolePermission.objects.get(role=role)
        except RolePermission.DoesNotExist:
            return Response({'error': 'Role not found.'}, status=404)
        if rp.full_access:
            return Response({'error': 'Super Admin permissions cannot be changed.'}, status=400)
        new_perms = request.data.get('permissions', [])
        valid = [p for p in new_perms if p in ALL_PERMISSIONS]
        rp.permissions = valid
        rp.save()
        return Response(RolePermissionSerializer(rp).data)


class TogglePermissionView(APIView):
    """Toggle a single permission on/off for a role."""
    permission_classes = [IsAuthenticated]

    def post(self, request, role):
        denied = check_access_permission(request)
        if denied:
            return denied
        role = unquote(role)  # decode %20 → space (e.g. "Super%20Admin" → "Super Admin")
        ensure_defaults()
        try:
            rp = RolePermission.objects.get(role=role)
        except RolePermission.DoesNotExist:
            return Response({'error': 'Role not found.'}, status=404)
        if rp.full_access:
            return Response({'error': 'Super Admin permissions cannot be changed.'}, status=400)

        perm    = request.data.get('permission')
        enabled = request.data.get('enabled', True)

        if perm not in ALL_PERMISSIONS:
            return Response({'error': f'Unknown permission: {perm}'}, status=400)

        perms = list(rp.permissions)
        if enabled and perm not in perms:
            perms.append(perm)
        elif not enabled and perm in perms:
            perms.remove(perm)

        rp.permissions = perms
        rp.save()
        return Response(RolePermissionSerializer(rp).data)