from django.contrib import admin
from .models import Staff, Patient, TestRequest, Sample, Result


@admin.register(Staff)
class StaffAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "role")
    list_filter = ("role",)
    search_fields = ("user__username", "user__first_name", "user__last_name", "role")
    ordering = ("id",)

    fieldsets = (
        ("User Information", {"fields": ("user",)}),
        ("Role Assignment", {"fields": ("role",)}),
    )


@admin.register(Patient)
class PatientAdmin(admin.ModelAdmin):
    list_display = (
        "patient_id",
        "first_name",
        "last_name",
        "date_of_birth",
        "gender",
        "contact_no",
    )
    search_fields = (
        "patient_id",
        "first_name",
        "last_name",
        "contact_no",
        "email",
    )
    list_filter = ("gender",)
    ordering = ("patient_id",)

    fieldsets = (
        ("Basic Information", {
            "fields": ("patient_id", "first_name", "last_name", "gender", "date_of_birth")
        }),
        ("Contact Details", {
            "fields": ("contact_no", "email", "address")
        }),
    )


@admin.register(TestRequest)
class TestRequestAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "test_type",
        "patient",
        "priority",
        "status",
        "request_date",
        "requested_by",
    )
    list_filter = ("status", "priority", "test_type")
    search_fields = (
        "test_type",
        "patient__first_name",
        "patient__last_name",
        "patient__patient_id",
    )
    ordering = ("-request_date",)

    readonly_fields = ("request_date",)

    fieldsets = (
        ("Request Details", {
            "fields": (
                "patient",
                "test_type",
                "priority",
                "notes",
            )
        }),
        ("Status & Metadata", {
            "fields": ("status", "requested_by", "request_date")
        }),
    )


@admin.register(Sample)
class SampleAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "sample_type",
        "test_request",
        "collection_date",
    )
    list_filter = ("sample_type",)
    search_fields = (
        "sample_type",
        "test_request__test_type",
        "test_request__patient__first_name",
        "test_request__patient__last_name",
    )
    ordering = ("-collection_date",)

    readonly_fields = ("collection_date",)


@admin.register(Result)
class ResultAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "sample",
        "result_date",
        "status",
        "verified_by",
        "is_abnormal",
    )
    list_filter = ("status", "is_abnormal")
    search_fields = (
        "sample__sample_type",
        "sample__test_request__test_type",
        "sample__test_request__patient__first_name",
        "sample__test_request__patient__last_name",
    )
    ordering = ("-result_date",)

    readonly_fields = ("result_date",)

    fieldsets = (
        ("Result Information", {
            "fields": (
                "sample",
                "result_description",
                "is_abnormal",
                "report_file",
            ),
        }),
        ("Status & Workflow", {
            "fields": ("status", "verified_by", "result_date"),
        }),
    )
