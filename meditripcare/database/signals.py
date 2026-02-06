from django.db.models.signals import post_save, pre_delete
from django.dispatch import receiver
from django.db import transaction
from .models import Patient, Appointment, MedicalRecord

@receiver(post_save, sender=Appointment)
def update_appointment_status(sender, instance, created, **kwargs):
    """
    Automatically update appointment status based on date
    """
    from datetime import date
    
    if not created:
        return
    
    # Mark as completed if appointment date is in the past
    if instance.appointment_date < date.today():
        instance.status = 'completed'
        instance.save()

@receiver(pre_delete, sender=Patient)
def delete_patient_related_data(sender, instance, **kwargs):
    """
    Delete all related data when a patient is deleted
    """
    # Delete all appointments for this patient
    Appointment.objects.filter(patient=instance).delete()
    
    # Delete all medical records for this patient
    MedicalRecord.objects.filter(patient=instance).delete()

@receiver(post_save, sender=Appointment)
def create_appointment_notification(sender, instance, created, **kwargs):
    """
    Create notification when appointment is created or updated
    """
    if created:
        # Log appointment creation
        print(f"New appointment created: {instance.appointment_id} for {instance.patient.name}")
    else:
        # Log appointment update
        print(f"Appointment updated: {instance.appointment_id} - New status: {instance.status}")
