from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from .models import Joinee, JoineeAttr
from .serializers import JoineeSerializer, JoineeWriteSerializer, JoineeAttrSerializer


class JoineeViewSet(viewsets.ModelViewSet):
    queryset           = Joinee.objects.all()
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return JoineeWriteSerializer
        return JoineeSerializer

    def retrieve(self, request, *args, **kwargs):
        joinee = self.get_object()
        return Response(JoineeSerializer(joinee).data)

    def list(self, request, *args, **kwargs):
        s = JoineeSerializer(self.get_queryset(), many=True)
        return Response(s.data)

    # ── Extra attrs ──────────────────────────────────────────
    @action(detail=True, methods=['post'])
    def add_attr(self, request, pk=None):
        joinee = self.get_object()
        s = JoineeAttrSerializer(data=request.data)
        if s.is_valid():
            s.save(joinee=joinee)
            return Response(s.data, status=201)
        return Response(s.errors, status=400)

    @action(detail=True, methods=['patch'], url_path='update_attr/(?P<attr_id>[^/.]+)')
    def update_attr(self, request, pk=None, attr_id=None):
        attr = get_object_or_404(JoineeAttr, id=attr_id, joinee_id=pk)
        s = JoineeAttrSerializer(attr, data=request.data, partial=True)
        if s.is_valid():
            s.save()
            return Response(s.data)
        return Response(s.errors, status=400)

    @action(detail=True, methods=['delete'], url_path='delete_attr/(?P<attr_id>[^/.]+)')
    def delete_attr(self, request, pk=None, attr_id=None):
        attr = get_object_or_404(JoineeAttr, id=attr_id, joinee_id=pk)
        attr.delete()
        return Response(status=204)
