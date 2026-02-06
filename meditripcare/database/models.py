from django.db import models
from django.core.validators import RegexValidator, MinValueValidator, MaxValueValidator
from django.utils import timezone
from django.contrib.auth.models import User

class Patient(models.Model):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('pending', 'Pending'),
    ]
    
    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
        ('Other', 'Other'),
    ]
    
    patient_id = models.CharField(max_length=20, unique=True, primary_key=True)
    name = models.CharField(max_length=200)
    age = models.IntegerField(
        validators=[
            MinValueValidator(0),
            MaxValueValidator(120)
        ]
    )
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    contact = models.CharField(
        max_length=15,
        validators=[
            RegexValidator(
                regex=r'^\+?1?\d{9,15}$',
                message="Phone number must be entered in the format: '+999999999'. Up to 15 digits allowed."
            )
        ]
    )
    email = models.EmailField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='active')
    registered_date = models.DateTimeField(default=timezone.now)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='patients_created')
    updated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='patients_updated')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def save(self, *args, **kwargs):
        if not self.patient_id:
            # Generate patient ID like PAT001, PAT002, etc.
            last_patient = Patient.objects.order_by('-patient_id').first()
            if last_patient and last_patient.patient_id.startswith('PAT'):
                try:
                    last_num = int(last_patient.patient_id[3:])
                    self.patient_id = f"PAT{last_num + 1:03d}"
                except ValueError:
                    self.patient_id = f"PAT001"
            else:
                self.patient_id = f"PAT001"
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.patient_id} - {self.name}"
    
    class Meta:
        ordering = ['-registered_date']
        indexes = [
            models.Index(fields=['name']),
            models.Index(fields=['contact']),
            models.Index(fields=['status']),
            models.Index(fields=['registered_date']),
        ]

# Doctor Section

class Doctor(models.Model):
    SPECIALIZATION_CHOICES = [
        ('Cardiology', 'Cardiology'),
        ('Neurology', 'Neurology'),
        ('Orthopedics', 'Orthopedics'),
        ('Pediatrics', 'Pediatrics'),
        ('Dermatology', 'Dermatology'),
        ('Oncology', 'Oncology'),
        ('Gynecology', 'Gynecology'),
        ('General Surgery', 'General Surgery'),
        ('ENT', 'ENT'),
        ('Ophthalmology', 'Ophthalmology'),
        ('Dentistry', 'Dentistry'),
        ('Psychiatry', 'Psychiatry'),
        ('Other', 'Other'),
    ]
    
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('pending', 'Pending'),
    ]
    
    doctor_id = models.CharField(max_length=20, unique=True, primary_key=True)
    name = models.CharField(max_length=200)
    specialization = models.CharField(max_length=50, choices=SPECIALIZATION_CHOICES)
    contact = models.CharField(max_length=15, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    experience = models.IntegerField(help_text="Years of experience")
    qualification = models.CharField(max_length=1000)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # === NEW FIELDS FOR CARDS/DETAILS ===
    title = models.CharField(max_length=200, blank=True, null=True, help_text="Professional title (e.g., Senior Consultant)")
    hospital = models.CharField(max_length=200, blank=True, null=True, help_text="Hospital or clinic name")
    description = models.TextField(blank=True, null=True, help_text="Professional description and achievements")
    image = models.URLField(max_length=20000, blank=True, null=True, help_text="Profile image URL")
    slug = models.SlugField(max_length=500, unique=True, blank=True, null=True, help_text="URL-friendly name")
    tags = models.CharField(max_length=500, blank=True, null=True, help_text="Comma separated tags")
    
    # Status fields
    is_featured = models.BooleanField(default=False, help_text="Display in featured sections")
    is_verified = models.BooleanField(default=True, help_text="Mark as verified for trust")
    is_active = models.BooleanField(default=True, help_text="Active status")
    accepts_appointments = models.BooleanField(default=True, help_text="Allow appointment bookings")
    
    # User tracking
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='doctors_created')
    updated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='doctors_updated')
    
    def save(self, *args, **kwargs):
        if not self.doctor_id:
            # Generate doctor ID like DOC001, DOC002, etc.
            last_doctor = Doctor.objects.order_by('-doctor_id').first()
            if last_doctor and last_doctor.doctor_id.startswith('DOC'):
                try:
                    last_num = int(last_doctor.doctor_id[3:])
                    self.doctor_id = f"DOC{last_num + 1:03d}"
                except ValueError:
                    self.doctor_id = f"DOC001"
            else:
                self.doctor_id = f"DOC001"
        
        # Auto-generate title if not provided
        if not self.title and self.name and self.specialization:
            self.title = f"{self.specialization} Specialist"
        
        # Auto-generate slug if not provided
        if not self.slug and self.name:
            import re
            slug = self.name.lower()
            slug = re.sub(r'dr\.?\s*', '', slug, flags=re.IGNORECASE)  # Remove "Dr." prefix
            slug = re.sub(r'[^\w\s-]', '', slug)
            slug = re.sub(r'[\s_-]+', '-', slug)
            slug = slug.strip('-')
            
            # Ensure uniqueness
            original_slug = slug
            counter = 1
            while Doctor.objects.filter(slug=slug).exclude(doctor_id=self.doctor_id).exists():
                slug = f"{original_slug}-{counter}"
                counter += 1
            
            self.slug = slug
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.doctor_id} - {self.name}"
    
    class Meta:
        ordering = ['name']
        verbose_name = 'Doctor'
        verbose_name_plural = 'Doctors'
        indexes = [
            models.Index(fields=['name']),
            models.Index(fields=['specialization']),
            models.Index(fields=['is_active']),
            models.Index(fields=['is_featured']),
            models.Index(fields=['slug']),
            models.Index(fields=['hospital']),
        ]

# Appointment Section

class Appointment(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed'),
    ]
    
    TIME_SLOTS = [
        ('10:00 AM - 11:00 AM', '10:00 AM - 11:00 AM'),
        ('11:00 AM - 12:00 PM', '11:00 AM - 12:00 PM'),
        ('12:00 PM - 01:00 PM', '12:00 PM - 01:00 PM'),
        ('03:00 PM - 04:00 PM', '03:00 PM - 04:00 PM'),
        ('04:00 PM - 05:00 PM', '04:00 PM - 05:00 PM'),
        ('05:00 PM - 06:00 PM', '05:00 PM - 06:00 PM'),
    ]
    
    DEPARTMENTS = [
        ('Adolescent Medicine', 'Adolescent Medicine'),
        ('Aerospace Medicine', 'Aerospace Medicine'),
        ('Allergy and Immunology', 'Allergy and Immunology'),
        ('Anesthesiology', 'Anesthesiology'),
        ('Bariatrics', 'Bariatrics'),
        ('Cardiology', 'Cardiology'),
        ('Dermatology', 'Dermatology'),
        ('Emergency Medicine', 'Emergency Medicine'),
        ('Endocrinology', 'Endocrinology'),
        ('Gastroenterology', 'Gastroenterology'),
        ('Gynecology', 'Gynecology'),
        ('Orthopedics', 'Orthopedics'),
    ]
    
    appointment_id = models.CharField(max_length=20, unique=True, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='appointments')
    doctor = models.ForeignKey(Doctor, on_delete=models.SET_NULL, null=True, blank=True, related_name='appointments')
    appointment_date = models.DateField()
    appointment_time = models.CharField(max_length=20, choices=TIME_SLOTS)
    department = models.CharField(max_length=50, choices=DEPARTMENTS)
    hospital = models.CharField(max_length=200)
    notes = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='appointments_created')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def save(self, *args, **kwargs):
        # Check if appointment_id needs to be generated
        if not self.appointment_id:
            # Generate appointment ID like APT001, APT002, etc.
            try:
                last_appointment = Appointment.objects.order_by('-appointment_id').first()
                if last_appointment and last_appointment.appointment_id.startswith('APT'):
                    try:
                        last_num = int(last_appointment.appointment_id[3:])
                        self.appointment_id = f"APT{last_num + 1:03d}"
                    except ValueError:
                        self.appointment_id = "APT001"
                else:
                    self.appointment_id = "APT001"
            except Exception as e:
                # Fallback if any error occurs
                self.appointment_id = "APT001"
        
        # Ensure appointment_date is a date object (not string)
        if isinstance(self.appointment_date, str):
            try:
                # Try to parse the string date
                from datetime import datetime
                self.appointment_date = datetime.strptime(self.appointment_date, '%Y-%m-%d').date()
            except (ValueError, TypeError):
                # If parsing fails, use today's date as fallback
                from datetime import date
                self.appointment_date = date.today()
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.appointment_id} - {self.patient.name} - {self.appointment_date}"
    
    class Meta:
        ordering = ['appointment_date', 'appointment_time']
        indexes = [
            models.Index(fields=['appointment_date']),
            models.Index(fields=['status']),
            models.Index(fields=['department']),
            models.Index(fields=['patient']),
        ]

class MedicalRecord(models.Model):
    record_id = models.CharField(max_length=20, unique=True, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='medical_records')
    doctor = models.ForeignKey(Doctor, on_delete=models.SET_NULL, null=True, blank=True)
    diagnosis = models.TextField()
    prescription = models.TextField()
    symptoms = models.TextField(blank=True, null=True)
    visit_date = models.DateTimeField(default=timezone.now)
    next_visit = models.DateField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def save(self, *args, **kwargs):
        if not self.record_id:
            # Generate record ID like REC001, REC002, etc.
            last_record = MedicalRecord.objects.order_by('-record_id').first()
            if last_record and last_record.record_id.startswith('REC'):
                try:
                    last_num = int(last_record.record_id[3:])
                    self.record_id = f"REC{last_num + 1:03d}"
                except ValueError:
                    self.record_id = f"REC001"
            else:
                self.record_id = f"REC001"
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.record_id} - {self.patient.name} - {self.visit_date}"
    
    class Meta:
        ordering = ['-visit_date']


# Contact Section 

class Contact(models.Model):
    CONTACT_CHOICES = [
        ('general', 'General Inquiry'),
        ('appointment', 'Book Appointment'),
        ('feedback', 'Feedback/Suggestion'),
    ]
    
    contact_id = models.CharField(max_length=20, unique=True, primary_key=True)
    name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=15)
    subject = models.CharField(max_length=200, default="Medical Inquiry")
    message = models.TextField()
    contact_type = models.CharField(max_length=20, choices=CONTACT_CHOICES, default='general')
    
    # Patient-related fields
    patient = models.ForeignKey('Patient', on_delete=models.SET_NULL, null=True, blank=True, related_name='contacts')
    appointment = models.ForeignKey('Appointment', on_delete=models.SET_NULL, null=True, blank=True, related_name='contacts')
    
    status = models.CharField(
        max_length=20,
        choices=[
            ('new', 'New'),
            ('pending', 'Pending'),
            ('responded', 'Responded'),
            ('resolved', 'Resolved')
        ],
        default='new'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def save(self, *args, **kwargs):
        if not self.contact_id:
            last_contact = Contact.objects.order_by('-contact_id').first()
            if last_contact and last_contact.contact_id.startswith('CON'):
                try:
                    last_num = int(last_contact.contact_id[3:])
                    self.contact_id = f"CON{last_num + 1:03d}"
                except ValueError:
                    self.contact_id = "CON001"
            else:
                self.contact_id = "CON001"
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.contact_id} - {self.name} - {self.subject}"
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Contact Inquiry'
        verbose_name_plural = 'Contact Inquiries'


# Hospital Section

import uuid
from django.db import models
from django.utils.text import slugify
from django.contrib.auth.models import User
import re

class Hospital(models.Model):
    STATUS_CHOICES = [
        ('published', 'Published'),
        ('draft', 'Draft'),
    ]
    
    # Use UUID to avoid duplicate key issues
    hospital_id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
        unique=True
    )
    
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=200, unique=True)
    description = models.TextField()
    short_description = models.TextField(blank=True, null=True)
    image = models.URLField(max_length=20000, blank=True, null=True)
    tag = models.CharField(max_length=50, default='HOSPITAL')
    
    # Detail page fields
    hero_text = models.TextField(blank=True, null=True)
    about_text = models.TextField(blank=True, null=True)
    
    # Why choose us points (stored as JSON)
    why_choose_points = models.JSONField(default=list, blank=True)
    
    # Specialties (comma separated)
    specialties = models.TextField(blank=True, null=True, help_text="Comma separated specialties, e.g., Cardiology, Neurology, Orthopedics")
    
    location = models.CharField(max_length=200, blank=True, null=True)
    doctors_text = models.TextField(blank=True, null=True)
    
    # Status and metadata
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='published')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='hospitals_created')
    updated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='hospitals_updated')
    
    def generate_unique_slug(self, base_slug):
        """Generate a unique slug by appending numbers if needed"""
        slug = base_slug
        counter = 1
        
        while Hospital.objects.filter(slug=slug).exclude(hospital_id=self.hospital_id).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1
        
        return slug
    
    def clean_slug(self, text):
        """Create a clean slug from text"""
        # Convert to lowercase
        text = text.lower()
        # Remove special characters
        text = re.sub(r'[^\w\s-]', '', text)
        # Replace spaces and multiple hyphens with single hyphen
        text = re.sub(r'[\s_-]+', '-', text)
        # Remove leading/trailing hyphens
        text = text.strip('-')
        return text
    
    def save(self, *args, **kwargs):
        # Clean and format specialties before saving
        if self.specialties:
            # Remove extra spaces and ensure comma separation
            specialties_list = [spec.strip() for spec in self.specialties.split(',')]
            # Filter out empty strings and join with comma + space
            self.specialties = ', '.join(filter(None, specialties_list))
        
        # Auto-generate slug if not provided or if editing
        if not self.slug and self.name:
            base_slug = self.clean_slug(self.name)
            self.slug = self.generate_unique_slug(base_slug)
        
        # If slug is provided, ensure it's unique
        elif self.slug:
            # Clean the provided slug
            cleaned_slug = self.clean_slug(self.slug)
            
            # Check if this slug already exists for another hospital
            if Hospital.objects.filter(slug=cleaned_slug).exclude(hospital_id=self.hospital_id).exists():
                # Generate unique slug
                self.slug = self.generate_unique_slug(cleaned_slug)
            else:
                self.slug = cleaned_slug
        
        # Auto-generate short description if not provided
        if not self.short_description and self.description:
            self.short_description = self.description[:150] + '...' if len(self.description) > 150 else self.description
        
        # Auto-generate hero text if not provided
        if not self.hero_text and self.description:
            self.hero_text = self.description[:250] + '...' if len(self.description) > 250 else self.description
        
        # Auto-generate about text if not provided
        if not self.about_text and self.description:
            self.about_text = self.description
        
        super().save(*args, **kwargs)
    
    def get_specialties_list(self):
        """Return specialties as a clean list"""
        if not self.specialties:
            return []
        
        # Split by comma and clean up
        specialties = [spec.strip() for spec in self.specialties.split(',')]
        # Remove empty strings and duplicates
        specialties = list(dict.fromkeys(filter(None, specialties)))
        return specialties
    
    def get_formatted_specialties(self):
        """Return specialties formatted for display"""
        specialties = self.get_specialties_list()
        return ', '.join(specialties) if specialties else 'No specialties listed'
    
    def __str__(self):
        return f"{self.name} ({self.hospital_id})"
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['name']),
            models.Index(fields=['slug']),
            models.Index(fields=['status']),
            models.Index(fields=['specialties']),
        ]
        verbose_name = 'Hospital'
        verbose_name_plural = 'Hospitals'

# Login Section

from django.db import models
from django.core.validators import RegexValidator, MinValueValidator, MaxValueValidator
from django.utils import timezone
from django.contrib.auth.models import User
import uuid
from django.utils.text import slugify
import re

# Add this model at the top after imports
class UserProfile(models.Model):
    ROLE_CHOICES = [
        ('super_admin', 'Super Admin'),
        ('admin', 'Admin'),
        ('doctor', 'Doctor'),
        ('staff', 'Staff'),
        ('patient', 'Patient'),
    ]
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='staff')
    phone = models.CharField(max_length=15, blank=True, null=True)
    mobile = models.CharField(max_length=15, blank=True, null=True)
    date_of_birth = models.DateField(blank=True, null=True)
    gender = models.CharField(max_length=20, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    state = models.CharField(max_length=100, blank=True, null=True)
    zip_code = models.CharField(max_length=20, blank=True, null=True)
    country = models.CharField(max_length=100, blank=True, null=True, default='India')
    designation = models.CharField(max_length=100, blank=True, null=True)
    department = models.CharField(max_length=100, blank=True, null=True)
    profile_image = models.URLField(max_length=500, blank=True, null=True)
    
    # Status fields
    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    last_login_ip = models.GenericIPAddressField(blank=True, null=True)
    last_login_time = models.DateTimeField(blank=True, null=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_profiles')
    
    def __str__(self):
        return f"{self.user.get_full_name()} ({self.role})"
    
    class Meta:
        verbose_name = 'User Profile'
        verbose_name_plural = 'User Profiles'
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['role']),
            models.Index(fields=['is_active']),
        ]


# Add this model for OTP management
class PasswordResetOTP(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='password_reset_otps')
    otp_code = models.CharField(max_length=10)
    token = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    
    def is_valid(self):
        return not self.is_used and timezone.now() < self.expires_at
    
    def mark_as_used(self):
        self.is_used = True
        self.save()
    
    def __str__(self):
        return f"OTP for {self.user.username} - {self.otp_code}"
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['otp_code']),
            models.Index(fields=['token']),
            models.Index(fields=['expires_at']),
        ]

# Add this model for tracking login attempts
class LoginAttempt(models.Model):
    username = models.CharField(max_length=255)
    ip_address = models.GenericIPAddressField()
    user_agent = models.TextField(blank=True, null=True)
    attempt_time = models.DateTimeField(auto_now_add=True)
    success = models.BooleanField(default=False)
    
    class Meta:
        ordering = ['-attempt_time']
        indexes = [
            models.Index(fields=['username']),
            models.Index(fields=['ip_address']),
            models.Index(fields=['attempt_time']),
        ]

# My Profile For AdminDashboard Section
# Admin Profile Model (Separate from UserProfile for login)
class AdminProfile(models.Model):
    """Profile model for admin users - separate from UserProfile"""
    
    ROLE_CHOICES = [
        ('super_admin', 'Super Admin'),
        ('admin', 'Admin'),
        ('manager', 'Manager'),
        ('staff', 'Staff'),
    ]
    
    DEPARTMENT_CHOICES = [
        ('administration', 'Administration'),
        ('management', 'Management'),
        ('technical', 'Technical'),
        ('medical', 'Medical'),
        ('finance', 'Finance'),
        ('support', 'Support'),
    ]
    
    GENDER_CHOICES = [
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
        ('prefer_not_to_say', 'Prefer not to say'),
    ]
    
    # User relationship
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='admin_profile')
    
    # Personal Information
    profile_id = models.CharField(max_length=20, unique=True, primary_key=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=15, blank=True, null=True)
    mobile = models.CharField(max_length=15, blank=True, null=True)
    date_of_birth = models.DateField(blank=True, null=True)
    gender = models.CharField(max_length=20, choices=GENDER_CHOICES, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    state = models.CharField(max_length=100, blank=True, null=True)
    zip_code = models.CharField(max_length=20, blank=True, null=True)
    country = models.CharField(max_length=100, blank=True, null=True, default='India')
    
    # Professional Information
    designation = models.CharField(max_length=100)
    department = models.CharField(max_length=50, choices=DEPARTMENT_CHOICES, default='administration')
    bio = models.TextField(blank=True, null=True)
    skills = models.JSONField(default=list, blank=True, help_text="List of skills as JSON array")
    
    # Profile Statistics
    member_since = models.DateField(auto_now_add=True)
    last_login = models.DateTimeField(blank=True, null=True)
    completed_tasks = models.IntegerField(default=0)
    patients_added = models.IntegerField(default=0)
    appointments_managed = models.IntegerField(default=0)
    profile_completion = models.IntegerField(default=0, help_text="Percentage of profile completion")
    
    # Social Profiles (Store as JSON)
    social_profiles = models.JSONField(
        default=dict,
        blank=True,
        help_text="Social profiles as JSON: {'linkedin': '', 'twitter': '', ...}"
    )
    
    # Privacy Settings
    profile_visibility = models.CharField(
        max_length=20,
        choices=[
            ('public', 'Public'),
            ('team', 'Team Only'),
            ('private', 'Private')
        ],
        default='team'
    )
    
    # Profile Image
    profile_image = models.ImageField(
        upload_to='profile_images/',
        blank=True,
        null=True,
        help_text="Profile photo"
    )
    
    # Status & Metadata
    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_admin_profiles')
    updated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_admin_profiles')
    
    def save(self, *args, **kwargs):
        if not self.profile_id:
            # Generate profile ID like PRO001, PRO002, etc.
            last_profile = AdminProfile.objects.order_by('-profile_id').first()
            if last_profile and last_profile.profile_id.startswith('PRO'):
                try:
                    last_num = int(last_profile.profile_id[3:])
                    self.profile_id = f"PRO{last_num + 1:03d}"
                except ValueError:
                    self.profile_id = "PRO001"
            else:
                self.profile_id = "PRO001"
        
        # Calculate profile completion percentage
        self.profile_completion = self.calculate_profile_completion()
        
        # Ensure email is lowercase
        self.email = self.email.lower() if self.email else self.email
        
        super().save(*args, **kwargs)
    
    def calculate_profile_completion(self):
        """Calculate profile completion percentage"""
        fields_to_check = [
            self.first_name,
            self.last_name,
            self.email,
            self.phone,
            self.date_of_birth,
            self.gender,
            self.address,
            self.bio,
            self.skills,
            self.profile_image
        ]
        
        completed = sum(1 for field in fields_to_check if field)
        total = len(fields_to_check)
        
        return int((completed / total) * 100) if total > 0 else 0
    
    def get_full_name(self):
        return f"{self.first_name} {self.last_name}"
    
    def get_social_profiles_dict(self):
        """Get social profiles as dictionary with defaults"""
        default_profiles = {
            'linkedin': '',
            'twitter': '',
            'facebook': '',
            'github': '',
            'instagram': ''
        }
        
        if isinstance(self.social_profiles, dict):
            default_profiles.update(self.social_profiles)
        
        return default_profiles
    
    def update_statistics(self, stat_type, value=1):
        """Update profile statistics"""
        if stat_type == 'tasks':
            self.completed_tasks += value
        elif stat_type == 'patients':
            self.patients_added += value
        elif stat_type == 'appointments':
            self.appointments_managed += value
        elif stat_type == 'login':
            self.last_login = timezone.now()
        
        self.save()
    
    def __str__(self):
        return f"{self.profile_id} - {self.get_full_name()} ({self.designation})"
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Admin Profile'
        verbose_name_plural = 'Admin Profiles'
        indexes = [
            models.Index(fields=['profile_id']),
            models.Index(fields=['user']),
            models.Index(fields=['email']),
            models.Index(fields=['is_active']),
        ]


# Add this to your models.py file in the appropriate section

class SupportTicket(models.Model):
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]
    
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('pending', 'Pending'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    ]
    
    CATEGORY_CHOICES = [
        ('technical', 'Technical Issue'),
        ('billing', 'Billing & Payments'),
        ('feature', 'Feature Request'),
        ('bug', 'Bug Report'),
        ('account', 'Account Issue'),
        ('other', 'Other'),
    ]
    
    TYPE_CHOICES = [
        ('system', 'System Issue'),
        ('feature', 'Feature Help'),
        ('bug', 'Bug Report'),
        ('request', 'Feature Request'),
        ('emergency', 'Emergency Support'),
    ]
    
    ticket_id = models.CharField(max_length=20, unique=True, primary_key=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='support_tickets')
    
    # Ticket details
    subject = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium')
    ticket_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='technical')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    
    # Contact information (for non-logged in users or additional contacts)
    contact_name = models.CharField(max_length=200, blank=True, null=True)
    contact_email = models.EmailField(blank=True, null=True)
    contact_phone = models.CharField(max_length=15, blank=True, null=True)
    
    # Attachments (store as JSON array of file paths/URLs)
    attachments = models.JSONField(default=list, blank=True)
    
    # Admin response
    admin_response = models.TextField(blank=True, null=True)
    resolved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='resolved_tickets')
    resolved_at = models.DateTimeField(blank=True, null=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='tickets_created')
    
    def save(self, *args, **kwargs):
        if not self.ticket_id:
            # Generate ticket ID like TKT-2024-001, TKT-2024-002, etc.
            year = timezone.now().year
            last_ticket = SupportTicket.objects.filter(
                ticket_id__startswith=f'TKT-{year}-'
            ).order_by('-ticket_id').first()
            
            if last_ticket:
                try:
                    last_num = int(last_ticket.ticket_id.split('-')[-1])
                    self.ticket_id = f"TKT-{year}-{last_num + 1:03d}"
                except ValueError:
                    self.ticket_id = f"TKT-{year}-001"
            else:
                self.ticket_id = f"TKT-{year}-001"
        
        # Auto-populate contact info from user if available
        if not self.contact_name and self.user:
            self.contact_name = self.user.get_full_name() or self.user.username
        
        if not self.contact_email and self.user:
            self.contact_email = self.user.email
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.ticket_id} - {self.subject} ({self.status})"
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Support Ticket'
        verbose_name_plural = 'Support Tickets'
        indexes = [
            models.Index(fields=['ticket_id']),
            models.Index(fields=['user']),
            models.Index(fields=['status']),
            models.Index(fields=['priority']),
            models.Index(fields=['created_at']),
        ]

# Add this to your models.py file

class FAQ(models.Model):
    CATEGORY_CHOICES = [
        ('general', 'General'),
        ('dashboard', 'Dashboard'),
        ('patients', 'Patients'),
        ('appointments', 'Appointments'),
        ('settings', 'Settings'),
        ('security', 'Security'),
    ]
    
    faq_id = models.CharField(max_length=20, unique=True, primary_key=True)
    question = models.TextField()
    answer = models.TextField()
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='general')
    order = models.IntegerField(default=0, help_text="Display order (lower numbers first)")
    is_active = models.BooleanField(default=True)
    views = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    
    def save(self, *args, **kwargs):
        if not self.faq_id:
            # Generate FAQ ID like FAQ001, FAQ002, etc.
            last_faq = FAQ.objects.order_by('-faq_id').first()
            if last_faq and last_faq.faq_id.startswith('FAQ'):
                try:
                    last_num = int(last_faq.faq_id[3:])
                    self.faq_id = f"FAQ{last_num + 1:03d}"
                except ValueError:
                    self.faq_id = "FAQ001"
            else:
                self.faq_id = "FAQ001"
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.faq_id}: {self.question[:50]}..."
    
    class Meta:
        ordering = ['order', 'question']
        verbose_name = 'FAQ'
        verbose_name_plural = 'FAQs'
        indexes = [
            models.Index(fields=['category']),
            models.Index(fields=['is_active']),
            models.Index(fields=['order']),
        ]


# Add this to models.py in the Admin Profile section

class UserPreference(models.Model):
    """Model to store user preferences/settings"""
    
    THEME_CHOICES = [
        ('light', 'Light'),
        ('dark', 'Dark'),
        ('auto', 'Auto'),
    ]
    
    DEFAULT_VIEW_CHOICES = [
        ('compact', 'Compact'),
        ('detailed', 'Detailed'),
        ('list', 'List'),
    ]
    
    CHART_THEME_CHOICES = [
        ('default', 'Default'),
        ('dark', 'Dark'),
        ('colorful', 'Colorful'),
        ('minimal', 'Minimal'),
    ]
    
    DATE_FORMAT_CHOICES = [
        ('mm/dd/yyyy', 'MM/DD/YYYY'),
        ('dd/mm/yyyy', 'DD/MM/YYYY'),
        ('yyyy-mm-dd', 'YYYY-MM-DD'),
    ]
    
    TIME_FORMAT_CHOICES = [
        ('12h', '12-hour (AM/PM)'),
        ('24h', '24-hour'),
    ]
    
    NUMBER_FORMAT_CHOICES = [
        ('comma', 'Comma (1,000.00)'),
        ('dot', 'Dot (1.000,00)'),
        ('space', 'Space (1 000,00)'),
    ]
    
    LANGUAGE_CHOICES = [
        ('en', 'English'),
        ('es', 'Spanish'),
        ('fr', 'French'),
        ('de', 'German'),
        ('hi', 'Hindi'),
    ]
    
    DATA_RETENTION_CHOICES = [
        ('30', '30 days'),
        ('60', '60 days'),
        ('90', '90 days'),
        ('180', '180 days'),
        ('365', '1 year'),
        ('forever', 'Forever'),
    ]
    
    # User relationship
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='preferences')
    
    # Theme & Display
    theme = models.CharField(max_length=20, choices=THEME_CHOICES, default='light')
    default_view = models.CharField(max_length=20, choices=DEFAULT_VIEW_CHOICES, default='detailed')
    refresh_interval = models.IntegerField(default=30, help_text="Auto-refresh interval in seconds (0 to disable)")
    default_filters = models.TextField(blank=True, null=True, help_text="Default filters for data tables")
    chart_theme = models.CharField(max_length=20, choices=CHART_THEME_CHOICES, default='default')
    
    # Date & Time
    date_format = models.CharField(max_length=20, choices=DATE_FORMAT_CHOICES, default='dd/mm/yyyy')
    time_format = models.CharField(max_length=10, choices=TIME_FORMAT_CHOICES, default='12h')
    number_format = models.CharField(max_length=20, choices=NUMBER_FORMAT_CHOICES, default='comma')
    language = models.CharField(max_length=10, choices=LANGUAGE_CHOICES, default='en')
    timezone = models.CharField(max_length=50, default='UTC')
    
    # Data & Privacy
    data_sharing = models.BooleanField(default=True)
    analytics_tracking = models.BooleanField(default=True)
    activity_logging = models.BooleanField(default=True)
    data_retention = models.CharField(max_length=20, choices=DATA_RETENTION_CHOICES, default='90')
    
    # Security Preferences
    session_timeout = models.IntegerField(default=30, help_text="Session timeout in minutes")
    login_notifications = models.BooleanField(default=True)
    failed_login_protection = models.BooleanField(default=True)
    two_factor_enabled = models.BooleanField(default=False)
    
    # Notification Preferences
    email_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=True)
    sms_notifications = models.BooleanField(default=False)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def save(self, *args, **kwargs):
        # Ensure user has a preferences record
        if not self.pk:
            try:
                UserPreference.objects.get(user=self.user)
            except UserPreference.DoesNotExist:
                pass
        super().save(*args, **kwargs)
    
    def to_dict(self):
        """Convert preferences to dictionary"""
        return {
            'theme': self.theme,
            'default_view': self.default_view,
            'refresh_interval': self.refresh_interval,
            'default_filters': self.default_filters or '',
            'chart_theme': self.chart_theme,
            'date_format': self.date_format,
            'time_format': self.time_format,
            'number_format': self.number_format,
            'language': self.language,
            'timezone': self.timezone,
            'data_sharing': self.data_sharing,
            'analytics_tracking': self.analytics_tracking,
            'activity_logging': self.activity_logging,
            'data_retention': self.data_retention,
            'session_timeout': self.session_timeout,
            'login_notifications': self.login_notifications,
            'failed_login_protection': self.failed_login_protection,
            'two_factor_enabled': self.two_factor_enabled,
            'email_notifications': self.email_notifications,
            'push_notifications': self.push_notifications,
            'sms_notifications': self.sms_notifications,
        }
    
    def __str__(self):
        return f"Preferences for {self.user.username}"
    
    class Meta:
        verbose_name = 'User Preference'
        verbose_name_plural = 'User Preferences'