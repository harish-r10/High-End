from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404

from .models import HRUser, HRUserAttr, HRUserFile
from .serializers import (
    HRUserSerializer, HRUserWriteSerializer,
    HRUserAttrSerializer, HRUserFileSerializer,
)


class HRUserViewSet(viewsets.ModelViewSet):
    queryset           = HRUser.objects.all()
    permission_classes = [IsAuthenticated]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return HRUserWriteSerializer
        return HRUserSerializer

    def get_serializer_context(self):
        return {'request': self.request}

    def list(self, request, *args, **kwargs):
        """Return all users with attrs and files."""
        qs = self.get_queryset()
        s  = HRUserSerializer(qs, many=True, context={'request': request})
        return Response(s.data)

    def retrieve(self, request, *args, **kwargs):
        user = self.get_object()
        s = HRUserSerializer(user, context={'request': request})
        return Response(s.data)

    def partial_update(self, request, *args, **kwargs):
        """PATCH — write via HRUserWriteSerializer, respond with full HRUserSerializer."""
        user = self.get_object()
        s = HRUserWriteSerializer(user, data=request.data, partial=True)
        if s.is_valid():
            s.save()
            return Response(HRUserSerializer(user, context={'request': request}).data)
        return Response(s.errors, status=status.HTTP_400_BAD_REQUEST)

    # ── Block / Unblock ──────────────────────────────────────
    @action(detail=True, methods=['patch'])
    def toggle_block(self, request, pk=None):
        user = self.get_object()
        user.status = 'inactive' if user.status == 'active' else 'active'
        user.save()
        return Response({'status': user.status})

    # ── Photo upload ─────────────────────────────────────────
    @action(detail=True, methods=['post'], parser_classes=[MultiPartParser])
    def upload_photo(self, request, pk=None):
        user  = self.get_object()
        photo = request.FILES.get('photo')
        if not photo:
            return Response({'error': 'No photo provided.'}, status=400)
        user.photo = photo
        user.save()
        url = request.build_absolute_uri(user.photo.url)
        return Response({'photo': url})

    @action(detail=True, methods=['delete'])
    def remove_photo(self, request, pk=None):
        user = self.get_object()
        if user.photo:
            user.photo.delete(save=True)
        return Response({'message': 'Photo removed.'})

    # ── Custom attributes ────────────────────────────────────
    @action(detail=True, methods=['get'])
    def attrs(self, request, pk=None):
        user = self.get_object()
        s = HRUserAttrSerializer(user.attrs.all(), many=True)
        return Response(s.data)

    @action(detail=True, methods=['post'])
    def add_attr(self, request, pk=None):
        user = self.get_object()
        s = HRUserAttrSerializer(data=request.data)
        if s.is_valid():
            s.save(user=user)
            return Response(s.data, status=201)
        return Response(s.errors, status=400)

    @action(detail=True, methods=['patch'], url_path='update_attr/(?P<attr_id>[^/.]+)')
    def update_attr(self, request, pk=None, attr_id=None):
        attr = get_object_or_404(HRUserAttr, id=attr_id, user_id=pk)
        s = HRUserAttrSerializer(attr, data=request.data, partial=True)
        if s.is_valid():
            s.save()
            return Response(s.data)
        return Response(s.errors, status=400)

    @action(detail=True, methods=['delete'], url_path='delete_attr/(?P<attr_id>[^/.]+)')
    def delete_attr(self, request, pk=None, attr_id=None):
        attr = get_object_or_404(HRUserAttr, id=attr_id, user_id=pk)
        attr.delete()
        return Response(status=204)

    # ── File links ───────────────────────────────────────────
    @action(detail=True, methods=['get'])
    def files(self, request, pk=None):
        user = self.get_object()
        s = HRUserFileSerializer(user.files.all(), many=True)
        return Response(s.data)

    @action(detail=True, methods=['post'])
    def add_file(self, request, pk=None):
        user = self.get_object()
        s = HRUserFileSerializer(data=request.data)
        if s.is_valid():
            s.save(user=user)
            return Response(s.data, status=201)
        return Response(s.errors, status=400)

    @action(detail=True, methods=['patch'], url_path='update_file/(?P<file_id>[^/.]+)')
    def update_file(self, request, pk=None, file_id=None):
        f = get_object_or_404(HRUserFile, id=file_id, user_id=pk)
        s = HRUserFileSerializer(f, data=request.data, partial=True)
        if s.is_valid():
            s.save()
            return Response(s.data)
        return Response(s.errors, status=400)

    @action(detail=True, methods=['delete'], url_path='delete_file/(?P<file_id>[^/.]+)')
    def delete_file(self, request, pk=None, file_id=None):
        f = get_object_or_404(HRUserFile, id=file_id, user_id=pk)
        f.delete()
        return Response(status=204)