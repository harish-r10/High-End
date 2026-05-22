from rest_framework import serializers
from .models import HRUser, HRUserAttr, HRUserFile


class HRUserAttrSerializer(serializers.ModelSerializer):
    class Meta:
        model  = HRUserAttr
        fields = ['id', 'key', 'value', 'order']
        read_only_fields = ['order']  # frontend never sends order; keep auto/default


class HRUserFileSerializer(serializers.ModelSerializer):
    class Meta:
        model  = HRUserFile
        fields = ['id', 'title', 'url']


class HRUserSerializer(serializers.ModelSerializer):
    attrs = HRUserAttrSerializer(many=True, read_only=True)
    files = HRUserFileSerializer(many=True, read_only=True)
    photo = serializers.SerializerMethodField()

    class Meta:
        model  = HRUser
        fields = [
            'id', 'name', 'email', 'phone', 'role',
            'dept', 'status', 'joined', 'photo',
            'attrs', 'files', 'created', 'updated',
        ]
        read_only_fields = ['created', 'updated']

    def get_photo(self, obj):
        if obj.photo:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.photo.url)
            return obj.photo.url
        return None


class HRUserWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model  = HRUser
        fields = ['name', 'email', 'phone', 'role', 'dept', 'status', 'joined']