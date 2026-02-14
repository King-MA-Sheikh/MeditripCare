from django.urls import path
from . import views
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [

    path('', views.login, name='login'),
    path('logout/', views.logout, name='logout'),
    path('register/', views.register, name='register'),
    path('forgot-password/', views.forgot_password, name='forgot_password'),
    path('verify-otp/', views.verify_otp, name='verify_otp'),
    path('reset-password/', views.reset_password, name='reset_password'),
    path('resend-otp/', views.resend_otp, name='resend_otp'),
    # Dashboard
    path('admin-side/', views.admin_dashboard, name='admin_dashboard'),
    path('api/profile/admin-data/', views.get_admin_profile_data_api, name='get_admin_profile_data'),

    # Dashboard API Endpoints
    path('api/dashboard/stats/', views.get_dashboard_stats, name='get_dashboard_stats'),
    path('api/dashboard/activity/', views.get_recent_activity, name='get_recent_activity'),
    
    path('account-settings/', views.account_settings, name='account_settings'),
    # Preference management URLs
    path('api/preferences/get/', views.get_user_preferences, name='get_user_preferences'),
    path('api/preferences/save/', views.save_user_preferences, name='save_user_preferences'),
    path('api/preferences/save-single/', views.save_single_preference, name='save_single_preference'),
    path('api/preferences/save-all/', views.save_all_preferences, name='save_all_preferences'),
    path('api/preferences/reset/', views.reset_preferences, name='reset_preferences'),

    path('help-support/', views.help_n_support, name='help&support'),
    path('api/support/tickets/create/', views.create_support_ticket_api, name='create_support_ticket'),
    path('api/support/tickets/', views.get_support_tickets_api, name='get_support_tickets'),
    path('api/support/faqs/', views.get_faqs_api, name='get_faqs'),

    path('my-profile/', views.my_profile, name='my-profile'),
    # Profile Management URLs
    path('api/profile/data/', views.get_profile_data_api, name='get_profile_data'),
    path('api/profile/save/', views.save_profile_api, name='save_profile'),
    path('api/profile/image/upload/', views.upload_profile_image_api, name='upload_profile_image'),
    path('api/profile/image/remove/', views.remove_profile_image_api, name='remove_profile_image'),
    path('api/profile/stats/', views.get_profile_stats_api, name='get_profile_stats'),
    path('api/profile/stats/update/', views.update_profile_stats_api, name='update_profile_stats'),
    path('api/profile/export/', views.export_profile_data_api, name='export_profile'),
    
    path('hospital-admin/', views.hospital_admin, name='hospital-admin'),
    path('doctor-admin/', views.doctor_admin, name='doctor-admin'),

    # Login Page - Accessible at /
    path('', views.login, name='login'),

    # Home Page - Accessible at /home/
    path('home/', views.home, name='home'),

    # Patient Management Page - Accessible at /patients/
    path('patients/', views.patient_management, name='patient_management'),
    
    # Test API - Accessible at /api/test/
    path('api/test/', views.test_api, name='test_api'),
    path('api/test-db/', views.test_database, name='test_database'),
    
    # Patient API Endpoints - Accessible at /api/patients/
    path('api/patients/', views.get_patients, name='get_patients'),
    path('api/patients/search/', views.search_patients_for_appointment, name='search_patients'),
    path('api/patients/stats/', views.get_patient_stats, name='get_patient_stats'),
    path('api/patients/create/', views.create_patient, name='create_patient'),
    path('api/patients/update/<str:patient_id>/', views.update_patient, name='update_patient'),
    path('api/patients/delete/<str:patient_id>/', views.delete_patient, name='delete_patient'),
    path('api/patients/delete-all/', views.delete_all_patients, name='delete_all_patients'),

    path('api/appointments/test-create/', views.test_appointment_create, name='test_appointment_create'),
    
    # Appointment API Endpoints - Accessible at /api/appointments/
    path('api/appointments/', views.get_appointments, name='get_appointments'),
    path('api/appointments/stats/', views.get_appointment_stats, name='get_appointment_stats'),
    path('api/appointments/create/', views.create_appointment, name='create_appointment'),
    path('api/appointments/create-with-patient/', views.create_appointment_with_patient, name='create_appointment_with_patient'),
    path('api/appointments/update/<str:appointment_id>/', views.update_appointment, name='update_appointment'),
    path('api/appointments/cancel/<str:appointment_id>/', views.cancel_appointment, name='cancel_appointment'),
    path('api/appointments/delete/<str:appointment_id>/', views.delete_appointment, name='delete_appointment'),
    path('api/appointments/delete-all/', views.delete_all_appointments, name='delete_all_appointments'),
    
    # Export Data - Accessible at /api/export/
    path('api/export/', views.export_data, name='export_data'),

    # Main hospital page
    path('hospitals/', views.hospital, name='hospital'),
    path('no-page-found/', views.search_page_not_found, name='default_search_page'),
    path('hospital-view-style/', views.hospital_view_style, name='hospital_view_style'),
    
    # Hospital detail pages
    path('hospitals/<int:hospital_id>/', views.hospital_detail, name='hospital_detail'),
    path('hospital/<str:hospital_slug>/', views.hospital_detail_by_slug, name='hospital_detail_slug'),
    
    # Hospital API endpoints
    path('api/hospitals/search/', views.hospital_search_api, name='hospital_search'),
    path('api/hospitals/list/', views.hospital_list_api, name='hospital_list'),

    path('api/hospitals/admin/', views.hospital_admin_api, name='hospital_admin_api'),
    path('api/hospitals/import/', views.import_hospitals_from_file, name='import_hospitals'),

    # =========== DOCTOR SECTION ===========
    # Doctor listing page
    path('doctors/', views.doctors, name='doctors'),

    # Doctor detail pages by doctor_id (string like DOC001)
    path('doctors/<str:doctor_id>/', views.doctor_detail, name='doctor_detail'),

    # Doctor detail pages by slug (alternative)
    path('doctor/<str:doctor_slug>/', views.doctor_detail_by_slug, name='doctor_detail_slug'),

    # Doctor API endpoints
    path('api/doctors/search/', views.doctor_search_api, name='doctor_search'),
    path('api/doctors/list/', views.doctor_list_api, name='doctor_list'),
    path('doctor-view/', views.doctor_view, name='doctor_view'),

    # Doctor admin URLs
    path('doctor-admin/', views.doctor_admin, name='doctor-admin'),
    path('api/doctors/admin/', views.doctor_admin_api, name='doctor_admin_api'),

    path('api/doctors/stats/', views.get_doctor_stats, name='get_doctor_stats'),
    path('api/hospitals/stats/', views.get_hospital_stats, name='get_hospital_stats'),

    # Contact API endpoints
    path('api/contacts/create/', views.create_contact, name='create_contact'),
    path('api/contacts/', views.get_contacts, name='get_contacts'),

    #======== User Static Pages ===========
    path('about-us/', views.about, name='about'),
    path('testimonials/', views.testimonials, name='testimonials'),
    path('services/', views.services, name='services'),
    path('contact-us/', views.contact, name='contact'),
    path('blog/', views.blog, name='blog'),

    # =========== Separate Header/Footer =================
    path('header/', views.header, name='header'),
    path('footer/', views.footer, name='footer'),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)