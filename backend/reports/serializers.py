from rest_framework import serializers
from decimal import Decimal, InvalidOperation

from .models import Report


class ReportSerializer(serializers.ModelSerializer):
    is_expired = serializers.ReadOnlyField()
    
    def validate_latitude(self, value):
        """Latitude değerini 6 ondalık basamağa yuvarla ve -90 ile 90 arasında olduğunu kontrol et"""
        try:
            # Decimal'e çevir ve 6 ondalık basamağa yuvarla
            lat = Decimal(str(value)).quantize(Decimal('0.000001'))
            if lat < -90 or lat > 90:
                raise serializers.ValidationError("Latitude -90 ile 90 arasında olmalıdır.")
            return lat
        except (InvalidOperation, ValueError):
            raise serializers.ValidationError("Geçersiz latitude değeri.")

    def validate_longitude(self, value):
        """Longitude değerini 6 ondalık basamağa yuvarla ve -180 ile 180 arasında olduğunu kontrol et"""
        try:
            # Decimal'e çevir ve 6 ondalık basamağa yuvarla
            lng = Decimal(str(value)).quantize(Decimal('0.000001'))
            if lng < -180 or lng > 180:
                raise serializers.ValidationError("Longitude -180 ile 180 arasında olmalıdır.")
            return lng
        except (InvalidOperation, ValueError):
            raise serializers.ValidationError("Geçersiz longitude değeri.")

    def validate_confidence_score(self, value):
        """Confidence score 0-1 arasında olmalı"""
        if value < 0 or value > 1:
            raise serializers.ValidationError("Confidence score 0 ile 1 arasında olmalıdır.")
        return value

    class Meta:
        model = Report
        fields = [
            "id",
            "title",
            "description",
            "category",
            "severity",
            "latitude",
            "longitude",
            "rounded_lat",
            "rounded_lng",
            "author_name",
            "source",
            "source_type",
            "status",
            "expires_at",
            "confidence_score",
            "deduplication_key",
            "is_expired",
            "created_at",
            "updated_at",
        ]
        read_only_fields = (
            "id", 
            "created_at", 
            "updated_at", 
            "status", 
            "source",
            "rounded_lat",
            "rounded_lng",
            "deduplication_key",
            "is_expired"
        )

