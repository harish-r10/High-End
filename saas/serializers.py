from rest_framework import serializers
from .models import Tool, CustomColumn, ToolAttr


class CustomColumnSerializer(serializers.ModelSerializer):
    class Meta:
        model  = CustomColumn
        fields = ['id', 'name']


class ToolAttrSerializer(serializers.ModelSerializer):
    column_name = serializers.CharField(source='column.name', read_only=True)
    column_id   = serializers.PrimaryKeyRelatedField(
        source='column', queryset=CustomColumn.objects.all(), write_only=True
    )

    class Meta:
        model  = ToolAttr
        fields = ['id', 'column_id', 'column_name', 'value']


class ToolSerializer(serializers.ModelSerializer):
    attrs = ToolAttrSerializer(many=True, read_only=True)

    class Meta:
        model  = Tool
        fields = [
            'id', 'name', 'category', 'freq',
            'cost', 'currency', 'seats', 'owner',
            'attrs', 'created', 'updated',
        ]
        read_only_fields = ['created', 'updated']
