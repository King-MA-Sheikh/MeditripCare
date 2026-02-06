from django.contrib import admin
from .models import Patient, Doctor, Appointment, MedicalRecord

@admin.register(Patient)
class PatientAdmin(admin.ModelAdmin):
    list_display = ('patient_id', 'name', 'age', 'gender', 'contact', 'status', 'registered_date')
    list_filter = ('status', 'gender', 'registered_date')
    search_fields = ('patient_id', 'name', 'contact', 'email')
    readonly_fields = ('patient_id', 'created_at', 'updated_at', 'created_by', 'updated_by')
    fieldsets = (
        ('Personal Information', {
            'fields': ('name', 'age', 'gender', 'contact', 'email', 'address')
        }),
        ('Status Information', {
            'fields': ('status', 'registered_date')
        }),
        ('System Information', {
            'fields': ('patient_id', 'created_by', 'updated_by', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    ordering = ('-registered_date',)
    
    def save_model(self, request, obj, form, change):
        if not obj.created_by:
            obj.created_by = request.user
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)

# Add this to your admin.py after the existing admin classes

@admin.register(Doctor)
class DoctorAdmin(admin.ModelAdmin):
    list_display = ('doctor_id', 'name', 'specialization', 'hospital', 'is_active', 'is_featured', 'created_at')
    list_filter = ('specialization', 'is_active', 'is_featured', 'created_at')
    search_fields = ('doctor_id', 'name', 'hospital', 'email', 'phone')
    readonly_fields = ('doctor_id', 'created_at', 'updated_at', 'created_by', 'updated_by')
    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'title', 'specialization', 'hospital', 'description', 'image')
        }),
        ('Professional Details', {
            'fields': ('experience', 'qualification', 'tags')
        }),
        ('Contact Information', {
            'fields': ('email', 'phone')
        }),
        ('Status & Settings', {
            'fields': ('is_active', 'is_featured', 'is_verified', 'accepts_appointments', 'slug')
        }),
        ('System Information', {
            'fields': ('doctor_id', 'created_by', 'updated_by', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    ordering = ('-created_at',)
    
    def save_model(self, request, obj, form, change):
        if not obj.created_by:
            obj.created_by = request.user
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)

@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ('appointment_id', 'patient', 'appointment_date', 'appointment_time', 'department', 'status', 'doctor')
    list_filter = ('status', 'department', 'appointment_date')
    search_fields = ('appointment_id', 'patient__name', 'hospital')
    readonly_fields = ('appointment_id', 'created_at', 'updated_at', 'created_by')
    fieldsets = (
        ('Appointment Details', {
            'fields': ('patient', 'doctor', 'appointment_date', 'appointment_time', 'department', 'hospital', 'notes')
        }),
        ('Status', {
            'fields': ('status',)
        }),
        ('System Information', {
            'fields': ('appointment_id', 'created_by', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    ordering = ('-appointment_date', '-appointment_time')
    
    def save_model(self, request, obj, form, change):
        if not obj.created_by:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)

@admin.register(MedicalRecord)
class MedicalRecordAdmin(admin.ModelAdmin):
    list_display = ('record_id', 'patient', 'doctor', 'visit_date', 'next_visit')
    list_filter = ('visit_date',)
    search_fields = ('record_id', 'patient__name', 'doctor__name')
    readonly_fields = ('record_id', 'created_at', 'updated_at')