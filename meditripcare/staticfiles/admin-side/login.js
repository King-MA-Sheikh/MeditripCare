document.addEventListener('DOMContentLoaded', function() {
    // Initialize everything
    initializeApplication();
});

// ================ GLOBAL VARIABLES ================
let isFlipped = false;
let currentStep = 1;
let flipContainer, flipToRegister, flipToLogin, createAccountBtn;
let loginForm, registerForm;
let notification, notificationText;
let loadingOverlay, loadingMessage;
let otpTimer;
let otpTimeLeft = 300;

// ================ INITIALIZATION ================
function initializeApplication() {
    // Cache DOM elements
    cacheDOMElements();
    
    // Initialize all features
    initializeFeatures();
    
    // Check for saved login
    checkSavedLogin();
    
    // Setup animations
    setupInitialAnimations();
    
    console.log('✅ Meditrip Care Login System Initialized');
}

function cacheDOMElements() {
    // Form flip elements
    flipContainer = document.querySelector('.form-flip-inner');
    flipToRegister = document.querySelector('.flip-to-register');
    flipToLogin = document.querySelector('.flip-to-login');
    createAccountBtn = document.querySelector('.create-account-btn');
    
    // Forms
    loginForm = document.getElementById('loginForm');
    registerForm = document.getElementById('registerForm');
    
    // UI elements
    notification = document.getElementById('notification');
    notificationText = document.getElementById('notification-text');
    loadingOverlay = document.getElementById('loadingOverlay');
    loadingMessage = document.getElementById('loadingMessage');
}

function initializeFeatures() {
    // Form flip functionality
    initializeFormFlip();
    
    // Form validation
    initializeFormValidation();
    
    // Event listeners for other elements
    initializeEventListeners();
    
    // Password reset functionality
    initializePasswordReset();
}

// ================ EVENT LISTENERS ================
function initializeEventListeners() {
    // Language selector
    const languageSelect = document.getElementById('language-select');
    if (languageSelect) {
        languageSelect.addEventListener('change', handleLanguageChange);
    }
    
    // Social login buttons
    const socialButtons = document.querySelectorAll('.social-btn');
    socialButtons.forEach(button => {
        button.addEventListener('click', handleSocialLogin);
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

function handleLanguageChange(e) {
    const language = e.target.value;
    const messages = {
        en: '🌐 Language changed to English',
        hi: '🌐 भाषा हिंदी में बदल गई',
        es: '🌐 Idioma cambiado a español',
        ar: '🌐 تم تغيير اللغة إلى العربية'
    };
    
    showNotification(messages[language] || 'Language changed', 'info');
    localStorage.setItem('meditrip_language', language);
}

async function handleSocialLogin(e) {
    const platform = e.currentTarget.classList.contains('google') ? 'Google' : 'Microsoft';
    
    showLoading(`Connecting with ${platform}...`);
    
    try {
        await simulateAPICall(1500);
        showNotification(`${platform} login is not configured yet. Please use email registration.`, 'warning');
    } catch (error) {
        showNotification('Social login failed. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

function handleKeyboardShortcuts(e) {
    // Ctrl+Enter to submit active form
    if (e.ctrlKey && e.key === 'Enter') {
        const activeForm = isFlipped ? registerForm : loginForm;
        if (activeForm) {
            activeForm.dispatchEvent(new Event('submit'));
        }
    }
    
    // Escape to go back or close
    if (e.key === 'Escape') {
        if (isFlipped) {
            flipToLoginForm();
        } else {
            const modal = document.getElementById('forgotPasswordModal');
            if (modal && modal.classList.contains('show')) {
                closeModal();
            }
        }
    }
    
    // Ctrl+R to flip to register
    if (e.ctrlKey && e.key === 'r') {
        e.preventDefault();
        flipToRegistration();
    }
    
    // Ctrl+L to flip to login
    if (e.ctrlKey && e.key === 'l') {
        e.preventDefault();
        flipToLoginForm();
    }
}

// ================ FORM FLIP FUNCTIONALITY ================
function initializeFormFlip() {
    // Create Account Button
    if (createAccountBtn) {
        createAccountBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            flipToRegistration();
        });
    }
    
    // Flip links
    if (flipToRegister) {
        flipToRegister.addEventListener('click', function(e) {
            e.preventDefault();
            flipToRegistration();
        });
    }
    
    if (flipToLogin) {
        flipToLogin.addEventListener('click', function(e) {
            e.preventDefault();
            flipToLoginForm();
        });
    }
    
    // Add back button to registration form
    addBackButtonToRegistration();
}

function flipToRegistration() {
    if (!isFlipped) {
        performFlip('register');
        
        // Show welcome message
        setTimeout(() => {
            showNotification('Welcome! Please fill in your details to create an account.', 'info', 6000);
        }, 800);
        
        // Focus on first field
        setTimeout(() => {
            const firstNameInput = document.getElementById('firstName');
            if (firstNameInput) firstNameInput.focus();
        }, 500);
    }
}

function flipToLoginForm() {
    if (isFlipped) {
        performFlip('login');
        
        // Focus on username field
        setTimeout(() => {
            const usernameInput = document.getElementById('loginUsername');
            if (usernameInput) usernameInput.focus();
        }, 500);
    }
}

function performFlip(targetSide) {
    if (!flipContainer) return;
    
    // Toggle flipped state
    if (targetSide === 'register' && !isFlipped) {
        flipContainer.classList.add('flipped');
        isFlipped = true;
        console.log('📱 Flipped to Registration Form');
        
        // Remove required attributes from login form to prevent validation issues
        removeRequiredAttributes(loginForm);
        addRequiredAttributes(registerForm);
        
    } else if (targetSide === 'login' && isFlipped) {
        flipContainer.classList.remove('flipped');
        isFlipped = false;
        console.log('🔙 Flipped back to Login Form');
        
        // Remove required attributes from registration form to prevent validation issues
        removeRequiredAttributes(registerForm);
        addRequiredAttributes(loginForm);
    }
}

function removeRequiredAttributes(form) {
    if (!form) return;
    const inputs = form.querySelectorAll('input[required], select[required]');
    inputs.forEach(input => {
        input.dataset.wasRequired = 'true';
        input.removeAttribute('required');
    });
}

function addRequiredAttributes(form) {
    if (!form) return;
    const inputs = form.querySelectorAll('input, select');
    inputs.forEach(input => {
        if (input.dataset.wasRequired === 'true') {
            input.setAttribute('required', 'required');
            delete input.dataset.wasRequired;
        }
    });
}

function addBackButtonToRegistration() {
    const registrationForm = document.querySelector('.form-side.back .auth-form');
    if (!registrationForm) return;
    
    // Check if back button already exists
    if (!document.querySelector('.back-to-login-btn')) {
        const backButton = document.createElement('button');
        backButton.type = 'button';
        backButton.className = 'back-to-login-btn';
        backButton.innerHTML = `
            <i class="fas fa-arrow-left"></i>
            <span>Back to Login</span>
        `;
        
        // Add click event
        backButton.addEventListener('click', function(e) {
            e.preventDefault();
            flipToLoginForm();
        });
        
        // Insert at the beginning of form
        registrationForm.insertBefore(backButton, registrationForm.firstChild);
    }
}

// ================ FORM VALIDATION ================
function initializeFormValidation() {
    // Password toggle
    initializePasswordToggle();
    
    // Input validation
    initializeInputValidation();
    
    // Form submission
    initializeFormSubmission();
}

function initializePasswordToggle() {
    const toggleButtons = document.querySelectorAll('.toggle-password');
    toggleButtons.forEach(button => {
        button.addEventListener('click', function() {
            const input = this.parentElement.querySelector('input[type="password"], input[type="text"]');
            if (input) {
                togglePasswordVisibility(input, this);
            }
        });
    });
}

function togglePasswordVisibility(input, button) {
    const type = input.type === 'password' ? 'text' : 'password';
    input.type = type;
    
    const icon = button.querySelector('i');
    if (icon) {
        icon.classList.toggle('fa-eye');
        icon.classList.toggle('fa-eye-slash');
        
        // Add animation
        icon.style.transform = 'scale(1.2)';
        setTimeout(() => {
            icon.style.transform = 'scale(1)';
        }, 200);
    }
}

function initializeInputValidation() {
    // Email validation
    const emailInputs = document.querySelectorAll('input[type="email"]');
    emailInputs.forEach(input => {
        input.addEventListener('blur', validateEmail);
    });
    
    // Password validation
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    passwordInputs.forEach(input => {
        input.addEventListener('input', validatePassword);
    });
    
    // Phone validation
    const phoneInputs = document.querySelectorAll('input[type="tel"]');
    phoneInputs.forEach(input => {
        input.addEventListener('blur', validatePhone);
    });
}

function validateEmail(e) {
    const input = e.target;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(input.value.trim());
    
    updateInputValidationState(input, isValid, 'Please enter a valid email address');
    
    // If this is the registration email, check if it's already registered
    if (input.id === 'registerEmail' && isValid) {
        checkEmailAvailability(input.value.trim());
    }
}

function validatePassword(e) {
    const input = e.target;
    const value = input.value;
    let isValid = true;
    let message = '';
    
    if (value.length > 0) {
        if (value.length < 8) {
            isValid = false;
            message = 'Password must be at least 8 characters';
        } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value)) {
            isValid = false;
            message = 'Include uppercase, lowercase & numbers';
        }
    }
    
    updateInputValidationState(input, isValid, message);
    
    // If this is confirm password, check match
    if (input.id === 'confirmPassword' && value.length > 0) {
        const password = document.getElementById('registerPassword').value;
        if (password !== value) {
            updateInputValidationState(input, false, 'Passwords do not match');
        }
    }
}

function validatePhone(e) {
    const input = e.target;
    const value = input.value.trim();
    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    
    let isValid = true;
    let message = '';
    
    if (value.length > 0) {
        const digits = value.replace(/\D/g, '');
        if (!phoneRegex.test(value) || digits.length < 10) {
            isValid = false;
            message = 'Please enter a valid phone number';
        }
    }
    
    updateInputValidationState(input, isValid, message);
}

function updateInputValidationState(input, isValid, message) {
    const parent = input.parentElement;
    
    // Remove existing states
    parent.classList.remove('valid', 'invalid');
    
    if (input.value.trim().length === 0) {
        // Remove any existing error messages
        const existingError = parent.querySelector('.error-message');
        if (existingError) existingError.remove();
        return;
    }
    
    if (isValid) {
        parent.classList.add('valid');
        
        // Remove error message if exists
        const existingError = parent.querySelector('.error-message');
        if (existingError) existingError.remove();
    } else {
        parent.classList.add('invalid');
        
        // Add or update error message
        let errorElement = parent.querySelector('.error-message');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.className = 'error-message';
            parent.appendChild(errorElement);
        }
        errorElement.textContent = message;
    }
}

// ================ FORM SUBMISSION ================
function initializeFormSubmission() {
    // Login form
    if (loginForm) {
        loginForm.addEventListener('submit', handleLoginSubmit);
    }
    
    // Registration form
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegistrationSubmit);
    }
}

async function handleLoginSubmit(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const remember = document.getElementById('remember')?.checked || false;
    
    console.log('DEBUG: Login attempt:', { username, password, remember });
    
    // Validation
    if (!username || !password) {
        showNotification('Please enter both username and password', 'error');
        return;
    }
    
    // Show loading
    showLoading('Authenticating...');
    
    try {
        // Prepare data
        const formData = {
            username: username,
            password: password,
            remember_me: remember
        };
        
        console.log('DEBUG: Sending data:', formData);
        
        // Get CSRF token
        const csrfToken = getCSRFToken();
        console.log('DEBUG: CSRF Token:', csrfToken);
        
        // IMPORTANT: POST to current page (root URL)
        const loginUrl = '';  // Empty string = current page
        
        console.log('DEBUG: Posting to URL:', loginUrl || 'current page');
        
        // Send request
        const response = await fetch(loginUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrfToken,
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify(formData)
        });
        
        console.log('DEBUG: Response status:', response.status);
        console.log('DEBUG: Response headers:', Object.fromEntries(response.headers.entries()));
        
        // Get response text
        const responseText = await response.text();
        
        // Try to parse as JSON
        try {
            const data = JSON.parse(responseText);
            console.log('DEBUG: Response data:', data);
            
            if (response.ok && data.status === 'success') {
                showNotification('Login successful! Redirecting...', 'success');
                
                // Store user session info
                if (data.user) {
                    localStorage.setItem('meditrip_user', JSON.stringify(data.user));
                }
                
                // Redirect after delay
                setTimeout(() => {
                    hideLoading();
                    window.location.href = data.redirect || '/admin-side/';
                }, 1500);
                
            } else {
                hideLoading();
                const errorMsg = data.message || 'Invalid username or password.';
                showNotification(errorMsg, 'error');
                
                // Shake animation
                const loginBtn = document.querySelector('.login-btn');
                if (loginBtn) {
                    loginBtn.classList.add('shake');
                    setTimeout(() => loginBtn.classList.remove('shake'), 500);
                }
            }
        } catch (jsonError) {
            // Response is not JSON
            console.error('DEBUG: Failed to parse JSON:', jsonError);
            console.error('DEBUG: Raw response (first 500 chars):', responseText.substring(0, 500));
            
            hideLoading();
            
            // Check for common errors
            if (response.status === 404) {
                showNotification('Login endpoint not found. Please check URL configuration.', 'error');
            } else if (responseText.includes('CSRF')) {
                showNotification('Security token error. Please refresh the page.', 'error');
            } else if (response.status === 500) {
                showNotification('Server error occurred. Please try again later.', 'error');
            } else {
                showNotification('Unexpected response from server.', 'error');
            }
        }
        
    } catch (error) {
        console.error('DEBUG: Fetch error:', error);
        hideLoading();
        showNotification('Network error. Please check your connection.', 'error');
    }
}

async function handleRegistrationSubmit(e) {
    e.preventDefault();
    
    // Check terms acceptance FIRST
    const acceptTerms = document.getElementById('acceptTerms');
    if (!acceptTerms || !acceptTerms.checked) {
        showNotification('Please accept the terms and conditions.', 'error');
        if (acceptTerms) acceptTerms.focus();
        return;
    }
    
    // Collect all form data
    const formData = {
        username: document.getElementById('username').value.trim(),
        email: document.getElementById('registerEmail').value.trim(),
        password: document.getElementById('registerPassword').value,
        confirm_password: document.getElementById('confirmPassword').value,
        first_name: document.getElementById('firstName').value.trim(),
        last_name: document.getElementById('lastName').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        mobile: document.getElementById('mobile').value.trim(),
        date_of_birth: document.getElementById('dateOfBirth').value,
        gender: document.getElementById('gender').value,
        address: document.getElementById('address').value.trim(),
        city: document.getElementById('city').value.trim(),
        state: document.getElementById('state').value.trim(),
        zip_code: document.getElementById('zipCode').value.trim(),
        country: document.getElementById('country').value,
        designation: document.getElementById('designation').value,
        department: document.getElementById('department').value.trim(),
        accept_terms: true
    };
    
    console.log('DEBUG: Registration data:', formData);
    
    // Validate required fields
    const requiredFields = ['username', 'email', 'password', 'confirm_password', 'first_name', 'last_name', 'mobile'];
    let missingFields = [];
    
    requiredFields.forEach(field => {
        if (!formData[field]) {
            const fieldName = field.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
            missingFields.push(fieldName);
        }
    });
    
    if (missingFields.length > 0) {
        showNotification(`Please fill in: ${missingFields.join(', ')}`, 'error');
        return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
        showNotification('Please enter a valid email address.', 'error');
        document.getElementById('registerEmail').focus();
        return;
    }
    
    // Validate password match
    if (formData.password !== formData.confirm_password) {
        showNotification('Passwords do not match.', 'error');
        document.getElementById('confirmPassword').focus();
        return;
    }
    
    // Validate password strength
    if (formData.password.length < 8) {
        showNotification('Password must be at least 8 characters long.', 'error');
        document.getElementById('registerPassword').focus();
        return;
    }
    
    // Show loading
    showLoading('Creating your account...');
    
    try {
        // Send request to register endpoint
        const response = await fetch('/register/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify(formData)
        });
        
        console.log('DEBUG: Registration response status:', response.status);
        
        // Get response text
        const responseText = await response.text();
        
        // Try to parse as JSON
        try {
            const result = JSON.parse(responseText);
            console.log('DEBUG: Registration response:', result);
            
            if (result.status === 'success') {
                showNotification('🎉 Account created successfully!', 'success');
                
                // Auto-fill login form and flip back
                setTimeout(() => {
                    const loginUsername = document.getElementById('loginUsername');
                    if (loginUsername) {
                        loginUsername.value = formData.username;
                    }
                    
                    // Flip back to login
                    flipToLoginForm();
                    
                    // Show welcome message
                    setTimeout(() => {
                        showNotification(`Welcome ${formData.first_name}! Please login with your new account.`, 'info', 6000);
                    }, 800);
                    
                }, 1500);
                
            } else {
                // Show specific error message
                showNotification(result.message || 'Registration failed. Please check your details.', 'error');
                
                // Highlight problematic fields
                if (result.message && result.message.includes('Username')) {
                    document.getElementById('username').focus();
                } else if (result.message && result.message.includes('Email')) {
                    document.getElementById('registerEmail').focus();
                } else if (result.message && result.message.includes('Password')) {
                    document.getElementById('registerPassword').focus();
                }
            }
            
        } catch (jsonError) {
            console.error('DEBUG: Failed to parse registration response:', jsonError);
            console.error('DEBUG: Raw response:', responseText.substring(0, 500));
            
            showNotification('Invalid response from server.', 'error');
        }
        
    } catch (error) {
        console.error('DEBUG: Registration fetch error:', error);
        showNotification('Registration failed. Please check your internet connection.', 'error');
    } finally {
        hideLoading();
    }
}

// ================ PASSWORD RESET FUNCTIONALITY ================
function initializePasswordReset() {
    const forgotPasswordLink = document.getElementById('forgotPasswordLink');
    const modal = document.getElementById('forgotPasswordModal');
    
    if (!forgotPasswordLink || !modal) return;
    
    // Open modal
    forgotPasswordLink.addEventListener('click', function(e) {
        e.preventDefault();
        openPasswordResetModal();
    });
    
    // Close modal buttons
    const closeButtons = modal.querySelectorAll('.close-modal, .cancel-btn');
    closeButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            closeModal();
        });
    });
    
    // Click outside to close
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeModal();
        }
    });
    
    // Escape key to close
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.classList.contains('show')) {
            closeModal();
        }
    });
    
    // Step navigation
    const backButtons = modal.querySelectorAll('.back-btn');
    backButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            if (currentStep > 1) {
                goToStep(currentStep - 1);
            }
        });
    });
    
    // Send OTP
    const sendOtpBtn = modal.querySelector('.send-otp-btn');
    if (sendOtpBtn) {
        sendOtpBtn.addEventListener('click', sendOTP);
    }
    
    // Verify OTP
    const verifyOtpBtn = modal.querySelector('.verify-otp-btn');
    if (verifyOtpBtn) {
        verifyOtpBtn.addEventListener('click', verifyOTP);
    }
    
    // Reset Password
    const resetPasswordBtn = modal.querySelector('.reset-password-btn');
    if (resetPasswordBtn) {
        resetPasswordBtn.addEventListener('click', resetPassword);
    }
    
    // Resend OTP
    const resendOtpLink = document.getElementById('resendOtpLink');
    if (resendOtpLink) {
        resendOtpLink.addEventListener('click', function(e) {
            e.preventDefault();
            resendOTP();
        });
    }
    
    // OTP input handling
    initializeOtpInputs();
    
    // Password strength
    const newPasswordInput = modal.querySelector('#newPassword');
    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', checkPasswordStrength);
    }
}

function openPasswordResetModal() {
    const modal = document.getElementById('forgotPasswordModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    goToStep(1);
}

function closeModal() {
    const modal = document.getElementById('forgotPasswordModal');
    modal.classList.remove('show');
    document.body.style.overflow = '';
    resetForm();
}

function goToStep(step) {
    currentStep = step;
    
    // Hide all steps
    document.querySelectorAll('.step').forEach(s => {
        s.style.display = 'none';
    });
    
    // Show current step
    document.getElementById(`step${step}`).style.display = 'block';
    
    // Clear timer if going back from step 2
    if (step !== 2 && otpTimer) {
        clearInterval(otpTimer);
        otpTimer = null;
    }
    
    // Start timer if on step 2
    if (step === 2) {
        startOtpTimer();
    }
}

function initializeOtpInputs() {
    const otpInputs = document.querySelectorAll('.otp-input');
    
    otpInputs.forEach((input, index) => {
        input.addEventListener('input', function(e) {
            // Auto-focus next input
            if (this.value.length === 1 && index < otpInputs.length - 1) {
                otpInputs[index + 1].focus();
            }
        });
        
        input.addEventListener('keydown', function(e) {
            // Handle backspace
            if (e.key === 'Backspace' && this.value.length === 0 && index > 0) {
                otpInputs[index - 1].focus();
            }
        });
    });
}

function startOtpTimer() {
    if (otpTimer) {
        clearInterval(otpTimer);
    }
    
    otpTimeLeft = 300; // 5 minutes
    updateTimerDisplay();
    
    otpTimer = setInterval(() => {
        otpTimeLeft--;
        updateTimerDisplay();
        
        if (otpTimeLeft <= 0) {
            clearInterval(otpTimer);
            otpTimer = null;
            
            // Show expired message
            showNotification('OTP has expired. Please request a new one.', 'warning');
        }
    }, 1000);
}

function updateTimerDisplay() {
    const minutes = Math.floor(otpTimeLeft / 60);
    const seconds = otpTimeLeft % 60;
    const timerElement = document.getElementById('otpTimer');
    
    if (timerElement) {
        timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Change color when less than 1 minute
        if (otpTimeLeft < 60) {
            timerElement.style.color = '#e74c3c';
        } else if (otpTimeLeft < 120) {
            timerElement.style.color = '#f39c12';
        } else {
            timerElement.style.color = '#2ecc71';
        }
    }
}

async function sendOTP() {
    const username = document.getElementById('forgotUsername').value.trim();
    
    if (!username) {
        showNotification('Please enter your username or email', 'error');
        return;
    }
    
    showLoading('Sending OTP...');
    
    try {
        const response = await fetch('/forgot-password/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify({ username_or_email: username })
        });
        
        console.log('DEBUG: Send OTP response status:', response.status);
        
        // Get response text
        const responseText = await response.text();
        
        // Try to parse as JSON
        try {
            const data = JSON.parse(responseText);
            console.log('DEBUG: Send OTP response:', data);
            
            if (data.status === 'success') {
                // Update email display
                document.getElementById('emailDisplay').textContent = data.email || 'your email';
                
                // Clear OTP inputs
                document.querySelectorAll('.otp-input').forEach(input => {
                    input.value = '';
                });
                
                // Focus first OTP input
                document.getElementById('otp1').focus();
                
                goToStep(2);
                showNotification(data.message, 'success');
                
                // For debugging - show OTP in console
                if (data.debug_otp) {
                    console.log('🔐 DEBUG OTP:', data.debug_otp);
                    console.log('👤 DEBUG User:', data.debug_user || 'Unknown user');
                    
                    // Also show notification with OTP (for debugging only)
                    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                        setTimeout(() => {
                            showNotification(`DEBUG: OTP is ${data.debug_otp}`, 'info', 10000);
                        }, 1000);
                    }
                }
                
            } else {
                showNotification(data.message, 'error');
            }
        } catch (jsonError) {
            console.error('DEBUG: Failed to parse OTP response:', jsonError);
            console.error('DEBUG: Raw response:', responseText.substring(0, 500));
            showNotification('Invalid response from server.', 'error');
        }
    } catch (error) {
        console.error('DEBUG: Send OTP fetch error:', error);
        showNotification('Failed to send OTP. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

async function verifyOTP() {
    const otpInputs = document.querySelectorAll('.otp-input');
    const otpCode = Array.from(otpInputs).map(input => input.value).join('');
    
    if (otpCode.length !== 6) {
        showNotification('Please enter the complete 6-digit OTP', 'error');
        return;
    }
    
    showLoading('Verifying OTP...');
    
    try {
        const response = await fetch('/verify-otp/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify({ otp_code: otpCode })
        });
        
        console.log('DEBUG: Verify OTP response status:', response.status);
        
        // Get response text
        const responseText = await response.text();
        
        // Try to parse as JSON
        try {
            const data = JSON.parse(responseText);
            console.log('DEBUG: Verify OTP response:', data);
            
            if (data.status === 'success') {
                // Stop timer
                if (otpTimer) {
                    clearInterval(otpTimer);
                    otpTimer = null;
                }
                
                goToStep(3);
                showNotification(data.message, 'success');
                
                // Focus new password field
                document.getElementById('newPassword').focus();
            } else {
                showNotification(data.message, 'error');
                // Clear OTP inputs on error
                otpInputs.forEach(input => input.value = '');
                document.getElementById('otp1').focus();
            }
        } catch (jsonError) {
            console.error('DEBUG: Failed to parse verify OTP response:', jsonError);
            console.error('DEBUG: Raw response:', responseText.substring(0, 500));
            showNotification('Invalid response from server.', 'error');
        }
    } catch (error) {
        console.error('DEBUG: Verify OTP fetch error:', error);
        showNotification('OTP verification failed. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

async function resetPassword() {
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmNewPassword').value;
    
    if (!newPassword || !confirmPassword) {
        showNotification('Please fill in all password fields', 'error');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        showNotification('Passwords do not match', 'error');
        return;
    }
    
    if (newPassword.length < 8) {
        showNotification('Password must be at least 8 characters', 'error');
        return;
    }
    
    showLoading('Resetting password...');
    
    try {
        const response = await fetch('/reset-password/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify({ 
                new_password: newPassword, 
                confirm_password: confirmPassword 
            })
        });
        
        console.log('DEBUG: Reset password response status:', response.status);
        
        // Get response text
        const responseText = await response.text();
        
        // Try to parse as JSON
        try {
            const data = JSON.parse(responseText);
            console.log('DEBUG: Reset password response:', data);
            
            if (data.status === 'success') {
                showNotification(data.message, 'success');
                
                // Auto-close modal after 3 seconds
                setTimeout(() => {
                    closeModal();
                    // Auto-fill login form
                    const loginUsername = document.getElementById('loginUsername');
                    const forgotUsername = document.getElementById('forgotUsername');
                    if (loginUsername && forgotUsername.value) {
                        loginUsername.value = forgotUsername.value;
                    }
                }, 3000);
            } else {
                showNotification(data.message, 'error');
            }
        } catch (jsonError) {
            console.error('DEBUG: Failed to parse reset password response:', jsonError);
            console.error('DEBUG: Raw response:', responseText.substring(0, 500));
            showNotification('Invalid response from server.', 'error');
        }
    } catch (error) {
        console.error('DEBUG: Reset password fetch error:', error);
        showNotification('Password reset failed. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

async function resendOTP() {
    showLoading('Resending OTP...');
    
    try {
        const response = await fetch('/resend-otp/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            }
        });
        
        console.log('DEBUG: Resend OTP response status:', response.status);
        
        // Get response text
        const responseText = await response.text();
        
        // Try to parse as JSON
        try {
            const data = JSON.parse(responseText);
            console.log('DEBUG: Resend OTP response:', data);
            
            if (data.status === 'success') {
                // Reset timer
                otpTimeLeft = 300;
                updateTimerDisplay();
                startOtpTimer();
                
                showNotification(data.message, 'success');
                
                // For debugging
                if (data.debug_otp) {
                    console.log('DEBUG NEW OTP:', data.debug_otp);
                }
            } else {
                showNotification(data.message, 'error');
            }
        } catch (jsonError) {
            console.error('DEBUG: Failed to parse resend OTP response:', jsonError);
            console.error('DEBUG: Raw response:', responseText.substring(0, 500));
            showNotification('Invalid response from server.', 'error');
        }
    } catch (error) {
        console.error('DEBUG: Resend OTP fetch error:', error);
        showNotification('Failed to resend OTP. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

function checkPasswordStrength() {
    const password = this.value;
    const strengthFill = document.getElementById('strengthFill');
    const strengthText = document.getElementById('strengthText');
    
    if (!strengthFill || !strengthText) return;
    
    let strength = 0;
    
    // Length check
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    
    // Complexity checks
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    // Update UI
    if (password.length === 0) {
        strengthFill.style.width = '0%';
        strengthFill.className = '';
        strengthText.textContent = 'Password strength';
        strengthText.style.color = '';
    } else if (strength <= 2) {
        strengthFill.style.width = '33%';
        strengthFill.className = 'weak';
        strengthText.textContent = 'Weak';
        strengthText.style.color = '#e74c3c';
    } else if (strength <= 4) {
        strengthFill.style.width = '66%';
        strengthFill.className = 'medium';
        strengthText.textContent = 'Medium';
        strengthText.style.color = '#f39c12';
    } else {
        strengthFill.style.width = '100%';
        strengthFill.className = 'strong';
        strengthText.textContent = 'Strong';
        strengthText.style.color = '#2ecc71';
    }
}

function resetForm() {
    currentStep = 1;
    
    // Reset inputs
    const modal = document.getElementById('forgotPasswordModal');
    if (modal) {
        modal.querySelector('#forgotUsername').value = '';
        modal.querySelectorAll('.otp-input').forEach(input => {
            input.value = '';
        });
        modal.querySelector('#newPassword').value = '';
        modal.querySelector('#confirmNewPassword').value = '';
    }
    
    // Reset timer
    if (otpTimer) {
        clearInterval(otpTimer);
        otpTimer = null;
    }
}

// ================ HELPER FUNCTIONS ================
function checkSavedLogin() {
    const savedUsername = localStorage.getItem('meditrip_username');
    const remember = localStorage.getItem('meditrip_remember');
    
    if (savedUsername && remember === 'true') {
        const usernameInput = document.getElementById('loginUsername');
        const rememberCheckbox = document.getElementById('remember');
        
        if (usernameInput) usernameInput.value = savedUsername;
        if (rememberCheckbox) rememberCheckbox.checked = true;
    }
}

function setupInitialAnimations() {
    // Animate form elements
    const formElements = document.querySelectorAll('.input-group, .auth-btn, .social-btn');
    formElements.forEach((element, index) => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            element.style.transition = 'all 0.5s ease';
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }, 100 + (index * 50));
    });
}

function showNotification(message, type = 'info', duration = 5000) {
    if (!notification || !notificationText) return;
    
    // Set notification type
    notification.className = 'notification ' + type;
    notificationText.textContent = message;
    
    // Set icon based on type
    const iconMap = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    
    // Add icon if not present
    let icon = notification.querySelector('.notification-icon');
    if (!icon) {
        icon = document.createElement('i');
        icon.className = 'notification-icon';
        notification.insertBefore(icon, notificationText);
    }
    icon.className = 'notification-icon ' + (iconMap[type] || iconMap.info);
    
    // Show notification
    notification.classList.add('show');
    
    // Auto-hide
    setTimeout(() => {
        notification.classList.remove('show');
    }, duration);
}

function showLoading(message = 'Loading...') {
    if (loadingOverlay && loadingMessage) {
        loadingMessage.textContent = message;
        loadingOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function hideLoading() {
    if (loadingOverlay) {
        loadingOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function getCSRFToken() {
    const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]');
    return csrfToken ? csrfToken.value : '';
}

function checkEmailAvailability(email) {
    // Simulate email availability check
    const takenEmails = ['admin@meditrip.com', 'existing@user.com'];
    
    if (takenEmails.includes(email.toLowerCase())) {
        showNotification('This email is already registered. Please use another email or try login.', 'warning', 6000);
        return false;
    }
    return true;
}

function simulateAPICall(duration) {
    return new Promise(resolve => {
        setTimeout(resolve, duration);
    });
}

// Add CSS helper styles
function addHelperStyles() {
    const style = document.createElement('style');
    style.textContent = `
        /* Error message */
        .error-message {
            color: #e74c3c;
            font-size: 12px;
            margin-top: 5px;
            font-weight: 500;
        }
        
        /* Invalid highlight */
        .invalid-highlight {
            animation: highlightPulse 2s ease;
        }
        
        @keyframes highlightPulse {
            0%, 100% { box-shadow: 0 0 0 0 transparent; }
            50% { box-shadow: 0 0 0 4px rgba(231, 76, 60, 0.3); }
        }
        
        /* Shake animation */
        .shake {
            animation: shake 0.5s ease-in-out;
        }
        
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
            20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        
        /* Modal styles */
        .modal {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            z-index: 10000;
            align-items: center;
            justify-content: center;
        }
        
        .modal.show {
            display: flex;
        }
        
        .modal-content {
            background: white;
            border-radius: 16px;
            width: 90%;
            max-width: 500px;
            max-height: 90vh;
            overflow-y: auto;
        }
        
        .step {
            padding: 20px;
        }
        
        .otp-input {
            width: 40px;
            height: 50px;
            text-align: center;
            font-size: 20px;
            border: 2px solid #e2e8f0;
            border-radius: 8px;
            margin: 0 5px;
        }
        
        .strength-bar {
            height: 6px;
            background: #e2e8f0;
            border-radius: 3px;
            overflow: hidden;
            margin: 10px 0;
        }
        
        .strength-fill {
            height: 100%;
            transition: all 0.3s ease;
        }
        
        .strength-fill.weak {
            background: #e74c3c;
        }
        
        .strength-fill.medium {
            background: #f39c12;
        }
        
        .strength-fill.strong {
            background: #2ecc71;
        }
        
        /* Back button */
        .back-to-login-btn {
            display: flex;
            align-items: center;
            gap: 10px;
            background: transparent;
            border: 2px solid #1a6baf;
            color: #1a6baf;
            padding: 12px 20px;
            border-radius: 12px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            margin-bottom: 25px;
            width: 100%;
            justify-content: center;
        }
        
        .back-to-login-btn:hover {
            background: #1a6baf;
            color: white;
            transform: translateY(-2px);
        }
    `;
    
    document.head.appendChild(style);
}

// Add helper styles when page loads
addHelperStyles();