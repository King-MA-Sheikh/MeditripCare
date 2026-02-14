from django.shortcuts import render, get_object_or_404, redirect
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST, require_GET, require_http_methods
from django.db.models import Q, Count
from django.utils import timezone
from django.core.paginator import Paginator
from django.db import transaction
from django.contrib import messages
from datetime import date, datetime
import json
from .models import *
from .forms import *

from django.contrib.auth import login as auth_login, logout as auth_logout, authenticate
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from datetime import date, datetime, timedelta
import json, random, string
from django.core.mail import send_mail
from django.conf import settings
from django.utils.crypto import get_random_string
from django.core.cache import cache
import uuid
import logging
import sys

# Setup logger
logger = logging.getLogger(__name__)

# ================ HELPER FUNCTIONS ================
def get_client_ip(request):
    """Get client IP address"""
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0]
    else:
        ip = request.META.get('REMOTE_ADDR')
    return ip

def generate_otp(length=6):
    """Generate a random numeric OTP"""
    return ''.join(random.choice(string.digits) for _ in range(length))

def mask_email(email):
    """Mask email for display"""
    if '@' not in email:
        return email
    local, domain = email.split('@')
    if len(local) <= 3:
        return f"{local}@*****"
    return f"{local[:3]}*****@{domain}"

def send_otp_email(user, otp_code):
    """Send OTP email to user"""
    print(f"DEBUG: Sending OTP email to {user.email}")
    print(f"DEBUG: OTP Code: {otp_code}")
    
    # Always log OTP in development
    if settings.DEBUG:
        print(f"\n{'='*50}")
        print(f"📧 OTP for {user.email}: {otp_code}")
        print(f"{'='*50}\n")
        
        # Save to file for debugging
        try:
            with open('otp_log.txt', 'a') as f:
                f.write(f"{datetime.now()}: OTP for {user.email}: {otp_code}\n")
        except:
            pass
    
    # Production email sending
    subject = 'Meditrip Care - Password Reset OTP'
    message = f"""
Dear {user.get_full_name() or user.username},

You have requested to reset your password for Meditrip Care.

Your OTP code is: {otp_code}

This OTP is valid for 5 minutes.

If you didn't request this, please ignore this email.

Best regards,
Meditrip Care Team
"""
    
    from_email = settings.DEFAULT_FROM_EMAIL
    
    try:
        # In development, print email details
        if settings.DEBUG:
            print(f"\n{'='*50}")
            print(f"📧 EMAIL DETAILS:")
            print(f"To: {user.email}")
            print(f"From: {from_email}")
            print(f"Subject: {subject}")
            print(f"Message: {message}")
            print(f"{'='*50}\n")
        
        # Actually send the email
        send_mail(
            subject,
            message,
            from_email,
            [user.email],
            fail_silently=False,
        )
        
        print(f"DEBUG: Email sent successfully to {user.email}")
        return True
        
    except Exception as e:
        print(f"DEBUG: Failed to send email: {str(e)}")
        
        # Print detailed error
        import traceback
        traceback.print_exc()
        
        return False

# ================ AUTHENTICATION VIEWS ================
@csrf_exempt
def login(request):
    """Handle user login"""
    if request.method == 'POST':
        logger.info(f"Login attempt from IP: {get_client_ip(request)}")
        
        try:
            # Parse request data
            if request.content_type == 'application/json':
                data = json.loads(request.body)
            else:
                data = request.POST
            
            username = data.get('username', '').strip()
            password = data.get('password', '')
            remember_me = data.get('remember_me', False)
            
            logger.info(f"Login attempt for username: {username}")
            
            # Validate input
            if not username or not password:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Please enter both username and password.'
                }, status=400)
            
            # Find user by username or email
            user = None
            try:
                # Try username first
                user = User.objects.get(username=username)
                logger.info(f"Found user by username: {user.username}")
            except User.DoesNotExist:
                try:
                    # Try email
                    user = User.objects.get(email=username)
                    logger.info(f"Found user by email: {user.username}")
                except User.DoesNotExist:
                    logger.warning(f"User not found: {username}")
                    return JsonResponse({
                        'status': 'error',
                        'message': 'Invalid username or password.'
                    }, status=401)
            
            # Authenticate user
            auth_user = authenticate(request, username=user.username, password=password)
            
            if auth_user is None:
                logger.warning(f"Authentication failed for user: {user.username}")
                return JsonResponse({
                    'status': 'error',
                    'message': 'Invalid username or password.'
                }, status=401)
            
            # Check if user is active
            if not auth_user.is_active:
                logger.warning(f"Inactive user tried to login: {user.username}")
                return JsonResponse({
                    'status': 'error',
                    'message': 'Your account is deactivated. Please contact administrator.'
                }, status=403)
            
            # Login user
            auth_login(request, auth_user)
            logger.info(f"User logged in successfully: {auth_user.username}")
            
            # Create or update user profile
            try:
                profile = UserProfile.objects.get(user=auth_user)
            except UserProfile.DoesNotExist:
                profile = UserProfile.objects.create(
                    user=auth_user,
                    role='staff'
                )
                logger.info(f"Created new profile for user: {auth_user.username}")
            
            # Update profile info
            profile.last_login_ip = get_client_ip(request)
            profile.last_login_time = timezone.now()
            profile.save()
            
            # Set session expiry
            if remember_me:
                request.session.set_expiry(1209600)  # 2 weeks
            else:
                request.session.set_expiry(0)  # Browser session
            
            # Prepare response
            response_data = {
                'status': 'success',
                'message': 'Login successful!',
                'redirect': '/admin-side/',
                'user': {
                    'id': auth_user.id,
                    'username': auth_user.username,
                    'email': auth_user.email,
                    'first_name': auth_user.first_name,
                    'last_name': auth_user.last_name,
                    'role': profile.role
                }
            }
            
            return JsonResponse(response_data)
            
        except json.JSONDecodeError:
            logger.error("Invalid JSON in login request")
            return JsonResponse({
                'status': 'error',
                'message': 'Invalid request data.'
            }, status=400)
            
        except Exception as e:
            logger.error(f"Login error: {str(e)}", exc_info=True)
            return JsonResponse({
                'status': 'error',
                'message': 'An error occurred during login. Please try again.'
            }, status=500)
    
    # GET request - show login page
    return render(request, 'admin-side/login.html')

@login_required
def logout(request):
    """Handle user logout"""
    auth_logout(request)
    return redirect('login')

@csrf_exempt
def register(request):
    """Handle user registration"""
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            logger.info(f"Registration attempt with data: {data.get('username', 'No username')}")
            
            # Validate required fields
            required_fields = ['username', 'email', 'password', 'first_name', 'last_name', 'mobile']
            for field in required_fields:
                if not data.get(field):
                    return JsonResponse({
                        'status': 'error',
                        'message': f'{field.replace("_", " ").title()} is required.'
                    }, status=400)
            
            # Check if username already exists
            if User.objects.filter(username=data['username']).exists():
                return JsonResponse({
                    'status': 'error',
                    'message': 'Username already exists. Please choose a different one.'
                }, status=400)
            
            # Check if email already exists
            if User.objects.filter(email=data['email']).exists():
                return JsonResponse({
                    'status': 'error',
                    'message': 'Email already registered. Please use a different email or login.'
                }, status=400)
            
            # Validate password
            if len(data['password']) < 8:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Password must be at least 8 characters long.'
                }, status=400)
            
            # Check if passwords match
            if data.get('confirm_password') and data['password'] != data.get('confirm_password'):
                return JsonResponse({
                    'status': 'error',
                    'message': 'Passwords do not match.'
                }, status=400)
            
            # Create user
            with transaction.atomic():
                user = User.objects.create_user(
                    username=data['username'],
                    email=data['email'],
                    password=data['password'],
                    first_name=data['first_name'],
                    last_name=data['last_name']
                )
                
                # Create user profile
                UserProfile.objects.create(
                    user=user,
                    phone=data.get('phone', ''),
                    mobile=data.get('mobile', ''),
                    date_of_birth=data.get('date_of_birth'),
                    gender=data.get('gender', ''),
                    address=data.get('address', ''),
                    city=data.get('city', ''),
                    state=data.get('state', ''),
                    zip_code=data.get('zip_code', ''),
                    country=data.get('country', 'India'),
                    designation=data.get('designation', 'staff'),
                    department=data.get('department', ''),
                    is_verified=True,
                    is_active=True
                )
                
                logger.info(f"User registered successfully: {user.username}")
                
                return JsonResponse({
                    'status': 'success',
                    'message': 'Registration successful! You can now login.',
                    'user_id': user.id,
                    'username': user.username
                })
                
        except json.JSONDecodeError:
            return JsonResponse({
                'status': 'error',
                'message': 'Invalid request data.'
            }, status=400)
            
        except Exception as e:
            logger.error(f"Registration error: {str(e)}", exc_info=True)
            return JsonResponse({
                'status': 'error',
                'message': f'Registration failed: {str(e)}'
            }, status=500)
    
    return JsonResponse({
        'status': 'error',
        'message': 'Invalid request method.'
    }, status=405)

@csrf_exempt
def forgot_password(request):
    """Handle forgot password request"""
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            username_or_email = data.get('username_or_email', '').strip()
            
            print(f"DEBUG: Forgot password request for: {username_or_email}")
            print(f"DEBUG: Running in DEBUG mode: {settings.DEBUG}")
            
            if not username_or_email:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Please enter username or email.'
                }, status=400)
            
            # Find user
            user = None
            try:
                if '@' in username_or_email:
                    user = User.objects.get(email=username_or_email)
                    print(f"DEBUG: Found user by email: {user.username}")
                else:
                    user = User.objects.get(username=username_or_email)
                    print(f"DEBUG: Found user by username: {user.username}")
            except User.DoesNotExist:
                print(f"DEBUG: User not found: {username_or_email}")
                # For security, don't reveal if user exists
                return JsonResponse({
                    'status': 'success',  # Still return success
                    'message': 'If an account exists with that email, OTP has been sent.',
                    'email': 'user@example.com'
                })
            
            # Check if user has email
            if not user.email:
                print(f"DEBUG: User {user.username} has no email address")
                return JsonResponse({
                    'status': 'error',
                    'message': 'No email address found for this account.'
                }, status=400)
            
            # Generate OTP
            otp_code = generate_otp()
            token = uuid.uuid4()
            
            print(f"DEBUG: Generated OTP: {otp_code} for user: {user.username}")
            print(f"DEBUG: User email: {user.email}")
            
            # Delete existing OTPs
            PasswordResetOTP.objects.filter(user=user, is_used=False).delete()
            
            # Save new OTP
            otp_obj = PasswordResetOTP.objects.create(
                user=user,
                otp_code=otp_code,
                token=token,
                expires_at=timezone.now() + timedelta(minutes=5)
            )
            
            print(f"DEBUG: OTP saved to database: {otp_code}")
            
            # DEBUG: Print email settings
            print(f"DEBUG: EMAIL_BACKEND: {settings.EMAIL_BACKEND}")
            print(f"DEBUG: EMAIL_HOST: {settings.EMAIL_HOST}")
            print(f"DEBUG: EMAIL_PORT: {settings.EMAIL_PORT}")
            print(f"DEBUG: EMAIL_USE_TLS: {settings.EMAIL_USE_TLS}")
            print(f"DEBUG: EMAIL_HOST_USER: {settings.EMAIL_HOST_USER}")
            print(f"DEBUG: DEFAULT_FROM_EMAIL: {settings.DEFAULT_FROM_EMAIL}")
            
            # Send OTP email
            email_sent = send_otp_email(user, otp_code)
            
            if not email_sent:
                print(f"DEBUG: Email sending failed for {user.email}")
                return JsonResponse({
                    'status': 'error',
                    'message': 'Failed to send OTP email. Please try again later.'
                }, status=500)
            
            # Store in session
            request.session['reset_token'] = str(token)
            request.session['reset_user_id'] = user.id
            
            print(f"DEBUG: Session stored - Token: {token}, User ID: {user.id}")
            
            # Prepare response
            response_data = {
                'status': 'success',
                'message': 'OTP sent successfully to your email.',
                'token': str(token),
                'email': mask_email(user.email)
            }
            
            # For debugging, include OTP in response
            if settings.DEBUG:
                response_data['debug_otp'] = otp_code
                response_data['debug_user'] = user.username
                print(f"DEBUG: Sending response with OTP: {otp_code}")
            
            return JsonResponse(response_data)
                
        except Exception as e:
            print(f"DEBUG: Error in forgot_password: {str(e)}")
            import traceback
            traceback.print_exc()
            return JsonResponse({
                'status': 'error',
                'message': f'An error occurred: {str(e)}'
            }, status=500)
    
    return JsonResponse({
        'status': 'error',
        'message': 'Invalid request method.'
    }, status=405)

@csrf_exempt
def verify_otp(request):
    """Verify OTP for password reset"""
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            otp_code = data.get('otp_code', '').strip()
            token = request.session.get('reset_token')
            user_id = request.session.get('reset_user_id')
            
            print(f"DEBUG: Verifying OTP: {otp_code}")
            print(f"DEBUG: Session token: {token}")
            print(f"DEBUG: Session user_id: {user_id}")
            
            if not token or not user_id:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Session expired. Please start over.'
                }, status=400)
            
            if not otp_code or len(otp_code) != 6:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Please enter a valid 6-digit OTP.'
                }, status=400)
            
            # Verify OTP
            try:
                user = User.objects.get(id=user_id)
                otp_obj = PasswordResetOTP.objects.get(
                    user=user,
                    token=token,
                    otp_code=otp_code,
                    is_used=False
                )
                
                print(f"DEBUG: Found OTP object for user: {user.username}")
                
                # Check expiry
                if timezone.now() > otp_obj.expires_at:
                    otp_obj.delete()
                    print(f"DEBUG: OTP expired at {otp_obj.expires_at}")
                    return JsonResponse({
                        'status': 'error',
                        'message': 'OTP has expired. Please request a new one.'
                    }, status=400)
                
                # Mark as used
                otp_obj.mark_as_used()
                
                # Store verification
                request.session['otp_verified'] = True
                
                print(f"DEBUG: OTP verified successfully")
                
                return JsonResponse({
                    'status': 'success',
                    'message': 'OTP verified successfully.'
                })
                
            except PasswordResetOTP.DoesNotExist:
                print(f"DEBUG: Invalid OTP - no matching record found")
                return JsonResponse({
                    'status': 'error',
                    'message': 'Invalid OTP. Please try again.'
                }, status=400)
                
        except Exception as e:
            logger.error(f"OTP verification error: {str(e)}", exc_info=True)
            return JsonResponse({
                'status': 'error',
                'message': 'Verification failed.'
            }, status=500)
    
    return JsonResponse({
        'status': 'error',
        'message': 'Invalid request method.'
    }, status=405)

@csrf_exempt
def reset_password(request):
    """Reset password after OTP verification"""
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            
            # Check OTP verification
            if not request.session.get('otp_verified') or not request.session.get('reset_user_id'):
                return JsonResponse({
                    'status': 'error',
                    'message': 'Please verify OTP first.'
                }, status=400)
            
            new_password = data.get('new_password', '')
            confirm_password = data.get('confirm_password', '')
            
            if not new_password or not confirm_password:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Please fill in both password fields.'
                }, status=400)
            
            if new_password != confirm_password:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Passwords do not match.'
                }, status=400)
            
            if len(new_password) < 8:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Password must be at least 8 characters.'
                }, status=400)
            
            # Update password
            user_id = request.session['reset_user_id']
            user = User.objects.get(id=user_id)
            user.set_password(new_password)
            user.save()
            
            # Clear session
            request.session.pop('reset_token', None)
            request.session.pop('reset_user_id', None)
            request.session.pop('otp_verified', None)
            
            logger.info(f"Password reset for user: {user.username}")
            
            return JsonResponse({
                'status': 'success',
                'message': 'Password reset successful! You can now login.'
            })
            
        except Exception as e:
            logger.error(f"Password reset error: {str(e)}", exc_info=True)
            return JsonResponse({
                'status': 'error',
                'message': 'Password reset failed.'
            }, status=500)
    
    return JsonResponse({
        'status': 'error',
        'message': 'Invalid request method.'
    }, status=405)

@csrf_exempt
def resend_otp(request):
    """Resend OTP"""
    if request.method == 'POST':
        try:
            token = request.session.get('reset_token')
            user_id = request.session.get('reset_user_id')
            
            if not token or not user_id:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Session expired. Please start over.'
                }, status=400)
            
            user = User.objects.get(id=user_id)
            
            # Delete old OTPs
            PasswordResetOTP.objects.filter(user=user, is_used=False).delete()
            
            # Generate new OTP
            otp_code = generate_otp()
            new_token = uuid.uuid4()
            
            print(f"DEBUG: Resending OTP: {otp_code} to {user.email}")
            
            # Save new OTP
            otp_obj = PasswordResetOTP.objects.create(
                user=user,
                otp_code=otp_code,
                token=new_token,
                expires_at=timezone.now() + timedelta(minutes=5)
            )
            
            # Send email
            email_sent = send_otp_email(user, otp_code)
            
            if not email_sent:
                return JsonResponse({
                    'status': 'error',
                    'message': 'Failed to resend OTP email.'
                }, status=500)
            
            # Update session
            request.session['reset_token'] = str(new_token)
            
            response_data = {
                'status': 'success',
                'message': 'New OTP sent successfully.'
            }
            
            if settings.DEBUG:
                response_data['debug_otp'] = otp_code
                
            return JsonResponse(response_data)
            
        except Exception as e:
            logger.error(f"Resend OTP error: {str(e)}", exc_info=True)
            return JsonResponse({
                'status': 'error',
                'message': 'Failed to resend OTP.'
            }, status=500)
    
    return JsonResponse({
        'status': 'error',
        'message': 'Invalid request method.'
    }, status=405)


def home(request):
    return render(request, 'user-side/home.html')

def patient_management(request):
    """Patient management page - NO LOGIN REQUIRED"""
    return render(request, 'admin-side/pateint.html')

# ============ Patient API Views ============
@require_GET
def get_patients(request):
    """Get all patients with search and pagination"""
    search = request.GET.get('search', '')
    page = request.GET.get('page', 1)
    status = request.GET.get('status', '')
    
    patients = Patient.objects.all()
    
    if search:
        patients = patients.filter(
            Q(name__icontains=search) |
            Q(patient_id__icontains=search) |
            Q(contact__icontains=search) |
            Q(email__icontains=search)
        )
    
    if status:
        patients = patients.filter(status=status)
    
    # Pagination
    paginator = Paginator(patients, 10)
    
    try:
        patients_page = paginator.page(page)
    except:
        patients_page = paginator.page(1)
    
    patients_data = []
    for patient in patients_page:
        patients_data.append({
            'id': patient.patient_id,
            'name': patient.name,
            'age': patient.age,
            'gender': patient.gender,
            'contact': patient.contact,
            'email': patient.email or '',
            'address': patient.address or '',
            'status': patient.status,
            'registered_date': patient.registered_date.strftime('%Y-%m-%d'),
            'created_at': patient.created_at.strftime('%Y-%m-%d %H:%M'),
        })
    
    return JsonResponse({
        'patients': patients_data,
        'total_pages': paginator.num_pages,
        'current_page': patients_page.number,
        'has_next': patients_page.has_next(),
        'has_previous': patients_page.has_previous(),
        'total_count': paginator.count,
    })


# Add this function to your views.py after the get_patients function
@require_GET
def search_patients_for_appointment(request):
    """Search patients for appointment booking - SIMPLIFIED VERSION"""
    try:
        search_term = request.GET.get('search', '').strip()
        
        if not search_term:
            return JsonResponse({
                'patients': [],
                'count': 0,
                'message': 'Please enter a search term'
            })
        
        # Search patients by name, contact, email, or patient ID
        patients = Patient.objects.filter(
            Q(name__icontains=search_term) |
            Q(contact__icontains=search_term) |
            Q(email__icontains=search_term) |
            Q(patient_id__icontains=search_term)
        ).filter(status='active').order_by('name')[:20]  # Limit to 20 active patients
        
        patients_data = []
        for patient in patients:
            patients_data.append({
                'id': patient.patient_id,
                'name': patient.name,
                'age': patient.age,
                'gender': patient.gender,
                'contact': patient.contact,
                'email': patient.email or '',
                'address': patient.address or '',
                'status': patient.status
            })
        
        return JsonResponse({
            'success': True,
            'patients': patients_data,
            'count': len(patients_data),
            'message': f'Found {len(patients_data)} patient(s)'
        })
        
    except Exception as e:
        print(f"Error in search_patients_for_appointment: {str(e)}")
        return JsonResponse({
            'success': False,
            'patients': [],
            'count': 0,
            'message': f'Error searching patients: {str(e)}'
        }, status=500)

@require_GET
def test_database(request):
    """Test database connection"""
    try:
        # Test Patient model
        patient_count = Patient.objects.count()
        
        # Test Appointment model
        appointment_count = Appointment.objects.count()
        
        return JsonResponse({
            'success': True,
            'database': 'Connected',
            'patient_count': patient_count,
            'appointment_count': appointment_count,
        })
    except Exception as e:
        return JsonResponse({
            'success': False,
            'database': 'Error',
            'error': str(e),
        }, status=500)

@require_GET
def get_patient_stats(request):
    """Get patient statistics - WORKING VERSION"""
    try:
        # Use try-except for each query
        try:
            total_patients = Patient.objects.count()
        except:
            total_patients = 0
            
        try:
            active_patients = Patient.objects.filter(status='active').count()
        except:
            active_patients = 0
            
        try:
            inactive_patients = Patient.objects.filter(status='inactive').count()
        except:
            inactive_patients = 0
            
        try:
            pending_patients = Patient.objects.filter(status='pending').count()
        except:
            pending_patients = 0
        
        return JsonResponse({
            'total_patients': total_patients,
            'active_patients': active_patients,
            'inactive_patients': inactive_patients,
            'pending_patients': pending_patients,
        })
        
    except Exception as e:
        print(f"Critical error in get_patient_stats: {str(e)}")
        return JsonResponse({
            'total_patients': 0,
            'active_patients': 0,
            'inactive_patients': 0,
            'pending_patients': 0,
        })

@csrf_exempt
@require_POST
def create_patient(request):
    """Create new patient"""
    try:
        data = json.loads(request.body)
        form = PatientForm(data)
        
        if form.is_valid():
            patient = form.save()
            
            return JsonResponse({
                'success': True,
                'message': 'Patient created successfully!',
                'patient': {
                    'id': patient.patient_id,
                    'name': patient.name,
                    'age': patient.age,
                    'gender': patient.gender,
                    'contact': patient.contact,
                    'email': patient.email or '',
                    'address': patient.address or '',
                    'status': patient.status,
                    'registered_date': patient.registered_date.strftime('%Y-%m-%d'),
                }
            })
        else:
            return JsonResponse({
                'success': False,
                'errors': form.errors,
                'message': 'Please fix the errors below.'
            }, status=400)
            
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error creating patient: {str(e)}'
        }, status=500)

@csrf_exempt
@require_http_methods(["PUT"])
def update_patient(request, patient_id):
    """Update existing patient"""
    try:
        patient = get_object_or_404(Patient, patient_id=patient_id)
        data = json.loads(request.body)
        form = PatientForm(data, instance=patient)
        
        if form.is_valid():
            patient = form.save()
            
            return JsonResponse({
                'success': True,
                'message': 'Patient updated successfully!',
                'patient': {
                    'id': patient.patient_id,
                    'name': patient.name,
                    'age': patient.age,
                    'gender': patient.gender,
                    'contact': patient.contact,
                    'email': patient.email or '',
                    'address': patient.address or '',
                    'status': patient.status,
                }
            })
        else:
            return JsonResponse({
                'success': False,
                'errors': form.errors,
                'message': 'Please fix the errors below.'
            }, status=400)
            
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error updating patient: {str(e)}'
        }, status=500)

@csrf_exempt
@require_POST
def delete_patient(request, patient_id):
    """Delete a patient"""
    try:
        patient = get_object_or_404(Patient, patient_id=patient_id)
        patient_name = patient.name
        
        # Delete patient and related data
        with transaction.atomic():
            # Delete related appointments and medical records
            Appointment.objects.filter(patient=patient).delete()
            MedicalRecord.objects.filter(patient=patient).delete()
            patient.delete()
        
        return JsonResponse({
            'success': True,
            'message': f'Patient "{patient_name}" deleted successfully!'
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error deleting patient: {str(e)}'
        }, status=500)

@csrf_exempt
@require_POST
def delete_all_patients(request):
    """Delete all patients"""
    try:
        confirm = json.loads(request.body).get('confirm', False)
        
        if not confirm:
            return JsonResponse({
                'success': False,
                'message': 'Confirmation required to delete all patients.'
            }, status=400)
        
        patient_count = Patient.objects.count()
        
        with transaction.atomic():
            # Delete all related data first
            Appointment.objects.all().delete()
            MedicalRecord.objects.all().delete()
            Patient.objects.all().delete()
        
        return JsonResponse({
            'success': True,
            'message': f'All {patient_count} patients and related data deleted successfully!'
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error deleting patients: {str(e)}'
        }, status=500)

# ============ Appointment API Views ============
@require_GET
def get_appointments(request):
    """Get all appointments with filters"""
    status_filter = request.GET.get('status', '')
    date_filter = request.GET.get('date', '')
    department_filter = request.GET.get('department', '')
    
    appointments = Appointment.objects.select_related('patient', 'doctor').all()
    
    if status_filter:
        appointments = appointments.filter(status=status_filter)
    
    if date_filter:
        appointments = appointments.filter(appointment_date=date_filter)
    
    if department_filter:
        appointments = appointments.filter(department=department_filter)
    
    # Get upcoming appointments (from today onwards)
    today = timezone.now().date()
    upcoming_appointments = appointments.filter(appointment_date__gte=today).order_by('appointment_date', 'appointment_time')
    
    appointments_data = []
    for appointment in upcoming_appointments:
        appointments_data.append({
            'id': appointment.appointment_id,
            'patient_name': appointment.patient.name,
            'patient_id': appointment.patient.patient_id,
            'mobile': appointment.patient.contact,
            'date': appointment.appointment_date.strftime('%Y-%m-%d'),
            'time': appointment.appointment_time,
            'department': appointment.department,
            'hospital': appointment.hospital,
            'notes': appointment.notes or '',
            'status': appointment.status,
            'created_date': appointment.created_at.strftime('%Y-%m-%d'),
            'doctor_name': appointment.doctor.name if appointment.doctor else 'Not Assigned',
            'doctor_id': appointment.doctor.doctor_id if appointment.doctor else None,
        })
    
    return JsonResponse({
        'appointments': appointments_data,
        'total': appointments.count(),
        'upcoming': upcoming_appointments.count(),
    })

@require_GET
def get_appointment_stats(request):
    """Get appointment statistics - WORKING VERSION"""
    try:
        # Use try-except for each query
        try:
            total_appointments = Appointment.objects.count()
        except:
            total_appointments = 0
            
        try:
            confirmed_appointments = Appointment.objects.filter(status='confirmed').count()
        except:
            confirmed_appointments = 0
            
        try:
            pending_appointments = Appointment.objects.filter(status='pending').count()
        except:
            pending_appointments = 0
            
        try:
            cancelled_appointments = Appointment.objects.filter(status='cancelled').count()
        except:
            cancelled_appointments = 0
            
        try:
            today = timezone.now().date()
            today_appointments = Appointment.objects.filter(appointment_date=today).count()
        except:
            today_appointments = 0
        
        return JsonResponse({
            'total_appointments': total_appointments,
            'confirmed_appointments': confirmed_appointments,
            'pending_appointments': pending_appointments,
            'cancelled_appointments': cancelled_appointments,
            'today_appointments': today_appointments,
        })
        
    except Exception as e:
        print(f"Critical error in get_appointment_stats: {str(e)}")
        return JsonResponse({
            'total_appointments': 0,
            'confirmed_appointments': 0,
            'pending_appointments': 0,
            'cancelled_appointments': 0,
            'today_appointments': 0,
        })

@csrf_exempt
@require_POST
def create_appointment(request):
    """Create appointment from BOTH home page and patient panel"""
    try:
        print("=== APPOINTMENT CREATE REQUEST ===")
        print(f"Request body: {request.body}")
        
        data = json.loads(request.body)
        print(f"Parsed data: {data}")
        
        # Validate required fields
        required_fields = ['patient_name', 'mobile', 'appointment_date', 'appointment_time', 'department', 'hospital']
        
        missing_fields = []
        for field in required_fields:
            if field not in data or not data[field]:
                missing_fields.append(field)
        
        if missing_fields:
            print(f"Missing fields: {missing_fields}")
            return JsonResponse({
                'success': False,
                'message': f'Missing required fields: {", ".join(missing_fields)}'
            }, status=400)
        
        # Convert date string to date object
        try:
            from datetime import datetime
            appointment_date = datetime.strptime(data['appointment_date'], '%Y-%m-%d').date()
        except (ValueError, KeyError):
            return JsonResponse({
                'success': False,
                'message': 'Invalid date format. Use YYYY-MM-DD format.'
            }, status=400)
        
        # Validate date is not in the past
        from datetime import date
        if appointment_date < date.today():
            return JsonResponse({
                'success': False,
                'message': 'Appointment date cannot be in the past.'
            }, status=400)
        
        # Find or create patient
        patient_name = data.get('patient_name', '').strip()
        mobile = data.get('mobile', '').strip()
        
        print(f"Looking for patient with mobile: {mobile}")
        
        # Clean mobile number (remove non-digits)
        import re
        cleaned_mobile = re.sub(r'\D', '', mobile)
        
        # Check if patient exists with this mobile
        patient = Patient.objects.filter(contact__contains=cleaned_mobile).first()
        
        # Additional patient info from home page (optional fields)
        patient_age = data.get('age', 0)
        patient_gender = data.get('gender', 'Other')
        patient_email = data.get('email', '')
        patient_address = data.get('address', '')
        
        if not patient:
            print(f"Patient not found with mobile {mobile}. Creating new patient...")
            try:
                # Create new patient with additional info if available
                patient_data = {
                    'name': patient_name,
                    'contact': cleaned_mobile,
                    'age': patient_age,
                    'gender': patient_gender,
                    'status': 'active',
                }
                
                # Add optional fields if provided
                if patient_email:
                    patient_data['email'] = patient_email
                if patient_address:
                    patient_data['address'] = patient_address
                
                # Use PatientForm to create patient
                patient_form = PatientForm(patient_data)
                if patient_form.is_valid():
                    patient = patient_form.save()
                    print(f"New patient created: {patient.patient_id} - {patient.name}")
                else:
                    print(f"Patient form errors: {patient_form.errors}")
                    # Still try to create with minimum required fields
                    patient = Patient.objects.create(
                        name=patient_name,
                        contact=cleaned_mobile,
                        age=patient_age,
                        gender=patient_gender,
                        status='active'
                    )
            except Exception as e:
                print(f"Error creating patient: {str(e)}")
                return JsonResponse({
                    'success': False,
                    'message': f'Error creating patient: {str(e)}'
                }, status=400)
        else:
            print(f"Found existing patient: {patient.patient_id} - {patient.name}")
            
            # Update patient info if provided from home page
            update_needed = False
            if patient_email and not patient.email:
                patient.email = patient_email
                update_needed = True
            if patient_address and not patient.address:
                patient.address = patient_address
                update_needed = True
            if patient_age and patient.age == 0:
                patient.age = patient_age
                update_needed = True
            if patient_gender and patient.gender == 'Other':
                patient.gender = patient_gender
                update_needed = True
                
            if update_needed:
                patient.save()
                print(f"Updated patient info for {patient.name}")
        
        # Create appointment
        print(f"Creating appointment with data: {data}")
        try:
            appointment = Appointment(
                patient=patient,
                appointment_date=appointment_date,
                appointment_time=data['appointment_time'],
                department=data['department'],
                hospital=data['hospital'].strip(),
                notes=data.get('notes', '').strip(),
                status='pending'
            )
            
            # Save the appointment
            appointment.save()
            
            print(f"Appointment created: {appointment.appointment_id}")
            
        except Exception as e:
            print(f"Error creating appointment: {str(e)}")
            import traceback
            print("Traceback:", traceback.format_exc())
            return JsonResponse({
                'success': False,
                'message': f'Error creating appointment: {str(e)}'
            }, status=400)
        
        # Return success response
        response_data = {
            'success': True,
            'message': 'Appointment booked successfully!',
            'appointment_id': appointment.appointment_id,
            'appointment': {
                'id': appointment.appointment_id,
                'patient_name': patient.name,
                'mobile': patient.contact,
                'date': appointment.appointment_date.strftime('%Y-%m-%d'),
                'time': appointment.appointment_time,
                'department': appointment.department,
                'hospital': appointment.hospital,
                'notes': appointment.notes or '',
                'status': appointment.status,
            },
            'patient': {
                'id': patient.patient_id,
                'name': patient.name,
                'age': patient.age,
                'gender': patient.gender,
                'email': patient.email or '',
                'address': patient.address or ''
            }
        }
        
        print(f"Returning success response")
        return JsonResponse(response_data)
        
    except json.JSONDecodeError as e:
        print(f"JSON decode error: {str(e)}")
        return JsonResponse({
            'success': False,
            'message': f'Invalid JSON data: {str(e)}'
        }, status=400)
    except Exception as e:
        print(f"General error in create_appointment: {str(e)}")
        import traceback
        print("Full traceback:", traceback.format_exc())
        return JsonResponse({
            'success': False,
            'message': f'Error creating appointment: {str(e)}'
        }, status=500)

@csrf_exempt
@require_POST
def test_date_handling(request):
    """Test endpoint to debug date issues"""
    try:
        data = json.loads(request.body)
        print("Test data:", data)
        
        from datetime import datetime
        
        if 'date' in data:
            date_str = data['date']
            try:
                date_obj = datetime.strptime(date_str, '%Y-%m-%d').date()
                return JsonResponse({
                    'success': True,
                    'original': date_str,
                    'parsed': str(date_obj),
                    'type': str(type(date_obj))
                })
            except Exception as e:
                return JsonResponse({
                    'success': False,
                    'error': str(e),
                    'original': date_str
                })
        
        return JsonResponse({
            'success': False,
            'message': 'No date provided'
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        })

# Add this test endpoint to debug
@csrf_exempt
@require_POST
def test_appointment_create(request):
    """Test endpoint to debug appointment creation"""
    print("=== TEST APPOINTMENT CREATE ===")
    
    # Try to create a test appointment
    try:
        # Create a test patient if needed
        test_patient, created = Patient.objects.get_or_create(
            contact='+1234567890',
            defaults={
                'name': 'Test Patient',
                'age': 30,
                'gender': 'Male',
                'status': 'active',
                'email': 'test@example.com'
            }
        )
        
        # Create test appointment
        appointment = Appointment.objects.create(
            patient=test_patient,
            appointment_date='2025-01-22',
            appointment_time='10:00 AM - 11:00 AM',
            department='Cardiology',
            hospital='Test Hospital',
            notes='Test appointment',
            status='pending'
        )
        
        return JsonResponse({
            'success': True,
            'message': 'Test appointment created!',
            'appointment_id': appointment.appointment_id,
            'patient_id': test_patient.patient_id
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Test failed: {str(e)}'
        }, status=500)

@csrf_exempt
@require_POST
def create_appointment_with_patient(request):
    """Create appointment with patient - SIMPLIFIED VERSION"""
    try:
        data = json.loads(request.body)
        
        # Validate required fields
        required_fields = ['patient_name', 'mobile', 'appointment_date', 'appointment_time', 'department', 'hospital']
        for field in required_fields:
            if not data.get(field):
                return JsonResponse({
                    'success': False,
                    'message': f'{field.replace("_", " ").title()} is required.'
                }, status=400)
        
        # Get patient data
        patient_name = data.get('patient_name', '')
        mobile = data.get('mobile', '')
        patient_age = data.get('patient_age', 0)
        patient_gender = data.get('patient_gender', 'Other')
        patient_email = data.get('patient_email', '')
        patient_address = data.get('patient_address', '')
        
        # Check if patient already exists with this mobile
        patient = Patient.objects.filter(contact=mobile).first()
        
        is_new_patient = False
        
        if not patient:
            # Create new patient
            try:
                patient = Patient.objects.create(
                    name=patient_name,
                    contact=mobile,
                    age=patient_age,
                    gender=patient_gender,
                    email=patient_email,
                    address=patient_address,
                    status='active'
                )
                is_new_patient = True
            except Exception as e:
                return JsonResponse({
                    'success': False,
                    'message': f'Error creating patient: {str(e)}'
                }, status=400)
        else:
            # Update existing patient information if provided
            if patient_name and patient.name != patient_name:
                patient.name = patient_name
            if patient_email and patient.email != patient_email:
                patient.email = patient_email
            if patient_age:
                patient.age = patient_age
            if patient_gender:
                patient.gender = patient_gender
            patient.save()
        
        # Create appointment
        try:
            appointment = Appointment.objects.create(
                patient=patient,
                appointment_date=data['appointment_date'],
                appointment_time=data['appointment_time'],
                department=data['department'],
                hospital=data['hospital'],
                notes=data.get('notes', ''),
                status='pending'
            )
        except Exception as e:
            return JsonResponse({
                'success': False,
                'message': f'Error creating appointment: {str(e)}'
            }, status=400)
        
        # Return response
        response_data = {
            'success': True,
            'message': f'Appointment booked successfully! {"New patient created." if is_new_patient else "Existing patient updated."}',
            'appointment': {
                'id': appointment.appointment_id,
                'patient_name': patient.name,
                'mobile': patient.contact,
                'date': appointment.appointment_date.strftime('%Y-%m-%d'),
                'time': appointment.appointment_time,
                'department': appointment.department,
                'hospital': appointment.hospital,
                'notes': appointment.notes or '',
                'status': appointment.status,
            },
            'patient': {
                'id': patient.patient_id,
                'name': patient.name,
                'age': patient.age,
                'gender': patient.gender,
                'contact': patient.contact,
                'email': patient.email or '',
                'address': patient.address or '',
                'is_new': is_new_patient
            }
        }
        
        return JsonResponse(response_data)
        
    except Exception as e:
        print(f"Error in create_appointment_with_patient: {str(e)}")
        return JsonResponse({
            'success': False,
            'message': f'Error processing request: {str(e)}'
        }, status=500)

@csrf_exempt
@require_http_methods(["PUT"])
def update_appointment(request, appointment_id):
    try:
        data = json.loads(request.body)

        appointment = Appointment.objects.filter(
            appointment_id=appointment_id
        ).first()

        if not appointment:
            return JsonResponse({
                "success": False,
                "message": "Appointment not found"
            }, status=404)

        # Convert date string to date object if provided
        if 'appointment_date' in data and data['appointment_date']:
            try:
                from datetime import datetime
                appointment.appointment_date = datetime.strptime(
                    data['appointment_date'], '%Y-%m-%d'
                ).date()
            except (ValueError, TypeError):
                return JsonResponse({
                    "success": False,
                    "message": "Invalid date format. Use YYYY-MM-DD."
                }, status=400)

        # Update other fields
        if 'appointment_time' in data:
            appointment.appointment_time = data['appointment_time']
        if 'department' in data:
            appointment.department = data['department']
        if 'hospital' in data:
            appointment.hospital = data['hospital']
        if 'notes' in data:
            appointment.notes = data['notes']
        if 'status' in data:
            appointment.status = data['status']

        appointment.save()

        return JsonResponse({
            "success": True,
            "message": "Appointment updated successfully!",
            "appointment": {
                'id': appointment.appointment_id,
                'date': appointment.appointment_date.strftime('%Y-%m-%d'),
                'time': appointment.appointment_time,
                'status': appointment.status
            }
        })

    except Exception as e:
        print("UPDATE ERROR:", e)
        import traceback
        print("Traceback:", traceback.format_exc())
        return JsonResponse({
            "success": False,
            "message": str(e)
        }, status=500)


@csrf_exempt
@require_POST
def cancel_appointment(request, appointment_id):
    """Cancel an appointment"""
    try:
        appointment = get_object_or_404(Appointment, appointment_id=appointment_id)
        appointment.status = 'cancelled'
        appointment.save()
        
        return JsonResponse({
            'success': True,
            'message': 'Appointment cancelled successfully!'
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error cancelling appointment: {str(e)}'
        }, status=500)

@csrf_exempt
@require_POST
def delete_appointment(request, appointment_id):
    """Delete an appointment"""
    try:
        appointment = get_object_or_404(Appointment, appointment_id=appointment_id)
        appointment.delete()
        
        return JsonResponse({
            'success': True,
            'message': 'Appointment deleted successfully!'
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error deleting appointment: {str(e)}'
        }, status=500)

@csrf_exempt
@require_POST
def delete_all_appointments(request):
    """Delete all appointments"""
    try:
        data = json.loads(request.body)
        confirm = data.get('confirm', False)
        
        if not confirm:
            return JsonResponse({
                'success': False,
                'message': 'Confirmation required to delete all appointments.'
            }, status=400)
        
        appointment_count = Appointment.objects.count()
        Appointment.objects.all().delete()
        
        return JsonResponse({
            'success': True,
            'message': f'All {appointment_count} appointments deleted successfully!'
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error deleting appointments: {str(e)}'
        }, status=500)
    


# ============ Test API ============
@require_GET
def test_api(request):
    """Test API endpoint"""
    return JsonResponse({
        'success': True,
        'message': 'API is working!',
        'url': request.path,
        'method': request.method,
    })

# ============ Export Functions ============
@require_GET
def export_data(request):
    """Export data to Excel with enhanced formatting"""
    export_type = request.GET.get('type', 'excel')
    data_type = request.GET.get('data', 'all')
    
    if export_type == 'excel':
        try:
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, NamedStyle
            from openpyxl.utils import get_column_letter
            from openpyxl.drawing.image import Image
            from openpyxl import Workbook
            
            wb = Workbook()
            
            # Remove default sheet
            if 'Sheet' in wb.sheetnames:
                default_sheet = wb['Sheet']
                wb.remove(default_sheet)
            
            # ============ PATIENTS SHEET ============
            if data_type in ['all', 'patients']:
                ws_patients = wb.create_sheet(title="Patients")
                
                # Add header with logo and title
                ws_patients.merge_cells('A1:H1')
                header_cell = ws_patients['A1']
                header_cell.value = "MEDITRIP CARE - PATIENT REGISTRY"
                header_cell.font = Font(bold=True, size=16, color="FFFFFF")
                header_cell.fill = PatternFill(start_color="1A237E", end_color="1A237E", fill_type="solid")
                header_cell.alignment = Alignment(horizontal="center", vertical="center")
                header_cell.border = Border(bottom=Side(style="thick", color="000000"))
                
                # Subtitle
                ws_patients.merge_cells('A2:H2')
                subtitle_cell = ws_patients['A2']
                subtitle_cell.value = f"Exported on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
                subtitle_cell.font = Font(size=10, italic=True)
                subtitle_cell.alignment = Alignment(horizontal="center")
                
                # Empty row
                ws_patients.append([])
                
                # Column headers
                headers = ['Patient ID', 'Full Name', 'Age', 'Gender', 'Contact Number', 
                          'Email Address', 'Address', 'Status', 'Registration Date']
                
                ws_patients.append(headers)
                
                # Style headers
                header_fill = PatternFill(start_color="3949AB", end_color="3949AB", fill_type="solid")
                header_font = Font(bold=True, color="FFFFFF", size=12)
                thin_border = Border(
                    left=Side(style='thin', color="000000"),
                    right=Side(style='thin', color="000000"),
                    top=Side(style='thin', color="000000"),
                    bottom=Side(style='thin', color="000000")
                )
                
                for col in range(1, 10):
                    cell = ws_patients.cell(row=4, column=col)
                    cell.fill = header_fill
                    cell.font = header_font
                    cell.alignment = Alignment(horizontal="center", vertical="center")
                    cell.border = thin_border
                
                # Patient data
                patients = Patient.objects.all().order_by('registered_date')
                row_num = 5
                
                for patient in patients:
                    row_data = [
                        patient.patient_id,
                        patient.name,
                        patient.age,
                        patient.gender,
                        f"'{patient.contact}",  # Add apostrophe to preserve leading zeros
                        patient.email or "N/A",
                        patient.address or "N/A",
                        patient.status.upper(),
                        patient.registered_date.strftime('%Y-%m-%d')
                    ]
                    
                    ws_patients.append(row_data)
                    
                    # Style data rows with alternating colors
                    for col in range(1, 10):
                        cell = ws_patients.cell(row=row_num, column=col)
                        cell.border = thin_border
                        
                        # Status color coding
                        if col == 8:  # Status column
                            if patient.status == 'active':
                                cell.fill = PatternFill(start_color="C8E6C9", end_color="C8E6C9", fill_type="solid")
                                cell.font = Font(color="1B5E20", bold=True)
                            elif patient.status == 'inactive':
                                cell.fill = PatternFill(start_color="FFCDD2", end_color="FFCDD2", fill_type="solid")
                                cell.font = Font(color="B71C1C", bold=True)
                            else:
                                cell.fill = PatternFill(start_color="FFF9C4", end_color="FFF9C4", fill_type="solid")
                                cell.font = Font(color="F57F17", bold=True)
                        else:
                            # Alternating row colors
                            if row_num % 2 == 0:
                                cell.fill = PatternFill(start_color="F5F5F5", end_color="F5F5F5", fill_type="solid")
                    
                    row_num += 1
                
                # Auto-adjust column widths
                for column in ws_patients.columns:
                    max_length = 0
                    column_letter = get_column_letter(column[0].column)
                    for cell in column:
                        try:
                            cell_length = len(str(cell.value))
                            if cell_length > max_length:
                                max_length = cell_length
                        except:
                            pass
                    adjusted_width = min(max_length + 2, 30)
                    ws_patients.column_dimensions[column_letter].width = adjusted_width
                
                # Add summary row
                summary_row = row_num + 2
                ws_patients.cell(row=summary_row, column=1, value="TOTAL PATIENTS:").font = Font(bold=True)
                ws_patients.cell(row=summary_row, column=2, value=patients.count()).font = Font(bold=True, color="1A237E")
                
                summary_row += 1
                ws_patients.cell(row=summary_row, column=1, value="Active:").font = Font(bold=True)
                ws_patients.cell(row=summary_row, column=2, value=patients.filter(status='active').count()).font = Font(color="1B5E20")
                
                summary_row += 1
                ws_patients.cell(row=summary_row, column=1, value="Inactive:").font = Font(bold=True)
                ws_patients.cell(row=summary_row, column=2, value=patients.filter(status='inactive').count()).font = Font(color="B71C1C")
            
            # ============ APPOINTMENTS SHEET ============
            if data_type in ['all', 'appointments']:
                ws_appointments = wb.create_sheet(title="Appointments")
                
                # Add header
                ws_appointments.merge_cells('A1:L1')
                header_cell = ws_appointments['A1']
                header_cell.value = "MEDITRIP CARE - APPOINTMENT SCHEDULE"
                header_cell.font = Font(bold=True, size=16, color="FFFFFF")
                header_cell.fill = PatternFill(start_color="00695C", end_color="00695C", fill_type="solid")
                header_cell.alignment = Alignment(horizontal="center", vertical="center")
                header_cell.border = Border(bottom=Side(style="thick", color="000000"))
                
                # Subtitle
                ws_appointments.merge_cells('A2:L2')
                subtitle_cell = ws_appointments['A2']
                subtitle_cell.value = f"Exported on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
                subtitle_cell.font = Font(size=10, italic=True)
                subtitle_cell.alignment = Alignment(horizontal="center")
                
                # Empty row
                ws_appointments.append([])
                
                # Column headers
                headers = ['Appt ID', 'Patient Name', 'Patient ID', 'Mobile', 'Date', 'Time Slot',
                          'Department', 'Hospital', 'Doctor', 'Notes', 'Status', 'Created On']
                
                ws_appointments.append(headers)
                
                # Style headers
                header_fill = PatternFill(start_color="00897B", end_color="00897B", fill_type="solid")
                
                for col in range(1, 13):
                    cell = ws_appointments.cell(row=4, column=col)
                    cell.fill = header_fill
                    cell.font = header_font
                    cell.alignment = Alignment(horizontal="center", vertical="center")
                    cell.border = thin_border
                
                # Appointment data
                appointments = Appointment.objects.select_related('patient', 'doctor').all().order_by('appointment_date', 'appointment_time')
                row_num = 5
                
                for appointment in appointments:
                    row_data = [
                        appointment.appointment_id,
                        appointment.patient.name,
                        appointment.patient.patient_id,
                        f"'{appointment.patient.contact}",
                        appointment.appointment_date.strftime('%Y-%m-%d'),
                        appointment.appointment_time,
                        appointment.department,
                        appointment.hospital,
                        appointment.doctor.name if appointment.doctor else "Not Assigned",
                        appointment.notes or "N/A",
                        appointment.status.upper(),
                        appointment.created_at.strftime('%Y-%m-%d %H:%M')
                    ]
                    
                    ws_appointments.append(row_data)
                    
                    # Style data rows
                    for col in range(1, 13):
                        cell = ws_appointments.cell(row=row_num, column=col)
                        cell.border = thin_border
                        
                        # Status color coding
                        if col == 11:  # Status column
                            if appointment.status == 'confirmed':
                                cell.fill = PatternFill(start_color="C8E6C9", end_color="C8E6C9", fill_type="solid")
                                cell.font = Font(color="1B5E20", bold=True)
                            elif appointment.status == 'cancelled':
                                cell.fill = PatternFill(start_color="FFCDD2", end_color="FFCDD2", fill_type="solid")
                                cell.font = Font(color="B71C1C", bold=True)
                            else:
                                cell.fill = PatternFill(start_color="FFF9C4", end_color="FFF9C4", fill_type="solid")
                                cell.font = Font(color="F57F17", bold=True)
                        else:
                            # Alternating row colors
                            if row_num % 2 == 0:
                                cell.fill = PatternFill(start_color="E8F5E8", end_color="E8F5E8", fill_type="solid")
                    
                    row_num += 1
                
                # Auto-adjust column widths
                for column in ws_appointments.columns:
                    max_length = 0
                    column_letter = get_column_letter(column[0].column)
                    for cell in column:
                        try:
                            cell_length = len(str(cell.value))
                            if cell_length > max_length:
                                max_length = cell_length
                        except:
                            pass
                    adjusted_width = min(max_length + 2, 30)
                    ws_appointments.column_dimensions[column_letter].width = adjusted_width
                
                # Add summary
                summary_row = row_num + 2
                ws_appointments.cell(row=summary_row, column=1, value="TOTAL APPOINTMENTS:").font = Font(bold=True)
                ws_appointments.cell(row=summary_row, column=2, value=appointments.count()).font = Font(bold=True, color="00695C")
                
                summary_row += 1
                ws_appointments.cell(row=summary_row, column=1, value="Confirmed:").font = Font(bold=True)
                ws_appointments.cell(row=summary_row, column=2, value=appointments.filter(status='confirmed').count()).font = Font(color="1B5E20")
                
                summary_row += 1
                ws_appointments.cell(row=summary_row, column=1, value="Pending:").font = Font(bold=True)
                ws_appointments.cell(row=summary_row, column=2, value=appointments.filter(status='pending').count()).font = Font(color="F57F17")
                
                summary_row += 1
                ws_appointments.cell(row=summary_row, column=1, value="Cancelled:").font = Font(bold=True)
                ws_appointments.cell(row=summary_row, column=2, value=appointments.filter(status='cancelled').count()).font = Font(color="B71C1C")
            
            # ============ SUMMARY SHEET ============
            if data_type == 'all':
                ws_summary = wb.create_sheet(title="Summary")
                
                # Title
                ws_summary.merge_cells('A1:D1')
                title_cell = ws_summary['A1']
                title_cell.value = "MEDITRIP CARE - SYSTEM SUMMARY"
                title_cell.font = Font(bold=True, size=18, color="FFFFFF")
                title_cell.fill = PatternFill(start_color="5E35B1", end_color="5E35B1", fill_type="solid")
                title_cell.alignment = Alignment(horizontal="center", vertical="center")
                
                # Stats
                stats_data = [
                    ["STATISTIC", "COUNT", "PERCENTAGE", "NOTES"],
                    ["Total Patients", Patient.objects.count(), "100%", "All registered patients"],
                    ["Active Patients", Patient.objects.filter(status='active').count(), 
                     f"{round(Patient.objects.filter(status='active').count()/max(Patient.objects.count(),1)*100)}%", "Currently active"],
                    ["Inactive Patients", Patient.objects.filter(status='inactive').count(), 
                     f"{round(Patient.objects.filter(status='inactive').count()/max(Patient.objects.count(),1)*100)}%", "Inactive/deactivated"],
                    ["Total Appointments", Appointment.objects.count(), "100%", "All appointments"],
                    ["Confirmed Appointments", Appointment.objects.filter(status='confirmed').count(),
                     f"{round(Appointment.objects.filter(status='confirmed').count()/max(Appointment.objects.count(),1)*100)}%", "Confirmed bookings"],
                    ["Pending Appointments", Appointment.objects.filter(status='pending').count(),
                     f"{round(Appointment.objects.filter(status='pending').count()/max(Appointment.objects.count(),1)*100)}%", "Awaiting confirmation"],
                    ["Cancelled Appointments", Appointment.objects.filter(status='cancelled').count(),
                     f"{round(Appointment.objects.filter(status='cancelled').count()/max(Appointment.objects.count(),1)*100)}%", "Cancelled bookings"]
                ]
                
                for row in stats_data:
                    ws_summary.append(row)
                
                # Style summary sheet
                for row in ws_summary.iter_rows(min_row=1, max_row=len(stats_data), min_col=1, max_col=4):
                    for cell in row:
                        cell.border = thin_border
                        if cell.row == 1:
                            continue
                        elif cell.row == 2:
                            cell.fill = PatternFill(start_color="D1C4E9", end_color="D1C4E9", fill_type="solid")
                            cell.font = Font(bold=True)
                        elif cell.row % 2 == 0:
                            cell.fill = PatternFill(start_color="F3E5F5", end_color="F3E5F5", fill_type="solid")
                
                # Adjust column widths
                for col in range(1, 5):
                    ws_summary.column_dimensions[get_column_letter(col)].width = 25
            
            # Save to response
            response = HttpResponse(
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                headers={
                    'Content-Disposition': f'attachment; filename="Meditrip_Care_Export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.xlsx"'
                },
            )
            
            wb.save(response)
            return response
            
        except ImportError:
            # Fall back to CSV if openpyxl not installed
            export_type = 'csv'
    
    # CSV Export (fallback - simpler version)
    if export_type == 'csv':
        response = HttpResponse(content_type='text/csv; charset=utf-8-sig')
        response['Content-Disposition'] = f'attachment; filename=meditrip_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        
        import csv
        writer = csv.writer(response)
        
        # Write patients
        writer.writerow(['MEDITRIP CARE - PATIENT DATA'])
        writer.writerow(['Exported on:', datetime.now().strftime('%Y-%m-%d %H:%M:%S')])
        writer.writerow([])
        writer.writerow(['Patient ID', 'Name', 'Age', 'Gender', 'Contact', 'Email', 'Address', 'Status', 'Registered Date'])
        
        patients = Patient.objects.all()
        for patient in patients:
            writer.writerow([
                patient.patient_id,
                patient.name,
                patient.age,
                patient.gender,
                patient.contact,
                patient.email or '',
                patient.address or '',
                patient.status,
                patient.registered_date.strftime('%Y-%m-%d')
            ])
        
        writer.writerow([])
        writer.writerow([])
        
        # Write appointments
        writer.writerow(['MEDITRIP CARE - APPOINTMENT DATA'])
        writer.writerow(['Exported on:', datetime.now().strftime('%Y-%m-%d %H:%M:%S')])
        writer.writerow([])
        writer.writerow(['Appt ID', 'Patient Name', 'Patient ID', 'Mobile', 'Date', 'Time', 'Department', 'Hospital', 'Status', 'Notes'])
        
        appointments = Appointment.objects.select_related('patient').all()
        for appointment in appointments:
            writer.writerow([
                appointment.appointment_id,
                appointment.patient.name,
                appointment.patient.patient_id,
                appointment.patient.contact,
                appointment.appointment_date.strftime('%Y-%m-%d'),
                appointment.appointment_time,
                appointment.department,
                appointment.hospital,
                appointment.status,
                appointment.notes or ''
            ])
        
        return response
    
    return JsonResponse({
        'success': False,
        'message': 'Unsupported export format'
    }, status=400)


@csrf_exempt
@require_POST
def create_contact(request):
    """Create contact form submission - FIXED VERSION"""
    try:
        print("=== CONTACT FORM SUBMISSION ===")
        
        # Parse JSON data
        data = json.loads(request.body)
        print(f"Received data: {data}")
        
        # Extract form data
        name = data.get('name', '').strip()
        phone = data.get('phone', '').strip()
        email = data.get('email', '').strip()
        subject = data.get('subject', 'Medical Inquiry').strip()
        message = data.get('message', '').strip()
        contact_type = data.get('contact_type', 'appointment')
        is_appointment = data.get('is_appointment', False)
        
        # Validate required fields
        if not name or not phone:
            return JsonResponse({
                'success': False,
                'message': 'Name and phone number are required'
            }, status=400)
        
        # Clean phone number
        import re
        cleaned_phone = re.sub(r'\D', '', phone)
        
        # Validate phone number
        if len(cleaned_phone) < 10:
            return JsonResponse({
                'success': False,
                'message': 'Please enter a valid phone number'
            }, status=400)
        
        # Check if email is provided, if not use a default
        if not email:
            email = f"contact_{cleaned_phone}@meditripcare.com"
        
        # Create contact record
        contact = Contact.objects.create(
            name=name,
            email=email,
            phone=cleaned_phone,
            subject=subject,
            message=message,
            contact_type=contact_type,
            status='new'
        )
        
        print(f"Contact created: {contact.contact_id} - {contact.name}")
        
        # If it's an appointment booking
        patient = None
        appointment = None
        
        if is_appointment or contact_type == 'appointment':
            try:
                # Check if patient exists
                patient = Patient.objects.filter(contact__contains=cleaned_phone).first()
                
                if not patient:
                    # Create new patient
                    patient_data = {
                        'name': name,
                        'contact': cleaned_phone,
                        'age': data.get('age', 30),
                        'gender': data.get('gender', 'Other'),
                        'email': email,
                        'status': 'active'
                    }
                    
                    # Use PatientForm to create patient
                    patient_form = PatientForm(patient_data)
                    if patient_form.is_valid():
                        patient = patient_form.save()
                        print(f"New patient created: {patient.patient_id}")
                    else:
                        # Fallback creation
                        print(f"Patient form errors: {patient_form.errors}")
                        patient = Patient.objects.create(
                            name=name,
                            contact=cleaned_phone,
                            age=data.get('age', 30),
                            gender=data.get('gender', 'Other'),
                            email=email,
                            status='active'
                        )
                        print(f"Patient created via fallback: {patient.patient_id}")
                
                # Create appointment if department is provided
                department = data.get('department', 'General Medicine')
                hospital = data.get('hospital', 'IndiaMedTrip Hospital')
                
                # Set default appointment date (tomorrow)
                from datetime import date, timedelta
                appointment_date = date.today() + timedelta(days=1)
                
                # Validate department exists
                if not department or department == 'Select Department':
                    department = 'General Medicine'
                
                appointment = Appointment.objects.create(
                    patient=patient,
                    appointment_date=appointment_date,
                    appointment_time='10:00 AM - 11:00 AM',  # Default time
                    department=department,
                    hospital=hospital,
                    notes=f"From contact form: {message}",
                    status='pending'
                )
                print(f"Appointment created: {appointment.appointment_id}")
                
                # Link contact to patient and appointment
                contact.patient = patient
                contact.appointment = appointment
                contact.save()
                
            except Exception as e:
                print(f"Error creating patient/appointment: {str(e)}")
                import traceback
                print("Traceback:", traceback.format_exc())
                # Continue even if patient/appointment creation fails
        
        # Prepare response
        response_data = {
            'success': True,
            'message': 'Thank you for contacting us! Our team will get back to you within 24 hours.',
            'contact_id': contact.contact_id,
        }
        
        if patient:
            response_data['patient_id'] = patient.patient_id
        if appointment:
            response_data['appointment_id'] = appointment.appointment_id
        
        return JsonResponse(response_data)
        
    except json.JSONDecodeError as e:
        print(f"JSON decode error: {str(e)}")
        return JsonResponse({
            'success': False,
            'message': 'Invalid data format. Please check your input.'
        }, status=400)
        
    except Exception as e:
        print(f"Error in create_contact: {str(e)}")
        import traceback
        traceback.print_exc()
        return JsonResponse({
            'success': False,
            'message': f'Server error: {str(e)}'
        }, status=500)

@require_GET
def get_contacts(request):
    """Get all contact inquiries"""
    try:
        contacts = Contact.objects.select_related('patient', 'appointment').all().order_by('-created_at')
        
        contacts_data = []
        for contact in contacts:
            contacts_data.append({
                'id': contact.contact_id,
                'name': contact.name,
                'email': contact.email,
                'phone': contact.phone,
                'subject': contact.subject,
                'message': contact.message[:100] + '...' if len(contact.message) > 100 else contact.message,
                'contact_type': contact.contact_type,
                'status': contact.status,
                'created_at': contact.created_at.strftime('%Y-%m-%d %H:%M'),
                'patient_id': contact.patient.patient_id if contact.patient else None,
                'patient_name': contact.patient.name if contact.patient else None,
                'appointment_id': contact.appointment.appointment_id if contact.appointment else None,
            })
        
        return JsonResponse({
            'success': True,
            'contacts': contacts_data,
            'total': len(contacts_data)
        })
        
    except Exception as e:
        print(f"Error in get_contacts: {str(e)}")
        return JsonResponse({
            'success': False,
            'message': f'Error loading contacts: {str(e)}'
        }, status=500)

@csrf_exempt
@require_POST
def update_contact_status(request, contact_id):
    """Update contact status"""
    try:
        data = json.loads(request.body)
        contact = get_object_or_404(Contact, contact_id=contact_id)
        
        new_status = data.get('status')
        if new_status in ['new', 'pending', 'responded', 'resolved']:
            contact.status = new_status
            contact.save()
            
            return JsonResponse({
                'success': True,
                'message': f'Contact status updated to {new_status}'
            })
        else:
            return JsonResponse({
                'success': False,
                'message': 'Invalid status value'
            }, status=400)
            
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error updating contact: {str(e)}'
        }, status=500)



# ============ Dashboard API Views ============

def admin_dashboard(request):
    """Admin dashboard page - NO LOGIN REQUIRED"""
    # Get statistics
    total_patients = Patient.objects.count()
    total_appointments = Appointment.objects.count()
    total_doctors = Doctor.objects.count()
    
    # Today's appointments
    today = timezone.now().date()
    today_appointments = Appointment.objects.filter(appointment_date=today).count()
    
    # Recent appointments
    recent_appointments = Appointment.objects.select_related('patient').order_by('-created_at')[:5]
    
    # Recent patients
    recent_patients = Patient.objects.order_by('-registered_date')[:5]
    
    context = {
        'total_patients': total_patients,
        'total_appointments': total_appointments,
        'total_doctors': total_doctors,
        'today_appointments': today_appointments,
        'recent_appointments': recent_appointments,
        'recent_patients': recent_patients,
    }
    
    return render(request, 'admin-side/admin-dashboard.html', context)

@require_GET
def get_dashboard_stats(request):
    """Get real-time dashboard statistics"""
    try:
        # Patient statistics
        total_patients = Patient.objects.count()
        active_patients = Patient.objects.filter(status='active').count()
        
        # Appointment statistics
        total_appointments = Appointment.objects.count()
        today = timezone.now().date()
        today_appointments = Appointment.objects.filter(appointment_date=today).count()
        
        # Recent patients (last 5)
        recent_patients = Patient.objects.order_by('-registered_date')[:5]
        recent_patients_data = []
        for patient in recent_patients:
            recent_patients_data.append({
                'id': patient.patient_id,
                'name': patient.name,
                'age': patient.age,
                'gender': patient.gender,
                'registered_date': patient.registered_date.strftime('%Y-%m-%d %H:%M'),
            })
        
        # Recent appointments (last 5)
        recent_appointments = Appointment.objects.select_related('patient').order_by('-created_at')[:5]
        recent_appointments_data = []
        for appointment in recent_appointments:
            recent_appointments_data.append({
                'id': appointment.appointment_id,
                'patient_name': appointment.patient.name,
                'date': appointment.appointment_date.strftime('%Y-%m-%d'),
                'time': appointment.appointment_time,
                'department': appointment.department,
                'status': appointment.status,
                'created_at': appointment.created_at.strftime('%Y-%m-%d %H:%M'),
            })
        
        # New patients today
        today_start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
        new_patients_today = Patient.objects.filter(registered_date__gte=today_start).count()
        
        # New appointments today
        new_appointments_today = Appointment.objects.filter(created_at__gte=today_start).count()
        
        return JsonResponse({
            'success': True,
            'stats': {
                'total_patients': total_patients,
                'active_patients': active_patients,
                'total_appointments': total_appointments,
                'today_appointments': today_appointments,
                'new_patients_today': new_patients_today,
                'new_appointments_today': new_appointments_today,
            },
            'recent_patients': recent_patients_data,
            'recent_appointments': recent_appointments_data,
            'timestamp': timezone.now().strftime('%Y-%m-%d %H:%M:%S')
        })
        
    except Exception as e:
        print(f"Error in get_dashboard_stats: {str(e)}")
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@require_GET
def get_recent_activity(request):
    """Get recent activity for dashboard"""
    try:
        activities = []
        
        # Get recent patients (up to 10)
        recent_patients = Patient.objects.order_by('-registered_date')[:10]
        for patient in recent_patients:
            activities.append({
                'type': 'new_patient',
                'title': f'New Patient Registered',
                'description': f'{patient.name} (ID: {patient.patient_id})',
                'time': patient.registered_date.strftime('%Y-%m-%d %H:%M'),
                'icon': 'bx bxs-user-plus',
                'color': '#3b82f6'
            })
        
        # Get recent appointments (up to 10)
        recent_appointments = Appointment.objects.select_related('patient').order_by('-created_at')[:10]
        for appointment in recent_appointments:
            activities.append({
                'type': 'new_appointment',
                'title': f'New Appointment Booked',
                'description': f'{appointment.patient.name} with {appointment.department}',
                'time': appointment.created_at.strftime('%Y-%m-%d %H:%M'),
                'icon': 'bx bxs-calendar-plus',
                'color': '#10b981'
            })
        
        # Sort activities by time (newest first)
        activities.sort(key=lambda x: x['time'], reverse=True)
        
        # Take only the most recent 10 activities
        recent_activities = activities[:10]
        
        return JsonResponse({
            'success': True,
            'activities': recent_activities,
            'timestamp': timezone.now().strftime('%Y-%m-%d %H:%M:%S')
        })
        
    except Exception as e:
        print(f"Error in get_recent_activity: {str(e)}")
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

# ============ My profile view ==============

import base64
from django.core.files.base import ContentFile
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.shortcuts import render, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.utils import timezone
from django.contrib.auth.models import User

@login_required
def my_profile(request):
    """Render profile page with user data from database"""
    try:
        # Try to get existing profile
        try:
            profile = AdminProfile.objects.get(user=request.user)
        except AdminProfile.DoesNotExist:
            # Create default profile if doesn't exist
            profile = AdminProfile.objects.create(
                user=request.user,
                first_name=request.user.first_name or 'Admin',
                last_name=request.user.last_name or 'User',
                email=request.user.email or 'admin@meditrip.com',
                designation='Super Admin',
                department='administration',
                skills=['System Administration', 'Database Management', 'Healthcare IT'],
                bio='System administrator with full access to all modules and settings.',
                social_profiles={
                    'linkedin': '',
                    'twitter': '',
                    'facebook': '',
                    'github': '',
                    'instagram': ''
                },
                completed_tasks=142,
                patients_added=248,
                appointments_managed=189,
                created_by=request.user
            )
        
        # Update last login time
        profile.last_login = timezone.now()
        profile.save()
        
        # Prepare context data
        context = {
            'profile': profile,
            'profile_data': {
                'id': profile.profile_id,
                'firstName': profile.first_name,
                'lastName': profile.last_name,
                'fullName': profile.get_full_name(),
                'email': profile.email,
                'phone': profile.phone or '',
                'mobile': profile.mobile or '',
                'dateOfBirth': profile.date_of_birth.strftime('%Y-%m-%d') if profile.date_of_birth else '',
                'gender': profile.gender or 'male',
                'address': profile.address or '',
                'city': profile.city or '',
                'state': profile.state or '',
                'zipCode': profile.zip_code or '',
                'country': profile.country or 'India',
                'designation': profile.designation,
                'department': profile.department,
                'bio': profile.bio or '',
                'skills': profile.skills if profile.skills else [],
                'socialProfiles': profile.get_social_profiles_dict(),
                'profileVisibility': profile.profile_visibility,
                'memberSince': profile.member_since.strftime('%b %d, %Y'),
                'lastLogin': profile.last_login.strftime('%b %d, %Y, %I:%M %p') if profile.last_login else 'Never',
                'completedTasks': profile.completed_tasks,
                'patientsAdded': profile.patients_added,
                'appointmentsManaged': profile.appointments_managed,
                'profileCompletion': profile.profile_completion,
                'profileImage': profile.profile_image.url if profile.profile_image else '',
            }
        }
        
        return render(request, 'admin-side/my-profile.html', context)
        
    except Exception as e:
        print(f"Error loading profile: {e}")
        # Fallback to static data
        return render(request, 'admin-side/my-profile.html', {
            'error': 'Unable to load profile data'
        })

# API Endpoints for Profile Management
@login_required
def get_profile_data_api(request):
    """API endpoint to get profile data"""
    try:
        profile = AdminProfile.objects.get(user=request.user)
        
        data = {
            'success': True,
            'profile': {
                'id': profile.profile_id,
                'firstName': profile.first_name,
                'lastName': profile.last_name,
                'fullName': profile.get_full_name(),
                'email': profile.email,
                'phone': profile.phone or '',
                'mobile': profile.mobile or '',
                'dateOfBirth': str(profile.date_of_birth) if profile.date_of_birth else '',
                'gender': profile.gender or '',
                'address': profile.address or '',
                'city': profile.city or '',
                'state': profile.state or '',
                'zipCode': profile.zip_code or '',
                'country': profile.country or 'India',
                'designation': profile.designation,
                'department': profile.department,
                'bio': profile.bio or '',
                'skills': profile.skills if profile.skills else [],
                'socialProfiles': profile.get_social_profiles_dict(),
                'profileVisibility': profile.profile_visibility,
                'memberSince': profile.member_since.strftime('%b %d, %Y'),
                'lastLogin': profile.last_login.strftime('%b %d, %Y, %I:%M %p') if profile.last_login else 'Never',
                'completedTasks': profile.completed_tasks,
                'patientsAdded': profile.patients_added,
                'appointmentsManaged': profile.appointments_managed,
                'profileCompletion': profile.profile_completion,
                'profileImage': profile.profile_image.url if profile.profile_image else '',
            }
        }
        
        return JsonResponse(data)
        
    except AdminProfile.DoesNotExist:
        return JsonResponse({
            'success': False,
            'error': 'Profile not found'
        }, status=404)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def save_profile_api(request):
    """API endpoint to save profile data"""
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'Invalid request method'}, status=405)
    
    try:
        profile = AdminProfile.objects.get(user=request.user)
        data = json.loads(request.body)
        
        # Update personal info
        if 'personalInfo' in data:
            personal = data['personalInfo']
            profile.first_name = personal.get('firstName', profile.first_name)
            profile.last_name = personal.get('lastName', profile.last_name)
            profile.email = personal.get('email', profile.email)
            profile.phone = personal.get('phone', profile.phone)
            profile.mobile = personal.get('mobile', profile.mobile)
            
            # Handle date of birth
            date_of_birth = personal.get('dateOfBirth')
            if date_of_birth:
                profile.date_of_birth = date_of_birth
            
            profile.gender = personal.get('gender', profile.gender)
            profile.address = personal.get('address', profile.address)
            profile.city = personal.get('city', profile.city)
            profile.state = personal.get('state', profile.state)
            profile.zip_code = personal.get('zipCode', profile.zip_code)
            profile.country = personal.get('country', profile.country)
            profile.bio = personal.get('bio', profile.bio)
            profile.designation = personal.get('designation', profile.designation)
            profile.department = personal.get('department', profile.department)
        
        # Update skills
        if 'skills' in data:
            profile.skills = data['skills']
        
        # Update social profiles
        if 'socialProfiles' in data:
            profile.social_profiles = data['socialProfiles']
        
        # Update privacy settings
        if 'profileVisibility' in data:
            profile.profile_visibility = data['profileVisibility']
        
        profile.updated_by = request.user
        profile.save()
        
        # Update user model email
        if profile.email and profile.email != request.user.email:
            request.user.email = profile.email
            request.user.save()
        
        return JsonResponse({
            'success': True,
            'message': 'Profile saved successfully',
            'profileCompletion': profile.profile_completion
        })
        
    except AdminProfile.DoesNotExist:
        return JsonResponse({
            'success': False,
            'error': 'Profile not found'
        }, status=404)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def upload_profile_image_api(request):
    """API endpoint to upload profile image"""
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'Invalid request method'}, status=405)
    
    try:
        profile = AdminProfile.objects.get(user=request.user)
        
        if 'image' in request.FILES:
            # Handle file upload
            image_file = request.FILES['image']
            
            # Validate image (simple check)
            if not image_file.content_type.startswith('image/'):
                return JsonResponse({
                    'success': False,
                    'error': 'File must be an image'
                }, status=400)
            
            if image_file.size > 5 * 1024 * 1024:  # 5MB limit
                return JsonResponse({
                    'success': False,
                    'error': 'Image size must be less than 5MB'
                }, status=400)
            
            # Save the image
            file_name = f'profile_{profile.profile_id}_{int(timezone.now().timestamp())}.jpg'
            profile.profile_image.save(file_name, image_file)
            profile.save()
            
            return JsonResponse({
                'success': True,
                'message': 'Profile image uploaded successfully',
                'imageUrl': profile.profile_image.url
            })
            
        elif 'imageData' in request.POST:
            # Handle base64 image data (from camera)
            image_data = request.POST['imageData']
            
            # Check if it's base64
            if 'base64,' in image_data:
                format, imgstr = image_data.split('base64,')
                ext = format.split('/')[-1].split(';')[0]
                
                # Validate extension
                if ext not in ['jpeg', 'jpg', 'png', 'gif']:
                    ext = 'jpg'
                
                data = ContentFile(base64.b64decode(imgstr))
                
                file_name = f'profile_{profile.profile_id}_{int(timezone.now().timestamp())}.{ext}'
                profile.profile_image.save(file_name, data)
                profile.save()
                
                return JsonResponse({
                    'success': True,
                    'message': 'Profile image saved successfully',
                    'imageUrl': profile.profile_image.url
                })
            else:
                return JsonResponse({
                    'success': False,
                    'error': 'Invalid image data format'
                }, status=400)
                
        else:
            return JsonResponse({
                'success': False,
                'error': 'No image data provided'
            }, status=400)
            
    except AdminProfile.DoesNotExist:
        return JsonResponse({
            'success': False,
            'error': 'Profile not found'
        }, status=404)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def remove_profile_image_api(request):
    """API endpoint to remove profile image"""
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'Invalid request method'}, status=405)
    
    try:
        profile = AdminProfile.objects.get(user=request.user)
        
        if profile.profile_image:
            # Delete the file
            profile.profile_image.delete(save=False)
            profile.profile_image = None
            profile.save()
            
            return JsonResponse({
                'success': True,
                'message': 'Profile image removed successfully'
            })
        else:
            return JsonResponse({
                'success': False,
                'error': 'No profile image to remove'
            }, status=400)
            
    except AdminProfile.DoesNotExist:
        return JsonResponse({
            'success': False,
            'error': 'Profile not found'
        }, status=404)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@login_required
def get_profile_stats_api(request):
    """API endpoint to get profile statistics"""
    try:
        profile = AdminProfile.objects.get(user=request.user)
        
        return JsonResponse({
            'success': True,
            'stats': {
                'completedTasks': profile.completed_tasks,
                'patientsAdded': profile.patients_added,
                'appointmentsManaged': profile.appointments_managed,
                'profileCompletion': profile.profile_completion
            }
        })
        
    except AdminProfile.DoesNotExist:
        return JsonResponse({
            'success': False,
            'error': 'Profile not found'
        }, status=404)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def update_profile_stats_api(request):
    """API endpoint to update profile statistics"""
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'Invalid request method'}, status=405)
    
    try:
        data = json.loads(request.body)
        stat_type = data.get('type')
        value = data.get('value', 1)
        
        profile = AdminProfile.objects.get(user=request.user)
        
        if stat_type == 'tasks':
            profile.completed_tasks += value
        elif stat_type == 'patients':
            profile.patients_added += value
        elif stat_type == 'appointments':
            profile.appointments_managed += value
        elif stat_type == 'login':
            profile.last_login = timezone.now()
        
        profile.save()
        
        return JsonResponse({
            'success': True,
            'message': f'Statistics updated successfully',
            'stats': {
                'completedTasks': profile.completed_tasks,
                'patientsAdded': profile.patients_added,
                'appointmentsManaged': profile.appointments_managed
            }
        })
        
    except AdminProfile.DoesNotExist:
        return JsonResponse({
            'success': False,
            'error': 'Profile not found'
        }, status=404)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def export_profile_data_api(request):
    """API endpoint to export profile data"""
    try:
        profile = AdminProfile.objects.get(user=request.user)
        
        # Prepare export data
        export_data = {
            'profileId': profile.profile_id,
            'personalInformation': {
                'firstName': profile.first_name,
                'lastName': profile.last_name,
                'email': profile.email,
                'phone': profile.phone,
                'mobile': profile.mobile,
                'dateOfBirth': str(profile.date_of_birth) if profile.date_of_birth else None,
                'gender': profile.gender,
                'address': profile.address,
                'city': profile.city,
                'state': profile.state,
                'zipCode': profile.zip_code,
                'country': profile.country,
            },
            'professionalInformation': {
                'designation': profile.designation,
                'department': profile.department,
                'bio': profile.bio,
                'skills': profile.skills,
            },
            'statistics': {
                'memberSince': str(profile.member_since),
                'lastLogin': str(profile.last_login) if profile.last_login else None,
                'completedTasks': profile.completed_tasks,
                'patientsAdded': profile.patients_added,
                'appointmentsManaged': profile.appointments_managed,
                'profileCompletion': profile.profile_completion,
            },
            'socialProfiles': profile.get_social_profiles_dict(),
            'metadata': {
                'exportDate': timezone.now().isoformat(),
                'exportedBy': request.user.username,
            }
        }
        
        return JsonResponse({
            'success': True,
            'data': export_data,
            'fileName': f'profile_export_{profile.profile_id}_{timezone.now().strftime("%Y%m%d_%H%M%S")}.json'
        })
        
    except AdminProfile.DoesNotExist:
        return JsonResponse({
            'success': False,
            'error': 'Profile not found'
        }, status=404)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

# views.py - Add this function with the other profile functions
@login_required
def get_admin_profile_data_api(request):
    """API endpoint to get admin profile data for dashboard"""
    try:
        # Try to get existing profile
        try:
            profile = AdminProfile.objects.get(user=request.user)
        except AdminProfile.DoesNotExist:
            # Create default profile if doesn't exist
            profile = AdminProfile.objects.create(
                user=request.user,
                first_name=request.user.first_name or 'Admin',
                last_name=request.user.last_name or 'User',
                email=request.user.email or 'admin@meditrip.com',
                designation='Super Admin',
                department='administration',
                skills=['System Administration', 'Database Management', 'Healthcare IT'],
                bio='System administrator with full access to all modules and settings.',
                social_profiles={
                    'linkedin': '',
                    'twitter': '',
                    'facebook': '',
                    'github': '',
                    'instagram': ''
                },
                completed_tasks=142,
                patients_added=248,
                appointments_managed=189,
                created_by=request.user
            )
        
        # Calculate real stats from database
        from django.db.models import Count, Q
        from datetime import datetime, timedelta
        
        # Get real patient count added by this admin
        real_patients_added = Patient.objects.filter(created_by=request.user).count()
        
        # Get real appointment count managed by this admin
        real_appointments_managed = Appointment.objects.filter(created_by=request.user).count()
        
        # Get completed tasks (you need to implement your Task model)
        real_completed_tasks = 0
        # try:
        #     from tasks.models import Task
        #     real_completed_tasks = Task.objects.filter(assigned_to=request.user, status='completed').count()
        # except:
        #     real_completed_tasks = profile.completed_tasks
        
        # Update profile with real stats
        profile.patients_added = real_patients_added
        profile.appointments_managed = real_appointments_managed
        profile.completed_tasks = real_completed_tasks
        
        # Calculate profile completion percentage
        completion_score = 0
        if profile.first_name and profile.last_name: completion_score += 20
        if profile.email: completion_score += 20
        if profile.phone or profile.mobile: completion_score += 20
        if profile.designation and profile.department: completion_score += 20
        if profile.bio: completion_score += 10
        if profile.address: completion_score += 10
        profile.profile_completion = min(completion_score, 100)
        
        profile.save()
        
        return JsonResponse({
            'success': True,
            'profile': {
                'firstName': profile.first_name,
                'lastName': profile.last_name,
                'fullName': profile.get_full_name(),
                'email': profile.email,
                'phone': profile.phone or '',
                'mobile': profile.mobile or '',
                'designation': profile.designation,
                'department': profile.department,
                'profileImage': profile.profile_image.url if profile.profile_image else '',
                'memberSince': profile.member_since.strftime('%b %d, %Y'),
                'lastLogin': profile.last_login.strftime('%b %d, %Y, %I:%M %p') if profile.last_login else 'Never',
                'completedTasks': profile.completed_tasks,
                'patientsAdded': profile.patients_added,
                'appointmentsManaged': profile.appointments_managed,
                'profileCompletion': profile.profile_completion,
                'address': profile.address or '',
                'city': profile.city or '',
                'state': profile.state or '',
                'country': profile.country or 'India',
                'bio': profile.bio or '',
                'skills': profile.skills if profile.skills else [],
            }
        })
        
    except Exception as e:
        print(f"Error in get_admin_profile_data_api: {str(e)}")
        return JsonResponse({
            'success': False,
            'error': str(e),
            'profile': {
                'firstName': 'Admin',
                'lastName': 'User',
                'fullName': 'Admin User',
                'email': request.user.email if request.user.is_authenticated else 'admin@meditrip.com',
                'designation': 'Super Admin',
                'department': 'Administration',
                'memberSince': 'Today',
                'lastLogin': 'Just now',
                'completedTasks': 0,
                'patientsAdded': 0,
                'appointmentsManaged': 0,
                'profileCompletion': 0
            }
        })


# Add these imports at the top of views.py
from django.core.mail import send_mail
from django.conf import settings
import json
from django.http import JsonResponse
from .models import SupportTicket, FAQ
from django.utils import timezone

# Add these functions to your views.py

def create_support_ticket_api(request):
    """API endpoint to create a new support ticket"""
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            
            # Create new ticket
            ticket = SupportTicket(
                user=request.user if request.user.is_authenticated else None,
                subject=data.get('subject', ''),
                description=data.get('description', ''),
                category=data.get('category', 'technical'),
                priority=data.get('priority', 'medium'),
                ticket_type=data.get('ticket_type', 'technical'),
                contact_name=data.get('contact_name', request.user.get_full_name() if request.user.is_authenticated else ''),
                contact_email=data.get('contact_email', request.user.email if request.user.is_authenticated else ''),
                contact_phone=data.get('contact_phone', ''),
                attachments=data.get('attachments', []),
                created_by=request.user if request.user.is_authenticated else None
            )
            ticket.save()
            
            # Send email notification
            send_support_email_notification(ticket)
            
            # Send SMS notification (you'll need to implement this based on your SMS provider)
            # send_support_sms_notification(ticket)
            
            return JsonResponse({
                'success': True,
                'message': 'Ticket created successfully!',
                'ticket_id': ticket.ticket_id,
                'ticket': {
                    'id': ticket.ticket_id,
                    'subject': ticket.subject,
                    'status': ticket.status,
                    'priority': ticket.priority,
                    'created': ticket.created_at.strftime('%Y-%m-%d'),
                    'updated': ticket.updated_at.strftime('%Y-%m-%d')
                }
            })
            
        except Exception as e:
            return JsonResponse({
                'success': False,
                'message': f'Error creating ticket: {str(e)}'
            }, status=400)
    
    return JsonResponse({'success': False, 'message': 'Invalid request method'}, status=405)

def send_support_email_notification(ticket):
    """Send email notification for new support ticket"""
    try:
        # Email to admin
        admin_subject = f'[Support Ticket] {ticket.ticket_id}: {ticket.subject}'
        admin_message = f"""
        New Support Ticket Created
        
        Ticket ID: {ticket.ticket_id}
        Subject: {ticket.subject}
        Category: {ticket.get_category_display()}
        Priority: {ticket.get_priority_display()}
        Status: {ticket.get_status_display()}
        
        Submitted by: {ticket.contact_name}
        Email: {ticket.contact_email}
        Phone: {ticket.contact_phone}
        
        Description:
        {ticket.description}
        
        Created at: {ticket.created_at.strftime('%Y-%m-%d %H:%M:%S')}
        
        Please login to the admin panel to respond to this ticket.
        """
        
        send_mail(
            subject=admin_subject,
            message=admin_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[settings.ADMIN_EMAIL],
            fail_silently=False,
        )
        
        # Email to user if they provided email
        if ticket.contact_email:
            user_subject = f'[Meditrip Care] Support Ticket Created: {ticket.ticket_id}'
            user_message = f"""
            Dear {ticket.contact_name},
            
            Thank you for contacting Meditrip Care Support.
            
            We have received your support request with the following details:
            
            Ticket ID: {ticket.ticket_id}
            Subject: {ticket.subject}
            Priority: {ticket.get_priority_display()}
            Status: {ticket.get_status_display()}
            
            Our support team will review your request and respond as soon as possible.
            
            You can track the status of your ticket in the Help & Support Center.
            
            For urgent matters, you can contact us at:
            Phone: {settings.SUPPORT_PHONE}
            Email: {settings.SUPPORT_EMAIL}
            
            Best regards,
            Meditrip Care Support Team
            """
            
            send_mail(
                subject=user_subject,
                message=user_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[ticket.contact_email],
                fail_silently=False,
            )
            
    except Exception as e:
        print(f"Error sending email notification: {str(e)}")

def get_support_tickets_api(request):
    """API endpoint to get support tickets for the current user"""
    if request.user.is_authenticated:
        tickets = SupportTicket.objects.filter(user=request.user).order_by('-created_at')
        tickets_data = []
        
        for ticket in tickets:
            tickets_data.append({
                'id': ticket.ticket_id,
                'subject': ticket.subject,
                'status': ticket.status,
                'priority': ticket.priority,
                'category': ticket.category,
                'created': ticket.created_at.strftime('%Y-%m-%d'),
                'updated': ticket.updated_at.strftime('%Y-%m-%d'),
                'description': ticket.description,
                'admin_response': ticket.admin_response
            })
        
        return JsonResponse({
            'success': True,
            'tickets': tickets_data
        })
    
    return JsonResponse({
        'success': False,
        'message': 'Authentication required'
    }, status=401)

def get_faqs_api(request):
    """API endpoint to get FAQs"""
    category = request.GET.get('category', 'general')
    search = request.GET.get('search', '')
    
    faqs = FAQ.objects.filter(is_active=True)
    
    if category != 'all':
        faqs = faqs.filter(category=category)
    
    if search:
        faqs = faqs.filter(
            models.Q(question__icontains=search) | 
            models.Q(answer__icontains=search)
        )
    
    faqs_data = []
    for faq in faqs:
        faqs_data.append({
            'question': faq.question,
            'answer': faq.answer,
            'category': faq.category,
            'views': faq.views
        })
    
    return JsonResponse({
        'success': True,
        'faqs': faqs_data,
        'category': category,
        'search': search
    })

# Add to your views.py
from twilio.rest import Client

def send_support_sms_notification(ticket):
    """Send SMS notification for urgent support tickets"""
    try:
        # Initialize Twilio client (you'll need to sign up for Twilio)
        account_sid = 'your_account_sid'
        auth_token = 'your_auth_token'
        client = Client(account_sid, auth_token)
        
        # Your Twilio phone number
        from_phone = '+1234567890'
        
        # Your phone number
        to_phone = '+917007319657'  # Your phone number with country code
        
        # Create message
        message_body = f"""
        [Meditrip Care] URGENT Support Ticket: {ticket.ticket_id}
        Subject: {ticket.subject}
        Priority: {ticket.get_priority_display()}
        From: {ticket.contact_name}
        
        Please check your email for details.
        """
        
        # Send SMS
        message = client.messages.create(
            body=message_body,
            from_=from_phone,
            to=to_phone
        )
        
        print(f"SMS sent: {message.sid}")
        
    except Exception as e:
        print(f"Error sending SMS: {str(e)}")

def account_settings(request):
    """Render account settings page"""
    return render(request, 'admin-side/account_settings.html')

# Add these functions to views.py

from django.shortcuts import get_object_or_404
import json

@login_required
def get_user_preferences(request):
    """API endpoint to get user preferences"""
    try:
        # Try to get existing preferences
        try:
            preferences = UserPreference.objects.get(user=request.user)
            data = preferences.to_dict()
            data['success'] = True
            return JsonResponse(data)
        except UserPreference.DoesNotExist:
            # Create default preferences if not exists
            preferences = UserPreference.objects.create(user=request.user)
            data = preferences.to_dict()
            data['success'] = True
            return JsonResponse(data)
            
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def save_single_preference(request):
    """API endpoint to save a single preference"""
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'Invalid request method'}, status=405)
    
    try:
        data = json.loads(request.body)
        key = data.get('key')
        value = data.get('value')
        
        if not key:
            return JsonResponse({'success': False, 'error': 'Key is required'}, status=400)
        
        # Get or create preferences
        preferences, created = UserPreference.objects.get_or_create(user=request.user)
        
        # Map key to model field
        field_mapping = {
            'theme': 'theme',
            'defaultView': 'default_view',
            'refreshInterval': 'refresh_interval',
            'defaultFilters': 'default_filters',
            'chartTheme': 'chart_theme',
            'dateFormat': 'date_format',
            'timeFormat': 'time_format',
            'numberFormat': 'number_format',
            'language': 'language',
            'timezone': 'timezone',
            'dataSharing': 'data_sharing',
            'analyticsTracking': 'analytics_tracking',
            'activityLogging': 'activity_logging',
            'dataRetention': 'data_retention',
            'sessionTimeout': 'session_timeout',
            'loginNotifications': 'login_notifications',
            'failedLoginProtection': 'failed_login_protection',
            'twoFactorEnabled': 'two_factor_enabled',
            'emailNotifications': 'email_notifications',
            'pushNotifications': 'push_notifications',
            'smsNotifications': 'sms_notifications',
        }
        
        field_name = field_mapping.get(key)
        if not field_name:
            return JsonResponse({'success': False, 'error': f'Invalid preference key: {key}'}, status=400)
        
        # Set the value
        field = UserPreference._meta.get_field(field_name)
        
        # Convert value based on field type
        if isinstance(field, models.BooleanField):
            setattr(preferences, field_name, bool(value))
        elif isinstance(field, models.IntegerField):
            setattr(preferences, field_name, int(value))
        elif isinstance(field, models.CharField):
            setattr(preferences, field_name, str(value))
        elif isinstance(field, models.TextField):
            setattr(preferences, field_name, str(value))
        
        preferences.save()
        
        return JsonResponse({
            'success': True,
            'message': f'Preference "{key}" saved successfully'
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'error': 'Invalid JSON data'}, status=400)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def save_all_preferences(request):
    """API endpoint to save all preferences at once"""
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'Invalid request method'}, status=405)
    
    try:
        data = json.loads(request.body)
        
        # Get or create preferences
        preferences, created = UserPreference.objects.get_or_create(user=request.user)
        
        # Update all fields
        if 'theme' in data:
            preferences.theme = data['theme']
        if 'defaultView' in data:
            preferences.default_view = data['defaultView']
        if 'refreshInterval' in data:
            preferences.refresh_interval = int(data['refreshInterval'])
        if 'defaultFilters' in data:
            preferences.default_filters = data['defaultFilters']
        if 'chartTheme' in data:
            preferences.chart_theme = data['chartTheme']
        if 'dateFormat' in data:
            preferences.date_format = data['dateFormat']
        if 'timeFormat' in data:
            preferences.time_format = data['timeFormat']
        if 'numberFormat' in data:
            preferences.number_format = data['numberFormat']
        if 'language' in data:
            preferences.language = data['language']
        if 'timezone' in data:
            preferences.timezone = data['timezone']
        if 'dataSharing' in data:
            preferences.data_sharing = bool(data['dataSharing'])
        if 'analyticsTracking' in data:
            preferences.analytics_tracking = bool(data['analyticsTracking'])
        if 'activityLogging' in data:
            preferences.activity_logging = bool(data['activityLogging'])
        if 'dataRetention' in data:
            preferences.data_retention = data['dataRetention']
        
        preferences.save()
        
        return JsonResponse({
            'success': True,
            'message': 'All preferences saved successfully'
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'error': 'Invalid JSON data'}, status=400)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def reset_preferences(request):
    """API endpoint to reset preferences to defaults"""
    if request.method != 'POST':
        return JsonResponse({'success': False, 'error': 'Invalid request method'}, status=405)
    
    try:
        # Delete existing preferences
        UserPreference.objects.filter(user=request.user).delete()
        
        # Create new default preferences
        preferences = UserPreference.objects.create(user=request.user)
        
        return JsonResponse({
            'success': True,
            'message': 'Preferences reset to defaults',
            'preferences': preferences.to_dict()
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@csrf_exempt
@login_required
def save_user_preferences(request):
    """Legacy API endpoint for compatibility"""
    return save_all_preferences(request)

# ===========  User side ================
def about(request):
    return render(request, 'user-side/about.html')

def testimonials(request):
    return render(request, 'user-side/testimonials.html')

def services(request):
    return render(request, 'user-side/services.html')

def contact(request):
    return render(request, 'user-side/contact.html')

def blog(request):
    return render(request, 'user-side/blog.html')

# =========== Separate header/footer ============
def header(request):
    return render(request, 'user-side/header.html')

def footer(request):
    return render(request, 'user-side/footer.html')


# Add this at the top of views.py
def cors_headers(view_func):
    """Decorator to add CORS headers to responses"""
    def wrapper(request, *args, **kwargs):
        response = view_func(request, *args, **kwargs)
        response["Access-Control-Allow-Origin"] = "*"
        response["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        response["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
        return response
    return wrapper

# ============ HOSPITAL VIEWS ============

def hospital(request):
    """Main hospital listing page"""
    # Get all hospitals from database
    hospitals = Hospital.objects.filter(status='published').order_by('-created_at')
    
    # Get search query
    search_query = request.GET.get('search', '')
    
    context = {
        'hospitals': hospitals,
        'search_query': search_query,
        'total_hospitals': hospitals.count()
    }
    
    return render(request, 'user-side/hospital/MainHospitalPages/hospital-all.html', context)


def hospital_detail(request, hospital_id):
    """Hospital detail page by ID"""
    try:
        # Convert string ID to UUID if needed
        from uuid import UUID
        try:
            # Try to convert to UUID
            hospital_uuid = UUID(hospital_id)
            hospital = Hospital.objects.get(hospital_id=hospital_uuid)
        except (ValueError, AttributeError):
            # If not a valid UUID, try to get by slug or other field
            hospital = Hospital.objects.get(slug=hospital_id)
        
        context = {
            'hospital': hospital
        }
        return render(request, 'user-side/hospital/hospital-detail-template.html', context)
    except Hospital.DoesNotExist:
        return render(request, 'user-side/hospital/404.html', status=404)


def hospital_detail_by_slug(request, hospital_slug):
    """Hospital detail page by slug"""
    try:
        hospital = Hospital.objects.get(slug=hospital_slug)
        context = {
            'hospital': hospital
        }
        return render(request, 'user-side/hospital/hospital-detail-template.html', context)
    except Hospital.DoesNotExist:
        return render(request, 'user-side/hospital/404.html', status=404)


@cors_headers
def hospital_search_api(request):
    """API for searching hospitals in header"""
    try:
        search_query = request.GET.get('q', '').lower().strip()
        
        if not search_query or len(search_query) < 2:
            return JsonResponse({
                'success': True,
                'hospitals': [],
                'count': 0
            })
        
        # Search in published hospitals only
        hospitals = Hospital.objects.filter(
            status='published'
        ).filter(
            models.Q(name__icontains=search_query) |
            models.Q(description__icontains=search_query) |
            models.Q(specialties__icontains=search_query)
        ).order_by('name')[:10]  # Limit to 10 results
        
        hospital_list = []
        for hospital in hospitals:
            hospital_list.append({
                'id': str(hospital.hospital_id),  # Convert UUID to string
                'name': hospital.name,
                'description': hospital.short_description or hospital.description[:100] + '...',
                'image': hospital.image or '',
                'slug': hospital.slug,
                'url': f"/hospital/{hospital.slug}/"
            })
        
        return JsonResponse({
            'success': True,
            'hospitals': hospital_list,
            'count': len(hospital_list)
        })
        
    except Exception as e:
        import traceback
        print(f"Error in hospital_search_api: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'success': False,
            'error': str(e),
            'message': 'An error occurred while searching hospitals'
        }, status=500)


@cors_headers
def hospital_list_api(request):
    """API endpoint for paginated hospital list"""
    try:
        page = int(request.GET.get('page', 1))
        per_page = int(request.GET.get('per_page', 9))
        search_query = request.GET.get('search', '').strip()
        
        # Base queryset
        hospitals_qs = Hospital.objects.filter(status='published')
        
        # Apply search filter if provided
        if search_query:
            hospitals_qs = hospitals_qs.filter(
                models.Q(name__icontains=search_query) |
                models.Q(description__icontains=search_query) |
                models.Q(specialties__icontains=search_query)
            )
        
        # Get total count
        total_hospitals = hospitals_qs.count()
        
        # Calculate pagination
        start_idx = (page - 1) * per_page
        end_idx = start_idx + per_page
        
        # Get paginated results
        hospitals = hospitals_qs.order_by('-created_at')[start_idx:end_idx]
        
        # Prepare response data
        hospital_list = []
        for hospital in hospitals:
            hospital_list.append({
                'id': str(hospital.hospital_id),  # Convert UUID to string
                'name': hospital.name,
                'description': hospital.short_description or hospital.description,
                'image': hospital.image or 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png',
                'slug': hospital.slug,
                'url': f"/hospital/{hospital.slug}/",
                'specialties': hospital.specialties,
                'location': hospital.location,
                'created_at': hospital.created_at.isoformat()  # Add ISO format timestamp
            })
        
        return JsonResponse({
            'success': True,
            'hospitals': hospital_list,
            'page': page,
            'per_page': per_page,
            'total': total_hospitals,
            'total_pages': (total_hospitals + per_page - 1) // per_page,
            'has_next': end_idx < total_hospitals,
            'has_previous': page > 1
        })
        
    except Exception as e:
        import traceback
        print(f"Error in hospital_list_api: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)


def hospital_admin(request):
    """Admin page for managing hospitals"""
    # Get all hospitals from database
    hospitals = Hospital.objects.all().order_by('-created_at')
    
    # Count statistics
    total_hospitals = hospitals.count()
    published_hospitals = hospitals.filter(status='published').count()
    draft_hospitals = hospitals.filter(status='draft').count()
    
    # Get all specialties
    all_specialties = set()
    for hospital in hospitals:
        if hospital.specialties:
            specialties = hospital.specialties.split(',')
            for spec in specialties:
                all_specialties.add(spec.strip())
    
    context = {
        'hospitals': hospitals,
        'total_hospitals': total_hospitals,
        'published_hospitals': published_hospitals,
        'draft_hospitals': draft_hospitals,
        'total_specialties': len(all_specialties)
    }
    
    return render(request, 'admin-side/hospital-admin.html', context)


@cors_headers
@csrf_exempt
def hospital_admin_api(request):
    """API endpoint for hospital admin operations - Complete version"""
    try:
        # Handle preflight OPTIONS request
        if request.method == 'OPTIONS':
            response = JsonResponse({'success': True})
            response["Access-Control-Allow-Origin"] = "*"
            response["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
            response["Access-Control-Allow-Headers"] = "X-Requested-With, Content-Type, X-CSRFToken"
            return response
        
        # ============ GET - Fetch all hospitals ============
        if request.method == 'GET':
            # Get query parameters
            search = request.GET.get('search', '').strip()
            status_filter = request.GET.get('status', '').strip()
            sort_by = request.GET.get('sort', 'created_at')
            
            # Start with all hospitals
            hospitals_qs = Hospital.objects.all()
            
            # Apply search filter
            if search:
                hospitals_qs = hospitals_qs.filter(
                    models.Q(name__icontains=search) |
                    models.Q(description__icontains=search) |
                    models.Q(slug__icontains=search) |
                    models.Q(specialties__icontains=search) |
                    models.Q(location__icontains=search)
                )
            
            # Apply status filter
            if status_filter and status_filter != 'all':
                hospitals_qs = hospitals_qs.filter(status=status_filter)
            
            # Apply sorting
            if sort_by == 'name-asc':
                hospitals_qs = hospitals_qs.order_by('name')
            elif sort_by == 'name-desc':
                hospitals_qs = hospitals_qs.order_by('-name')
            elif sort_by == 'newest':
                hospitals_qs = hospitals_qs.order_by('-created_at')
            elif sort_by == 'oldest':
                hospitals_qs = hospitals_qs.order_by('created_at')
            elif sort_by == 'updated-newest':
                hospitals_qs = hospitals_qs.order_by('-updated_at')
            else:
                hospitals_qs = hospitals_qs.order_by('-created_at')  # Default
            
            # Get pagination parameters
            try:
                page = int(request.GET.get('page', 1))
                per_page = int(request.GET.get('per_page', 20))
            except ValueError:
                page = 1
                per_page = 20
            
            # Calculate pagination
            total = hospitals_qs.count()
            start_idx = (page - 1) * per_page
            end_idx = start_idx + per_page
            
            # Get paginated hospitals
            hospitals = hospitals_qs[start_idx:end_idx]
            
            # Prepare hospital data
            hospital_list = []
            for hospital in hospitals:
                hospital_list.append({
                    'hospital_id': str(hospital.hospital_id),  # Convert UUID to string
                    'name': hospital.name,
                    'slug': hospital.slug,
                    'description': hospital.description,
                    'short_description': hospital.short_description or '',
                    'image': hospital.image or 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png',
                    'status': hospital.status,
                    'tag': hospital.tag or 'HOSPITAL',
                    'hero_text': hospital.hero_text or '',
                    'about_text': hospital.about_text or '',
                    'why_choose_points': hospital.why_choose_points or [],
                    'specialties': hospital.specialties or '',
                    'location': hospital.location or '',
                    'doctors_text': hospital.doctors_text or 'Doctor profiles will appear here once added for this hospital.',
                    'created_at': hospital.created_at.strftime('%Y-%m-%d %H:%M:%S'),
                    'updated_at': hospital.updated_at.strftime('%Y-%m-%d %H:%M:%S'),
                    'created_by': hospital.created_by.username if hospital.created_by else None,
                    'updated_by': hospital.updated_by.username if hospital.updated_by else None
                })
            
            return JsonResponse({
                'success': True,
                'hospitals': hospital_list,
                'count': len(hospital_list),
                'total': total,
                'page': page,
                'per_page': per_page,
                'total_pages': (total + per_page - 1) // per_page
            })
        
        # ============ POST - Create new hospital ============
        elif request.method == 'POST':
            # Parse request data
            try:
                data = json.loads(request.body)
            except json.JSONDecodeError:
                return JsonResponse({
                    'success': False,
                    'message': 'Invalid JSON data'
                }, status=400)
            
            # Validate required fields
            required_fields = ['name', 'description', 'specialties']
            for field in required_fields:
                if not data.get(field):
                    return JsonResponse({
                        'success': False,
                        'message': f'Missing required field: {field}'
                    }, status=400)
            
            # Validate why choose points
            why_choose_points = data.get('why_choose_points', [])
            if not why_choose_points or len(why_choose_points) < 2:
                return JsonResponse({
                    'success': False,
                    'message': 'Please provide at least 2 "Why Choose Us" points'
                }, status=400)
            
            # Get slug (auto-generate if not provided)
            slug = data.get('slug', '').strip()
            if not slug:
                from django.utils.text import slugify
                slug = slugify(data['name'])
            
            # Check if slug already exists
            if Hospital.objects.filter(slug=slug).exists():
                # Generate unique slug
                import re
                base_slug = slug
                counter = 1
                while Hospital.objects.filter(slug=slug).exists():
                    slug = f"{base_slug}-{counter}"
                    counter += 1
                
                # Return warning that slug was adjusted
                return JsonResponse({
                    'success': False,
                    'message': f'Slug "{base_slug}" already exists. Try using: {slug}',
                    'suggested_slug': slug
                }, status=400)
            
            try:
                # Create new hospital
                hospital = Hospital(
                    name=data['name'],
                    slug=slug,
                    description=data['description'],
                    short_description=data.get('short_description', ''),
                    image=data.get('image', 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png'),
                    tag=data.get('tag', 'HOSPITAL'),
                    hero_text=data.get('hero_text', ''),
                    about_text=data.get('about_text', ''),
                    why_choose_points=why_choose_points,
                    specialties=data['specialties'],
                    location=data.get('location', ''),
                    doctors_text=data.get('doctors_text', 'Doctor profiles will appear here once added for this hospital.'),
                    status=data.get('status', 'published')
                )
                
                # Set created/updated by if user is authenticated
                if request.user.is_authenticated:
                    hospital.created_by = request.user
                    hospital.updated_by = request.user
                
                hospital.save()
                
                return JsonResponse({
                    'success': True,
                    'message': 'Hospital created successfully!',
                    'hospital_id': str(hospital.hospital_id),  # Convert UUID to string
                    'slug': hospital.slug,
                    'hospital': {
                        'hospital_id': str(hospital.hospital_id),  # Convert UUID to string
                        'name': hospital.name,
                        'slug': hospital.slug,
                        'description': hospital.description,
                        'status': hospital.status,
                        'image': hospital.image,
                        'specialties': hospital.specialties,
                        'created_at': hospital.created_at.strftime('%Y-%m-%d %H:%M:%S')
                    }
                }, status=201)
                
            except Exception as e:
                return JsonResponse({
                    'success': False,
                    'message': f'Error creating hospital: {str(e)}'
                }, status=500)
        
        # ============ PUT - Update hospital ============
        elif request.method == 'PUT':
            # Parse request data
            try:
                data = json.loads(request.body)
            except json.JSONDecodeError:
                return JsonResponse({
                    'success': False,
                    'message': 'Invalid JSON data'
                }, status=400)
            
            # Get hospital_id - check both URL parameters and request body
            hospital_id = request.GET.get('hospital_id')
            if not hospital_id:
                hospital_id = data.get('hospital_id')
            
            if not hospital_id:
                return JsonResponse({
                    'success': False,
                    'message': 'Missing hospital_id'
                }, status=400)
            
            try:
                # Convert string ID to UUID
                from uuid import UUID
                hospital_uuid = UUID(hospital_id)
                
                # Get hospital
                hospital = Hospital.objects.get(hospital_id=hospital_uuid)
                
                # Check if slug is being updated
                new_slug = data.get('slug', '').strip()
                if new_slug and new_slug != hospital.slug:
                    # Check if new slug already exists (excluding current hospital)
                    if Hospital.objects.filter(slug=new_slug).exclude(hospital_id=hospital_uuid).exists():
                        # Generate unique slug
                        import re
                        base_slug = new_slug
                        counter = 1
                        while Hospital.objects.filter(slug=new_slug).exclude(hospital_id=hospital_uuid).exists():
                            new_slug = f"{base_slug}-{counter}"
                            counter += 1
                        
                        return JsonResponse({
                            'success': False,
                            'message': f'Slug "{base_slug}" already exists. Try using: {new_slug}',
                            'suggested_slug': new_slug
                        }, status=400)
                    
                    hospital.slug = new_slug
                
                # Update other fields
                if 'name' in data:
                    hospital.name = data['name']
                if 'description' in data:
                    hospital.description = data['description']
                if 'short_description' in data:
                    hospital.short_description = data['short_description']
                if 'image' in data:
                    hospital.image = data['image']
                if 'tag' in data:
                    hospital.tag = data['tag']
                if 'hero_text' in data:
                    hospital.hero_text = data['hero_text']
                if 'about_text' in data:
                    hospital.about_text = data['about_text']
                if 'why_choose_points' in data:
                    if len(data['why_choose_points']) < 2:
                        return JsonResponse({
                            'success': False,
                            'message': 'Please provide at least 2 "Why Choose Us" points'
                        }, status=400)
                    hospital.why_choose_points = data['why_choose_points']
                if 'specialties' in data:
                    if not data['specialties']:
                        return JsonResponse({
                            'success': False,
                            'message': 'Specialties cannot be empty'
                        }, status=400)
                    hospital.specialties = data['specialties']
                if 'location' in data:
                    hospital.location = data['location']
                if 'doctors_text' in data:
                    hospital.doctors_text = data['doctors_text']
                if 'status' in data:
                    hospital.status = data['status']
                
                # Update user if authenticated
                if request.user.is_authenticated:
                    hospital.updated_by = request.user
                
                hospital.save()
                
                return JsonResponse({
                    'success': True,
                    'message': 'Hospital updated successfully!',
                    'hospital_id': str(hospital.hospital_id),  # Convert UUID to string
                    'slug': hospital.slug,
                    'hospital': {
                        'hospital_id': str(hospital.hospital_id),  # Convert UUID to string
                        'name': hospital.name,
                        'slug': hospital.slug,
                        'status': hospital.status,
                        'updated_at': hospital.updated_at.strftime('%Y-%m-%d %H:%M:%S')
                    }
                })
                
            except Hospital.DoesNotExist:
                return JsonResponse({
                    'success': False,
                    'message': f'Hospital not found with ID: {hospital_id}'
                }, status=404)
            except Exception as e:
                return JsonResponse({
                    'success': False,
                    'message': f'Error updating hospital: {str(e)}'
                }, status=500)
        
        # ============ DELETE - Delete hospital ============
        elif request.method == 'DELETE':
            hospital_id = request.GET.get('hospital_id')
            
            if not hospital_id:
                return JsonResponse({
                    'success': False,
                    'message': 'Missing hospital_id parameter'
                }, status=400)
            
            try:
                # Convert string ID to UUID
                from uuid import UUID
                hospital_uuid = UUID(hospital_id)
                
                hospital = Hospital.objects.get(hospital_id=hospital_uuid)
                hospital_name = hospital.name
                hospital.delete()
                
                return JsonResponse({
                    'success': True,
                    'message': f'Hospital "{hospital_name}" deleted successfully!'
                })
                
            except Hospital.DoesNotExist:
                return JsonResponse({
                    'success': False,
                    'message': f'Hospital not found with ID: {hospital_id}'
                }, status=404)
            except Exception as e:
                return JsonResponse({
                    'success': False,
                    'message': f'Error deleting hospital: {str(e)}'
                }, status=500)
        
        # ============ Invalid method ============
        else:
            return JsonResponse({
                'success': False,
                'message': f'Method {request.method} not allowed'
            }, status=405)
    
    except Exception as e:
        import traceback
        print(f"Unexpected error in hospital_admin_api: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'success': False,
            'message': f'Server error: {str(e)}',
            'error_type': type(e).__name__
        }, status=500)


@cors_headers
def import_hospitals_from_file(request):
    """API endpoint to import hospitals from hospital-all.js data"""
    try:
        # All 56 hospitals data from hospital-all.js
        hospitals_data = [
            # Page 1 hospitals
            {
                'id': 1,
                'name': "Yatharth Super Speciality Hospitals",
                'description': "Yatharth Super Speciality Hospital offers advanced medical care with patient-focused support.",
                'slug': 'yatharth',
                'tag': 'SUPER SPECIALITY',
                'location': 'Noida, Uttar Pradesh'
            },
            {
                'id': 2,
                'name': "Rainbow Children's Hospital",
                'description': "Rainbow Children's Hospital is a leading pediatric & women care hospital chain.",
                'slug': 'rainbow-childrens-hospital',
                'tag': 'CHILDREN HOSPITAL',
                'location': 'Hyderabad, Telangana'
            },
            {
                'id': 3,
                'name': "Paras Health",
                'description': "Paras Health is a regional access hospital network focused on oncology, ortho, neurology & reproductive care.",
                'slug': 'paras-health',
                'tag': 'HEALTH NETWORK',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 4,
                'name': "Metro Group of Hospitals",
                'description': "Affordable, empathy-driven medical care for foreign patients. Strong in cardiology, internal medicine & lifestyle-disease surgery.",
                'slug': 'metro-group-of-hospitals',
                'tag': 'GROUP HOSPITAL',
                'location': 'Delhi NCR'
            },
            {
                'id': 5,
                'name': "Max Healthcare",
                'description': "Multi-location hospital chain with 5,000+ beds & consistent medical quality. Ideal for long-stay or staged treatments.",
                'slug': 'max-healthcare',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Delhi NCR'
            },
            {
                'id': 6,
                'name': "KIMS Hospitals",
                'description': "Large South-India hospital group with 8,000+ beds. Known for organ transplants, ortho, neuro & robotic surgery.",
                'slug': 'kims-hospitals',
                'tag': 'SUPER SPECIALITY',
                'location': 'Hyderabad, Telangana'
            },
            {
                'id': 7,
                'name': "Asian Institute of Medical Sciences",
                'description': "Leading destination for weight-loss & cosmetic transformation. Also offers cancer, ortho, neuro & general surgery care.",
                'slug': 'asian-institute-of-medical-sciences',
                'tag': 'MEDICAL INSTITUTE',
                'location': 'Faridabad, Haryana'
            },
            {
                'id': 8,
                'name': "Apollo Hospitals",
                'description': "Asia's most trusted medical brand with 140+ countries served. Complete ecosystem – treatment, rehab, insurance & tele-care.",
                'slug': 'apollo-hospitals',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Chennai, Tamil Nadu'
            },
            {
                'id': 9,
                'name': "Medanta",
                'description': "Medanta offers advanced medical care with strong clinical outcomes and patient-focused international support.",
                'slug': 'medanta',
                'tag': 'SUPER SPECIALITY',
                'location': 'Gurugram, Haryana'
            },
            
            # Page 2 hospitals
            {
                'id': 10,
                'name': "Max Healthcare Saket",
                'description': "Max Healthcare Saket offers advanced medical care with patient-focused support.",
                'slug': 'max-healthcare-saket',
                'tag': 'SUPER SPECIALITY',
                'location': 'Saket, Delhi'
            },
            {
                'id': 11,
                'name': "Merengo Asia Hospital",
                'description': "Growing network based on accountability-focused medical outcomes. Popular for oncology, liver/kidney disease & complex surgery.",
                'slug': 'merengo-asia-hospital',
                'tag': 'SPECIALITY HOSPITAL',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 12,
                'name': "Fortis Healthcare",
                'description': "Large hospital network across India offering flexible multi-city treatment. Preferred for heart, neuro, ortho, transplants & easy follow-up.",
                'slug': 'fortis-healthcare',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Delhi NCR'
            },
            {
                'id': 13,
                'name': "Artemis Health Institute",
                'description': "Artemis Hospital – Gurgaon International-standard care in Gurgaon offering cardiac, cancer, neuro & transplant excellence.",
                'slug': 'artemis-health-institute',
                'tag': 'HEALTH INSTITUTE',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 14,
                'name': "Amrita Hospital",
                'description': "India's largest compassion-focused tertiary care center. Known for emotional-support care, neuro, cancer & pediatric excellence.",
                'slug': 'amrita-hospital',
                'tag': 'TERTIARY CARE',
                'location': 'Kochi, Kerala'
            },
            {
                'id': 15,
                'name': "Tata Memorial Hospital",
                'description': "Premier cancer treatment and research center in India.",
                'slug': 'tata-memorial-hospital',
                'tag': 'CANCER CARE',
                'location': 'Mumbai, Maharashtra'
            },
            {
                'id': 16,
                'name': "Paras Hospital",
                'description': "Advanced healthcare services with modern facilities.",
                'slug': 'paras-hospital',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 17,
                'name': "Metro Hospital",
                'description': "Quality healthcare services across multiple locations.",
                'slug': 'metro-hospital',
                'tag': 'GROUP HOSPITAL',
                'location': 'Delhi NCR'
            },
            {
                'id': 18,
                'name': "Medanta - The Medicity",
                'description': "State-of-the-art multi-specialty hospital with international standards.",
                'slug': 'medanta-the-medicity',
                'tag': 'MEDICAL CITY',
                'location': 'Gurugram, Haryana'
            },
            
            # Page 3 hospitals
            {
                'id': 19,
                'name': "Max Super Speciality Hospital",
                'description': "Comprehensive super speciality healthcare services.",
                'slug': 'max-super-speciality-hospital',
                'tag': 'SUPER SPECIALITY',
                'location': 'Delhi'
            },
            {
                'id': 20,
                'name': "Manipal Hospital",
                'description': "Renowned hospital chain with excellence in medical care.",
                'slug': 'manipal-hospital',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Bangalore, Karnataka'
            },
            {
                'id': 21,
                'name': "Jaypee Hospital",
                'description': "Advanced healthcare with modern infrastructure.",
                'slug': 'jaypee-hospital',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Noida, Uttar Pradesh'
            },
            {
                'id': 22,
                'name': "Indraprastha Apollo Hospital",
                'description': "World-class healthcare services with international standards.",
                'slug': 'indraprastha-apollo-hospital',
                'tag': 'SUPER SPECIALITY',
                'location': 'Delhi'
            },
            {
                'id': 23,
                'name': "Escorts Heart Institute",
                'description': "Leading heart care institute with cutting-edge technology.",
                'slug': 'escorts-heart-institute',
                'tag': 'CARDIAC CARE',
                'location': 'Delhi'
            },
            {
                'id': 24,
                'name': "Apollo Hospital",
                'description': "Premium healthcare services from India's most trusted brand.",
                'slug': 'apollo-hospital-general',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Chennai, Tamil Nadu'
            },
            {
                'id': 25,
                'name': "BLK-Max Super Speciality Hospital",
                'description': "Advanced multi-specialty hospital with comprehensive care.",
                'slug': 'blk-max-super-speciality-hospital',
                'tag': 'SUPER SPECIALITY',
                'location': 'Delhi'
            },
            {
                'id': 26,
                'name': "Yashoda Hospital",
                'description': "Leading healthcare provider with patient-centric approach.",
                'slug': 'yashoda-hospital',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Hyderabad, Telangana'
            },
            
            # Page 4 hospitals
            {
                'id': 27,
                'name': "Spectra Eye Centers",
                'description': "Specialized eye care and vision correction services.",
                'slug': 'spectra-eye-centers',
                'tag': 'EYE CARE',
                'location': 'Delhi NCR'
            },
            {
                'id': 28,
                'name': "Sree Chitra Tirunal Institute",
                'description': "Premier institute for medical sciences and technology.",
                'slug': 'sree-chitra-tirunal-institute',
                'tag': 'MEDICAL INSTITUTE',
                'location': 'Thiruvananthapuram, Kerala'
            },
            {
                'id': 29,
                'name': "Sir Ganga Ram Hospital",
                'description': "One of Delhi's oldest and most trusted hospitals.",
                'slug': 'sir-ganga-ram-hospital',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Delhi'
            },
            {
                'id': 30,
                'name': "Sanar International Hospital",
                'description': "International standard healthcare with advanced technology.",
                'slug': 'sanar-international-hospital',
                'tag': 'INTERNATIONAL HOSPITAL',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 31,
                'name': "Royal Brisbane Women Hospital",
                'description': "Specialized care for women and children.",
                'slug': 'royal-brisbane-women-hospital',
                'tag': 'WOMEN & CHILDREN',
                'location': 'Brisbane, Australia'
            },
            {
                'id': 32,
                'name': "Paras Hospital",
                'description': "Advanced healthcare services with modern facilities.",
                'slug': 'paras-hospital-2',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 33,
                'name': "National Cancer Centre",
                'description': "Specialized cancer treatment and research facility.",
                'slug': 'national-cancer-centre',
                'tag': 'CANCER CARE',
                'location': 'Delhi'
            },
            {
                'id': 34,
                'name': "Metro Hospital",
                'description': "Quality healthcare services across multiple locations.",
                'slug': 'metro-hospital-2',
                'tag': 'GROUP HOSPITAL',
                'location': 'Delhi NCR'
            },
            {
                'id': 35,
                'name': "Medanta - The Medicity",
                'description': "State-of-the-art multi-specialty hospital with international standards.",
                'slug': 'medanta-the-medicity-2',
                'tag': 'MEDICAL CITY',
                'location': 'Gurugram, Haryana'
            },
            
            # Page 5 hospitals
            {
                'id': 36,
                'name': "Max Super Specialty Hospital",
                'description': "Comprehensive super speciality healthcare services.",
                'slug': 'max-super-specialty-hospital',
                'tag': 'SUPER SPECIALITY',
                'location': 'Delhi'
            },
            {
                'id': 37,
                'name': "Max Hospital",
                'description': "Quality healthcare services with modern facilities.",
                'slug': 'max-hospital',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Delhi NCR'
            },
            {
                'id': 38,
                'name': "Marengo Gurgaon",
                'description': "Advanced healthcare services in Gurgaon.",
                'slug': 'marengo-gurgaon',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 39,
                'name': "Kalawati Saran Children Hospital",
                'description': "Specialized pediatric care hospital.",
                'slug': 'kalawati-saran-children-hospital',
                'tag': 'CHILDREN HOSPITAL',
                'location': 'Delhi'
            },
            {
                'id': 40,
                'name': "Indraprastha Apollo Hospitals",
                'description': "World-class healthcare services with international standards.",
                'slug': 'indraprastha-apollo-hospitals',
                'tag': 'SUPER SPECIALITY',
                'location': 'Delhi'
            },
            {
                'id': 41,
                'name': "Fortis Memorial",
                'description': "Memorial research institute with advanced facilities.",
                'slug': 'fortis-memorial',
                'tag': 'RESEARCH INSTITUTE',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 42,
                'name': "Fortis Group of Hospital",
                'description': "Network of hospitals providing comprehensive care.",
                'slug': 'fortis-group-of-hospital',
                'tag': 'HOSPITAL GROUP',
                'location': 'Delhi NCR'
            },
            {
                'id': 43,
                'name': "Fortis Okhla",
                'description': "Advanced healthcare services in Okhla location.",
                'slug': 'fortis-okhla',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Okhla, Delhi'
            },
            
            # Page 6 hospitals
            {
                'id': 44,
                'name': "Fortis Escorts Heart Institute",
                'description': "Specialized heart care institute.",
                'slug': 'fortis-escorts-heart-institute',
                'tag': 'CARDIAC CARE',
                'location': 'Delhi'
            },
            {
                'id': 45,
                'name': "Escorts Heart Institute and Research Centre",
                'description': "Leading heart care research and treatment center.",
                'slug': 'escorts-heart-institute-and-research-centre',
                'tag': 'CARDIAC RESEARCH',
                'location': 'Delhi'
            },
            {
                'id': 46,
                'name': "Delhi Retina Centre",
                'description': "Specialized retina care center.",
                'slug': 'delhi-retina-centre',
                'tag': 'RETINA CARE',
                'location': 'Delhi'
            },
            {
                'id': 47,
                'name': "Datta Meghe Institute",
                'description': "Medical education and healthcare institute.",
                'slug': 'datta-meghe-institute',
                'tag': 'MEDICAL INSTITUTE',
                'location': 'Wardha, Maharashtra'
            },
            {
                'id': 48,
                'name': "CK Birla Hospital",
                'description': "Advanced healthcare services.",
                'slug': 'ck-birla-hospital',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Kolkata, West Bengal'
            },
            {
                'id': 49,
                'name': "All India Institute",
                'description': "Premier medical institute.",
                'slug': 'all-india-institute',
                'tag': 'MEDICAL INSTITUTE',
                'location': 'Delhi'
            },
            {
                'id': 50,
                'name': "Advance Fertility & Gynecological Centre",
                'description': "Specialized fertility and gynecological care.",
                'slug': 'advance-fertility-gynecological-centre',
                'tag': 'FERTILITY CARE',
                'location': 'Delhi NCR'
            },
            {
                'id': 51,
                'name': "Sanar International Hospital",
                'description': "International standard healthcare.",
                'slug': 'sanar-international-hospital-2',
                'tag': 'INTERNATIONAL HOSPITAL',
                'location': 'Gurugram, Haryana'
            },
            
            # Page 7 hospitals
            {
                'id': 52,
                'name': "CK Birla Hospital",
                'description': "Advanced healthcare services.",
                'slug': 'ck-birla-hospital-2',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Kolkata, West Bengal'
            },
            {
                'id': 53,
                'name': "Medanta Hospital",
                'description': "State-of-the-art healthcare services.",
                'slug': 'medanta-hospital',
                'tag': 'SUPER SPECIALITY',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 54,
                'name': "Asia Marengo Hospital",
                'description': "International healthcare services.",
                'slug': 'asia-marengo-hospital',
                'tag': 'INTERNATIONAL HOSPITAL',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 55,
                'name': "Fortis Memorial Research Institute",
                'description': "Advanced research and healthcare institute.",
                'slug': 'fortis-memorial-research-institute',
                'tag': 'RESEARCH INSTITUTE',
                'location': 'Gurugram, Haryana'
            },
            {
                'id': 56,
                'name': "Artemis Hospital",
                'description': "Modern healthcare facility.",
                'slug': 'artemis-hospital',
                'tag': 'MULTI-SPECIALITY',
                'location': 'Gurugram, Haryana'
            }
        ]
        
        imported_count = 0
        skipped_count = 0
        error_count = 0
        errors = []
        
        # Define specialties for different hospital types
        def get_specialties_for_hospital(hospital_name, tag):
            """Generate appropriate specialties based on hospital name and tag"""
            common_specialties = [
                "Cardiology", "Neurology", "Orthopedics", "Oncology", "Gynecology",
                "Pediatrics", "Dermatology", "Ophthalmology", "Dentistry", "Psychiatry"
            ]
            
            # Specialized hospitals get specific specialties
            if 'heart' in hospital_name.lower() or 'cardiac' in tag.lower() or 'escorts' in hospital_name.lower():
                return "Cardiology, Cardiac Surgery, Interventional Cardiology, Electrophysiology"
            elif 'cancer' in hospital_name.lower() or 'oncology' in tag.lower() or 'memorial' in hospital_name.lower():
                return "Oncology, Radiation Oncology, Surgical Oncology, Medical Oncology"
            elif 'children' in hospital_name.lower() or 'pediatric' in tag.lower():
                return "Pediatrics, Pediatric Surgery, Neonatology, Pediatric Cardiology"
            elif 'eye' in hospital_name.lower() or 'ophthalmology' in tag.lower() or 'retina' in hospital_name.lower():
                return "Ophthalmology, Cataract Surgery, Retina Care, Cornea Transplant"
            elif 'fertility' in hospital_name.lower():
                return "Fertility Treatment, IVF, Reproductive Medicine, Andrology"
            elif 'women' in hospital_name.lower():
                return "Gynecology, Obstetrics, Women's Health, Menopause Care"
            elif 'ortho' in hospital_name.lower() or 'orthopedics' in tag.lower():
                return "Orthopedics, Joint Replacement, Sports Medicine, Spine Surgery"
            elif 'neuro' in hospital_name.lower() or 'neurology' in tag.lower():
                return "Neurology, Neurosurgery, Stroke Care, Epilepsy Treatment"
            
            # For general hospitals, return a mix of specialties
            import random
            specialties = random.sample(common_specialties, random.randint(4, 8))
            return ", ".join(specialties)
        
        # Define why choose points based on hospital type
        def get_why_choose_points(tag, hospital_name):
            base_points = [
                "Advanced medical infrastructure",
                "Experienced specialist doctors",
                "Patient-friendly facilities",
                "Modern treatment technologies",
                "24/7 emergency care"
            ]
            
            if 'SUPER SPECIALITY' in tag:
                base_points[0] = "State-of-the-art super speciality care"
                base_points.append("Comprehensive treatment protocols")
            elif 'INTERNATIONAL' in tag:
                base_points[0] = "International standard healthcare"
                base_points.append("Multilingual support staff")
            elif 'RESEARCH' in tag or 'INSTITUTE' in tag or 'institute' in hospital_name.lower():
                base_points[0] = "Cutting-edge medical research"
                base_points.append("Academic excellence and training")
            elif 'CANCER' in tag or 'cancer' in hospital_name.lower():
                base_points[0] = "Advanced cancer care technology"
                base_points.append("Multidisciplinary tumor board")
            elif 'CARDIAC' in tag or 'heart' in hospital_name.lower():
                base_points[0] = "Advanced cardiac care facilities"
                base_points.append("Comprehensive heart care programs")
            elif 'CHILDREN' in tag or 'children' in hospital_name.lower():
                base_points[0] = "Child-friendly environment"
                base_points.append("Pediatric intensive care unit")
            
            return base_points
        
        # Process each hospital
        for hospital_data in hospitals_data:
            try:
                # Check if hospital already exists by slug
                if Hospital.objects.filter(slug=hospital_data['slug']).exists():
                    skipped_count += 1
                    continue
                
                # Generate appropriate specialties
                specialties = get_specialties_for_hospital(
                    hospital_data['name'], 
                    hospital_data['tag']
                )
                
                # Generate why choose points
                why_choose_points = get_why_choose_points(
                    hospital_data['tag'],
                    hospital_data['name']
                )
                
                # Create short description
                short_desc = hospital_data['description']
                if len(short_desc) > 150:
                    short_desc = short_desc[:147] + '...'
                
                # Create hero text (different from description)
                hero_text = hospital_data['description']
                if len(hero_text) > 250:
                    hero_text = hero_text[:247] + '...'
                
                # Create about text (more detailed)
                about_text = f"{hospital_data['description']} {hospital_data['name']} is committed to providing " \
                            f"high-quality healthcare services with a focus on patient-centered care. " \
                            f"Our team of experienced specialists and modern infrastructure ensure " \
                            f"the best possible outcomes for our patients. We combine advanced medical " \
                            f"technology with compassionate care to deliver excellent healthcare services."
                
                # Create doctors text based on hospital type
                if 'heart' in hospital_data['name'].lower() or 'cardiac' in hospital_data['tag'].lower():
                    doctors_text = "Our team of cardiologists, cardiac surgeons, and interventional " \
                                 "radiologists are leaders in heart care with extensive experience " \
                                 "in complex cardiac procedures."
                elif 'cancer' in hospital_data['name'].lower():
                    doctors_text = "Our oncology team includes medical oncologists, radiation oncologists, " \
                                 "and surgical oncologists who work together to provide comprehensive " \
                                 "cancer care using the latest treatment protocols."
                elif 'children' in hospital_data['name'].lower():
                    doctors_text = "Our pediatric specialists are experts in child healthcare, providing " \
                                 "compassionate care tailored to the unique needs of children and adolescents."
                else:
                    doctors_text = "Our team of highly qualified and experienced doctors are " \
                                 "dedicated to providing the best medical care. Each specialist " \
                                 "brings years of expertise in their respective fields."
                
                # Create new hospital
                hospital = Hospital(
                    name=hospital_data['name'],
                    slug=hospital_data['slug'],
                    description=hospital_data['description'],
                    short_description=short_desc,
                    image='https://indiamedtrip.com/assets/images/hospitals_placeholder.png',
                    tag=hospital_data['tag'],
                    hero_text=hero_text,
                    about_text=about_text,
                    why_choose_points=why_choose_points,
                    specialties=specialties,
                    location=hospital_data.get('location', 'India'),
                    doctors_text=doctors_text,
                    status='published'
                )
                
                # Save the hospital
                hospital.save()
                imported_count += 1
                
                # Log success with timestamp
                import datetime
                timestamp = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                print(f"[{timestamp}] Imported: {hospital_data['name']} (ID: {hospital.hospital_id})")
                
            except Exception as e:
                error_count += 1
                errors.append(f"{hospital_data['name']}: {str(e)}")
                print(f"Error importing {hospital_data['name']}: {str(e)}")
        
        # Prepare response
        response_data = {
            'success': True,
            'message': f'Import completed successfully! Imported: {imported_count}, Skipped: {skipped_count}, Errors: {error_count}',
            'imported_count': imported_count,
            'skipped_count': skipped_count,
            'error_count': error_count,
            'total_hospitals': len(hospitals_data)
        }
        
        # Add errors if any
        if errors:
            response_data['errors'] = errors[:10]  # Limit to first 10 errors
        
        return JsonResponse(response_data)
    
    except Exception as e:
        import traceback
        print(f"Import error: {str(e)}")
        print(traceback.format_exc())
        return JsonResponse({
            'success': False,
            'message': f'Import failed: {str(e)}',
            'error_details': str(e)
        }, status=500)


def hospital_view_style(request):
    """Render hospital view style page"""
    return render(request, 'user-side/hospital/hospital-view-style.html')

def search_page_not_found(request):
    """Render default search page"""
    return render(request, 'user-side/hospital/Page1/no-page-found.html')

# Update your doctor views in views.py
from django.core.paginator import Paginator, PageNotAnInteger, EmptyPage

from django.db.models import Q

def doctors(request):
    """Main doctor listing page with enhanced search and filter functionality"""
    try:
        # Get active doctors from database
        doctors_list = Doctor.objects.filter(is_active=True)
        
        # Handle search query
        search_query = request.GET.get('search', '').strip()
        if search_query:
            doctors_list = doctors_list.filter(
                Q(name__icontains=search_query) |
                Q(title__icontains=search_query) |
                Q(description__icontains=search_query) |
                Q(hospital__icontains=search_query) |
                Q(specialization__icontains=search_query) |
                Q(tags__icontains=search_query)
            )
        
        # Handle specialization filter
        specialization_filter = request.GET.get('specialization', '').strip()
        if specialization_filter:
            doctors_list = doctors_list.filter(specialization__icontains=specialization_filter)
        
        # Handle hospital filter
        hospital_filter = request.GET.get('hospital', '').strip()
        if hospital_filter:
            doctors_list = doctors_list.filter(hospital__icontains=hospital_filter)
        
        # Handle sorting
        sort_filter = request.GET.get('sort', 'name_asc')
        if sort_filter == 'name_asc':
            doctors_list = doctors_list.order_by('name')
        elif sort_filter == 'name_desc':
            doctors_list = doctors_list.order_by('-name')
        elif sort_filter == 'experience_desc':
            doctors_list = doctors_list.order_by('-experience')
        elif sort_filter == 'experience_asc':
            doctors_list = doctors_list.order_by('experience')
        elif sort_filter == 'newest':
            doctors_list = doctors_list.order_by('-created_at')
        else:
            doctors_list = doctors_list.order_by('name')
        
        # Handle per page
        per_page = request.GET.get('per_page', '20')
        try:
            per_page = int(per_page)
            if per_page not in [12, 20, 30, 50]:
                per_page = 20
        except ValueError:
            per_page = 20
        
        # Pagination
        paginator = Paginator(doctors_list, per_page)
        page_number = request.GET.get('page')
        
        try:
            doctors_page = paginator.page(page_number)
        except PageNotAnInteger:
            doctors_page = paginator.page(1)
        except EmptyPage:
            doctors_page = paginator.page(paginator.num_pages)
        
        context = {
            'doctors': doctors_page,
            'search_query': search_query,
            'specialization_filter': specialization_filter,
            'hospital_filter': hospital_filter,
            'sort_filter': sort_filter,
            'per_page': per_page,
        }
        
        return render(request, 'user-side/doctor/MainDoctorPages/doctor-all.html', context)
        
    except Exception as e:
        print(f"Error in doctors view: {str(e)}")
        context = {
            'doctors': [],
            'search_query': request.GET.get('search', ''),
            'specialization_filter': '',
            'hospital_filter': '',
            'sort_filter': 'name_asc',
            'error': str(e)
        }
        return render(request, 'user-side/doctor/MainDoctorPages/doctor-all.html', context)

def doctor_detail(request, doctor_id):
    """Doctor detail page - use doctor_id (string like DOC001)"""
    try:
        # First try to get by doctor_id (string like DOC001, DOC002)
        doctor = get_object_or_404(Doctor, doctor_id=doctor_id)
    except:
        try:
            # If not found, try by slug
            doctor = get_object_or_404(Doctor, slug=doctor_id)
        except:
            # If still not found, return 404 with a proper message
            return render(request, '404.html', {
                'message': f'Doctor with ID "{doctor_id}" not found'
            }, status=404)
    
    context = {
        'doctor': doctor
    }
    return render(request, 'user-side/doctor/doctor-detail.html', context)

def doctor_detail_by_slug(request, doctor_slug):
    """Doctor detail page by slug"""
    doctor = get_object_or_404(Doctor, slug=doctor_slug)
    
    context = {
        'doctor': doctor
    }
    return render(request, 'user-side/doctor/doctor-detail.html', context)

@cors_headers
def doctor_search_api(request):
    """API endpoint for searching doctors with limit parameter"""
    try:
        search_query = request.GET.get('q', '').strip()
        limit = request.GET.get('limit', '50')
        
        try:
            limit = int(limit)
        except ValueError:
            limit = 50
        
        # Log the search query for debugging
        print(f"Doctor search API called with query: '{search_query}', limit: {limit}")
        
        if search_query:
            doctors = Doctor.objects.filter(
                is_active=True
            ).filter(
                Q(name__icontains=search_query) |
                Q(title__icontains=search_query) |
                Q(description__icontains=search_query) |
                Q(hospital__icontains=search_query) |
                Q(specialization__icontains=search_query) |
                Q(tags__icontains=search_query)
            )[:limit]
        else:
            doctors = Doctor.objects.filter(is_active=True)[:limit]
        
        # Log how many doctors were found
        print(f"Found {doctors.count()} doctors")
        
        # Convert to JSON format - with SAFE field access
        doctors_data = []
        for doctor in doctors:
            try:
                # SAFE: Use getattr with defaults to avoid missing attribute errors
                doctor_data = {
                    'id': getattr(doctor, 'id', ''),
                    'doctor_id': getattr(doctor, 'doctor_id', ''),
                    'name': getattr(doctor, 'name', ''),
                    'title': getattr(doctor, 'title', '') or '',
                    'description': getattr(doctor, 'description', '') or '',
                    'hospital': getattr(doctor, 'hospital', '') or '',
                    'image': getattr(doctor, 'image', '') or 'https://via.placeholder.com/140x140/4f6df5/ffffff?text=DR',
                    'slug': getattr(doctor, 'slug', '') or '',
                    'specialization': getattr(doctor, 'specialization', '') or '',
                    'experience': getattr(doctor, 'experience', 0) or 0
                }
                
                # Truncate description for display
                if doctor_data['description'] and len(doctor_data['description']) > 150:
                    doctor_data['description'] = doctor_data['description'][:150] + '...'
                    
                doctors_data.append(doctor_data)
            except Exception as e:
                print(f"Error processing doctor {getattr(doctor, 'doctor_id', 'unknown')}: {str(e)}")
                continue
        
        return JsonResponse({
            'success': True,
            'doctors': doctors_data,
            'count': len(doctors_data)
        })
        
    except Exception as e:
        # Log the FULL error with traceback
        import traceback
        print("="*50)
        print("ERROR in doctor_search_api:")
        traceback.print_exc()
        print("="*50)
        
        # Return a valid response even on error - don't break the frontend
        return JsonResponse({
            'success': False,
            'error': str(e),
            'doctors': [],  # Empty array so frontend doesn't break
            'count': 0
        })

def doctor_list_api(request):
    """API endpoint for paginated doctor list"""
    try:
        page = int(request.GET.get('page', 1))
        per_page = int(request.GET.get('per_page', 9))
        
        doctors_list = Doctor.objects.filter(is_active=True).order_by('name')
        
        # Pagination
        paginator = Paginator(doctors_list, per_page)
        
        try:
            doctors_page = paginator.page(page)
        except PageNotAnInteger:
            doctors_page = paginator.page(1)
        except EmptyPage:
            doctors_page = paginator.page(paginator.num_pages)
        
        # Prepare response data
        doctors_data = []
        for doctor in doctors_page:
            doctors_data.append({
                'id': doctor.id,
                'doctor_id': doctor.doctor_id,
                'name': doctor.name,
                'title': doctor.title,
                'description': doctor.description[:150] + '...' if len(doctor.description) > 150 else doctor.description,
                'hospital': doctor.hospital,
                'image': doctor.image if doctor.image else 'https://via.placeholder.com/140x140/4f6df5/ffffff?text=DR',
                'slug': doctor.slug,
                'specialization': doctor.specialization
            })
        
        return JsonResponse({
            'success': True,
            'doctors': doctors_data,
            'pagination': {
                'page': doctors_page.number,
                'per_page': per_page,
                'total': paginator.count,
                'total_pages': paginator.num_pages,
                'has_prev': doctors_page.has_previous(),
                'has_next': doctors_page.has_next(),
                'prev_page': doctors_page.previous_page_number() if doctors_page.has_previous() else None,
                'next_page': doctors_page.next_page_number() if doctors_page.has_next() else None
            }
        })
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import traceback

@csrf_exempt
def doctor_admin_api(request):
    """Doctor admin API - complete fixed version"""
    try:
        # Log the request
        print(f"Doctor API called: {request.method}")
        print(f"Request body: {request.body}")
        
        # Handle preflight OPTIONS request
        if request.method == 'OPTIONS':
            response = JsonResponse({'success': True})
            response["Access-Control-Allow-Origin"] = "*"
            response["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
            response["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-CSRFToken"
            return response
        
        if request.method == 'GET':
            # Get all doctors from database
            try:
                doctors = Doctor.objects.all().order_by('-created_at')
                
                doctors_list = []
                for doctor in doctors:
                    doctors_list.append({
                        'doctor_id': doctor.doctor_id,
                        'name': doctor.name,
                        'title': doctor.title if hasattr(doctor, 'title') and doctor.title else '',
                        'specialization': doctor.specialization,
                        'hospital': doctor.hospital if hasattr(doctor, 'hospital') and doctor.hospital else '',
                        'description': doctor.description if hasattr(doctor, 'description') and doctor.description else '',
                        'image': doctor.image if hasattr(doctor, 'image') and doctor.image else '',
                        'slug': doctor.slug if hasattr(doctor, 'slug') and doctor.slug else '',
                        'experience': doctor.experience,
                        'qualification': doctor.qualification,
                        'email': doctor.email if hasattr(doctor, 'email') else '',
                        'contact': doctor.contact if hasattr(doctor, 'contact') else '',
                        'tags': doctor.tags if hasattr(doctor, 'tags') and doctor.tags else '',
                        'is_featured': doctor.is_featured if hasattr(doctor, 'is_featured') else False,
                        'is_verified': doctor.is_verified if hasattr(doctor, 'is_verified') else True,
                        'is_active': doctor.is_active if hasattr(doctor, 'is_active') else True,
                        'accepts_appointments': doctor.accepts_appointments if hasattr(doctor, 'accepts_appointments') else True,
                        'is_available': doctor.is_available,
                        'created_at': doctor.created_at.strftime('%Y-%m-%d %H:%M:%S') if doctor.created_at else '',
                        'updated_at': doctor.updated_at.strftime('%Y-%m-%d %H:%M:%S') if doctor.updated_at else ''
                    })
                
                return JsonResponse({
                    'success': True,
                    'doctors': doctors_list,
                    'count': len(doctors_list)
                })
                
            except Exception as e:
                print(f"GET error: {str(e)}")
                traceback.print_exc()
                return JsonResponse({
                    'success': False,
                    'error': f'Error fetching doctors: {str(e)}'
                }, status=500)
        
        elif request.method == 'POST':
            # Create new doctor
            try:
                # Parse JSON data
                if not request.body:
                    return JsonResponse({
                        'success': False,
                        'error': 'No data provided'
                    }, status=400)
                
                data = json.loads(request.body.decode('utf-8'))
                print(f"Creating doctor with data: {data}")
                
                # Check required fields
                required_fields = ['name', 'specialization', 'experience', 'qualification']
                missing_fields = []
                for field in required_fields:
                    if not data.get(field):
                        missing_fields.append(field)
                
                if missing_fields:
                    return JsonResponse({
                        'success': False,
                        'error': f'Missing required fields: {", ".join(missing_fields)}'
                    }, status=400)
                
                # Create doctor with safe field handling
                doctor = Doctor(
                    name=data.get('name', '').strip() if data.get('name') else '',
                    specialization=data.get('specialization', '').strip() if data.get('specialization') else '',
                    experience=int(data.get('experience', 0)),
                    qualification=data.get('qualification', '').strip() if data.get('qualification') else '',
                    is_available=data.get('is_available', True)
                )
                
                # Handle optional fields safely
                # Email
                email = data.get('email')
                if email and isinstance(email, str) and email.strip():
                    doctor.email = email.strip()
                
                # Contact
                contact = data.get('contact')
                if contact and isinstance(contact, str) and contact.strip():
                    doctor.contact = contact.strip()
                
                # Title
                title = data.get('title')
                if title and isinstance(title, str) and title.strip():
                    doctor.title = title.strip()
                
                # Hospital
                hospital = data.get('hospital')
                if hospital and isinstance(hospital, str) and hospital.strip():
                    doctor.hospital = hospital.strip()
                
                # Description
                description = data.get('description')
                if description and isinstance(description, str) and description.strip():
                    doctor.description = description.strip()
                
                # Image
                image = data.get('image')
                if image and isinstance(image, str) and image.strip():
                    doctor.image = image.strip()
                
                # Slug
                slug = data.get('slug')
                if slug and isinstance(slug, str) and slug.strip():
                    doctor.slug = slug.strip()
                
                # Tags
                tags = data.get('tags')
                if tags and isinstance(tags, str) and tags.strip():
                    doctor.tags = tags.strip()
                
                # Boolean fields
                boolean_fields = ['is_featured', 'is_verified', 'is_active', 'accepts_appointments']
                for field in boolean_fields:
                    if field in data:
                        doctor.__setattr__(field, bool(data[field]))
                
                # Save the doctor
                doctor.save()
                
                print(f"Doctor created successfully: {doctor.doctor_id} - {doctor.name}")
                
                # Return success response
                return JsonResponse({
                    'success': True,
                    'message': 'Doctor created successfully',
                    'doctor_id': doctor.doctor_id,
                    'doctor': {
                        'doctor_id': doctor.doctor_id,
                        'name': doctor.name,
                        'title': doctor.title or '',
                        'specialization': doctor.specialization,
                        'hospital': doctor.hospital or '',
                        'description': doctor.description or '',
                        'image': doctor.image or '',
                        'slug': doctor.slug or '',
                        'experience': doctor.experience,
                        'qualification': doctor.qualification,
                        'email': doctor.email or '',
                        'contact': doctor.contact or '',
                        'tags': doctor.tags or '',
                        'is_featured': doctor.is_featured,
                        'is_verified': doctor.is_verified,
                        'is_active': doctor.is_active,
                        'accepts_appointments': doctor.accepts_appointments,
                        'is_available': doctor.is_available,
                        'created_at': doctor.created_at.strftime('%Y-%m-%d %H:%M:%S') if doctor.created_at else ''
                    }
                })
                
            except json.JSONDecodeError as e:
                print(f"JSON decode error: {str(e)}")
                return JsonResponse({
                    'success': False,
                    'error': f'Invalid JSON data: {str(e)}'
                }, status=400)
            except ValueError as e:
                print(f"Value error: {str(e)}")
                return JsonResponse({
                    'success': False,
                    'error': f'Invalid data format: {str(e)}'
                }, status=400)
            except Exception as e:
                print(f"Create error: {str(e)}")
                traceback.print_exc()
                return JsonResponse({
                    'success': False,
                    'error': f'Error creating doctor: {str(e)}'
                }, status=500)
        
        elif request.method == 'PUT':
            # Update doctor
            try:
                if not request.body:
                    return JsonResponse({
                        'success': False,
                        'error': 'No data provided'
                    }, status=400)
                
                data = json.loads(request.body.decode('utf-8'))
                doctor_id = data.get('doctor_id')
                
                if not doctor_id:
                    return JsonResponse({
                        'success': False,
                        'error': 'Doctor ID is required'
                    }, status=400)
                
                doctor = Doctor.objects.get(doctor_id=doctor_id)
                
                # Update fields safely
                if 'name' in data and data['name'] and isinstance(data['name'], str):
                    doctor.name = data['name'].strip()
                
                if 'specialization' in data and data['specialization'] and isinstance(data['specialization'], str):
                    doctor.specialization = data['specialization'].strip()
                
                if 'experience' in data:
                    try:
                        doctor.experience = int(data['experience'])
                    except (ValueError, TypeError):
                        doctor.experience = 0
                
                if 'qualification' in data and data['qualification'] and isinstance(data['qualification'], str):
                    doctor.qualification = data['qualification'].strip()
                
                # Email
                if 'email' in data:
                    email = data['email']
                    if email and isinstance(email, str) and email.strip():
                        doctor.email = email.strip()
                    else:
                        doctor.email = None
                
                # Contact
                if 'contact' in data:
                    contact = data['contact']
                    if contact and isinstance(contact, str) and contact.strip():
                        doctor.contact = contact.strip()
                    else:
                        doctor.contact = None
                
                # Other string fields
                string_fields = ['title', 'hospital', 'description', 'image', 'slug', 'tags']
                for field in string_fields:
                    if field in data:
                        value = data[field]
                        if value and isinstance(value, str) and value.strip():
                            doctor.__setattr__(field, value.strip())
                        else:
                            doctor.__setattr__(field, '')
                
                # Boolean fields
                boolean_fields = ['is_available', 'is_featured', 'is_verified', 'is_active', 'accepts_appointments']
                for field in boolean_fields:
                    if field in data:
                        doctor.__setattr__(field, bool(data[field]))
                
                # Save the doctor
                doctor.save()
                
                print(f"Doctor updated successfully: {doctor.doctor_id} - {doctor.name}")
                
                return JsonResponse({
                    'success': True,
                    'message': 'Doctor updated successfully',
                    'doctor_id': doctor.doctor_id
                })
                
            except Doctor.DoesNotExist:
                return JsonResponse({
                    'success': False,
                    'error': f'Doctor not found with ID: {doctor_id}'
                }, status=404)
            except json.JSONDecodeError as e:
                print(f"JSON decode error: {str(e)}")
                return JsonResponse({
                    'success': False,
                    'error': f'Invalid JSON data: {str(e)}'
                }, status=400)
            except Exception as e:
                print(f"Update error: {str(e)}")
                traceback.print_exc()
                return JsonResponse({
                    'success': False,
                    'error': f'Error updating doctor: {str(e)}'
                }, status=500)
        
        elif request.method == 'DELETE':
            # Delete doctor
            try:
                if not request.body:
                    return JsonResponse({
                        'success': False,
                        'error': 'No data provided'
                    }, status=400)
                
                data = json.loads(request.body.decode('utf-8'))
                doctor_id = data.get('doctor_id')
                
                if not doctor_id:
                    return JsonResponse({
                        'success': False,
                        'error': 'Doctor ID is required'
                    }, status=400)
                
                doctor = Doctor.objects.get(doctor_id=doctor_id)
                doctor_name = doctor.name
                doctor.delete()
                
                print(f"Doctor deleted: {doctor_id} - {doctor_name}")
                
                return JsonResponse({
                    'success': True,
                    'message': f'Doctor "{doctor_name}" deleted successfully'
                })
                
            except Doctor.DoesNotExist:
                return JsonResponse({
                    'success': False,
                    'error': f'Doctor not found with ID: {doctor_id}'
                }, status=404)
            except json.JSONDecodeError as e:
                return JsonResponse({
                    'success': False,
                    'error': f'Invalid JSON data: {str(e)}'
                }, status=400)
            except Exception as e:
                print(f"Delete error: {str(e)}")
                return JsonResponse({
                    'success': False,
                    'error': f'Error deleting doctor: {str(e)}'
                }, status=500)
        
        else:
            return JsonResponse({
                'success': False,
                'error': f'Method {request.method} not allowed'
            }, status=405)
        
    except Exception as e:
        print(f"API error: {str(e)}")
        traceback.print_exc()
        return JsonResponse({
            'success': False,
            'error': f'Server error: {str(e)}'
        }, status=500)

def doctor_admin(request):
    """Render doctor admin page"""
    return render(request, 'admin-side/doctor-admin.html')

def doctor_view(request):
    return render(request, 'user-side/doctor/Page1/doctor-view.html')

@cors_headers
def get_doctor_stats(request):
    """Simple endpoint to get doctor statistics"""
    try:
        total = Doctor.objects.count()
        active = Doctor.objects.filter(is_active=True).count()
        featured = Doctor.objects.filter(is_featured=True).count()
        
        # New this month
        from django.utils import timezone
        now = timezone.now()
        new_this_month = Doctor.objects.filter(
            created_at__year=now.year,
            created_at__month=now.month
        ).count()
        
        return JsonResponse({
            'success': True,
            'total_doctors': total,
            'active_doctors': active,
            'featured_doctors': featured,
            'new_this_month': new_this_month
        })
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

@cors_headers
def get_hospital_stats(request):
    """Simple endpoint to get hospital statistics"""
    try:
        total = Hospital.objects.count()
        published = Hospital.objects.filter(status='published').count()
        draft = Hospital.objects.filter(status='draft').count()
        
        # New this month
        from django.utils import timezone
        now = timezone.now()
        new_this_month = Hospital.objects.filter(
            created_at__year=now.year,
            created_at__month=now.month
        ).count()
        
        return JsonResponse({
            'success': True,
            'total_hospitals': total,
            'published_hospitals': published,
            'draft_hospitals': draft,
            'new_this_month': new_this_month
        })
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

def help_n_support(request):
    return render(request, 'admin-side/help-n-support.html')

def hospital_admin(request):
    return render(request, 'admin-side/hospital-admin.html')

def doctor_admin(request):
    return render(request, 'admin-side/doctor-admin.html')