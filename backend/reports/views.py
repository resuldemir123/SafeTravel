from rest_framework import viewsets, filters, status
from rest_framework.permissions import AllowAny
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle, AnonRateThrottle
from django.utils import timezone
from django.db.models import Q, Count
from datetime import timedelta
import hashlib
import re

from .models import Report
from .serializers import ReportSerializer


class ReportCreateThrottle(UserRateThrottle):
    """Rapor oluşturma için özel throttle"""
    rate = '5/hour'


class ReportViewSet(viewsets.ModelViewSet):
    queryset = Report.objects.filter(status=Report.Status.PUBLISHED).order_by("-created_at")
    serializer_class = ReportSerializer
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["title", "description", "category", "severity"]
    ordering_fields = ["created_at", "severity"]
    
    def get_throttles(self):
        """Action'a göre throttle seç"""
        if self.action == 'create':
            return [ReportCreateThrottle()]
        # GET istekleri için throttle yok (sadece create için)
        return []

    def get_queryset(self):
        """Filtreleme ve filtreleme"""
        queryset = Report.objects.filter(status=Report.Status.PUBLISHED)
        
        # Süresi dolmuş raporları filtrele
        queryset = queryset.filter(
            Q(expires_at__isnull=True) | Q(expires_at__gt=timezone.now())
        )
        
        # Zaman filtresi
        time_filter = self.request.query_params.get('time_filter', None)
        if time_filter == '24h':
            queryset = queryset.filter(created_at__gte=timezone.now() - timedelta(hours=24))
        elif time_filter == '7d':
            queryset = queryset.filter(created_at__gte=timezone.now() - timedelta(days=7))
        elif time_filter == '30d':
            queryset = queryset.filter(created_at__gte=timezone.now() - timedelta(days=30))
        
        # Severity filtresi
        severity = self.request.query_params.get('severity', None)
        if severity:
            queryset = queryset.filter(severity=severity)
        
        # Category filtresi
        category = self.request.query_params.get('category', None)
        if category:
            queryset = queryset.filter(category=category)
        
        return queryset.order_by("-created_at")

    def _get_device_signature(self, request):
        """Cihaz imzası oluştur (anonim ama takip edilebilir)"""
        # IP + User-Agent kombinasyonu
        ip = request.META.get('REMOTE_ADDR', '')
        user_agent = request.META.get('HTTP_USER_AGENT', '')
        signature_string = f"{ip}_{user_agent}"
        return hashlib.md5(signature_string.encode()).hexdigest()

    def _check_spam(self, request, data):
        """Spam/abuse kontrolü"""
        device_sig = self._get_device_signature(request)
        now = timezone.now()
        
        # Son 1 saatte aynı cihazdan kaç rapor var?
        recent_reports = Report.objects.filter(
            device_signature=device_sig,
            created_at__gte=now - timedelta(hours=1)
        ).count()
        
        if recent_reports >= 5:
            return True, "Çok fazla rapor gönderdiniz. Lütfen daha sonra tekrar deneyin."
        
        # Aynı koordinat ve benzer içerik kontrolü
        lat = data.get('latitude')
        lng = data.get('longitude')
        if lat and lng:
            # Son 10 dakikada aynı yerde rapor var mı?
            similar_reports = Report.objects.filter(
                rounded_lat__isnull=False,
                rounded_lng__isnull=False,
                created_at__gte=now - timedelta(minutes=10)
            ).filter(
                rounded_lat=round(float(lat) / 0.0005) * 0.0005,
                rounded_lng=round(float(lng) / 0.0005) * 0.0005
            ).count()
            
            if similar_reports >= 3:
                return True, "Bu konum için çok fazla rapor var. Lütfen bekleyin."
        
        # Kopya metin kontrolü (basit)
        description = data.get('description', '')
        if len(description) < 10:
            return True, "Lütfen daha detaylı bir açıklama yazın."
        
        # Çok kısa sürede benzer başlıklar
        title = data.get('title', '')
        similar_titles = Report.objects.filter(
            device_signature=device_sig,
            created_at__gte=now - timedelta(minutes=5),
            title__icontains=title[:20] if len(title) > 20 else title
        ).count()
        
        if similar_titles > 0:
            return True, "Benzer bir rapor zaten gönderilmiş."
        
        return False, None

    def perform_create(self, serializer):
        """Rapor oluşturma işlemi"""
        data = serializer.validated_data
        
        # Spam kontrolü
        is_spam, spam_message = self._check_spam(self.request, data)
        if is_spam:
            from rest_framework.exceptions import ValidationError
            raise ValidationError(spam_message)
        
        # Device signature ekle
        device_sig = self._get_device_signature(self.request)
        
        # Yeni raporlar PENDING olarak başlar (moderasyon için)
        serializer.save(
            status=Report.Status.PENDING,
            source="user",
            device_signature=device_sig,
            source_type=Report.SourceType.USER_REPORT
        )

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Bölge bazlı istatistikler"""
        time_filter = request.query_params.get('time_filter', '7d')
        
        if time_filter == '24h':
            since = timezone.now() - timedelta(hours=24)
        elif time_filter == '7d':
            since = timezone.now() - timedelta(days=7)
        elif time_filter == '30d':
            since = timezone.now() - timedelta(days=30)
        else:
            since = timezone.now() - timedelta(days=7)
        
        queryset = self.get_queryset().filter(created_at__gte=since)
        
        stats = {
            'total_reports': queryset.count(),
            'by_severity': dict(queryset.values('severity').annotate(count=Count('id')).values_list('severity', 'count')),
            'by_category': dict(queryset.values('category').annotate(count=Count('id')).values_list('category', 'count')),
            'high_severity_count': queryset.filter(severity=Report.Severity.HIGH).count(),
        }
        
        return Response(stats)
