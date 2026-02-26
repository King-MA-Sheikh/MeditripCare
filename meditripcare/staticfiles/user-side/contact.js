// Contact Page JavaScript
document.addEventListener('DOMContentLoaded', function() {    
    console.log("Contact page loaded");
    
    // Initialize contact form
    initializeContactForm();
});

// ============ CONTACT FORM HANDLING ============

function initializeContactForm() {
    const contactForm = document.querySelector('.treatment form');
    if (!contactForm) {
        console.log("Contact form not found");
        return;
    }
    
    console.log("Initializing contact form...");
    
    // Add event listener
    contactForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log("Contact form submitted");
        
        // Get all form inputs
        const inputs = this.querySelectorAll('input, select, textarea');
        
        // Collect form data
        const formData = {
            name: '',
            phone: '',
            email: 'not-provided@example.com',
            subject: 'Medical Appointment Request',
            message: 'Appointment booking request',
            age: 30,
            gender: 'Other',
            country: 'India',
            department: 'General Medicine',
            hospital: 'IndiaMedTrip Hospital',
            is_appointment: true,
            contact_type: 'appointment'
        };
        
        // Extract values from form
        inputs.forEach(input => {
            if (input.placeholder === 'Patient Name' || input.name === 'name') {
                formData.name = input.value.trim();
            } else if (input.placeholder === 'Phone Number' || input.name === 'phone') {
                formData.phone = input.value.trim();
            } else if (input.placeholder === 'Patient Age' || input.name === 'age') {
                formData.age = parseInt(input.value.trim()) || 30;
            } else if (input.name === 'gender' || input.value === 'Male' || input.value === 'Female') {
                formData.gender = input.value || 'Other';
            } else if (input.name === 'country') {
                formData.country = input.value || 'India';
            } else if (input.name === 'department') {
                formData.department = input.value || 'General Medicine';
            } else if (input.placeholder === 'Search Hospital') {
                formData.hospital = input.value.trim() || 'IndiaMedTrip Hospital';
            }
        });
        
        console.log("Collected form data:", formData);
        
        // Validate required fields
        if (!formData.name || !formData.phone) {
            showNotification('Please fill in patient name and phone number', 'error');
            return;
        }
        
        // Validate phone number
        const phoneRegex = /^[0-9]{10}$/;
        const cleanedPhone = formData.phone.replace(/\D/g, '');
        if (cleanedPhone.length !== 10) {
            showNotification('Please enter a valid 10-digit phone number', 'error');
            return;
        }
        
        // Update phone with cleaned version
        formData.phone = cleanedPhone;
        
        // Show loading
        const submitBtn = this.querySelector('button');
        const originalText = submitBtn.textContent;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        submitBtn.disabled = true;
        
        try {
            console.log("Sending data to server...");
            
            const response = await fetch('/api/contacts/create/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken(),
                },
                body: JSON.stringify(formData)
            });
            
            console.log("Response status:", response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error("Server error response:", errorText);
                throw new Error(`Server error: ${response.status}`);
            }
            
            const data = await response.json();
            console.log("Server response:", data);
            
            if (data.success) {
                showSuccessMessage(data);
                this.reset(); // Reset form
            } else {
                showNotification(data.message || 'Error submitting form', 'error');
            }
            
        } catch (error) {
            console.error('Error submitting contact form:', error);
            showNotification('Error submitting form. Please try again or call us directly.', 'error');
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
}

function showSuccessMessage(data) {
    // Create success notification
    const notification = document.createElement('div');
    notification.className = 'success-notification';
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 20px;
        border-radius: 10px;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 400px;
    `;
    
    let details = '';
    if (data.contact_id) {
        details += `<p><strong>Contact ID:</strong> ${data.contact_id}</p>`;
    }
    if (data.patient_id) {
        details += `<p><strong>Patient ID:</strong> ${data.patient_id}</p>`;
    }
    if (data.appointment_id) {
        details += `<p><strong>Appointment ID:</strong> ${data.appointment_id}</p>`;
    }
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
            <i class="fas fa-check-circle" style="font-size: 24px;"></i>
            <h3 style="margin: 0;">Successfully Submitted!</h3>
        </div>
        <p>${data.message}</p>
        ${details}
        <p style="margin-top: 10px; font-size: 14px; opacity: 0.9;">
            Our team will contact you within 24 hours.
        </p>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 10 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 10000);
}

// ============ UTILITY FUNCTIONS ============

function getCSRFToken() {
    // Try to get CSRF token from meta tag
    const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');
    if (csrfTokenMeta) {
        return csrfTokenMeta.getAttribute('content');
    }
    
    // Try to get from cookie
    const cookieValue = document.cookie
        .split('; ')
        .find(row => row.startsWith('csrftoken='))
        ?.split('=')[1];
    
    return cookieValue || '';
}

function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    const notification = document.createElement('div');
    notification.className = 'notification';
    
    const colors = {
        'success': '#10b981',
        'error': '#ef4444',
        'info': '#3b82f6',
        'warning': '#f59e0b'
    };
    
    const icons = {
        'success': 'fas fa-check-circle',
        'error': 'fas fa-exclamation-circle',
        'info': 'fas fa-info-circle',
        'warning': 'fas fa-exclamation-triangle'
    };
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type] || colors.info};
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        display: flex;
        align-items: center;
        gap: 10px;
    `;
    
    notification.innerHTML = `
        <i class="${icons[type] || icons.info}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS animations and fixes
document.head.insertAdjacentHTML('beforeend', `
    <style>
        @keyframes slideIn {
            from { 
                opacity: 0;
                transform: translateX(100%);
            }
            to { 
                opacity: 1;
                transform: translateX(0);
            }
        }
        
        @keyframes slideOut {
            from { 
                opacity: 1;
                transform: translateX(0);
            }
            to { 
                opacity: 0;
                transform: translateX(100%);
            }
        }
        
        .success-notification {
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
        }
        
        /* Ensure search box is visible */
        .search-box {
            position: relative !important;
            display: flex !important;
            align-items: center !important;
            visibility: visible !important;
            opacity: 1 !important;
        }
        
        .search-box input {
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
        }
        
        /* Ensure dropdowns work properly */
        .language-dropdown.active {
            display: block !important;
            opacity: 1 !important;
            visibility: visible !important;
            z-index: 1002 !important;
        }
        
        .dropdown-menu {
            z-index: 1001 !important;
        }
        
        /* Fix for mobile menu */
        @media (max-width: 992px) {
            .nav-list.active {
                display: flex !important;
            }
        }
    </style>
`);