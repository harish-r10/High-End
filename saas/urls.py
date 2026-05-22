from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ToolViewSet, CustomColumnViewSet

router = DefaultRouter()
router.register('columns', CustomColumnViewSet, basename='saas-column')
router.register('tools',   ToolViewSet,         basename='saas-tool')

urlpatterns = [path('', include(router.urls))]
