from django.contrib.auth.models import User
from django.utils import timezone

from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission

from .models import Staff, Patient, TestRequest, Sample, Result
from .serializers import (
    UserSerializer,
    StaffSerializer,
    PatientSerializer,
    TestRequestSerializer,
    SampleSerializer,
    ResultSerializer,
    MeSerializer,
)


def get_user_role(user):
    
    if not user or not user.is_authenticated:
        return None
    try:
        return user.staff_profile.role  # "ADMIN", "PATHOLOGIST", "RECEPTIONIST"
    except Staff.DoesNotExist:
        return None


class IsAdminStaff(BasePermission):
   

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        
        if request.user.is_superuser:
            return True

       
        try:
            staff = Staff.objects.get(user=request.user)
            return staff.role == "ADMIN"
        except Staff.DoesNotExist:
            return False



class UserViewSet(viewsets.ReadOnlyModelViewSet):
    
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]


class StaffViewSet(viewsets.ModelViewSet):
    
    queryset = Staff.objects.all()
    serializer_class = StaffSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminStaff]


class PatientViewSet(viewsets.ModelViewSet):
    
    queryset = Patient.objects.all().order_by('-created_at')
    serializer_class = PatientSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        role = get_user_role(self.request.user)
        if role not in ('ADMIN', 'RECEPTIONIST'):
            raise PermissionDenied("You are not allowed to create patients.")
        serializer.save()

    def perform_update(self, serializer):
        role = get_user_role(self.request.user)
        if role not in ('ADMIN', 'RECEPTIONIST'):
            raise PermissionDenied("You are not allowed to update patients.")
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        role = get_user_role(request.user)
        if role != 'ADMIN':
            return Response(
                {"detail": "Only administrators can delete patients."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)


class TestRequestViewSet(viewsets.ModelViewSet):
    
    queryset = TestRequest.objects.all().order_by('-request_date')
    serializer_class = TestRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        role = get_user_role(self.request.user)
        if role not in ('ADMIN', 'RECEPTIONIST'):
            raise PermissionDenied("You are not allowed to create test requests.")

        staff_profile = getattr(self.request.user, 'staff_profile', None)
        serializer.save(requested_by=staff_profile)

    def perform_update(self, serializer):
        role = get_user_role(self.request.user)
        if role not in ('ADMIN', 'RECEPTIONIST'):
            raise PermissionDenied("You are not allowed to update test requests.")
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        role = get_user_role(request.user)
        if role != 'ADMIN':
            return Response(
                {"detail": "Only administrators can delete test requests."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)


class SampleViewSet(viewsets.ModelViewSet):
   
    queryset = Sample.objects.select_related(
        "test_request",
        "test_request__patient"
    ).all().order_by('-collection_date')
    serializer_class = SampleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        role = get_user_role(self.request.user)
        if role not in ('ADMIN', 'PATHOLOGIST'):
            raise PermissionDenied("You are not allowed to create samples.")

        staff_profile = getattr(self.request.user, 'staff_profile', None)
        sample = serializer.save(collected_by=staff_profile)

        tr = sample.test_request
        if tr.status == "PENDING":
            tr.status = "IN_PROGRESS"
            tr.save()

    def perform_update(self, serializer):
        role = get_user_role(self.request.user)
        if role not in ('ADMIN', 'PATHOLOGIST'):
            raise PermissionDenied("You are not allowed to update samples.")
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        role = get_user_role(request.user)
        if role != 'ADMIN':
            return Response(
                {"detail": "Only administrators can delete samples."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)


class ResultViewSet(viewsets.ModelViewSet):
    
    queryset = Result.objects.select_related(
        "sample",
        "sample__test_request",
        "sample__test_request__patient",
    ).all().order_by('-result_date')
    serializer_class = ResultSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        role = get_user_role(self.request.user)
        if role not in ('ADMIN', 'PATHOLOGIST'):
            raise PermissionDenied("You are not allowed to create results.")

        staff_profile = getattr(self.request.user, 'staff_profile', None)
        result = serializer.save(created_by=staff_profile)

        tr = result.sample.test_request

        if result.status in ("COMPLETED", "VERIFIED") and tr.status != "VERIFIED":
            tr.status = "COMPLETED"
            tr.save()

        if result.status == "VERIFIED":
            result.verified_by = staff_profile
            result.verified_at = timezone.now()
            result.save()
            tr.status = "VERIFIED"
            tr.save()

    def perform_update(self, serializer):
        role = get_user_role(self.request.user)
        if role not in ('ADMIN', 'PATHOLOGIST'):
            raise PermissionDenied("You are not allowed to update results.")

        result = serializer.save()
        staff_profile = getattr(self.request.user, 'staff_profile', None)
        tr = result.sample.test_request

        if result.status == "VERIFIED":
           
            if result.verified_by is None:
                result.verified_by = staff_profile
                result.verified_at = timezone.now()
                result.save()
            tr.status = "VERIFIED"
        elif result.status == "COMPLETED":
           
            if tr.status != "VERIFIED":
                tr.status = "COMPLETED"
        else:
            # PENDING: do not downgrade TestRequest status
            pass

        tr.save()

    def destroy(self, request, *args, **kwargs):
        role = get_user_role(request.user)
        if role != 'ADMIN':
            return Response(
                {"detail": "Only administrators can delete results."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)


class MeView(APIView):
    
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = MeSerializer(request.user)
        return Response(serializer.data)


class DashboardView(APIView):
    
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        # Global / admin metrics (backwards compatible)
        data = {
            "total_patients": Patient.objects.count(),
            "total_test_requests": TestRequest.objects.count(),
            "pending_test_requests": TestRequest.objects.filter(status="PENDING").count(),
            "in_progress_test_requests": TestRequest.objects.filter(status="IN_PROGRESS").count(),
            "completed_test_requests": TestRequest.objects.filter(status="COMPLETED").count(),
            "verified_test_requests": TestRequest.objects.filter(status="VERIFIED").count(),
            "total_results": Result.objects.count(),
            "abnormal_results": Result.objects.filter(is_abnormal=True).count(),
        }

        # Extra workflow metrics useful for Pathologist dashboard or advanced cards
        # Keep old keys for compatibility, map them to new statuses
        data.update({
            "draft_results": Result.objects.filter(status="PENDING").count(),
            "pending_verification_results": Result.objects.filter(
                status="COMPLETED"
            ).count(),
        })

        # Optional per-staff metrics (if there's a Staff profile)
        staff = getattr(request.user, "staff_profile", None)
        if staff is not None:
            data.update({
                "my_results_created": Result.objects.filter(created_by=staff).count(),
                "my_results_verified": Result.objects.filter(verified_by=staff).count(),
                "my_pending_verification_results": Result.objects.filter(
                    status="COMPLETED"
                ).count(),
            })

        return Response(data)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def me_view(request):
   
    user = request.user
    role = get_user_role(user) or "ADMIN"  # default fallback if no Staff profile

    return Response({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": role,
    })
