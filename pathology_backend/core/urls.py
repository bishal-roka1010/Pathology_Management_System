from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    UserViewSet,
    StaffViewSet,
    PatientViewSet,
    TestRequestViewSet,
    SampleViewSet,
    ResultViewSet,
    MeView,
    me_view,
    DashboardView,
)

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='users')
router.register(r'staff', StaffViewSet, basename='staff')
router.register(r'patients', PatientViewSet, basename='patients')
router.register(r'test-requests', TestRequestViewSet, basename='test-requests')
router.register(r'samples', SampleViewSet, basename='samples')
router.register(r'results', ResultViewSet, basename='results')

urlpatterns = [
    # Current logged-in user (React uses this)
    path('me/', me_view, name='me'),

    # Dashboard API
    path('dashboard/', DashboardView.as_view(), name='dashboard'),

    # Router-managed REST endpoints:
    path('', include(router.urls)),
]
