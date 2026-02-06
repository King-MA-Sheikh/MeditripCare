// Contact Page JavaScript
document.addEventListener('DOMContentLoaded', function() {    
    console.log("Contact page loaded");
    
    // Initialize contact form
    initializeContactForm();
    
    // Fix language dropdown
    fixLanguageDropdown();
    
    // Fix About dropdown
    fixAboutDropdown();
    
    // Fix mobile menu
    fixMobileMenu();
    
    // Fix search bar
    fixSearchBar();
});

// ============ FIX LANGUAGE DROPDOWN ============

function fixLanguageDropdown() {
    console.log("Fixing language dropdown...");
    
    const languageToggleBtn = document.querySelector('#languageToggleBtn');
    const languageDropdown = document.querySelector('#languageDropdown');
    const currentLanguage = document.querySelector('#currentLanguage');
    const languageItems = document.querySelectorAll('.language-item');
    
    if (!languageToggleBtn || !languageDropdown) {
        console.log("Language dropdown elements not found");
        return;
    }
    
    // Toggle language dropdown
    languageToggleBtn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        console.log("Language toggle clicked");
        
        this.classList.toggle('active');
        languageDropdown.classList.toggle('active');
        
        // Focus on search input when dropdown opens
        const searchInput = document.querySelector('#languageSearchInput');
        if (languageDropdown.classList.contains('active') && searchInput) {
            setTimeout(() => {
                searchInput.focus();
            }, 100);
        }
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
        if (!languageDropdown.contains(e.target) && 
            !languageToggleBtn.contains(e.target) &&
            languageDropdown.classList.contains('active')) {
            languageDropdown.classList.remove('active');
            languageToggleBtn.classList.remove('active');
        }
    });
    
    // Handle language item selection
    languageItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const languageValue = this.getAttribute('data-value');
            const languageName = this.querySelector('.language-item-name').textContent;
            const languageFlag = this.querySelector('.language-flag').textContent;
            
            console.log(`Language selected: ${languageName} (${languageValue})`);
            
            // Update current language display
            if (currentLanguage) {
                currentLanguage.textContent = languageName.split(' (')[0];
            }
            
            // Update flag in display
            const currentFlag = document.querySelector('.current-language-display .language-flag');
            if (currentFlag) {
                currentFlag.textContent = languageFlag;
            }
            
            // Update selected state
            languageItems.forEach(langItem => {
                langItem.classList.remove('selected');
            });
            this.classList.add('selected');
            
            // Close dropdown
            languageDropdown.classList.remove('active');
            languageToggleBtn.classList.remove('active');
            
            // Clear search
            const searchInput = document.querySelector('#languageSearchInput');
            if (searchInput) {
                searchInput.value = '';
            }
            
            // Save to localStorage
            localStorage.setItem('preferredLanguage', languageValue);
            
            // Show notification
            showNotification(`Language changed to ${languageName}`, 'success');
        });
    });
    
    // Handle search in language dropdown
    const languageSearchInput = document.querySelector('#languageSearchInput');
    const clearSearchBtn = document.querySelector('#clearLanguageSearch');
    
    if (languageSearchInput) {
        languageSearchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase().trim();
            let hasResults = false;
            
            // Show/hide clear search button
            if (clearSearchBtn) {
                if (searchTerm.length > 0) {
                    clearSearchBtn.classList.add('active');
                } else {
                    clearSearchBtn.classList.remove('active');
                }
            }
            
            // Search through all language items
            languageItems.forEach(item => {
                const languageName = item.querySelector('.language-item-name').textContent.toLowerCase();
                
                if (languageName.includes(searchTerm)) {
                    item.style.display = 'flex';
                    hasResults = true;
                } else {
                    item.style.display = 'none';
                }
            });
            
            // Show/hide no results message
            const noResults = document.querySelector('#noResults');
            if (noResults) {
                if (hasResults || searchTerm.length === 0) {
                    noResults.classList.remove('active');
                } else {
                    noResults.classList.add('active');
                }
            }
        });
        
        // Prevent search input from closing dropdown
        languageSearchInput.addEventListener('click', function(e) {
            e.stopPropagation();
        });
    }
    
    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', function() {
            if (languageSearchInput) {
                languageSearchInput.value = '';
                languageSearchInput.focus();
                this.classList.remove('active');
                
                // Show all languages
                languageItems.forEach(item => {
                    item.style.display = 'flex';
                });
                
                // Hide no results message
                const noResults = document.querySelector('#noResults');
                if (noResults) {
                    noResults.classList.remove('active');
                }
            }
        });
    }
}

// ============ FIX ABOUT DROPDOWN ============

function fixAboutDropdown() {
    console.log("Fixing About dropdown...");
    
    const aboutDropdown = document.querySelector('#aboutDropdown');
    if (!aboutDropdown) {
        console.log("About dropdown not found");
        return;
    }
    
    const aboutLink = aboutDropdown.querySelector('.nav-link');
    const aboutMenu = aboutDropdown.querySelector('.dropdown-menu');
    
    if (!aboutLink || !aboutMenu) {
        console.log("About dropdown elements not found");
        return;
    }
    
    // Desktop hover functionality
    aboutDropdown.addEventListener('mouseenter', function() {
        if (window.innerWidth > 992) {
            aboutMenu.style.opacity = '1';
            aboutMenu.style.visibility = 'visible';
            aboutMenu.style.transform = 'translateY(0)';
        }
    });
    
    aboutDropdown.addEventListener('mouseleave', function() {
        if (window.innerWidth > 992) {
            aboutMenu.style.opacity = '0';
            aboutMenu.style.visibility = 'hidden';
            aboutMenu.style.transform = 'translateY(10px)';
        }
    });
    
    // Mobile click functionality
    aboutLink.addEventListener('click', function(e) {
        if (window.innerWidth <= 992) {
            e.preventDefault();
            const isActive = aboutMenu.style.display === 'block';
            
            // Close all other dropdowns first
            document.querySelectorAll('.dropdown-menu').forEach(menu => {
                if (menu !== aboutMenu) {
                    menu.style.display = 'none';
                }
            });
            
            // Toggle current dropdown
            aboutMenu.style.display = isActive ? 'none' : 'block';
        }
    });
    
    // Handle dropdown link clicks
    const dropdownLinks = aboutMenu.querySelectorAll('.dropdown-link');
    dropdownLinks.forEach(link => {
        link.addEventListener('click', function() {
            // Close mobile menu if open
            if (window.innerWidth <= 992) {
                const navList = document.querySelector('.nav-list');
                if (navList && navList.classList.contains('active')) {
                    navList.classList.remove('active');
                }
                
                // Close mobile menu button icon
                const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
                if (mobileMenuBtn) {
                    const icon = mobileMenuBtn.querySelector('i');
                    if (icon.classList.contains('fa-times')) {
                        icon.classList.replace('fa-times', 'fa-bars');
                    }
                }
                
                // Close dropdown menu
                aboutMenu.style.display = 'none';
            }
        });
    });
}

// ============ FIX MOBILE MENU ============

function fixMobileMenu() {
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navList = document.querySelector('.nav-list');
    
    if (mobileMenuBtn && navList) {
        mobileMenuBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            navList.classList.toggle('active');
            const icon = this.querySelector('i');
            if (icon.classList.contains('fa-bars')) {
                icon.classList.replace('fa-bars', 'fa-times');
            } else {
                icon.classList.replace('fa-times', 'fa-bars');
            }
        });
        
        // Close mobile menu when clicking outside
        document.addEventListener('click', function(e) {
            if (!mobileMenuBtn.contains(e.target) && 
                !navList.contains(e.target) && 
                navList.classList.contains('active')) {
                navList.classList.remove('active');
                const icon = mobileMenuBtn.querySelector('i');
                if (icon.classList.contains('fa-times')) {
                    icon.classList.replace('fa-times', 'fa-bars');
                }
            }
        });
        
        // Close mobile menu when clicking on a link
        const navLinks = navList.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', function() {
                if (window.innerWidth <= 992) {
                    navList.classList.remove('active');
                    const icon = mobileMenuBtn.querySelector('i');
                    if (icon.classList.contains('fa-times')) {
                        icon.classList.replace('fa-times', 'fa-bars');
                    }
                }
            });
        });
    }
}

// ============ FIX SEARCH BAR ============

function fixSearchBar() {
    console.log("Fixing search bar...");
    
    const searchBox = document.querySelector('.search-box');
    if (!searchBox) {
        console.log("Search box not found");
        return;
    }
    
    // First, check if search box is hidden
    if (searchBox.style.display === 'none' || searchBox.style.visibility === 'hidden') {
        searchBox.style.display = 'flex';
        searchBox.style.visibility = 'visible';
        searchBox.style.opacity = '1';
    }
    
    // Add search functionality
    const searchInput = searchBox.querySelector('input');
    const searchIcon = searchBox.querySelector('i');
    
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch(this.value);
            }
        });
    }
    
    if (searchIcon) {
        searchIcon.addEventListener('click', function() {
            if (searchInput) {
                performSearch(searchInput.value);
            }
        });
    }
    
    // Make sure search box is visible
    searchBox.style.cssText = `
        position: relative;
        display: flex !important;
        align-items: center;
        visibility: visible !important;
        opacity: 1 !important;
    `;
    
    if (searchInput) {
        searchInput.style.cssText = `
            padding: 10px 15px 10px 40px;
            border: 1px solid #e0e0e0;
            border-radius: 4px;
            font-size: 14px;
            width: 250px;
            transition: all 0.3s ease;
            display: block !important;
            visibility: visible !important;
        `;
    }
}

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

function performSearch(query) {
    if (query.trim()) {
        showNotification(`Searching for: ${query}`, 'info');
        // Implement actual search logic here
    }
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

// Handle window resize
window.addEventListener('resize', function() {
    // Reset dropdowns on desktop
    if (window.innerWidth > 992) {
        const navList = document.querySelector('.nav-list');
        const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
        
        if (navList && navList.classList.contains('active')) {
            navList.classList.remove('active');
        }
        
        if (mobileMenuBtn) {
            const icon = mobileMenuBtn.querySelector('i');
            if (icon.classList.contains('fa-times')) {
                icon.classList.replace('fa-times', 'fa-bars');
            }
        }
        
        // Reset all dropdown menus to default
        document.querySelectorAll('.dropdown-menu').forEach(menu => {
            menu.style.display = '';
            menu.style.opacity = '';
            menu.style.visibility = '';
            menu.style.transform = '';
        });
        
        // Ensure search box is visible
        const searchBox = document.querySelector('.search-box');
        if (searchBox) {
            searchBox.style.display = 'flex';
        }
    }
});

// Also add a timeout to ensure search box is visible after page load
setTimeout(() => {
    const searchBox = document.querySelector('.search-box');
    if (searchBox) {
        searchBox.style.display = 'flex';
        searchBox.style.visibility = 'visible';
        searchBox.style.opacity = '1';
    }
}, 1000);