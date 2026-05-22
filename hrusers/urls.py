from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import HRUserViewSet

router = DefaultRouter()
router.register('', HRUserViewSet, basename='hruser')

urlpatterns = [path('', include(router.urls))]
