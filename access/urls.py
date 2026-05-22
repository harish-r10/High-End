from django.urls import path
from .views import RolePermissionsView, TogglePermissionView

urlpatterns = [
    path('permissions/',                   RolePermissionsView.as_view()),
    path('permissions/<str:role>/',        RolePermissionsView.as_view()),
    path('permissions/<str:role>/toggle/', TogglePermissionView.as_view()),
]
