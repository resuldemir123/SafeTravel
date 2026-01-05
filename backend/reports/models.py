from django.db import models
from django.utils import timezone
from datetime import timedelta
import hashlib


class Report(models.Model):
    class Category(models.TextChoices):
        TAVSIYE = "TAVSIYE", "Tavsiye"
        GUVENLIK = "GUVENLIK", "Güvenlik"
        DIGER = "DIGER", "Diğer"

    class Severity(models.TextChoices):
        SAFE = "SAFE", "Güvenli"
        LOW = "LOW", "Düşük"
        MEDIUM = "MEDIUM", "Orta"
        HIGH = "HIGH", "Yüksek"

    class Status(models.TextChoices):
        PUBLISHED = "PUBLISHED", "Yayınlandı"
        PENDING = "PENDING", "Onay Bekliyor"
        REJECTED = "REJECTED", "Reddedildi"
        ARCHIVED = "ARCHIVED", "Arşivlendi"

    class SourceType(models.TextChoices):
        USER_REPORT = "USER_REPORT", "Kullanıcı Bildirimi"
        AI_INFERENCE = "AI_INFERENCE", "AI Çıkarımı"
        OFFICIAL = "OFFICIAL", "Resmi Kaynak"

    title = models.CharField(max_length=120)
    description = models.TextField()
    category = models.CharField(max_length=15, choices=Category.choices)
    severity = models.CharField(max_length=10, choices=Severity.choices, default=Severity.MEDIUM)
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    author_name = models.CharField(max_length=120, default="Anonim")
    source = models.CharField(max_length=50, default="user")
    source_type = models.CharField(max_length=20, choices=SourceType.choices, default=SourceType.USER_REPORT)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    
    # Yeni alanlar
    expires_at = models.DateTimeField(null=True, blank=True, help_text="Raporun geçerlilik süresi")
    confidence_score = models.FloatField(default=0.5, help_text="AI veya sistem güven skoru (0-1)")
    deduplication_key = models.CharField(max_length=64, null=True, blank=True, db_index=True, help_text="Aynı olayları birleştirmek için")
    device_signature = models.CharField(max_length=64, null=True, blank=True, db_index=True, help_text="Anonim cihaz imzası")
    
    # Rounded coordinates (konum hassasiyeti için)
    rounded_lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    rounded_lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        # Otomatik expires_at hesaplama
        if not self.expires_at:
            if self.severity == self.Severity.HIGH:
                self.expires_at = timezone.now() + timedelta(hours=24)
            elif self.severity == self.Severity.MEDIUM:
                self.expires_at = timezone.now() + timedelta(hours=72)
            else:
                self.expires_at = timezone.now() + timedelta(days=7)
        
        # Rounded coordinates (50-100m hassasiyet için)
        if self.latitude and self.longitude:
            # 0.001 derece ≈ 111m, 0.0005 ≈ 55m
            self.rounded_lat = round(float(self.latitude) / 0.0005) * 0.0005
            self.rounded_lng = round(float(self.longitude) / 0.0005) * 0.0005
        
        # Deduplication key oluştur
        if not self.deduplication_key and self.latitude and self.longitude:
            key_string = f"{self.rounded_lat}_{self.rounded_lng}_{self.category}_{self.severity}"
            self.deduplication_key = hashlib.md5(key_string.encode()).hexdigest()
        
        super().save(*args, **kwargs)

    def is_expired(self):
        """Raporun süresi dolmuş mu?"""
        if self.expires_at:
            return timezone.now() > self.expires_at
        return False

    def __str__(self) -> str:
        return f"{self.title} ({self.category})"
