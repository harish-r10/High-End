from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404

from .models import Profile
from .serializers import (
    RegisterSerializer, ProfileSerializer,
    UpdateProfileSerializer, ChangePasswordSerializer,
    AccountListSerializer, AccountRoleSerializer,
)

# Roles that can view the Access Control panel
ACCESS_CONTROL_ROLES = ['Super Admin', 'Admin', 'Executive']


def get_requester_role(request):
    """Return the role of the currently authenticated user."""
    profile = getattr(request.user, 'profile', None)
    return profile.role if profile else ''


# ══════════════════════════════════════════════════════════
# AUTH VIEWS
# ══════════════════════════════════════════════════════════

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        s = RegisterSerializer(data=request.data)
        if s.is_valid():
            s.save()
            return Response({'message': 'Account created successfully.'}, status=201)
        return Response(s.errors, status=400)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email    = request.data.get('email', '').strip()
        password = request.data.get('password', '')
        if not email or not password:
            return Response({'error': 'Email and password are required.'}, status=400)

        user = authenticate(username=email, password=password)
        if not user:
            return Response({'error': 'Incorrect email or password.'}, status=401)

        # Block suspended users — return distinctive error key so frontend
        # can show the dedicated suspended screen instead of a generic error
        profile = getattr(user, 'profile', None)
        if profile and profile.is_suspended:
            return Response(
                {
                    'error':   'suspended',
                    'message': 'Your account has been suspended. Contact your Super Admin.',
                },
                status=403,
            )

        refresh = RefreshToken.for_user(user)
        return Response({
            'access':  str(refresh.access_token),
            'refresh': str(refresh),
            'user': {
                'id':    user.id,       # used by Access Control to identify own account
                'name':  user.get_full_name() or user.username,
                'email': user.email,
                'role':  profile.role if profile else 'User',
            }
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            token = RefreshToken(request.data.get('refresh'))
            token.blacklist()
            return Response({'message': 'Logged out successfully.'})
        except TokenError:
            return Response({'error': 'Invalid or expired token.'}, status=400)


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = getattr(request.user, 'profile', None)
        if not profile:
            return Response({'error': 'Profile not found.'}, status=404)
        # If suspended mid-session, return 403 with the suspended key so
        # apiFetch in api.js can intercept and redirect to login
        if profile.is_suspended:
            return Response(
                {'error': 'suspended', 'message': 'Your account has been suspended.'},
                status=403,
            )
        return Response(ProfileSerializer(profile).data)

    def patch(self, request):
        profile = getattr(request.user, 'profile', None)
        if not profile:
            return Response({'error': 'Profile not found.'}, status=404)
        s = UpdateProfileSerializer(
            profile, data=request.data, partial=True, context={'request': request}
        )
        if s.is_valid():
            s.update(profile, s.validated_data)
            return Response({'message': 'Profile updated.'})
        return Response(s.errors, status=400)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        s = ChangePasswordSerializer(data=request.data)
        if not s.is_valid():
            return Response(s.errors, status=400)
        user = request.user
        if not user.check_password(s.validated_data['old_password']):
            return Response({'error': 'Current password is incorrect.'}, status=400)
        user.set_password(s.validated_data['new_password'])
        user.save()
        return Response({'message': 'Password updated successfully.'})


class DeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        request.user.delete()
        # 204 No Content — api.js handles this correctly
        return Response(status=status.HTTP_204_NO_CONTENT)


# ══════════════════════════════════════════════════════════
# ACCOUNT MANAGEMENT (Access Control panel)
# ══════════════════════════════════════════════════════════

class AccountListView(APIView):
    """
    GET /api/auth/accounts/
    Returns all registered PulseHR login accounts with role + suspended status.
    Only accessible by Super Admin, Admin, and Executive.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if get_requester_role(request) not in ACCESS_CONTROL_ROLES:
            return Response(
                {'error': 'You do not have permission to view accounts.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        profiles = (
            Profile.objects
            .select_related('user')
            .all()
            .order_by('user__first_name', 'user__last_name')
        )
        return Response(AccountListSerializer(profiles, many=True).data)


class AccountRoleUpdateView(APIView):
    """
    PATCH /api/auth/accounts/<user_id>/role/
    Updates the role of a specific login account.
    Only Super Admin can change roles. Cannot change own role.
    """
    permission_classes = [IsAuthenticated]

    def patch(self, request, user_id):
        if get_requester_role(request) != 'Super Admin':
            return Response(
                {'error': 'Only Super Admin can change user roles.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if request.user.id == int(user_id):
            return Response(
                {'error': 'You cannot change your own role.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target_user    = get_object_or_404(User, id=user_id)
        target_profile = get_object_or_404(Profile, user=target_user)

        s = AccountRoleSerializer(data=request.data)
        if not s.is_valid():
            return Response(s.errors, status=400)

        target_profile.role = s.validated_data['role']
        target_profile.save()
        return Response(AccountListSerializer(target_profile).data)


class AccountSuspendView(APIView):
    """
    PATCH /api/auth/accounts/<user_id>/suspend/
    Toggles suspension on a login account.
    Only Super Admin can suspend/unsuspend. Cannot suspend self.
    Suspended users cannot log in and get 403 on profile fetch (mid-session).
    """
    permission_classes = [IsAuthenticated]

    def patch(self, request, user_id):
        if get_requester_role(request) != 'Super Admin':
            return Response(
                {'error': 'Only Super Admin can suspend accounts.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if request.user.id == int(user_id):
            return Response(
                {'error': 'You cannot suspend your own account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target_user    = get_object_or_404(User, id=user_id)
        target_profile = get_object_or_404(Profile, user=target_user)

        target_profile.is_suspended = not target_profile.is_suspended
        target_profile.save()
        return Response(AccountListSerializer(target_profile).data)


class AccountRemoveView(APIView):
    """
    DELETE /api/auth/accounts/<user_id>/remove/
    Permanently deletes a login account. User must sign up again to access.
    Only Super Admin can remove accounts. Cannot remove self.
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, user_id):
        if get_requester_role(request) != 'Super Admin':
            return Response(
                {'error': 'Only Super Admin can remove accounts.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if request.user.id == int(user_id):
            return Response(
                {'error': 'You cannot remove your own account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target_user = get_object_or_404(User, id=user_id)
        target_user.delete()    # cascades to Profile automatically
        return Response(status=status.HTTP_204_NO_CONTENT)