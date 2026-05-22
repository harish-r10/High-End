from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import JoineeViewSet

router = DefaultRouter()
router.register('', JoineeViewSet, basename='joinee')

urlpatterns = [path('', include(router.urls))]
