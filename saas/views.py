from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from .models import Tool, CustomColumn, ToolAttr
from .serializers import ToolSerializer, CustomColumnSerializer, ToolAttrSerializer


class CustomColumnViewSet(viewsets.ModelViewSet):
    """
    CRUD for custom columns.
    PUT/PATCH are intentionally disabled — column names are immutable once created.
    Deleting a column also deletes all ToolAttr values for that column (cascade).
    """
    queryset           = CustomColumn.objects.all()
    serializer_class   = CustomColumnSerializer
    permission_classes = [IsAuthenticated]
    http_method_names  = ['get', 'post', 'delete', 'head', 'options']


class ToolViewSet(viewsets.ModelViewSet):
    """
    CRUD for SaaS tools + manage custom column values per tool.
    """
    queryset           = Tool.objects.all()
    serializer_class   = ToolSerializer
    permission_classes = [IsAuthenticated]

    # ── Set (create or update) a column value for this tool ──
    @action(detail=True, methods=['post', 'patch'], url_path='set_attr/(?P<col_id>[^/.]+)')
    def set_attr(self, request, pk=None, col_id=None):
        tool   = self.get_object()
        column = get_object_or_404(CustomColumn, id=col_id)
        attr, created = ToolAttr.objects.get_or_create(tool=tool, column=column)
        attr.value = request.data.get('value', '')
        attr.save()
        code = 201 if created else 200
        return Response(ToolAttrSerializer(attr).data, status=code)

    # ── Delete a single column value for this tool ────────────
    @action(detail=True, methods=['delete'], url_path='delete_attr/(?P<col_id>[^/.]+)')
    def delete_attr(self, request, pk=None, col_id=None):
        tool   = self.get_object()
        column = get_object_or_404(CustomColumn, id=col_id)
        ToolAttr.objects.filter(tool=tool, column=column).delete()
        return Response(status=204)