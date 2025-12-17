from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Staff, Patient, TestRequest, Sample, Result

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name", "email"]


class StaffSerializer(serializers.ModelSerializer):
    # Nested read-only user info (for listing staff)
    user = UserSerializer(read_only=True)

    # Fields for creating user+staff from API
    username = serializers.CharField(write_only=True, required=True)
    password = serializers.CharField(write_only=True, required=True)
    first_name = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )
    last_name = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )
    email = serializers.EmailField(
        write_only=True, required=False, allow_blank=True
    )

    class Meta:
        model = Staff
        fields = [
            "id",
            "role",
            "user",
            "username",
            "password",
            "first_name",
            "last_name",
            "email",
        ]

    def create(self, validated_data):
        username = validated_data.pop("username")
        password = validated_data.pop("password")
        first_name = validated_data.pop("first_name", "")
        last_name = validated_data.pop("last_name", "")
        email = validated_data.pop("email", "")

        user = User.objects.create_user(
            username=username,
            password=password,
            first_name=first_name,
            last_name=last_name,
            email=email,
        )
        staff = Staff.objects.create(user=user, **validated_data)
        return staff


class PatientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Patient
        fields = [
            "id",
            "patient_id",
            "first_name",
            "last_name",
            "date_of_birth",
            "gender",
            "contact_no",
            "email",
            "address",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_patient_id(self, value):
        
        if not value.isdigit():
            raise serializers.ValidationError("Patient ID must be numeric.")

        qs = Patient.objects.filter(patient_id=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This patient ID is already in use.")
        return value


class TestRequestSerializer(serializers.ModelSerializer):
    patient_name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = TestRequest
        fields = [
            "id",
            "patient",
            "patient_name",
            "test_type",
            "priority",
            "request_date",
            "due_date",
            "status",
            "requested_by",
            "notes",
        ]
        read_only_fields = ["id", "request_date", "requested_by"]

    def get_patient_name(self, obj):
        return f"{obj.patient.first_name} {obj.patient.last_name}"



class SampleSerializer(serializers.ModelSerializer):
    test_info = serializers.SerializerMethodField(read_only=True)
    patient_name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Sample
        fields = [
            "id",
            "test_request",
            "test_info",
            "patient_name",
            "sample_type",
            "collection_date",
            "collected_by",
            "notes",
        ]
        read_only_fields = ["id", "collected_by"]

    def get_test_info(self, obj):
        tr = obj.test_request
        return f"{tr.test_type} ({tr.status})"

    def get_patient_name(self, obj):
        p = obj.test_request.patient
        return f"{p.first_name} {p.last_name}"



class ResultSerializer(serializers.ModelSerializer):
    sample_info = serializers.SerializerMethodField(read_only=True)
    test_type = serializers.SerializerMethodField(read_only=True)
    patient_name = serializers.SerializerMethodField(read_only=True)
    report_url = serializers.SerializerMethodField(read_only=True)  # NEW

    class Meta:
        model = Result
        fields = [
            "id",
            "sample",
            "sample_info",
            "test_type",
            "patient_name",
            "result_description",
            "result_date",
            "status",
            "created_by",
            "verified_by",
            "verified_at",
            "is_abnormal",
            "report_file",
            "report_url",        # NEW
        ]
        read_only_fields = [
            "id",
            "result_date",
            "created_by",
            "verified_by",
            "verified_at",
        ]

    def get_sample_info(self, obj):
        return str(obj.sample)

    def get_test_type(self, obj):
        return obj.sample.test_request.test_type

    def get_patient_name(self, obj):
        p = obj.sample.test_request.patient
        return f"{p.first_name} {p.last_name}"

    def get_report_url(self, obj):
        
        if not obj.report_file:
            return None

        request = self.context.get("request")
        try:
            url = obj.report_file.url  # e.g. /media/reports/...
        except ValueError:
            return None

        if request is not None:
            return request.build_absolute_uri(url)  # http://127.0.0.1:8000/media/...
        return url

    

class MeSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name", "email", "role"]

    def get_role(self, obj):
        if hasattr(obj, "staff_profile"):
            return obj.staff_profile.role
        return None
