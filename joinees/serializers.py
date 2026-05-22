from rest_framework import serializers
from .models import Joinee, JoineeAttr


class JoineeAttrSerializer(serializers.ModelSerializer):
    class Meta:
        model  = JoineeAttr
        fields = ['id', 'key', 'value', 'order']
        read_only_fields = ['order']  # frontend never sends order; keep auto/default


class JoineeSerializer(serializers.ModelSerializer):
    extra_attrs = JoineeAttrSerializer(many=True, read_only=True)

    class Meta:
        model  = Joinee
        fields = [
            'id', 'name', 'personal_email', 'phone',
            'title', 'dept', 'joining_date',
            'extra_attrs', 'created',
        ]
        read_only_fields = ['created']


class JoineeWriteSerializer(serializers.ModelSerializer):
    extra_attrs    = JoineeAttrSerializer(many=True, required=False)
    personal_email = serializers.EmailField()  # required on create — matches frontend validation

    class Meta:
        model  = Joinee
        fields = [
            'name', 'personal_email', 'phone',
            'title', 'dept', 'joining_date', 'extra_attrs',
        ]

    def create(self, validated_data):
        extra_attrs = validated_data.pop('extra_attrs', [])
        joinee = Joinee.objects.create(**validated_data)
        for i, attr in enumerate(extra_attrs):
            JoineeAttr.objects.create(joinee=joinee, order=i, **attr)
        return joinee