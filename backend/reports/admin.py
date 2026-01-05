from django.contrib import admin

from .models import Report


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "severity", "status", "created_at")
    list_filter = ("category", "severity", "status", "created_at")
    search_fields = ("title", "description", "author_name")
