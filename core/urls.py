from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/',           admin.site.urls),
    path('api/auth/',        include('accounts.urls')),
    path('api/users/',       include('hrusers.urls')),
    path('api/saas/',        include('saas.urls')),
    path('api/joinees/',     include('joinees.urls')),
    path('api/access/',      include('access.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
