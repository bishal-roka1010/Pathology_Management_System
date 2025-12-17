from django.db import models
from django.contrib.auth.models import User

class Staff(models.Model):
    ROLE_CHOICES = [
        ('ADMIN', 'Administrator'),
        ('PATHOLOGIST', 'Pathologist'),
        ('RECEPTIONIST', 'Receptionist'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='staff_profile'
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)

    def __str__(self):
        return f"{self.user.username} ({self.get_role_display()})"


class Patient(models.Model):
    GENDER_CHOICES = [
        ('M', 'Male'),
        ('F', 'Female'),
        ('O', 'Other'),
    ]

    patient_id = models.CharField(
        max_length=20,
        help_text="Hospital/clinic patient number."
    )

    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES)
    contact_no = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True, null=True)
    address = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Patient"
        verbose_name_plural = "Patients"

    def __str__(self):
        return f"{self.patient_id} - {self.first_name} {self.last_name}"

class TestRequest(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('IN_PROGRESS', 'In Progress'),
        ('COMPLETED', 'Completed'),
        ('VERIFIED', 'Verified'),
    ]

    PRIORITY_CHOICES = [
        ('ROUTINE', 'Routine'),
        ('URGENT', 'Urgent'),
        ('STAT', 'STAT'),
    ]

    patient = models.ForeignKey(
        Patient,
        on_delete=models.CASCADE,
        related_name='test_requests'
    )
    test_type = models.CharField(max_length=100)
    priority = models.CharField(
        max_length=20,
        choices=PRIORITY_CHOICES,
        default='ROUTINE'
    )
    request_date = models.DateField(auto_now_add=True)
    due_date = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING'
    )
    requested_by = models.ForeignKey(
        Staff,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='requests'
    )
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-request_date']
        verbose_name = "Test Request"
        verbose_name_plural = "Test Requests"

    def __str__(self):
        return f"{self.test_type} for {self.patient} ({self.status})"

class Sample(models.Model):
    test_request = models.ForeignKey(
        TestRequest,
        on_delete=models.CASCADE,
        related_name='samples'
    )
    sample_type = models.CharField(max_length=100)
    collection_date = models.DateField()
    collected_by = models.ForeignKey(
        Staff,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='collected_samples'
    )
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-collection_date']
        verbose_name = "Sample"
        verbose_name_plural = "Samples"

    def __str__(self):
        return f"Sample {self.id} - {self.sample_type} ({self.test_request})"

class Result(models.Model):
    RESULT_STATUS = [
        ('PENDING', 'Pending'),
        ('COMPLETED', 'Completed'),
        ('VERIFIED', 'Verified'),
    ]

    sample = models.OneToOneField(
        Sample,
        on_delete=models.CASCADE,
        related_name='result'
    )
    result_description = models.TextField()
    result_date = models.DateTimeField(auto_now_add=True)

    status = models.CharField(
        max_length=25,
        choices=RESULT_STATUS,
        default='PENDING'
    )

    created_by = models.ForeignKey(
        Staff,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_results'
    )
    verified_by = models.ForeignKey(
        Staff,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_results'
    )
    verified_at = models.DateTimeField(null=True, blank=True)

    is_abnormal = models.BooleanField(default=False)

    report_file = models.FileField(
        upload_to='reports/',
        null=True,
        blank=True
    )

    class Meta:
        ordering = ['-result_date']
        verbose_name = "Result"
        verbose_name_plural = "Results"

    def __str__(self):
        return f"Result for {self.sample}"

