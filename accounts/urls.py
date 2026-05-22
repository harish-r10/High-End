from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, LoginView, LogoutView,
    ProfileView, ChangePasswordView, DeleteAccountView,
    AccountListView, AccountRoleUpdateView,
    AccountSuspendView, AccountRemoveView,
)

urlpatterns = [
    # ── Auth ──────────────────────────────────────────────
    path('register/',                           RegisterView.as_view()),
    path('login/',                              LoginView.as_view()),
    path('logout/',                             LogoutView.as_view()),
    path('token/refresh/',                      TokenRefreshView.as_view()),
    path('profile/',                            ProfileView.as_view()),
    path('change-password/',                    ChangePasswordView.as_view()),
    path('delete-account/',                     DeleteAccountView.as_view()),

    # ── Account management (Access Control panel) ──────────
    path('accounts/',                           AccountListView.as_view()),
    path('accounts/<int:user_id>/role/',        AccountRoleUpdateView.as_view()),
    path('accounts/<int:user_id>/suspend/',     AccountSuspendView.as_view()),
    path('accounts/<int:user_id>/remove/',      AccountRemoveView.as_view()),
]