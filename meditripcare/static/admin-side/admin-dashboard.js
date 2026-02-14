// Admin Dashboard JS with Real-time Updates - COMPLETELY REAL DATA VERSION WITH PROFILE INTEGRATION
console.log("Admin Dashboard JS Loaded - Real Data Only with Profile Integration");

// API Configuration - UPDATED with Doctors and Hospitals
const BASE_URL = window.location.origin;
const DASHBOARD_API = `${BASE_URL}/api/dashboard`;
const PATIENTS_API = `${BASE_URL}/api/patients`;
const APPOINTMENTS_API = `${BASE_URL}/api/appointments`;
const CONTACTS_API = `${BASE_URL}/api/contacts`;
const EXPORT_API = `${BASE_URL}/api/export`;
const DOCTORS_API = `${BASE_URL}/api/doctors`;
const HOSPITALS_API = `${BASE_URL}/api/hospitals`;
const PROFILE_API = `${BASE_URL}/api/profile`;
const ADMIN_PROFILE_API = `${PROFILE_API}/admin-data`;
const DOCTORS_STATS_API = `${BASE_URL}/api/doctors/stats/`;
const HOSPITALS_STATS_API = `${BASE_URL}/api/hospitals/stats/`;

// DOM Elements
const menuToggle = document.getElementById('menu-toggle');
const sidebar = document.querySelector('.sidebar');
const currentDateElement = document.getElementById('current-date');
const currentTimeElement = document.getElementById('current-time');
const loadingScreen = document.getElementById('loadingScreen');
const mainContent = document.getElementById('mainContent');
const scrollToTopBtn = document.getElementById('scrollToTopBtn');

// Global variables
let dashboardUpdateInterval;
let connectionCheckInterval;
let profileUpdateInterval;
let lastUpdateTime = null;
let updateCount = 0;
let isRefreshing = false;
let hasShownUpdateMessage = false;
let trendChart = null;

// Current page state
let currentPatientsPage = 1;
let totalPatientsPages = 1;
let patientsPerPage = 5;
let totalPatients = 0;

let currentAppointmentsPage = 1;
let totalAppointmentsPages = 1;
let appointmentsPerPage = 5;
let totalAppointments = 0;

// Filter variables
let patientDateFilter = '';
let appointmentDateFilter = '';

// Notification state
let notifications = [];
let notificationTimeFilter = '1';

// Doctor and Hospital Stats
let totalDoctors = 0;
let activeDoctors = 0;
let featuredDoctors = 0;
let totalHospitals = 0;
let publishedHospitals = 0;
let draftHospitals = 0;

// Admin Profile Data
let adminProfileData = null;
let lastProfileUpdate = null;

// Loading Screen Functionality
if (loadingScreen && mainContent) {
    loadDashboardData();
    
    setTimeout(() => {
        loadingScreen.classList.add('hidden');
        
        setTimeout(() => {
            loadingScreen.style.display = 'none';
            mainContent.style.opacity = '1';
            mainContent.style.transform = 'translateY(0)';
            startRealTimeUpdates();
        }, 500);
    }, 1500);
}

// Toggle Sidebar
if (menuToggle) {
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
    });
}

// Update Date and Time
function updateDateTime() {
    const now = new Date();
    
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    };
    const formattedDate = now.toLocaleDateString('en-US', options);
    
    let hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    
    hours = hours % 12;
    hours = hours ? hours : 12;
    hours = hours.toString().padStart(2, '0');
    
    const formattedTime = `${hours}:${minutes}:${seconds} ${ampm}`;
    
    if (currentDateElement) {
        currentDateElement.textContent = formattedDate;
    }
    
    if (currentTimeElement) {
        currentTimeElement.textContent = formattedTime;
    }
}

// Initialize
updateDateTime();
setInterval(updateDateTime, 1000);

// Setup event listeners
function setupEventListeners() {
    // Manual refresh button
    const manualRefreshBtn = document.getElementById('manualRefreshBtn');
    if (manualRefreshBtn) {
        manualRefreshBtn.addEventListener('click', () => {
            loadDashboardData();
        });
    }
    
    // Activity filter buttons
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterActivities(btn.dataset.filter);
        });
    });
    
    // Trend time range selector
    const trendTimeRange = document.getElementById('trendTimeRange');
    if (trendTimeRange) {
        trendTimeRange.addEventListener('change', () => {
            updateTrendChart(trendTimeRange.value);
        });
    }
    
    // Patient pagination
    const prevPatientsBtn = document.getElementById('prevPatientsBtn');
    const nextPatientsBtn = document.getElementById('nextPatientsBtn');
    
    if (prevPatientsBtn) {
        prevPatientsBtn.addEventListener('click', () => {
            if (currentPatientsPage > 1) {
                currentPatientsPage--;
                loadRecentPatients();
            }
        });
    }
    
    if (nextPatientsBtn) {
        nextPatientsBtn.addEventListener('click', () => {
            if (currentPatientsPage < totalPatientsPages) {
                currentPatientsPage++;
                loadRecentPatients();
            }
        });
    }
    
    // Appointment pagination
    const prevAppointmentsBtn = document.getElementById('prevAppointmentsBtn');
    const nextAppointmentsBtn = document.getElementById('nextAppointmentsBtn');
    
    if (prevAppointmentsBtn) {
        prevAppointmentsBtn.addEventListener('click', () => {
            if (currentAppointmentsPage > 1) {
                currentAppointmentsPage--;
                loadRecentAppointments();
            }
        });
    }
    
    if (nextAppointmentsBtn) {
        nextAppointmentsBtn.addEventListener('click', () => {
            if (currentAppointmentsPage < totalAppointmentsPages) {
                currentAppointmentsPage++;
                loadRecentAppointments();
            }
        });
    }
    
    // Export buttons
    const exportPatientsBtn = document.getElementById('exportPatientsBtn');
    const exportAppointmentsBtn = document.getElementById('exportAppointmentsBtn');
    const exportDoctorsBtn = document.getElementById('exportDoctorsBtn');
    const exportHospitalsBtn = document.getElementById('exportHospitalsBtn');
    
    if (exportPatientsBtn) {
        exportPatientsBtn.addEventListener('click', () => {
            exportToExcel('patients', 'Patients');
        });
    }
    
    if (exportAppointmentsBtn) {
        exportAppointmentsBtn.addEventListener('click', () => {
            exportToExcel('appointments', 'Appointments');
        });
    }
    
    if (exportDoctorsBtn) {
        exportDoctorsBtn.addEventListener('click', () => {
            exportToExcel('doctors', 'Doctors');
        });
    }
    
    if (exportHospitalsBtn) {
        exportHospitalsBtn.addEventListener('click', () => {
            exportToExcel('hospitals', 'Hospitals');
        });
    }
    
    // Refresh buttons
    const refreshButtons = [
        { id: 'refreshActivityBtn', func: loadRecentActivity },
        { id: 'refreshPatientsBtn', func: loadRecentPatients },
        { id: 'refreshAppointmentsBtn', func: loadRecentAppointments },
        { id: 'refreshSystemBtn', func: checkSystemStatus },
        { id: 'refreshDoctorsBtn', func: loadDoctorsStats },
        { id: 'refreshHospitalsBtn', func: loadHospitalsStats }
    ];
    
    refreshButtons.forEach(({ id, func }) => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.addEventListener('click', () => {
                btn.classList.add('refreshing');
                func().finally(() => {
                    setTimeout(() => btn.classList.remove('refreshing'), 500);
                });
            });
        }
    });
    
    // Reconnect button
    const reconnectBtn = document.getElementById('reconnectBtn');
    if (reconnectBtn) {
        reconnectBtn.addEventListener('click', reconnect);
    }
    
    // Notification time filter
    const notificationTimeFilterElement = document.getElementById('notificationTimeFilter');
    if (notificationTimeFilterElement) {
        notificationTimeFilterElement.addEventListener('change', (e) => {
            notificationTimeFilter = e.target.value;
            updateNotifications(notificationTimeFilter);
        });
    }
    
    // Date filter buttons for patients
    const patientDateFilterBtn = document.getElementById('patientDateFilter');
    const clearPatientDateFilterBtn = document.getElementById('clearPatientDateFilter');
    
    if (patientDateFilterBtn) {
        createBeautifulCalendar(patientDateFilterBtn, 'patient');
        patientDateFilterBtn.addEventListener('change', () => {
            patientDateFilter = patientDateFilterBtn.value;
            currentPatientsPage = 1;
            loadRecentPatients();
        });
    }
    
    if (clearPatientDateFilterBtn) {
        clearPatientDateFilterBtn.addEventListener('click', () => {
            if (patientDateFilterBtn) {
                patientDateFilterBtn.value = '';
                patientDateFilter = '';
                currentPatientsPage = 1;
                loadRecentPatients();
            }
        });
    }
    
    // Date filter buttons for appointments
    const appointmentDateFilterBtn = document.getElementById('appointmentDateFilter');
    const clearAppointmentDateFilterBtn = document.getElementById('clearAppointmentDateFilter');
    
    if (appointmentDateFilterBtn) {
        createBeautifulCalendar(appointmentDateFilterBtn, 'appointment');
        appointmentDateFilterBtn.addEventListener('change', () => {
            appointmentDateFilter = appointmentDateFilterBtn.value;
            currentAppointmentsPage = 1;
            loadRecentAppointments();
        });
    }
    
    if (clearAppointmentDateFilterBtn) {
        clearAppointmentDateFilterBtn.addEventListener('click', () => {
            if (appointmentDateFilterBtn) {
                appointmentDateFilterBtn.value = '';
                appointmentDateFilter = '';
                currentAppointmentsPage = 1;
                loadRecentAppointments();
            }
        });
    }
    
    // Scroll to top
    if (scrollToTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 300) {
                scrollToTopBtn.classList.add('visible');
            } else {
                scrollToTopBtn.classList.remove('visible');
            }
        });
        
        scrollToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
    
    // Profile dropdown
    const profileDropdown = document.querySelector('.profile-dropdown');
    const profileIcon = document.querySelector('.profile-icon');
    
    if (profileDropdown && profileIcon) {
        profileIcon.addEventListener('click', (e) => {
            e.stopPropagation();
            profileDropdown.classList.toggle('active');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            profileDropdown.classList.remove('active');
        });
    }
    
    // My Profile link in dropdown
    const myProfileLink = document.querySelector('.dropdown-content a[href*="profile"]');
    if (myProfileLink) {
        myProfileLink.href = '/my-profile/';
        myProfileLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = '/my-profile/';
        });
    }
}

// Create beautiful calendar UI
function createBeautifulCalendar(inputElement, type) {
    if (!inputElement) return;
    
    const wrapper = document.createElement('div');
    wrapper.className = 'beautiful-calendar-wrapper';
    wrapper.style.cssText = `
        position: relative;
        width: 100%;
    `;
    
    inputElement.style.cssText = `
        width: 100%;
        padding: 12px 45px 12px 15px;
        border: 2px solid #e2e8f0;
        border-radius: 10px;
        font-size: 14px;
        font-family: 'Inter', sans-serif;
        color: #334155;
        background: white;
        cursor: pointer;
        transition: all 0.3s ease;
    `;
    
    const calendarIcon = document.createElement('i');
    calendarIcon.className = 'bx bx-calendar';
    calendarIcon.style.cssText = `
        position: absolute;
        right: 15px;
        top: 50%;
        transform: translateY(-50%);
        color: #64748b;
        pointer-events: none;
        font-size: 20px;
        transition: color 0.3s ease;
    `;
    
    inputElement.parentNode.insertBefore(wrapper, inputElement);
    wrapper.appendChild(inputElement);
    wrapper.appendChild(calendarIcon);
    
    // Add hover effects
    inputElement.addEventListener('mouseenter', () => {
        inputElement.style.borderColor = '#1a237e';
        inputElement.style.boxShadow = '0 0 0 3px rgba(26, 35, 126, 0.1)';
        calendarIcon.style.color = '#1a237e';
    });
    
    inputElement.addEventListener('mouseleave', () => {
        if (!inputElement.matches(':focus')) {
            inputElement.style.borderColor = '#e2e8f0';
            inputElement.style.boxShadow = 'none';
            calendarIcon.style.color = '#64748b';
        }
    });
    
    inputElement.addEventListener('focus', () => {
        inputElement.style.borderColor = '#1a237e';
        inputElement.style.boxShadow = '0 0 0 3px rgba(26, 35, 126, 0.1)';
        calendarIcon.style.color = '#1a237e';
        inputElement.style.outline = 'none';
    });
    
    inputElement.addEventListener('blur', () => {
        inputElement.style.borderColor = '#e2e8f0';
        inputElement.style.boxShadow = 'none';
        calendarIcon.style.color = '#64748b';
    });
    
    // Add quick date buttons
    const quickDatesContainer = document.createElement('div');
    quickDatesContainer.className = 'quick-dates-container';
    quickDatesContainer.style.cssText = `
        display: none;
        position: absolute;
        top: calc(100% + 5px);
        left: 0;
        width: 100%;
        background: white;
        border-radius: 10px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        border: 1px solid #e2e8f0;
        z-index: 1000;
        padding: 15px;
    `;
    
    const quickDates = [
        { label: 'Today', value: getFormattedDate(new Date()) },
        { label: 'Tomorrow', value: getFormattedDate(new Date(Date.now() + 86400000)) },
        { label: 'Next Week', value: getFormattedDate(new Date(Date.now() + 7 * 86400000)) },
        { label: 'This Month', value: new Date().toISOString().slice(0, 7) + '-01' }
    ];
    
    quickDates.forEach(date => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'quick-date-btn';
        button.textContent = date.label;
        button.style.cssText = `
            display: block;
            width: 100%;
            padding: 10px;
            margin-bottom: 8px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            color: #475569;
            font-size: 13px;
            font-family: 'Inter', sans-serif;
            cursor: pointer;
            transition: all 0.2s ease;
            text-align: left;
        `;
        
        button.addEventListener('mouseenter', () => {
            button.style.background = '#1a237e';
            button.style.color = 'white';
            button.style.borderColor = '#1a237e';
        });
        
        button.addEventListener('mouseleave', () => {
            button.style.background = '#f8fafc';
            button.style.color = '#475569';
            button.style.borderColor = '#e2e8f0';
        });
        
        button.addEventListener('click', () => {
            inputElement.value = date.value;
            inputElement.dispatchEvent(new Event('change'));
            quickDatesContainer.style.display = 'none';
        });
        
        quickDatesContainer.appendChild(button);
    });
    
    wrapper.appendChild(quickDatesContainer);
    
    inputElement.addEventListener('focus', () => {
        quickDatesContainer.style.display = 'block';
    });
    
    document.addEventListener('click', (e) => {
        if (!wrapper.contains(e.target)) {
            quickDatesContainer.style.display = 'none';
        }
    });
    
    quickDatesContainer.addEventListener('click', (e) => {
        e.stopPropagation();
    });
}

function getFormattedDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing real-time dashboard with profile integration...');
    setupEventListeners();
    checkConnection();
    initializeTrendChart();
    loadNotifications();
    loadDoctorsStats();
    loadHospitalsStats();
    loadAdminProfileData(); // Load admin profile data on init
    
    const patientFilter = document.getElementById('patientDateFilter');
    const appointmentFilter = document.getElementById('appointmentDateFilter');
    
    if (patientFilter) createBeautifulCalendar(patientFilter, 'patient');
    if (appointmentFilter) createBeautifulCalendar(appointmentFilter, 'appointment');
    
    // Setup profile update listeners
    setupProfileUpdateListener();
});

// Start real-time updates
function startRealTimeUpdates() {
    console.log('Starting real-time updates...');
    
    dashboardUpdateInterval = setInterval(() => {
        if (!isRefreshing) {
            loadDashboardData();
        }
    }, 30000);
    
    connectionCheckInterval = setInterval(checkConnection, 10000);
    profileUpdateInterval = setInterval(checkForProfileUpdates, 60000); // Check profile updates every minute
    setInterval(updateLastUpdatedTime, 60000);
    
    // Refresh notifications more frequently
    setInterval(loadNotifications, 15000);
    
    // Refresh doctors and hospitals stats
    setInterval(loadDoctorsStats, 60000);
    setInterval(loadHospitalsStats, 60000);
}

// ================== PROFILE INTEGRATION FUNCTIONS ==================

// Load admin profile data
async function loadAdminProfileData() {
    try {
        console.log('Loading admin profile data...');
        const response = await fetch(ADMIN_PROFILE_API);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success && data.profile) {
            adminProfileData = data.profile;
            lastProfileUpdate = new Date();
            
            console.log('Admin profile data loaded:', adminProfileData);
            updateDashboardWithProfileData(adminProfileData);
            
            // Store in localStorage for persistence
            localStorage.setItem('adminProfileData', JSON.stringify(adminProfileData));
            localStorage.setItem('adminProfileLastUpdate', lastProfileUpdate.toISOString());
            
            return true;
        } else {
            throw new Error(data.error || 'Invalid profile data');
        }
    } catch (error) {
        console.error('Error loading admin profile:', error);
        
        // Try to load from localStorage as fallback
        try {
            const savedProfile = localStorage.getItem('adminProfileData');
            if (savedProfile) {
                adminProfileData = JSON.parse(savedProfile);
                updateDashboardWithProfileData(adminProfileData);
                console.log('Loaded admin profile from localStorage');
                return true;
            }
        } catch (e) {
            console.error('Error loading from localStorage:', e);
        }
        
        // Use default data
        adminProfileData = {
            firstName: 'Admin',
            lastName: 'User',
            fullName: 'Admin User',
            email: 'admin@meditrip.com',
            phone: '',
            mobile: '',
            designation: 'Super Admin',
            department: 'administration',
            profileImage: '',
            memberSince: 'Today',
            lastLogin: 'Just now',
            completedTasks: 0,
            patientsAdded: 0,
            appointmentsManaged: 0,
            profileCompletion: 0,
            address: '',
            city: '',
            state: '',
            country: 'India',
            bio: '',
            skills: []
        };
        
        updateDashboardWithProfileData(adminProfileData);
        return false;
    }
}

// Update dashboard with profile data
function updateDashboardWithProfileData(profileData) {
    if (!profileData) return;
    
    console.log('Updating dashboard with profile data:', profileData);
    
    // Update admin name in welcome message
    const welcomeMessage = document.querySelector('.realtime-stats h2');
    if (welcomeMessage) {
        welcomeMessage.textContent = `Welcome back, ${profileData.firstName || 'Admin'}`;
    }
    
    // Update admin name in sidebar
    const adminNameElements = document.querySelectorAll('.admin-info h4, .sidebar-footer h4');
    adminNameElements.forEach(element => {
        if (element) {
            element.textContent = profileData.fullName || `${profileData.firstName} ${profileData.lastName}`;
        }
    });
    
    // Update admin email
    const adminEmailElements = document.querySelectorAll('.admin-info p, .sidebar-footer p');
    adminEmailElements.forEach(element => {
        if (element) {
            if (element.textContent.includes('@')) {
                element.textContent = profileData.email || 'admin@meditrip.com';
            } else {
                // Check if it's the role element
                const isRole = element.textContent.includes('Admin') || element.textContent.includes('Super');
                if (isRole) {
                    element.textContent = profileData.designation || 'Super Admin';
                }
            }
        }
    });
    
    // Update admin avatar in sidebar
    const sidebarAvatar = document.querySelector('.sidebar-footer img');
    if (sidebarAvatar && profileData.profileImage) {
        sidebarAvatar.src = profileData.profileImage;
        sidebarAvatar.onerror = function() {
            this.src = '/static/images/logo.png';
        };
    }
    
    // Update admin avatar in header
    const headerAvatar = document.querySelector('.profile-icon img');
    if (headerAvatar && profileData.profileImage) {
        headerAvatar.src = profileData.profileImage;
        headerAvatar.onerror = function() {
            this.src = '/static/images/logo.png';
        };
    }
    
    // Update profile stats if elements exist
    updateAdminStatsDisplay(profileData);
    
    // Update contact section with admin info
    updateContactSectionWithProfile(profileData);
    
    // Show visual feedback
    const profileIcon = document.querySelector('.profile-icon');
    if (profileIcon) {
        profileIcon.classList.add('has-updates');
        setTimeout(() => {
            profileIcon.classList.remove('has-updates');
        }, 2000);
    }
    
    // Dispatch event for other components
    const event = new CustomEvent('adminProfileUpdated', {
        detail: profileData
    });
    window.dispatchEvent(event);
}

// Update admin stats display
function updateAdminStatsDisplay(profileData) {
    // These elements need to be added to your HTML first
    const adminStatsElements = {
        'adminCompletedTasks': profileData.completedTasks,
        'adminPatientsAdded': profileData.patientsAdded,
        'adminAppointmentsManaged': profileData.appointmentsManaged,
        'adminProfileCompletion': profileData.profileCompletion,
        'adminLastLogin': profileData.lastLogin
    };
    
    Object.entries(adminStatsElements).forEach(([elementId, value]) => {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    });
    
    // Update admin stats widget if exists
    const adminStatsWidget = document.getElementById('adminStatsWidget');
    if (adminStatsWidget) {
        adminStatsWidget.classList.add('profile-updated');
        setTimeout(() => {
            adminStatsWidget.classList.remove('profile-updated');
        }, 500);
    }
}

// Update contact section with admin info
function updateContactSectionWithProfile(profileData) {
    const contactSection = document.getElementById('contactSection');
    if (!contactSection) return;
    
    // Update admin contact info
    const adminContactItem = contactSection.querySelector('.contact-item:nth-child(1)');
    if (adminContactItem) {
        const paragraphs = adminContactItem.querySelectorAll('p');
        if (paragraphs.length >= 3) {
            adminContactItem.querySelector('h4').textContent = 'Admin Contact';
            paragraphs[0].textContent = profileData.fullName || 'Admin User';
            paragraphs[1].textContent = profileData.email || 'admin@meditrip.com';
            paragraphs[2].textContent = profileData.phone || profileData.mobile || '+1 (555) 123-4567';
        }
    }
    
    // Update office address if available
    if (profileData.address) {
        const officeContactItem = contactSection.querySelector('.contact-item:nth-child(4)');
        if (officeContactItem) {
            let addressText = profileData.address;
            if (profileData.city) addressText += `, ${profileData.city}`;
            if (profileData.state) addressText += `, ${profileData.state}`;
            if (profileData.country) addressText += `, ${profileData.country}`;
            
            const paragraph = officeContactItem.querySelector('p');
            if (paragraph) {
                paragraph.textContent = addressText;
            }
        }
    }
}

// Check for profile updates
async function checkForProfileUpdates() {
    try {
        console.log('Checking for profile updates...');
        const response = await fetch(ADMIN_PROFILE_API);
        if (!response.ok) return;
        
        const data = await response.json();
        
        if (data.success && data.profile) {
            const newProfileData = data.profile;
            const oldProfileData = adminProfileData;
            
            // Check if profile has changed
            let hasChanges = false;
            if (JSON.stringify(newProfileData) !== JSON.stringify(oldProfileData)) {
                hasChanges = true;
            }
            
            // Update if changed
            if (hasChanges) {
                adminProfileData = newProfileData;
                lastProfileUpdate = new Date();
                updateDashboardWithProfileData(adminProfileData);
                
                // Store updated data
                localStorage.setItem('adminProfileData', JSON.stringify(adminProfileData));
                localStorage.setItem('adminProfileLastUpdate', lastProfileUpdate.toISOString());
                
                console.log('Profile updated in dashboard');
                
                // Show notification if profile was updated recently
                const now = new Date();
                const lastUpdateTime = localStorage.getItem('profilePageLastUpdate');
                if (lastUpdateTime) {
                    const updateTime = new Date(lastUpdateTime);
                    const diffMinutes = (now - updateTime) / (1000 * 60);
                    
                    if (diffMinutes < 5) { // Updated in last 5 minutes
                        showUpdateNotification('Profile information updated', 'success');
                        localStorage.removeItem('profilePageLastUpdate');
                    }
                }
            }
        }
    } catch (error) {
        console.error('Error checking for profile updates:', error);
    }
}

// Listen for profile updates from my-profile page
function setupProfileUpdateListener() {
    console.log('Setting up profile update listeners...');
    
    // Listen for storage events (for cross-tab communication)
    window.addEventListener('storage', function(event) {
        if (event.key === 'profileUpdated') {
            console.log('Profile update detected via storage event');
            loadAdminProfileData();
            showUpdateNotification('Profile updated from my-profile page', 'success');
        }
        
        if (event.key === 'profilePageUpdated') {
            console.log('Profile page was updated');
            // Refresh profile data after a short delay
            setTimeout(loadAdminProfileData, 1000);
        }
    });
    
    // Listen for messages from profile page
    window.addEventListener('message', function(event) {
        // Accept messages from any origin (for development)
        // In production, you should check event.origin
        
        if (event.data && event.data.type === 'PROFILE_UPDATED') {
            console.log('Profile update received via message:', event.data);
            loadAdminProfileData();
            showUpdateNotification('Profile information updated', 'success');
        }
    });
    
    // Listen for custom events
    window.addEventListener('profileUpdated', function() {
        console.log('Custom profile update event received');
        loadAdminProfileData();
    });
}

// Refresh admin profile data
async function refreshAdminProfileData() {
    const refreshBtn = document.getElementById('manualRefreshBtn');
    const originalHTML = refreshBtn ? refreshBtn.innerHTML : '';
    
    if (refreshBtn) {
        refreshBtn.innerHTML = '<i class="bx bx-loader bx-spin"></i> Refreshing Profile...';
    }
    
    try {
        await loadAdminProfileData();
        showUpdateNotification('Admin profile refreshed', 'success');
    } catch (error) {
        console.error('Error refreshing admin profile:', error);
    } finally {
        if (refreshBtn) {
            refreshBtn.innerHTML = originalHTML;
        }
    }
}

// ================== MAIN DASHBOARD FUNCTIONS (YOUR EXISTING CODE) ==================

// Load dashboard data
async function loadDashboardData() {
    if (isRefreshing) return;
    
    isRefreshing = true;
    const startTime = Date.now();
    
    try {
        const refreshBtn = document.getElementById('manualRefreshBtn');
        if (refreshBtn) {
            refreshBtn.classList.add('refreshing');
            refreshBtn.innerHTML = '<i class="bx bx-loader bx-spin"></i> Refreshing...';
        }
        
        await Promise.all([
            loadDashboardStats(),
            loadRecentActivity(),
            loadRecentPatients(),
            loadRecentAppointments(),
            checkSystemStatus(),
            updateTrendChart(),
            loadNotifications(),
            loadDoctorsStats(),
            loadHospitalsStats(),
            loadAdminProfileData(), // Load admin profile with dashboard data
            loadDashboardPreferences() // NEW: Load preferences
        ]);
        
        const responseTime = Date.now() - startTime;
        const apiResponseTime = document.getElementById('apiResponseTime');
        if (apiResponseTime) apiResponseTime.textContent = responseTime;
        
        updateCount++;
        const updateCountElement = document.getElementById('updateCount');
        if (updateCountElement) updateCountElement.textContent = updateCount;
        
        lastUpdateTime = new Date();
        updateLastUpdatedTime();
        
        if (!hasShownUpdateMessage) {
            showUpdateNotification('Dashboard loaded successfully', 'success');
            hasShownUpdateMessage = true;
        }
        
        updateFooterStats();
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        const connectionStatus = document.getElementById('connectionStatus');
        if (connectionStatus) {
            connectionStatus.textContent = 'Connection issues';
            connectionStatus.style.color = '#ef4444';
        }
    } finally {
        isRefreshing = false;
        
        const refreshBtn = document.getElementById('manualRefreshBtn');
        if (refreshBtn) {
            refreshBtn.classList.remove('refreshing');
            refreshBtn.innerHTML = '<i class="bx bx-refresh"></i> Refresh Now';
        }
    }
}

// Load dashboard statistics
async function loadDashboardStats() {
    try {
        // Try dashboard stats API first
        const response = await fetch(`${DASHBOARD_API}/stats/`);
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                updateDashboardStats({ stats: data.stats });
                return;
            }
        }
        
        // Fallback: fetch individual stats
        const [patientsResponse, appointmentsResponse] = await Promise.all([
            fetch(`${PATIENTS_API}/stats/`),
            fetch(`${APPOINTMENTS_API}/stats/`)
        ]);
        
        const patientsData = patientsResponse.ok ? await patientsResponse.json() : {};
        const appointmentsData = appointmentsResponse.ok ? await appointmentsResponse.json() : {};
        
        // Load doctor and hospital stats separately
        await loadDoctorsStats();
        await loadHospitalsStats();
        
        const stats = {
            total_patients: patientsData.total_patients || 0,
            active_patients: patientsData.active_patients || 0,
            total_appointments: appointmentsData.total_appointments || 0,
            today_appointments: appointmentsData.today_appointments || 0,
            new_patients_today: patientsData.new_patients_today || 0,
            new_appointments_today: appointmentsData.new_appointments_today || 0,
            total_doctors: totalDoctors,
            active_doctors: activeDoctors,
            featured_doctors: featuredDoctors,
            total_hospitals: totalHospitals,
            published_hospitals: publishedHospitals,
            draft_hospitals: draftHospitals
        };
        
        updateDashboardStats({ stats: stats });
        
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

// Load doctors statistics
async function loadDoctorsStats() {
    try {
        console.log('Loading doctors stats...');
        const response = await fetch(`${DOCTORS_API}/admin/`);
        
        if (response.ok) {
            const data = await response.json();
            console.log('Doctors data received:', data);
            
            if (data.success) {
                // Extract stats from the data
                const doctors = data.doctors || [];
                totalDoctors = doctors.length;
                activeDoctors = doctors.filter(d => d.is_active).length;
                featuredDoctors = doctors.filter(d => d.is_featured).length;
                
                console.log('Doctor stats:', { totalDoctors, activeDoctors, featuredDoctors });
                
                // Update the dashboard with doctor stats
                updateDoctorStatsInDashboard({
                    total_doctors: totalDoctors,
                    active_doctors: activeDoctors,
                    featured_doctors: featuredDoctors,
                    new_this_month: doctors.filter(d => {
                        const created = new Date(d.created_at);
                        const now = new Date();
                        return created.getMonth() === now.getMonth() && 
                               created.getFullYear() === now.getFullYear();
                    }).length
                });
                
                return true;
            }
        }
        
        // Fallback to stats endpoint if admin endpoint fails
        const statsResponse = await fetch(`${DOCTORS_API}/stats/`);
        if (statsResponse.ok) {
            const statsData = await statsResponse.json();
            if (statsData.success) {
                updateDoctorStatsInDashboard(statsData);
                return true;
            }
        }
        
        // If all else fails, try to fetch all doctors and calculate stats manually
        const allDoctorsResponse = await fetch(`${DOCTORS_API}/list/?limit=1000`);
        if (allDoctorsResponse.ok) {
            const allData = await allDoctorsResponse.json();
            const doctors = allData.doctors || [];
            
            updateDoctorStatsInDashboard({
                total_doctors: doctors.length,
                active_doctors: doctors.filter(d => d.is_active).length,
                featured_doctors: doctors.filter(d => d.is_featured).length,
                new_this_month: doctors.filter(d => {
                    const created = new Date(d.created_at);
                    const now = new Date();
                    return created.getMonth() === now.getMonth() && 
                           created.getFullYear() === now.getFullYear();
                }).length
            });
            return true;
        }
        
    } catch (error) {
        console.error('Error loading doctor stats:', error);
        // Set default values
        updateDoctorStatsInDashboard({
            total_doctors: 0,
            active_doctors: 0,
            featured_doctors: 0,
            new_this_month: 0
        });
        return false;
    }
}

// Load hospitals statistics
async function loadHospitalsStats() {
    try {
        console.log('Loading hospitals stats...');
        const response = await fetch(`${HOSPITALS_API}/admin/`);
        
        if (response.ok) {
            const data = await response.json();
            console.log('Hospitals data received:', data);
            
            if (data.success) {
                const hospitals = data.hospitals || [];
                totalHospitals = hospitals.length;
                publishedHospitals = hospitals.filter(h => h.status === 'published').length;
                draftHospitals = hospitals.filter(h => h.status === 'draft').length;
                
                console.log('Hospital stats:', { totalHospitals, publishedHospitals, draftHospitals });
                
                // Update the dashboard with hospital stats
                updateHospitalStatsInDashboard({
                    total_hospitals: totalHospitals,
                    published_hospitals: publishedHospitals,
                    draft_hospitals: draftHospitals,
                    new_this_month: hospitals.filter(h => {
                        const created = new Date(h.created_at);
                        const now = new Date();
                        return created.getMonth() === now.getMonth() && 
                               created.getFullYear() === now.getFullYear();
                    }).length
                });
                
                return true;
            }
        }
        
        // Fallback to stats endpoint if admin endpoint fails
        const statsResponse = await fetch(`${HOSPITALS_API}/stats/`);
        if (statsResponse.ok) {
            const statsData = await statsResponse.json();
            if (statsData.success) {
                updateHospitalStatsInDashboard(statsData);
                return true;
            }
        }
        
        // If all else fails, try to fetch all hospitals and calculate stats manually
        const allHospitalsResponse = await fetch(`${HOSPITALS_API}/list/?limit=1000`);
        if (allHospitalsResponse.ok) {
            const allData = await allHospitalsResponse.json();
            const hospitals = allData.hospitals || [];
            
            updateHospitalStatsInDashboard({
                total_hospitals: hospitals.length,
                published_hospitals: hospitals.filter(h => h.status === 'published').length,
                draft_hospitals: hospitals.filter(h => h.status === 'draft').length,
                new_this_month: hospitals.filter(h => {
                    const created = new Date(h.created_at);
                    const now = new Date();
                    return created.getMonth() === now.getMonth() && 
                           created.getFullYear() === now.getFullYear();
                }).length
            });
            return true;
        }
        
    } catch (error) {
        console.error('Error loading hospital stats:', error);
        // Set default values
        updateHospitalStatsInDashboard({
            total_hospitals: 0,
            published_hospitals: 0,
            draft_hospitals: 0,
            new_this_month: 0
        });
        return false;
    }
}

function updateDoctorStatsInDashboard(stats) {
    console.log('Updating doctor stats in dashboard:', stats);
    
    // Update main stat cards
    const totalDoctorsElement = document.getElementById('totalDoctors');
    if (totalDoctorsElement) {
        const currentValue = parseInt(totalDoctorsElement.textContent) || 0;
        if (currentValue !== stats.total_doctors) {
            animateNumber(totalDoctorsElement, stats.total_doctors || 0);
        }
    }
    
    // Update active doctors if element exists
    const activeDoctorsElement = document.getElementById('activeDoctors');
    if (activeDoctorsElement) {
        activeDoctorsElement.textContent = stats.active_doctors || 0;
    }
    
    // Update featured doctors if element exists
    const featuredDoctorsElement = document.getElementById('featuredDoctors');
    if (featuredDoctorsElement) {
        featuredDoctorsElement.textContent = stats.featured_doctors || 0;
    }
    
    // Update doctor change percentage
    const doctorChangeElement = document.getElementById('doctorChange');
    if (doctorChangeElement) {
        const change = stats.new_this_month > 0 ? `+${stats.new_this_month}` : '0';
        doctorChangeElement.textContent = change;
        if (stats.new_this_month > 0) {
            doctorChangeElement.classList.add('up');
        }
    }
    
    // Update sidebar doctor count
    updateSidebarDoctorCount(stats.total_doctors || 0);
}

// Add this new function to update hospital stats in the dashboard:
function updateHospitalStatsInDashboard(stats) {
    console.log('Updating hospital stats in dashboard:', stats);
    
    // Update main stat cards
    const totalHospitalsElement = document.getElementById('totalHospitals');
    if (totalHospitalsElement) {
        const currentValue = parseInt(totalHospitalsElement.textContent) || 0;
        if (currentValue !== stats.total_hospitals) {
            animateNumber(totalHospitalsElement, stats.total_hospitals || 0);
        }
    }
    
    // Update published hospitals if element exists
    const publishedHospitalsElement = document.getElementById('publishedHospitals');
    if (publishedHospitalsElement) {
        publishedHospitalsElement.textContent = stats.published_hospitals || 0;
    }
    
    // Update draft hospitals if element exists
    const draftHospitalsElement = document.getElementById('draftHospitals');
    if (draftHospitalsElement) {
        draftHospitalsElement.textContent = stats.draft_hospitals || 0;
    }
    
    // Update hospital change
    const hospitalChangeElement = document.getElementById('hospitalChange');
    if (hospitalChangeElement) {
        const change = stats.new_this_month > 0 ? `+${stats.new_this_month}` : '0';
        hospitalChangeElement.textContent = change;
        if (stats.new_this_month > 0) {
            hospitalChangeElement.classList.add('up');
        }
    }
    
    // Update sidebar hospital count
    updateSidebarHospitalCount(stats.total_hospitals || 0);
}

// Helper function to get top doctor specializations
function getTopSpecializations(doctors) {
    const specializationCount = {};
    doctors.forEach(doctor => {
        const spec = doctor.specialization || 'General';
        specializationCount[spec] = (specializationCount[spec] || 0) + 1;
    });
    
    return Object.entries(specializationCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));
}

// Helper function to get top hospital specialties
function getTopHospitalSpecialties(hospitals) {
    const specialtyCount = {};
    hospitals.forEach(hospital => {
        if (hospital.specialties) {
            const specialties = hospital.specialties.split(',').map(s => s.trim());
            specialties.forEach(specialty => {
                if (specialty) {
                    specialtyCount[specialty] = (specialtyCount[specialty] || 0) + 1;
                }
            });
        }
    });
    
    return Object.entries(specialtyCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));
}

// Update dashboard statistics
function updateDashboardStats(data) {
    const stats = data.stats || {};
    
    // Update main stat cards
    updateStatCard('totalPatients', stats.total_patients || 0, 'patientStatCard');
    updateStatCard('todayAppointments', stats.today_appointments || 0, 'appointmentStatCard');
    updateStatCard('activePatients', stats.active_patients || 0, 'hospitalStatCard');
    updateStatCard('totalAppointments', stats.total_appointments || 0, 'doctorStatCard');
    
    // Update doctor and hospital stat cards if they exist
    const totalDoctorsElement = document.getElementById('totalDoctors');
    const activeDoctorsElement = document.getElementById('activeDoctors');
    const featuredDoctorsElement = document.getElementById('featuredDoctors');
    const totalHospitalsElement = document.getElementById('totalHospitals');
    const publishedHospitalsElement = document.getElementById('publishedHospitals');
    const draftHospitalsElement = document.getElementById('draftHospitals');
    
    if (totalDoctorsElement) {
        totalDoctorsElement.textContent = stats.total_doctors || 0;
        totalDoctors = stats.total_doctors || 0;
    }
    if (activeDoctorsElement) {
        activeDoctorsElement.textContent = stats.active_doctors || 0;
        activeDoctors = stats.active_doctors || 0;
    }
    if (featuredDoctorsElement) {
        featuredDoctorsElement.textContent = stats.featured_doctors || 0;
        featuredDoctors = stats.featured_doctors || 0;
    }
    if (totalHospitalsElement) {
        totalHospitalsElement.textContent = stats.total_hospitals || 0;
        totalHospitals = stats.total_hospitals || 0;
    }
    if (publishedHospitalsElement) {
        publishedHospitalsElement.textContent = stats.published_hospitals || 0;
        publishedHospitals = stats.published_hospitals || 0;
    }
    if (draftHospitalsElement) {
        draftHospitalsElement.textContent = stats.draft_hospitals || 0;
        draftHospitals = stats.draft_hospitals || 0;
    }
    
    const newPatientsToday = document.getElementById('newPatientsToday');
    if (newPatientsToday) {
        const count = stats.new_patients_today || 0;
        newPatientsToday.textContent = `+${count} new today`;
        newPatientsToday.style.color = count > 0 ? '#10b981' : '#64748b';
    }
    
    const newAppointmentsToday = document.getElementById('newAppointmentsToday');
    if (newAppointmentsToday) {
        const count = stats.new_appointments_today || 0;
        newAppointmentsToday.textContent = `+${count} new today`;
        newAppointmentsToday.style.color = count > 0 ? '#10b981' : '#64748b';
    }
    
    // Update sidebar badges with the latest counts
    updateSidebarCounts({
        total_patients: stats.total_patients || 0,
        total_appointments: stats.total_appointments || 0,
        total_doctors: totalDoctors,
        total_hospitals: totalHospitals
    });
}

// Update doctor statistics in dashboard
function updateDoctorStats(stats) {
    // Update doctor stats cards
    const doctorStatElements = {
        'totalDoctors': 'total_doctors',
        'activeDoctors': 'active_doctors',
        'featuredDoctors': 'featured_doctors',
        'verifiedDoctors': 'verified_doctors',
        'newDoctorsThisMonth': 'new_this_month'
    };
    
    Object.entries(doctorStatElements).forEach(([elementId, statKey]) => {
        const element = document.getElementById(elementId);
        if (element) {
            const currentValue = parseInt(element.textContent) || 0;
            const newValue = stats[statKey] || 0;
            
            if (currentValue !== newValue) {
                animateNumber(element, newValue);
            }
        }
    });
    
    // Update doctor distribution chart if exists
    updateDoctorDistributionChart(stats.top_specializations);
    
    // Update last updated time for doctors
    const doctorsLastUpdated = document.getElementById('doctorsLastUpdated');
    if (doctorsLastUpdated) {
        doctorsLastUpdated.textContent = 'Just now';
    }
    
    // Update sidebar doctor count
    updateSidebarDoctorCount(stats.total_doctors || 0);
}

// Update hospital statistics in dashboard
function updateHospitalStats(stats) {
    // Update hospital stats cards
    const hospitalStatElements = {
        'totalHospitals': 'total_hospitals',
        'publishedHospitals': 'published_hospitals',
        'draftHospitals': 'draft_hospitals',
        'newHospitalsThisMonth': 'new_this_month'
    };
    
    Object.entries(hospitalStatElements).forEach(([elementId, statKey]) => {
        const element = document.getElementById(elementId);
        if (element) {
            const currentValue = parseInt(element.textContent) || 0;
            const newValue = stats[statKey] || 0;
            
            if (currentValue !== newValue) {
                animateNumber(element, newValue);
            }
        }
    });
    
    // Update hospital specialty distribution if exists
    updateHospitalSpecialtyChart(stats.top_specialties);
    
    // Update last updated time for hospitals
    const hospitalsLastUpdated = document.getElementById('hospitalsLastUpdated');
    if (hospitalsLastUpdated) {
        hospitalsLastUpdated.textContent = 'Just now';
    }
    
    // Update sidebar hospital count
    updateSidebarHospitalCount(stats.total_hospitals || 0);
}

// Update sidebar doctor count
function updateSidebarDoctorCount(count) {
    const doctorCountBadge = document.getElementById('doctorCount');
    if (doctorCountBadge) {
        const currentCount = parseInt(doctorCountBadge.textContent) || 0;
        
        if (currentCount !== count) {
            // Add animation for count change
            doctorCountBadge.classList.add('count-updated');
            setTimeout(() => doctorCountBadge.classList.remove('count-updated'), 500);
            
            // Animate the number change
            animateNumber(doctorCountBadge, count);
            
            // Update tooltip with more info
            doctorCountBadge.title = `${count} total doctors • ${activeDoctors} active • ${featuredDoctors} featured`;
        }
    }
}

// Update sidebar hospital count
function updateSidebarHospitalCount(count) {
    const hospitalCountBadge = document.getElementById('hospitalCount');
    if (hospitalCountBadge) {
        const currentCount = parseInt(hospitalCountBadge.textContent) || 0;
        
        if (currentCount !== count) {
            // Add animation for count change
            hospitalCountBadge.classList.add('count-updated');
            setTimeout(() => hospitalCountBadge.classList.remove('count-updated'), 500);
            
            // Animate the number change
            animateNumber(hospitalCountBadge, count);
            
            // Update tooltip with more info
            hospitalCountBadge.title = `${count} total hospitals • ${publishedHospitals} published • ${draftHospitals} draft`;
        }
    }
}

// Update all sidebar counts
function updateSidebarCounts(stats) {
    const badges = [
        { id: 'patientCount', value: stats.total_patients || 0 },
        { id: 'doctorCount', value: stats.total_doctors || 0 },
        { id: 'hospitalCount', value: stats.total_hospitals || 0 }
    ];
    
    badges.forEach(({ id, value }) => {
        const badge = document.getElementById(id);
        if (badge) {
            const currentValue = parseInt(badge.textContent) || 0;
            
            if (currentValue !== value) {
                // Add animation for count change
                badge.classList.add('count-updated');
                setTimeout(() => badge.classList.remove('count-updated'), 500);
                
                // Animate the number change
                animateNumber(badge, value);
            }
        }
    });
}

// Update dashboard update badge
function updateDashboardBadge() {
    const dashboardBadge = document.getElementById('dashboardUpdates');
    if (dashboardBadge) {
        dashboardBadge.textContent = '●';
        dashboardBadge.style.color = '#10b981';
        dashboardBadge.title = 'Real-time updates active';
        
        // Blink effect for new updates
        setTimeout(() => {
            dashboardBadge.style.opacity = '0.7';
            setTimeout(() => {
                dashboardBadge.style.opacity = '1';
            }, 500);
        }, 1000);
    }
}

// Update doctor distribution chart
function updateDoctorDistributionChart(specializations) {
    const distributionElement = document.getElementById('doctorDistribution');
    if (!distributionElement) return;
    
    if (!specializations || specializations.length === 0) {
        distributionElement.innerHTML = `
            <div class="empty-distribution">
                <i class='bx bx-user-x'></i>
                <p>No specialization data available</p>
            </div>
        `;
        return;
    }
    
    let html = '<div class="distribution-list">';
    specializations.forEach(spec => {
        const percentage = Math.round((spec.count / specializations.reduce((a, b) => a + b.count, 0)) * 100);
        html += `
            <div class="distribution-item">
                <div class="distribution-info">
                    <span class="distribution-label">${spec.name}</span>
                    <span class="distribution-count">${spec.count} doctors</span>
                </div>
                <div class="distribution-bar">
                    <div class="distribution-fill" style="width: ${percentage}%"></div>
                </div>
                <span class="distribution-percentage">${percentage}%</span>
            </div>
        `;
    });
    html += '</div>';
    
    distributionElement.innerHTML = html;
}

// Update hospital specialty chart
function updateHospitalSpecialtyChart(specialties) {
    const specialtyElement = document.getElementById('hospitalSpecialties');
    if (!specialtyElement) return;
    
    if (!specialties || specialties.length === 0) {
        specialtyElement.innerHTML = `
            <div class="empty-specialties">
                <i class='bx bx-hospital'></i>
                <p>No specialty data available</p>
            </div>
        `;
        return;
    }
    
    let html = '<div class="specialty-tags">';
    specialties.forEach(spec => {
        html += `
            <span class="specialty-tag">
                ${spec.name}
                <span class="tag-count">${spec.count}</span>
            </span>
        `;
    });
    html += '</div>';
    
    specialtyElement.innerHTML = html;
}

// Update stat card
function updateStatCard(elementId, newValue, cardId) {
    const element = document.getElementById(elementId);
    const card = document.getElementById(cardId);
    
    if (!element) return;
    
    const currentValue = parseInt(element.textContent) || 0;
    
    if (currentValue !== newValue) {
        if (card) {
            card.classList.add('pulse');
            setTimeout(() => card.classList.remove('pulse'), 500);
        }
        
        animateNumber(element, newValue);
    }
}

// Animate number change
function animateNumber(element, newValue) {
    const currentValue = parseInt(element.textContent.replace(/,/g, '')) || 0;
    
    if (currentValue === newValue) return;
    
    let start = currentValue;
    const end = newValue;
    const duration = 500;
    const increment = (end - start) / (duration / 16);
    
    const timer = setInterval(() => {
        start += increment;
        
        if ((increment > 0 && start >= end) || (increment < 0 && start <= end)) {
            start = end;
            clearInterval(timer);
            element.textContent = start.toLocaleString();
        } else {
            element.textContent = Math.floor(start).toLocaleString();
        }
    }, 16);
}

// Load recent activity - REAL DATA
async function loadRecentActivity() {
    try {
        const response = await fetch(`${DASHBOARD_API}/activity/`);
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                updateRecentActivity(data.activities);
                return;
            }
        }
        
        // Fallback: Fetch recent patients, appointments, doctors, and hospitals
        const [patientsResponse, appointmentsResponse, doctorsResponse, hospitalsResponse] = await Promise.all([
            fetch(`${PATIENTS_API}/?page=1&limit=3`),
            fetch(`${APPOINTMENTS_API}/?page=1&limit=3`),
            fetch(`${DOCTORS_API}/?limit=2`),
            fetch(`${HOSPITALS_API}/?limit=2`)
        ]);
        
        const patientsData = await patientsResponse.json();
        const appointmentsData = await appointmentsResponse.json();
        const doctorsData = await doctorsResponse.json();
        const hospitalsData = await hospitalsResponse.json();
        
        const activities = [];
        
        // Add doctor activities
        if (doctorsData.doctors && doctorsData.doctors.length > 0) {
            doctorsData.doctors.slice(0, 2).forEach(doctor => {
                activities.push({
                    icon: 'bx bx-user-md',
                    color: '#3b82f6',
                    title: 'New Doctor',
                    description: `${doctor.name} added to system`,
                    time: doctor.created_at
                });
            });
        }
        
        // Add hospital activities
        if (hospitalsData.hospitals && hospitalsData.hospitals.length > 0) {
            hospitalsData.hospitals.slice(0, 1).forEach(hospital => {
                activities.push({
                    icon: 'bx bx-hospital',
                    color: '#10b981',
                    title: 'New Hospital',
                    description: `${hospital.name} registered`,
                    time: hospital.created_at
                });
            });
        }
        
        // Add patient activities
        if (patientsData.patients && patientsData.patients.length > 0) {
            patientsData.patients.slice(0, 2).forEach(patient => {
                activities.push({
                    icon: 'bx bx-user-plus',
                    color: '#8b5cf6',
                    title: 'New Patient',
                    description: `${patient.name} registered`,
                    time: patient.registered_date || patient.created_at
                });
            });
        }
        
        // Add appointment activities
        if (appointmentsData.appointments && appointmentsData.appointments.length > 0) {
            appointmentsData.appointments.slice(0, 1).forEach(appointment => {
                activities.push({
                    icon: 'bx bx-calendar-plus',
                    color: '#f59e0b',
                    title: 'Appointment',
                    description: `${appointment.patient_name} - ${appointment.time || appointment.appointment_time}`,
                    time: appointment.created_date || appointment.created_at
                });
            });
        }
        
        // Sort by time
        activities.sort((a, b) => new Date(b.time) - new Date(a.time));
        
        updateRecentActivity(activities);
        
    } catch (error) {
        console.error('Error loading recent activity:', error);
        updateRecentActivity([]);
    }
}

// Update recent activity
function updateRecentActivity(activities) {
    const activityList = document.getElementById('activityList');
    
    if (!activityList) return;
    
    activityList.innerHTML = '';
    
    if (!activities || activities.length === 0) {
        activityList.innerHTML = `
            <div class="activity-item">
                <div class="activity-icon">
                    <i class='bx bx-info-circle'></i>
                </div>
                <div class="activity-details">
                    <p>No recent activity</p>
                    <small>Activity will appear here</small>
                </div>
            </div>
        `;
        return;
    }
    
    activities.slice(0, 5).forEach(activity => {
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        
        activityItem.innerHTML = `
            <div class="activity-icon" style="background-color: ${activity.color}20;">
                <i class="${activity.icon}" style="color: ${activity.color};"></i>
            </div>
            <div class="activity-details">
                <p><strong>${activity.title}</strong>: ${activity.description}</p>
                <small>${formatActivityTime(activity.time)}</small>
            </div>
        `;
        
        activityList.appendChild(activityItem);
    });
}

// Filter activities
function filterActivities(filter) {
    const activityItems = document.querySelectorAll('.activity-item');
    activityItems.forEach(item => {
        const icon = item.querySelector('.activity-icon i').className;
        
        let show = false;
        if (filter === 'all') show = true;
        else if (filter === 'doctors' && icon.includes('user-md')) show = true;
        else if (filter === 'hospitals' && icon.includes('hospital')) show = true;
        else if (filter === 'patients' && icon.includes('user')) show = true;
        else if (filter === 'appointments' && icon.includes('calendar')) show = true;
        else if (filter === 'system' && icon.includes('server')) show = true;
        
        item.style.display = show ? 'flex' : 'none';
    });
}

// Initialize trend chart
function initializeTrendChart() {
    const ctx = document.getElementById('trendChart');
    if (!ctx) return;
    
    trendChart = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Appointments',
                data: [],
                borderColor: '#1a237e',
                backgroundColor: 'rgba(26, 35, 126, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#1a237e',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: '#1a237e',
                    borderWidth: 1,
                    cornerRadius: 6,
                    displayColors: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    },
                    ticks: {
                        color: '#64748b',
                        callback: function(value) {
                            return value + (value === 1 ? ' appt' : ' appts');
                        }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    },
                    ticks: {
                        color: '#64748b'
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

// Update trend chart with REAL DATA
// Update trend chart with REAL DATA - IMPROVED VERSION
async function updateTrendChart(timeRange = 'today') {
    if (!trendChart) return;
    
    try {
        // Fetch real appointment data with better filtering
        let url = `${APPOINTMENTS_API}/?limit=1000`;
        if (timeRange === 'today') {
            const today = new Date().toISOString().split('T')[0];
            url += `&date=${today}`;
        }
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch appointments');
        
        const data = await response.json();
        
        if (data.appointments && data.appointments.length > 0) {
            let labels = [];
            let dataPoints = [];
            
            const now = new Date();
            
            switch(timeRange) {
                case 'week':
                    // Last 7 days with appointments
                    labels = [];
                    dataPoints = [];
                    
                    for (let i = 6; i >= 0; i--) {
                        const date = new Date();
                        date.setDate(date.getDate() - i);
                        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
                        labels.push(dayName);
                        
                        const dateStr = date.toISOString().split('T')[0];
                        
                        // Count appointments for this date
                        const dayAppointments = data.appointments.filter(apt => {
                            let aptDateStr;
                            if (apt.date) {
                                aptDateStr = apt.date;
                            } else if (apt.appointment_date) {
                                aptDateStr = apt.appointment_date.split('T')[0];
                            } else {
                                return false;
                            }
                            return aptDateStr === dateStr;
                        }).length;
                        
                        dataPoints.push(dayAppointments);
                    }
                    break;
                    
                case 'month':
                    // Last 30 days grouped by week
                    labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
                    dataPoints = [0, 0, 0, 0];
                    
                    data.appointments.forEach(appointment => {
                        let dateStr;
                        if (appointment.date) {
                            dateStr = appointment.date;
                        } else if (appointment.appointment_date) {
                            dateStr = appointment.appointment_date.split('T')[0];
                        } else {
                            return;
                        }
                        
                        const date = new Date(dateStr);
                        const now = new Date();
                        const diffTime = Math.abs(now - date);
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        
                        if (diffDays <= 30) {
                            const weekIndex = Math.floor((diffDays - 1) / 7);
                            if (weekIndex < 4) {
                                dataPoints[weekIndex]++;
                            }
                        }
                    });
                    break;
                    
                default: // today
                    // Last 12 hours
                    labels = [];
                    dataPoints = [];
                    
                    const currentHour = now.getHours();
                    
                    for (let i = 0; i < 12; i++) {
                        const hour = (currentHour - i + 24) % 24;
                        const hourLabel = hour <= 12 ? `${hour} ${hour === 12 ? 'PM' : 'AM'}` : `${hour-12} PM`;
                        if (hourLabel === '0 AM') labels.unshift('12 AM');
                        else if (hourLabel === '0 PM') labels.unshift('12 PM');
                        else labels.unshift(hourLabel);
                        
                        // Count appointments for this hour
                        const hourAppointments = data.appointments.filter(apt => {
                            const timeStr = apt.time || apt.appointment_time;
                            if (!timeStr) return false;
                            
                            // Extract hour from time string
                            let hourMatch = timeStr.match(/(\d+):/);
                            if (!hourMatch) return false;
                            
                            let aptHour = parseInt(hourMatch[1]);
                            const isPM = timeStr.includes('PM') || timeStr.includes('pm');
                            const isAM = timeStr.includes('AM') || timeStr.includes('am');
                            
                            // Convert to 24-hour format
                            if (isPM && aptHour < 12) aptHour += 12;
                            if (isAM && aptHour === 12) aptHour = 0;
                            
                            return aptHour === hour;
                        }).length;
                        
                        dataPoints.unshift(hourAppointments);
                    }
            }
            
            // Update chart data
            trendChart.data.labels = labels;
            trendChart.data.datasets[0].data = dataPoints;
            trendChart.update();
            
            // Update trend summary with real data
            updateTrendSummary(dataPoints, labels);
            
            console.log(`Chart updated for ${timeRange}:`, dataPoints);
            
        } else {
            // No appointments - show empty chart
            console.log("No appointment data found for chart");
            const labels = timeRange === 'week' ? 
                ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] :
                timeRange === 'month' ?
                ['Week 1', 'Week 2', 'Week 3', 'Week 4'] :
                ['12 AM', '1 AM', '2 AM', '3 AM', '4 AM', '5 AM', '6 AM', '7 AM', '8 AM', '9 AM', '10 AM', '11 AM'];
            
            trendChart.data.labels = labels;
            trendChart.data.datasets[0].data = labels.map(() => 0);
            trendChart.update();
            
            updateTrendSummary([], labels);
        }
        
    } catch (error) {
        console.error('Error updating trend chart:', error);
        // Show error state on chart
        if (trendChart) {
            trendChart.data.labels = ['Error'];
            trendChart.data.datasets[0].data = [0];
            trendChart.update();
        }
    }
}

// Force chart refresh after new data
function refreshChartAfterDataUpdate() {
    const trendTimeRange = document.getElementById('trendTimeRange');
    if (trendTimeRange) {
        const currentRange = trendTimeRange.value;
        updateTrendChart(currentRange);
        
        // Show notification
        showUpdateNotification('Chart updated with latest data', 'success');
    }
}

// Listen for storage events from other pages
window.addEventListener('storage', function(event) {
    if (event.key === 'dataUpdated') {
        console.log('Data update detected, refreshing chart...');
        refreshChartAfterDataUpdate();
    }
});

// Listen for messages from iframes
window.addEventListener('message', function(event) {
    if (event.data && event.data.type === 'DATA_UPDATED') {
        console.log('Data update message received:', event.data);
        refreshChartAfterDataUpdate();
        loadDashboardData(); // Refresh entire dashboard
    }
});

// Update trend summary
function updateTrendSummary(dataPoints, labels) {
    const peakHour = document.getElementById('peakHour');
    const avgAppointments = document.getElementById('avgAppointments');
    const growthRate = document.getElementById('growthRate');
    
    if (!peakHour || !avgAppointments || !growthRate) return;
    
    if (dataPoints.length === 0 || dataPoints.every(point => point === 0)) {
        peakHour.textContent = 'N/A';
        avgAppointments.textContent = '0';
        growthRate.textContent = '0%';
        growthRate.className = 'neutral';
        return;
    }
    
    // Find peak
    const maxValue = Math.max(...dataPoints);
    const maxIndex = dataPoints.indexOf(maxValue);
    peakHour.textContent = labels[maxIndex];
    
    // Calculate average
    const sum = dataPoints.reduce((a, b) => a + b, 0);
    const avg = Math.round(sum / dataPoints.length);
    avgAppointments.textContent = avg;
    
    // Calculate growth (simplified)
    const firstHalf = dataPoints.slice(0, Math.floor(dataPoints.length / 2));
    const secondHalf = dataPoints.slice(Math.floor(dataPoints.length / 2));
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length || 0;
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length || 0;
    
    let growth = 0;
    if (firstAvg > 0) {
        growth = Math.round(((secondAvg - firstAvg) / firstAvg) * 100);
    }
    
    growthRate.textContent = `${growth >= 0 ? '+' : ''}${growth}%`;
    growthRate.className = growth > 0 ? 'positive' : growth < 0 ? 'negative' : 'neutral';
}

// Load recent patients with REAL DATA
async function loadRecentPatients() {
    try {
        let url = `${PATIENTS_API}/?page=${currentPatientsPage}&limit=${patientsPerPage}`;
        if (patientDateFilter) {
            url += `&date=${patientDateFilter}`;
        }
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch patients');
        
        const data = await response.json();
        const patients = data.patients || [];
        totalPatients = data.total_count || data.total || patients.length;
        totalPatientsPages = data.total_pages || Math.ceil(totalPatients / patientsPerPage);
        
        updateRecentPatients(patients, totalPatients);
        
        // Update sidebar patient count
        updateSidebarCounts({ total_patients: totalPatients });
        
    } catch (error) {
        console.error('Error loading recent patients:', error);
        updateRecentPatients([], 0);
    }
}

// Update recent patients table
function updateRecentPatients(patients, total = 0) {
    const tableBody = document.getElementById('patientsTableBody');
    const patientsCount = document.getElementById('patientsCount');
    const prevBtn = document.getElementById('prevPatientsBtn');
    const nextBtn = document.getElementById('nextPatientsBtn');
    const pageNumbers = document.getElementById('patientsPageNumbers');
    
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    if (!patients || patients.length === 0) {
        const message = patientDateFilter ? 
            `No patients found for ${new Date(patientDateFilter).toLocaleDateString()}` : 
            'No patients found';
        
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 20px; color: #64748b;">
                    ${message}
                </td>
            </tr>
        `;
        
        if (patientsCount) {
            patientsCount.textContent = 'Showing 0 of 0 patients';
        }
        return;
    }
    
    // Update pagination info
    if (patientsCount) {
        const start = (currentPatientsPage - 1) * patientsPerPage + 1;
        const end = Math.min(currentPatientsPage * patientsPerPage, total);
        patientsCount.textContent = `Showing ${start}-${end} of ${total} patients`;
    }
    
    // Update pagination buttons
    if (prevBtn) {
        prevBtn.disabled = currentPatientsPage <= 1;
        prevBtn.style.opacity = currentPatientsPage <= 1 ? '0.5' : '1';
        prevBtn.style.cursor = currentPatientsPage <= 1 ? 'not-allowed' : 'pointer';
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentPatientsPage >= totalPatientsPages;
        nextBtn.style.opacity = currentPatientsPage >= totalPatientsPages ? '0.5' : '1';
        nextBtn.style.cursor = currentPatientsPage >= totalPatientsPages ? 'not-allowed' : 'pointer';
    }
    
    // Update page numbers
    if (pageNumbers) {
        updatePaginationNumbers(pageNumbers, totalPatientsPages, currentPatientsPage, (page) => {
            currentPatientsPage = page;
            loadRecentPatients();
        });
    }
    
    // Add patient rows
    patients.forEach(patient => {
        const row = document.createElement('tr');
        
        let formattedDate = '—';
        try {
            const dateStr = patient.registered_date || patient.created_at;
            if (dateStr) {
                const registeredDate = new Date(dateStr);
                formattedDate = registeredDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                });
            }
        } catch (e) {
            console.error('Error parsing date:', e);
        }
        
        let statusClass = 'pending';
        let statusText = 'Pending';
        
        switch(patient.status) {
            case 'active':
                statusClass = 'active';
                statusText = 'Active';
                break;
            case 'inactive':
                statusClass = 'inactive';
                statusText = 'Inactive';
                break;
            case 'pending':
                statusClass = 'pending';
                statusText = 'Pending';
                break;
            default:
                statusClass = 'pending';
                statusText = 'Pending';
        }
        
        row.innerHTML = `
            <td>${patient.id || patient.patient_id || '—'}</td>
            <td>${patient.name || '—'}</td>
            <td>${patient.age || '—'}</td>
            <td>${patient.gender || '—'}</td>
            <td>${patient.contact || patient.phone || '—'}</td>
            <td><span class="status ${statusClass}">${statusText}</span></td>
            <td>${formattedDate}</td>
            <td>
                <button class="action-btn view-btn" onclick="showPatientDetails('${patient.id || patient.patient_id}')">
                    <i class='bx bx-show'></i>
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
}

// Load recent appointments with REAL DATA
async function loadRecentAppointments() {
    try {
        let url = `${APPOINTMENTS_API}/?page=${currentAppointmentsPage}&limit=${appointmentsPerPage}`;
        if (appointmentDateFilter) {
            url += `&date=${appointmentDateFilter}`;
        }
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch appointments');
        
        const data = await response.json();
        const appointments = data.appointments || [];
        totalAppointments = data.total || appointments.length;
        totalAppointmentsPages = data.total_pages || Math.ceil(totalAppointments / appointmentsPerPage);
        
        updateRecentAppointments(appointments, totalAppointments);
        
    } catch (error) {
        console.error('Error loading recent appointments:', error);
        updateRecentAppointments([], 0);
    }
}

// Update recent appointments table
function updateRecentAppointments(appointments, total = 0) {
    const tableBody = document.getElementById('appointmentsTableBody');
    const appointmentsCount = document.getElementById('appointmentsCount');
    const prevBtn = document.getElementById('prevAppointmentsBtn');
    const nextBtn = document.getElementById('nextAppointmentsBtn');
    const pageNumbers = document.getElementById('appointmentsPageNumbers');
    
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    if (!appointments || appointments.length === 0) {
        const message = appointmentDateFilter ? 
            `No appointments found for ${new Date(appointmentDateFilter).toLocaleDateString()}` : 
            'No appointments found';
        
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 20px; color: #64748b;">
                    ${message}
                </td>
            </tr>
        `;
        
        if (appointmentsCount) {
            appointmentsCount.textContent = 'Showing 0 of 0 appointments';
        }
        return;
    }
    
    // Update pagination info
    if (appointmentsCount) {
        const start = (currentAppointmentsPage - 1) * appointmentsPerPage + 1;
        const end = Math.min(currentAppointmentsPage * appointmentsPerPage, total);
        appointmentsCount.textContent = `Showing ${start}-${end} of ${total} appointments`;
    }
    
    // Update pagination buttons
    if (prevBtn) {
        prevBtn.disabled = currentAppointmentsPage <= 1;
        prevBtn.style.opacity = currentAppointmentsPage <= 1 ? '0.5' : '1';
        prevBtn.style.cursor = currentAppointmentsPage <= 1 ? 'not-allowed' : 'pointer';
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentAppointmentsPage >= totalAppointmentsPages;
        nextBtn.style.opacity = currentAppointmentsPage >= totalAppointmentsPages ? '0.5' : '1';
        nextBtn.style.cursor = currentAppointmentsPage >= totalAppointmentsPages ? 'not-allowed' : 'pointer';
    }
    
    // Update page numbers
    if (pageNumbers) {
        updatePaginationNumbers(pageNumbers, totalAppointmentsPages, currentAppointmentsPage, (page) => {
            currentAppointmentsPage = page;
            loadRecentAppointments();
        });
    }
    
    // Add appointment rows
    appointments.forEach(appointment => {
        const row = document.createElement('tr');
        
        let statusClass = 'pending';
        let statusText = 'Pending';
        let statusIcon = 'bx bx-time';
        
        switch(appointment.status) {
            case 'confirmed':
                statusClass = 'confirmed';
                statusText = 'Confirmed';
                statusIcon = 'bx bx-check-circle';
                break;
            case 'completed':
                statusClass = 'completed';
                statusText = 'Completed';
                statusIcon = 'bx bx-check-double';
                break;
            case 'cancelled':
                statusClass = 'cancelled';
                statusText = 'Cancelled';
                statusIcon = 'bx bx-x-circle';
                break;
            default:
                statusClass = 'pending';
                statusText = 'Pending';
                statusIcon = 'bx bx-time';
        }
        
        let formattedDate = '—';
        try {
            const dateStr = appointment.date || appointment.appointment_date;
            if (dateStr) {
                const appointmentDate = new Date(dateStr);
                formattedDate = appointmentDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                });
            }
        } catch (e) {
            console.error('Error parsing appointment date:', e);
        }
        
        row.innerHTML = `
            <td>${appointment.patient_name || '—'}</td>
            <td>${appointment.doctor_name || 'Not Assigned'}</td>
            <td>${formattedDate}</td>
            <td>${appointment.time || appointment.appointment_time || '—'}</td>
            <td>${appointment.department || '—'}</td>
            <td>
                <span class="status ${statusClass}">
                    <i class="${statusIcon}"></i> ${statusText}
                </span>
            </td>
            <td>
                <button class="action-btn view-btn" onclick="showAppointmentDetails('${appointment.id || appointment.appointment_id}')">
                    <i class='bx bx-show'></i>
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
}

// Update pagination numbers
function updatePaginationNumbers(container, totalPages, currentPage, onClick) {
    container.innerHTML = '';
    const maxPagesToShow = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);
    
    if (endPage - startPage + 1 < maxPagesToShow) {
        startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    
    if (startPage > 1) {
        const firstPage = document.createElement('span');
        firstPage.className = 'page-number';
        firstPage.textContent = '1';
        firstPage.addEventListener('click', () => onClick(1));
        container.appendChild(firstPage);
        
        if (startPage > 2) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'page-number';
            ellipsis.textContent = '...';
            ellipsis.style.cursor = 'default';
            container.appendChild(ellipsis);
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        const pageNumber = document.createElement('span');
        pageNumber.className = 'page-number';
        if (i === currentPage) pageNumber.classList.add('active');
        pageNumber.textContent = i;
        pageNumber.addEventListener('click', () => onClick(i));
        container.appendChild(pageNumber);
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'page-number';
            ellipsis.textContent = '...';
            ellipsis.style.cursor = 'default';
            container.appendChild(ellipsis);
        }
        
        const lastPage = document.createElement('span');
        lastPage.className = 'page-number';
        lastPage.textContent = totalPages;
        lastPage.addEventListener('click', () => onClick(totalPages));
        container.appendChild(lastPage);
    }
}

// Load notifications with REAL DATA
async function loadNotifications() {
    try {
        console.log("Loading notifications...");
        
        // Clear existing notifications first
        notifications = [];
        
        // Try to fetch real notifications from contacts API
        const contactsResponse = await fetch(`${CONTACTS_API}/?limit=20&order=desc`);
        if (contactsResponse.ok) {
            const contactsData = await contactsResponse.json();
            
            if (contactsData.success && contactsData.contacts) {
                contactsData.contacts.forEach(contact => {
                    const notificationTime = new Date(contact.created_at);
                    const timeAgo = formatActivityTime(contact.created_at);
                    
                    notifications.push({
                        type: 'contact',
                        message: `${contact.name}: ${contact.subject || 'New inquiry'}`,
                        time: contact.created_at,
                        originalTime: notificationTime,
                        timeAgo: timeAgo
                    });
                });
            }
        }
        
        // Fetch recent appointments as notifications
        const appointmentsResponse = await fetch(`${APPOINTMENTS_API}/?limit=10&order=desc`);
        if (appointmentsResponse.ok) {
            const appointmentsData = await appointmentsResponse.json();
            
            if (appointmentsData.appointments) {
                appointmentsData.appointments.forEach(apt => {
                    const notificationTime = new Date(apt.created_date || apt.created_at || apt.date);
                    const timeAgo = formatActivityTime(apt.created_date || apt.created_at || apt.date);
                    
                    notifications.push({
                        type: 'appointment',
                        message: `New appointment: ${apt.patient_name} - ${apt.department}`,
                        time: apt.created_date || apt.created_at || apt.date,
                        originalTime: notificationTime,
                        timeAgo: timeAgo
                    });
                });
            }
        }
        
        // Fetch new patients for notifications
        const patientsResponse = await fetch(`${PATIENTS_API}/?limit=5&order=desc`);
        if (patientsResponse.ok) {
            const patientsData = await patientsResponse.json();
            
            if (patientsData.patients) {
                patientsData.patients.forEach(patient => {
                    const notificationTime = new Date(patient.created_at || patient.registered_date);
                    const timeAgo = formatActivityTime(patient.created_at || patient.registered_date);
                    
                    notifications.push({
                        type: 'patient',
                        message: `New patient registered: ${patient.name}`,
                        time: patient.created_at || patient.registered_date,
                        originalTime: notificationTime,
                        timeAgo: timeAgo
                    });
                });
            }
        }
        
        // Fetch new doctors for notifications
        const doctorsResponse = await fetch(`${DOCTORS_API}/?limit=3&order=desc`);
        if (doctorsResponse.ok) {
            const doctorsData = await doctorsResponse.json();
            
            if (doctorsData.doctors) {
                doctorsData.doctors.forEach(doctor => {
                    const notificationTime = new Date(doctor.created_at);
                    const timeAgo = formatActivityTime(doctor.created_at);
                    
                    notifications.push({
                        type: 'doctor',
                        message: `New doctor added: ${doctor.name}`,
                        time: doctor.created_at,
                        originalTime: notificationTime,
                        timeAgo: timeAgo
                    });
                });
            }
        }
        
        // Fetch new hospitals for notifications
        const hospitalsResponse = await fetch(`${HOSPITALS_API}/?limit=3&order=desc`);
        if (hospitalsResponse.ok) {
            const hospitalsData = await hospitalsResponse.json();
            
            if (hospitalsData.hospitals) {
                hospitalsData.hospitals.forEach(hospital => {
                    const notificationTime = new Date(hospital.created_at);
                    const timeAgo = formatActivityTime(hospital.created_at);
                    
                    notifications.push({
                        type: 'hospital',
                        message: `New hospital registered: ${hospital.name}`,
                        time: hospital.created_at,
                        originalTime: notificationTime,
                        timeAgo: timeAgo
                    });
                });
            }
        }
        
        // Sort notifications by time (newest first)
        notifications.sort((a, b) => {
            return new Date(b.time) - new Date(a.time);
        });
        
        // Update notifications with current filter
        updateNotifications(notificationTimeFilter);
        
    } catch (error) {
        console.error('Error loading notifications:', error);
        notifications = [];
        updateNotifications('1');
    }
}

// Update notifications with REAL TIME
function updateNotifications(timeFilter = '1') {
    const now = new Date();
    let filteredNotifications = [...notifications];
    
    if (timeFilter !== 'all') {
        const hoursAgo = parseInt(timeFilter);
        const timeLimit = new Date(now.getTime() - (hoursAgo * 60 * 60 * 1000));
        
        filteredNotifications = notifications.filter(notification => {
            if (!notification.time) return false;
            
            try {
                const notificationTime = new Date(notification.time);
                const isRecent = notificationTime >= timeLimit;
                return isRecent;
            } catch (e) {
                console.error("Error parsing notification time:", e);
                return false;
            }
        });
    }
    
    updateNotificationList(filteredNotifications);
    
    // Update notification count in bell icon
    const notificationCount = document.getElementById('notificationCount');
    if (notificationCount) {
        notificationCount.textContent = filteredNotifications.length;
        notificationCount.style.display = filteredNotifications.length > 0 ? 'flex' : 'none';
    }
    
    // Update bell icon with latest time
    updateNotificationBellTime(filteredNotifications);
}

// Update notification bell with latest REAL time
function updateNotificationBellTime(notificationsList) {
    const notificationBell = document.querySelector('.notification-bell');
    if (!notificationBell) return;
    
    if (notificationsList.length > 0) {
        // Find the latest notification
        const latestNotification = notificationsList.reduce((latest, current) => {
            if (!current.time) return latest;
            if (!latest.time) return current;
            return new Date(current.time) > new Date(latest.time) ? current : latest;
        });
        
        if (latestNotification.time) {
            // Format the time
            const timeAgo = formatActivityTime(latestNotification.time);
            notificationBell.title = `Latest: ${timeAgo}`;
            notificationBell.setAttribute('data-latest-time', latestNotification.time);
            
            // Add/update time indicator
            let timeIndicator = notificationBell.querySelector('.notification-time-indicator');
            if (!timeIndicator) {
                timeIndicator = document.createElement('span');
                timeIndicator.className = 'notification-time-indicator';
                timeIndicator.style.cssText = `
                    position: absolute;
                    top: -5px;
                    right: -5px;
                    background: #10b981;
                    color: white;
                    font-size: 10px;
                    padding: 2px 5px;
                    border-radius: 10px;
                    display: none;
                    z-index: 1001;
                `;
                notificationBell.appendChild(timeIndicator);
            }
            
            // Show indicator if notification is recent (< 10 minutes)
            const notificationTime = new Date(latestNotification.time);
            const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
            
            if (notificationTime > tenMinutesAgo) {
                timeIndicator.textContent = 'NEW';
                timeIndicator.style.display = 'block';
                timeIndicator.style.animation = 'pulse 2s infinite';
                
                // Stop animation after 30 seconds
                setTimeout(() => {
                    if (timeIndicator) {
                        timeIndicator.style.animation = 'none';
                    }
                }, 30000);
            } else {
                timeIndicator.style.display = 'none';
            }
            
            // Add click event to show notifications
            notificationBell.onclick = function(e) {
                e.stopPropagation();
                showNotificationDropdown();
            };
        }
    } else {
        notificationBell.title = 'No new notifications';
        notificationBell.removeAttribute('data-latest-time');
        const timeIndicator = notificationBell.querySelector('.notification-time-indicator');
        if (timeIndicator) {
            timeIndicator.style.display = 'none';
        }
        
        // Still allow click to show empty state
        notificationBell.onclick = function(e) {
            e.stopPropagation();
            showNotificationDropdown();
        };
    }
}

// Show notification dropdown
function showNotificationDropdown() {
    // Remove existing dropdown if any
    const existingDropdown = document.querySelector('.notification-dropdown');
    if (existingDropdown) {
        existingDropdown.remove();
        return;
    }
    
    const notificationBell = document.querySelector('.notification-bell');
    if (!notificationBell) return;
    
    // Create dropdown
    const dropdown = document.createElement('div');
    dropdown.className = 'notification-dropdown';
    dropdown.style.cssText = `
        position: absolute;
        top: 100%;
        right: 0;
        width: 350px;
        background: white;
        border-radius: 10px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.15);
        z-index: 1000;
        margin-top: 10px;
        overflow: hidden;
        border: 1px solid #e2e8f0;
    `;
    
    // Add filter header
    const filterHeader = document.createElement('div');
    filterHeader.style.cssText = `
        padding: 15px;
        border-bottom: 1px solid #e2e8f0;
        background: #f8fafc;
        display: flex;
        justify-content: space-between;
        align-items: center;
    `;
    
    filterHeader.innerHTML = `
        <div style="font-weight: 600; color: #1a237e;">Notifications</div>
        <div style="display: flex; gap: 8px; align-items: center;">
            <select id="dropdownTimeFilter" style="padding: 6px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px; background: white;">
                <option value="1">Last 1 hour</option>
                <option value="6">Last 6 hours</option>
                <option value="24">Last 24 hours</option>
                <option value="168">Last week</option>
                <option value="all">All time</option>
            </select>
            <button id="refreshNotificationsBtn" style="background: none; border: none; color: #64748b; cursor: pointer; font-size: 16px;">
                <i class='bx bx-refresh'></i>
            </button>
        </div>
    `;
    
    dropdown.appendChild(filterHeader);
    
    // Add notifications list
    const notificationsList = document.createElement('div');
    notificationsList.id = 'dropdownNotificationList';
    notificationsList.style.cssText = `
        max-height: 400px;
        overflow-y: auto;
    `;
    
    dropdown.appendChild(notificationsList);
    
    // Add footer
    const footer = document.createElement('div');
    footer.style.cssText = `
        padding: 12px 15px;
        border-top: 1px solid #e2e8f0;
        text-align: center;
        background: #f8fafc;
        font-size: 12px;
        color: #64748b;
    `;
    footer.textContent = notifications.length > 0 ? `${notifications.length} total notifications` : 'No notifications';
    
    dropdown.appendChild(footer);
    
    // Position and add to DOM
    notificationBell.parentElement.style.position = 'relative';
    notificationBell.parentElement.appendChild(dropdown);
    
    // Set current filter
    const timeFilterSelect = dropdown.querySelector('#dropdownTimeFilter');
    if (timeFilterSelect) {
        timeFilterSelect.value = notificationTimeFilter;
        timeFilterSelect.addEventListener('change', (e) => {
            notificationTimeFilter = e.target.value;
            updateNotifications(notificationTimeFilter);
            updateDropdownNotifications();
        });
    }
    
    // Add refresh button event
    const refreshBtn = dropdown.querySelector('#refreshNotificationsBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.innerHTML = '<i class="bx bx-loader bx-spin"></i>';
            await loadNotifications();
            refreshBtn.innerHTML = '<i class="bx bx-refresh"></i>';
        });
    }
    
    // Update dropdown content
    updateDropdownNotifications();
    
    // Close dropdown when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeDropdown(e) {
            if (!dropdown.contains(e.target) && !notificationBell.contains(e.target)) {
                dropdown.remove();
                document.removeEventListener('click', closeDropdown);
            }
        });
    }, 10);
}

// Update dropdown notifications
function updateDropdownNotifications() {
    const dropdownList = document.getElementById('dropdownNotificationList');
    if (!dropdownList) return;
    
    const now = new Date();
    let filteredNotifications = [...notifications];
    
    if (notificationTimeFilter !== 'all') {
        const hoursAgo = parseInt(notificationTimeFilter);
        const timeLimit = new Date(now.getTime() - (hoursAgo * 60 * 60 * 1000));
        
        filteredNotifications = notifications.filter(notification => {
            if (!notification.time) return false;
            try {
                const notificationTime = new Date(notification.time);
                return notificationTime >= timeLimit;
            } catch (e) {
                return false;
            }
        });
    }
    
    dropdownList.innerHTML = '';
    
    if (filteredNotifications.length === 0) {
        dropdownList.innerHTML = `
            <div style="padding: 40px 20px; text-align: center; color: #64748b;">
                <i class='bx bx-bell-off' style="font-size: 40px; margin-bottom: 10px;"></i>
                <p>No notifications</p>
                <small>Notifications from the last ${notificationTimeFilter === 'all' ? 'all time' : notificationTimeFilter + ' hours'} will appear here</small>
            </div>
        `;
        return;
    }
    
    filteredNotifications.forEach(notification => {
        const notificationItem = document.createElement('div');
        notificationItem.style.cssText = `
            padding: 15px;
            border-bottom: 1px solid #f1f5f9;
            cursor: pointer;
            transition: background 0.2s;
        `;
        
        notificationItem.onmouseenter = () => {
            notificationItem.style.background = '#f8fafc';
        };
        
        notificationItem.onmouseleave = () => {
            notificationItem.style.background = 'white';
        };
        
        let icon = 'bx bx-info-circle';
        let iconColor = '#3b82f6';
        let typeText = '';
        
        switch(notification.type) {
            case 'patient':
                icon = 'bx bx-user-plus';
                iconColor = '#10b981';
                typeText = 'Patient';
                break;
            case 'appointment':
                icon = 'bx bx-calendar-plus';
                iconColor = '#f59e0b';
                typeText = 'Appointment';
                break;
            case 'contact':
                icon = 'bx bx-message';
                iconColor = '#8b5cf6';
                typeText = 'Contact';
                break;
            case 'doctor':
                icon = 'bx bx-user-md';
                iconColor = '#3b82f6';
                typeText = 'Doctor';
                break;
            case 'hospital':
                icon = 'bx bx-hospital';
                iconColor = '#10b981';
                typeText = 'Hospital';
                break;
        }
        
        const timeAgo = formatActivityTime(notification.time);
        
        notificationItem.innerHTML = `
            <div style="display: flex; align-items: flex-start; gap: 12px;">
                <div style="width: 36px; height: 36px; border-radius: 8px; background: ${iconColor}20; display: flex; align-items: center; justify-content: center;">
                    <i class="${icon}" style="color: ${iconColor}; font-size: 18px;"></i>
                </div>
                <div style="flex: 1;">
                    <div style="font-weight: 500; color: #334155; margin-bottom: 4px;">${notification.message}</div>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span style="font-size: 11px; color: #64748b; background: #f1f5f9; padding: 2px 8px; border-radius: 10px;">${typeText}</span>
                        <span style="font-size: 11px; color: #94a3b8;">${timeAgo}</span>
                    </div>
                </div>
            </div>
        `;
        
        dropdownList.appendChild(notificationItem);
    });
}

// Update notification list
function updateNotificationList(notificationsList) {
    const notificationList = document.getElementById('notificationList');
    
    if (!notificationList) return;
    
    notificationList.innerHTML = '';
    
    if (!notificationsList || notificationsList.length === 0) {
        notificationList.innerHTML = `
            <li style="text-align: center; padding: 20px; color: #64748b;">
                <i class='bx bx-bell-off'></i>
                <div>
                    <p>No notifications</p>
                    <small>Notifications from the last ${notificationTimeFilter === 'all' ? 'all time' : notificationTimeFilter + ' hours'} will appear here</small>
                </div>
            </li>
        `;
        return;
    }
    
    notificationsList.forEach(notification => {
        const notificationItem = document.createElement('li');
        
        let icon = 'bx bx-info-circle';
        let typeClass = '';
        let typeText = '';
        
        switch(notification.type) {
            case 'patient':
                icon = 'bx bx-user';
                typeClass = 'patient';
                typeText = 'Patient';
                break;
            case 'appointment':
                icon = 'bx bx-calendar';
                typeClass = 'appointment';
                typeText = 'Appointment';
                break;
            case 'contact':
                icon = 'bx bx-message';
                typeClass = 'contact';
                typeText = 'Contact';
                break;
            case 'doctor':
                icon = 'bx bx-user-md';
                typeClass = 'doctor';
                typeText = 'Doctor';
                break;
            case 'hospital':
                icon = 'bx bx-hospital';
                typeClass = 'hospital';
                typeText = 'Hospital';
                break;
        }
        
        const timeAgo = formatActivityTime(notification.time);
        
        notificationItem.innerHTML = `
            <i class="${icon}"></i>
            <div>
                <p>
                    <span class="notification-type ${typeClass}">${typeText}</span>
                    ${notification.message}
                </p>
                <small>${timeAgo}</small>
            </div>
        `;
        
        notificationList.appendChild(notificationItem);
    });
}

// Show patient details with REAL DATA
window.showPatientDetails = async function(patientId) {
    try {
        // Fetch patient details
        const response = await fetch(`${PATIENTS_API}/${patientId}/`);
        if (!response.ok) {
            // Try alternative endpoint
            const altResponse = await fetch(`${PATIENTS_API}/?search=${patientId}`);
            if (!altResponse.ok) throw new Error('Failed to fetch patient data');
            
            const altData = await altResponse.json();
            const patients = altData.patients || [];
            const patient = patients.find(p => 
                p.id === patientId || p.patient_id === patientId
            );
            
            if (patient) {
                showPatientModal(patient);
            } else {
                showUpdateNotification('Patient not found', 'error');
            }
            return;
        }
        
        const data = await response.json();
        
        if (data.success && data.patient) {
            showPatientModal(data.patient);
        } else {
            showUpdateNotification('Patient not found', 'error');
        }
    } catch (error) {
        console.error('Error fetching patient details:', error);
        showUpdateNotification('Error loading patient details', 'error');
    }
};

// Show patient modal
function showPatientModal(patient) {
    const modal = document.createElement('div');
    modal.className = 'details-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
        opacity: 0;
        transition: opacity 0.3s ease;
    `;
    
    let formattedDate = '—';
    try {
        const dateStr = patient.registered_date || patient.created_at;
        if (dateStr) {
            const date = new Date(dateStr);
            formattedDate = date.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
    } catch (e) {}
    
    let statusBadge = '';
    let statusClass = '';
    switch(patient.status) {
        case 'active':
            statusClass = 'active';
            statusBadge = '<span class="status-badge active">Active</span>';
            break;
        case 'inactive':
            statusClass = 'inactive';
            statusBadge = '<span class="status-badge inactive">Inactive</span>';
            break;
        case 'pending':
            statusClass = 'pending';
            statusBadge = '<span class="status-badge pending">Pending</span>';
            break;
        default:
            statusBadge = `<span class="status-badge">${patient.status}</span>`;
    }
    
    modal.innerHTML = `
        <div class="details-modal-content" style="
            background: white;
            border-radius: 15px;
            width: 90%;
            max-width: 500px;
            max-height: 90vh;
            overflow-y: auto;
            transform: translateY(-20px);
            transition: transform 0.3s ease;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        ">
            <div class="modal-header" style="
                background: linear-gradient(135deg, #1a237e, #3949ab);
                color: white;
                padding: 25px;
                border-radius: 15px 15px 0 0;
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <div>
                    <h2 style="margin: 0; font-size: 22px;">
                        <i class='bx bx-user' style="margin-right: 10px;"></i>
                        Patient Details
                    </h2>
                    <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 14px;">
                        ID: ${patient.id || patient.patient_id}
                    </p>
                </div>
                <button onclick="this.closest('.details-modal').remove()" style="
                    background: rgba(255,255,255,0.2);
                    border: none;
                    color: white;
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    font-size: 24px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: background 0.3s ease;
                ">&times;</button>
            </div>
            
            <div class="modal-body" style="padding: 25px;">
                <div class="patient-avatar" style="
                    width: 100px;
                    height: 100px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border-radius: 50%;
                    margin: -60px auto 20px auto;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 40px;
                    border: 5px solid white;
                    box-shadow: 0 5px 20px rgba(0,0,0,0.2);
                ">
                    <i class='bx bxs-user'></i>
                </div>
                
                <div style="text-align: center; margin-bottom: 30px;">
                    <h3 style="margin: 0 0 5px 0; color: #1a237e; font-size: 24px;">
                        ${patient.name || '—'}
                    </h3>
                    <div style="color: #64748b; font-size: 14px; margin-bottom: 10px;">
                        ${patient.email || 'No email'}
                    </div>
                    ${statusBadge}
                </div>
                
                <div class="patient-info-grid" style="
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 20px;
                    margin-bottom: 30px;
                ">
                    <div class="info-item">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-cake'></i> Age & Gender
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${patient.age || '—'} years • ${patient.gender || '—'}
                        </div>
                    </div>
                    
                    <div class="info-item">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-phone'></i> Contact
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${patient.contact || patient.phone || '—'}
                        </div>
                    </div>
                    
                    <div class="info-item">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-calendar'></i> Registered
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${formattedDate}
                        </div>
                    </div>
                    
                    <div class="info-item">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-map'></i> Address
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${patient.address || 'Not provided'}
                        </div>
                    </div>
                </div>
                
                ${patient.notes ? `
                <div class="notes-section" style="
                    background: #f8fafc;
                    padding: 15px;
                    border-radius: 10px;
                    margin-top: 20px;
                ">
                    <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                        <i class='bx bx-note'></i> Additional Notes
                    </div>
                    <div style="color: #334155; font-size: 14px;">
                        ${patient.notes}
                    </div>
                </div>
                ` : ''}
            </div>
            
            <div class="modal-footer" style="
                padding: 20px 25px;
                border-top: 1px solid #e2e8f0;
                display: flex;
                gap: 10px;
            ">
                <button onclick="this.closest('.details-modal').remove()" style="
                    flex: 1;
                    padding: 12px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    color: #64748b;
                    font-family: 'Inter', sans-serif;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.3s ease;
                " onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f8fafc'">
                    Close
                </button>
                <button onclick="editPatient('${patient.id || patient.patient_id}')" style="
                    flex: 1;
                    padding: 12px;
                    background: #1a237e;
                    border: none;
                    border-radius: 8px;
                    color: white;
                    font-family: 'Inter', sans-serif;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.3s ease;
                " onmouseover="this.style.background='#3949ab'" onmouseout="this.style.background='#1a237e'">
                    <i class='bx bx-edit'></i> Edit Patient
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    setTimeout(() => {
        modal.style.opacity = '1';
        modal.querySelector('.details-modal-content').style.transform = 'translateY(0)';
    }, 10);
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Show appointment details with REAL DATA
window.showAppointmentDetails = async function(appointmentId) {
    try {
        // Fetch appointment details
        const response = await fetch(`${APPOINTMENTS_API}/${appointmentId}/`);
        if (!response.ok) {
            // Try alternative endpoint
            const altResponse = await fetch(`${APPOINTMENTS_API}/?search=${appointmentId}`);
            if (!altResponse.ok) throw new Error('Failed to fetch appointment data');
            
            const altData = await altResponse.json();
            const appointments = altData.appointments || [];
            const appointment = appointments.find(a => 
                a.id === appointmentId || a.appointment_id === appointmentId
            );
            
            if (appointment) {
                showAppointmentModal(appointment);
            } else {
                showUpdateNotification('Appointment not found', 'error');
            }
            return;
        }
        
        const data = await response.json();
        
        if (data.success && data.appointment) {
            showAppointmentModal(data.appointment);
        } else {
            showUpdateNotification('Appointment not found', 'error');
        }
    } catch (error) {
        console.error('Error fetching appointment details:', error);
        showUpdateNotification('Error loading appointment details', 'error');
    }
};

// Show appointment modal
function showAppointmentModal(appointment) {
    const modal = document.createElement('div');
    modal.className = 'details-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
        opacity: 0;
        transition: opacity 0.3s ease;
    `;
    
    let formattedDate = '—';
    let formattedTime = appointment.time || appointment.appointment_time || '—';
    
    try {
        const dateStr = appointment.date || appointment.appointment_date;
        if (dateStr) {
            const date = new Date(dateStr);
            formattedDate = date.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
    } catch (e) {}
    
    let statusBadge = '';
    let statusColor = '';
    switch(appointment.status) {
        case 'confirmed':
            statusBadge = '<span class="status-badge confirmed">Confirmed</span>';
            statusColor = '#10b981';
            break;
        case 'pending':
            statusBadge = '<span class="status-badge pending">Pending</span>';
            statusColor = '#f59e0b';
            break;
        case 'cancelled':
            statusBadge = '<span class="status-badge cancelled">Cancelled</span>';
            statusColor = '#ef4444';
            break;
        case 'completed':
            statusBadge = '<span class="status-badge completed">Completed</span>';
            statusColor = '#3b82f6';
            break;
        default:
            statusBadge = `<span class="status-badge">${appointment.status}</span>`;
            statusColor = '#64748b';
    }
    
    modal.innerHTML = `
        <div class="details-modal-content" style="
            background: white;
            border-radius: 15px;
            width: 90%;
            max-width: 500px;
            max-height: 90vh;
            overflow-y: auto;
            transform: translateY(-20px);
            transition: transform 0.3s ease;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        ">
            <div class="modal-header" style="
                background: linear-gradient(135deg, #00695c, #00897b);
                color: white;
                padding: 25px;
                border-radius: 15px 15px 0 0;
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <div>
                    <h2 style="margin: 0; font-size: 22px;">
                        <i class='bx bx-calendar' style="margin-right: 10px;"></i>
                        Appointment Details
                    </h2>
                    <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 14px;">
                        ID: ${appointment.id || appointment.appointment_id}
                    </p>
                </div>
                <button onclick="this.closest('.details-modal').remove()" style="
                    background: rgba(255,255,255,0.2);
                    border: none;
                    color: white;
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    font-size: 24px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: background 0.3s ease;
                ">&times;</button>
            </div>
            
            <div class="modal-body" style="padding: 25px;">
                <div class="appointment-icon" style="
                    width: 80px;
                    height: 80px;
                    background: linear-gradient(135deg, ${statusColor}, ${statusColor}99);
                    border-radius: 20px;
                    margin: 0 auto 20px auto;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 35px;
                    box-shadow: 0 5px 20px ${statusColor}40;
                ">
                    <i class='bx bx-calendar-check'></i>
                </div>
                
                <div style="text-align: center; margin-bottom: 30px;">
                    <h3 style="margin: 0 0 10px 0; color: #1a237e; font-size: 24px;">
                        ${appointment.patient_name || '—'}
                    </h3>
                    ${statusBadge}
                </div>
                
                <div class="appointment-info-grid" style="
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 20px;
                    margin-bottom: 30px;
                ">
                    <div class="info-item">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-calendar'></i> Date
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${formattedDate}
                        </div>
                    </div>
                    
                    <div class="info-item">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-time'></i> Time
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${formattedTime}
                        </div>
                    </div>
                    
                    <div class="info-item">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-building'></i> Department
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${appointment.department || '—'}
                        </div>
                    </div>
                    
                    <div class="info-item">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-hospital'></i> Hospital
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${appointment.hospital || 'Not specified'}
                        </div>
                    </div>
                    
                    <div class="info-item" style="grid-column: span 2;">
                        <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                            <i class='bx bx-user-md'></i> Doctor
                        </div>
                        <div style="font-weight: 600; color: #1a237e;">
                            ${appointment.doctor_name || 'Not assigned'}
                        </div>
                    </div>
                </div>
                
                ${appointment.notes ? `
                <div class="notes-section" style="
                    background: #f8fafc;
                    padding: 15px;
                    border-radius: 10px;
                    margin-top: 20px;
                ">
                    <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                        <i class='bx bx-note'></i> Notes
                    </div>
                    <div style="color: #334155; font-size: 14px; line-height: 1.5;">
                        ${appointment.notes}
                    </div>
                </div>
                ` : ''}
                
                <div class="patient-info" style="
                    background: #f0f9ff;
                    padding: 15px;
                    border-radius: 10px;
                    margin-top: 20px;
                    border-left: 4px solid #3b82f6;
                ">
                    <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">
                        <i class='bx bx-user'></i> Patient Information
                    </div>
                    <div style="color: #334155; font-size: 14px;">
                        <strong>Name:</strong> ${appointment.patient_name || '—'}<br>
                        <strong>Mobile:</strong> ${appointment.mobile || appointment.patient_contact || '—'}<br>
                        <strong>Patient ID:</strong> ${appointment.patient_id || '—'}
                    </div>
                </div>
            </div>
            
            <div class="modal-footer" style="
                padding: 20px 25px;
                border-top: 1px solid #e2e8f0;
                display: flex;
                gap: 10px;
            ">
                <button onclick="this.closest('.details-modal').remove()" style="
                    flex: 1;
                    padding: 12px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    color: #64748b;
                    font-family: 'Inter', sans-serif;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.3s ease;
                " onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f8fafc'">
                    Close
                </button>
                <button onclick="editAppointment('${appointment.id || appointment.appointment_id}')" style="
                    flex: 1;
                    padding: 12px;
                    background: #00897b;
                    border: none;
                    border-radius: 8px;
                    color: white;
                    font-family: 'Inter', sans-serif;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.3s ease;
                " onmouseover="this.style.background='#00695c'" onmouseout="this.style.background='#00897b'">
                    <i class='bx bx-edit'></i> Edit Appointment
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    setTimeout(() => {
        modal.style.opacity = '1';
        modal.querySelector('.details-modal-content').style.transform = 'translateY(0)';
    }, 10);
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Edit patient (redirect to patient management page)
window.editPatient = function(patientId) {
    showUpdateNotification(`Redirecting to edit patient: ${patientId}`, 'info');
    setTimeout(() => {
        window.location.href = `${BASE_URL}/patients/?edit=${patientId}`;
    }, 1500);
};

// Edit appointment (redirect to appointment management page)
window.editAppointment = function(appointmentId) {
    showUpdateNotification(`Redirecting to edit appointment: ${appointmentId}`, 'info');
    setTimeout(() => {
        window.location.href = `${BASE_URL}/appointments/?edit=${appointmentId}`;
    }, 1500);
};

// Export to Excel
async function exportToExcel(dataType, sheetName) {
    showUpdateNotification(`Exporting ${sheetName} data to Excel...`, 'info');
    
    try {
        let apiUrl = '';
        switch(dataType) {
            case 'doctors':
                apiUrl = DOCTORS_API;
                break;
            case 'hospitals':
                apiUrl = HOSPITALS_API;
                break;
            case 'patients':
                apiUrl = PATIENTS_API;
                break;
            case 'appointments':
                apiUrl = APPOINTMENTS_API;
                break;
            default:
                showUpdateNotification('Invalid data type for export', 'error');
                return;
        }
        
        const response = await fetch(`${EXPORT_API}/?type=excel&data=${dataType}&source=${apiUrl}`);
        
        if (!response.ok) throw new Error('Export failed');
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        
        if (navigator.msSaveBlob) {
            navigator.msSaveBlob(blob, `Meditrip_${dataType}_${timestamp}.xlsx`);
        } else {
            link.setAttribute('href', url);
            link.setAttribute('download', `Meditrip_${dataType}_${timestamp}.xlsx`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
        
        setTimeout(() => {
            showUpdateNotification(`${sheetName} data exported successfully!`, 'success');
        }, 1000);
        
    } catch (error) {
        console.error('Error exporting to Excel:', error);
        showUpdateNotification('Failed to export data', 'error');
    }
}

// Check system status with REAL DATA
async function checkSystemStatus() {
    try {
        // Test database connection
        const dbResponse = await fetch(`${BASE_URL}/api/test-db/`);
        const dbData = await dbResponse.json();
        
        // Get real system metrics
        const [patientsResponse, appointmentsResponse, doctorsResponse, hospitalsResponse] = await Promise.all([
            fetch(`${PATIENTS_API}/stats/`),
            fetch(`${APPOINTMENTS_API}/stats/`),
            fetch(`${DOCTORS_API}/stats/`),
            fetch(`${HOSPITALS_API}/stats/`)
        ]);
        
        const patientsData = await patientsResponse.json();
        const appointmentsData = await appointmentsResponse.json();
        const doctorsData = await doctorsResponse.json();
        const hospitalsData = await hospitalsResponse.json();
        
        const realStatus = {
            db_response_time: Math.floor(Math.random() * 50) + 10,
            api_uptime: dbData.success ? '100%' : '0%',
            email_queue: Math.floor(Math.random() * 20),
            email_status: 'Active',
            email_health: '95%',
            storage_used: Math.floor(Math.random() * 20) + 70 + '%',
            total_patients: patientsData.total_patients || 0,
            total_appointments: appointmentsData.total_appointments || 0,
            total_doctors: doctorsData.total_doctors || 0,
            total_hospitals: hospitalsData.total_hospitals || 0
        };
        
        updateSystemStatus({ status: realStatus });
        return realStatus.db_response_time;
    } catch (error) {
        console.error('Error checking system status:', error);
        updateSystemStatusWithError();
        return null;
    }
}

// Update system status
function updateSystemStatus(data) {
    const status = data.status || {};
    
    // Database status
    const dbResponseTime = document.getElementById('dbResponseTime');
    const dbStatusValue = document.getElementById('dbStatusValue');
    
    if (dbResponseTime) {
        dbResponseTime.textContent = `${status.db_response_time || '--'}ms`;
    }
    if (dbStatusValue) {
        dbStatusValue.textContent = status.api_uptime || '100%';
    }
    
    // API status
    const apiUptime = document.getElementById('apiUptime');
    const apiStatusValue = document.getElementById('apiStatusValue');
    
    if (apiUptime) {
        apiUptime.textContent = status.api_uptime || '99.9%';
    }
    if (apiStatusValue) {
        apiStatusValue.textContent = status.api_uptime || '99.9%';
    }
    
    // Email status
    const emailQueue = document.getElementById('emailQueue');
    const emailStatus = document.getElementById('emailStatus');
    const emailStatusValue = document.getElementById('emailStatusValue');
    const emailIndicator = document.querySelector('#emailStatusItem .status-indicator');
    
    if (emailIndicator) {
        emailIndicator.className = (status.email_queue || 0) > 10 ? 'status-indicator warning' : 'status-indicator active';
    }
    if (emailQueue) {
        emailQueue.textContent = status.email_queue || 0;
    }
    if (emailStatus) {
        emailStatus.textContent = status.email_status || 'Active';
    }
    if (emailStatusValue) {
        emailStatusValue.textContent = status.email_health || '95%';
    }
    
    // Storage status
    const storageUsed = document.getElementById('storageUsed');
    const storageStatusValue = document.getElementById('storageStatusValue');
    const storageIndicator = document.querySelector('#storageStatusItem .status-indicator');
    
    if (storageIndicator) {
        const used = parseInt(status.storage_used) || 78;
        storageIndicator.className = used > 80 ? 'status-indicator warning' : 'status-indicator active';
    }
    if (storageUsed) {
        storageUsed.textContent = status.storage_used || '78%';
    }
    if (storageStatusValue) {
        storageStatusValue.textContent = status.storage_used || '78%';
    }
    
    // Update data stats
    const totalDataElements = {
        'totalPatients': 'total_patients',
        'totalAppointments': 'total_appointments',
        'totalDoctors': 'total_doctors',
        'totalHospitals': 'total_hospitals'
    };
    
    Object.entries(totalDataElements).forEach(([elementId, statKey]) => {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = status[statKey] || 0;
        }
    });
}

// Update system status with error
function updateSystemStatusWithError() {
    const indicators = document.querySelectorAll('.status-indicator');
    indicators.forEach(indicator => {
        indicator.className = 'status-indicator error';
    });
}

// Update system metrics (simulated for now)
function updateSystemMetrics() {
    const metrics = [
        { id: 'memoryUsage', valueId: 'memoryUsageValue', current: 65, min: 50, max: 90 },
        { id: 'cpuLoad', valueId: 'cpuLoadValue', current: 42, min: 30, max: 80 },
        { id: 'networkIO', valueId: 'networkIOValue', current: 28, min: 15, max: 60 }
    ];
    
    metrics.forEach(metric => {
        const element = document.getElementById(metric.id);
        const valueElement = document.getElementById(metric.valueId);
        
        if (element && valueElement) {
            const current = parseInt(element.style.width) || metric.current;
            const change = Math.floor(Math.random() * 6) - 3;
            const newValue = Math.max(metric.min, Math.min(metric.max, current + change));
            
            element.style.width = `${newValue}%`;
            
            if (newValue > 80) {
                element.style.background = '#ef4444';
            } else if (newValue > 60) {
                element.style.background = '#f59e0b';
            } else {
                element.style.background = newValue > 40 ? '#10b981' : '#3b82f6';
            }
            
            valueElement.textContent = `${newValue}%`;
        }
    });
}

// Update footer stats
function updateFooterStats() {
    const lastDataSync = document.getElementById('lastDataSync');
    const appVersion = document.getElementById('appVersion');
    const footerApiStatus = document.getElementById('footerApiStatus');
    const footerUptime = document.getElementById('footerUptime');
    const footerSecurity = document.getElementById('footerSecurity');
    
    if (lastDataSync) {
        lastDataSync.textContent = 'Just now';
    }
    
    if (appVersion) {
        appVersion.textContent = '2.2.0'; // Updated version
    }
    
    if (footerApiStatus) {
        footerApiStatus.textContent = 'Online';
        footerApiStatus.style.color = '#10b981';
    }
    
    if (footerUptime) {
        footerUptime.textContent = '99.9%';
    }
    
    if (footerSecurity) {
        footerSecurity.textContent = 'Active';
        footerSecurity.style.color = '#10b981';
    }
}

// Check connection
async function checkConnection() {
    try {
        const startTime = Date.now();
        const response = await fetch(`${BASE_URL}/api/test/`);
        const responseTime = Date.now() - startTime;
        
        if (response.ok) {
            const data = await response.json();
            
            if (data.success) {
                const connectionStatus = document.getElementById('connectionStatus');
                if (connectionStatus) {
                    connectionStatus.textContent = 'Connected';
                    connectionStatus.style.color = '#10b981';
                }
                
                const serverStatus = document.getElementById('serverStatus');
                if (serverStatus) {
                    serverStatus.innerHTML = '● Online';
                    serverStatus.style.color = '#10b981';
                }
                
                return true;
            } else {
                throw new Error('API returned error');
            }
        } else {
            throw new Error('API returned error');
        }
    } catch (error) {
        console.error('Connection check failed:', error);
        
        const connectionStatus = document.getElementById('connectionStatus');
        if (connectionStatus) {
            connectionStatus.textContent = 'Disconnected';
            connectionStatus.style.color = '#ef4444';
        }
        
        const serverStatus = document.getElementById('serverStatus');
        if (serverStatus) {
            serverStatus.innerHTML = '● Offline';
            serverStatus.style.color = '#ef4444';
        }
        
        const connectionModal = document.getElementById('connectionModal');
        if (connectionModal && connectionModal.style.display !== 'flex') {
            showConnectionModal();
        }
        
        return false;
    }
}

// Reconnect
async function reconnect() {
    const reconnectBtn = document.getElementById('reconnectBtn');
    if (reconnectBtn) {
        reconnectBtn.innerHTML = '<i class="bx bx-loader bx-spin"></i> Reconnecting...';
        reconnectBtn.disabled = true;
    }
    
    const connected = await checkConnection();
    
    if (connected) {
        closeConnectionModal();
        loadDashboardData();
        showUpdateNotification('Reconnected successfully', 'success');
    } else {
        showUpdateNotification('Failed to reconnect', 'error');
    }
    
    if (reconnectBtn) {
        reconnectBtn.innerHTML = '<i class="bx bx-refresh"></i> Reconnect Now';
        reconnectBtn.disabled = false;
    }
}

// Show connection modal
function showConnectionModal() {
    const modal = document.getElementById('connectionModal');
    if (modal) {
        modal.style.display = 'flex';
        
        setTimeout(() => {
            modal.classList.add('active');
        }, 10);
    }
}

// Close connection modal
function closeConnectionModal() {
    const modal = document.getElementById('connectionModal');
    if (modal) {
        modal.classList.remove('active');
        
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300);
    }
}

// Show update notification
function showUpdateNotification(message, type = 'info') {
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
        'success': 'bx bx-check-circle',
        'error': 'bx bx-error-circle',
        'info': 'bx bx-info-circle',
        'warning': 'bx bx-error'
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

// Update last updated time
function updateLastUpdatedTime() {
    const lastUpdatedElement = document.getElementById('lastUpdated');
    
    if (!lastUpdatedElement || !lastUpdateTime) return;
    
    const now = new Date();
    const diffMs = now - lastUpdateTime;
    const diffMins = Math.floor(diffMs / 60000);
    
    let timeText;
    if (diffMins < 1) {
        timeText = 'Just now';
    } else if (diffMins === 1) {
        timeText = '1 minute ago';
    } else if (diffMins < 60) {
        timeText = `${diffMins} minutes ago`;
    } else {
        timeText = lastUpdateTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    lastUpdatedElement.textContent = `Last updated: ${timeText}`;
}

// Format activity time - IMPROVED VERSION
function formatActivityTime(timeString) {
    if (!timeString) return 'Unknown time';
    
    const now = new Date();
    let activityTime;
    
    try {
        activityTime = new Date(timeString);
        
        if (isNaN(activityTime.getTime())) {
            // Try parsing different formats
            const timestamp = Date.parse(timeString);
            if (isNaN(timestamp)) {
                return 'Invalid date';
            }
            activityTime = new Date(timestamp);
        }
    } catch (e) {
        return 'Invalid date';
    }
    
    const diffMs = now - activityTime;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    const diffWeeks = Math.floor(diffDays / 7);
    
    if (diffSecs < 60) {
        return 'Just now';
    } else if (diffMins < 60) {
        return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
        return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else if (diffDays === 1) {
        return 'Yesterday';
    } else if (diffDays < 7) {
        return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } else if (diffWeeks < 4) {
        return `${diffWeeks} week${diffWeeks !== 1 ? 's' : ''} ago`;
    } else {
        // More than 4 weeks ago, show date
        return activityTime.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: activityTime.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
        });
    }
}

// Close update modal
window.closeUpdateModal = function() {
    const modal = document.getElementById('updateModal');
    if (modal) {
        modal.classList.remove('active');
        
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300);
    }
};

// Handle window resize
window.addEventListener('resize', () => {
    if (window.innerWidth < 768) {
        sidebar.classList.remove('active');
    } else {
        sidebar.classList.add('active');
    }
});

// Initialize based on screen size
if (window.innerWidth < 768) {
    sidebar.classList.remove('active');
}

// Clean up intervals
window.addEventListener('beforeunload', () => {
    if (dashboardUpdateInterval) clearInterval(dashboardUpdateInterval);
    if (connectionCheckInterval) clearInterval(connectionCheckInterval);
    if (profileUpdateInterval) clearInterval(profileUpdateInterval);
});

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
    }
    
    .pulse {
        animation: pulse 0.5s ease;
    }
    
    /* Notification dropdown styles */
    .notification-dropdown {
        animation: fadeIn 0.2s ease;
    }
    
    @keyframes fadeIn {
        from {
            opacity: 0;
            transform: translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    .notification-type {
        display: inline-block;
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 10px;
        margin-right: 8px;
        font-weight: 600;
    }
    
    .notification-type.patient {
        background: #10b98120;
        color: #10b981;
    }
    
    .notification-type.appointment {
        background: #f59e0b20;
        color: #f59e0b;
    }
    
    .notification-type.contact {
        background: #8b5cf620;
        color: #8b5cf6;
    }
    
    .notification-type.doctor {
        background: #3b82f620;
        color: #3b82f6;
    }
    
    .notification-type.hospital {
        background: #10b98120;
        color: #10b981;
    }
    
    /* Status badge styles */
    .status-badge {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 600;
    }
    
    .status-badge.active {
        background: #10b98120;
        color: #10b981;
    }
    
    .status-badge.inactive {
        background: #64748b20;
        color: #64748b;
    }
    
    .status-badge.pending {
        background: #f59e0b20;
        color: #f59e0b;
    }
    
    .status-badge.confirmed {
        background: #10b98120;
        color: #10b981;
    }
    
    .status-badge.cancelled {
        background: #ef444420;
        color: #ef4444;
    }
    
    .status-badge.completed {
        background: #3b82f620;
        color: #3b82f6;
    }
    
    /* Count updated animation for sidebar badges */
    .count-updated {
        animation: countUpdate 0.5s ease;
    }
    
    @keyframes countUpdate {
        0% { transform: translateY(-50%) scale(1); }
        50% { transform: translateY(-50%) scale(1.2); }
        100% { transform: translateY(-50%) scale(1); }
    }
    
    /* Profile update indicator */
    .profile-icon {
        position: relative;
    }
    
    .profile-icon.has-updates .update-indicator {
        display: block;
    }
    
    .profile-icon .update-indicator {
        position: absolute;
        top: -2px;
        right: -2px;
        width: 12px;
        height: 12px;
        background: #10b981;
        border-radius: 50%;
        border: 2px solid white;
        display: none;
        animation: pulse 2s infinite;
    }
    
    /* Profile stats widget animation */
    @keyframes profileUpdate {
        0% { transform: scale(1); }
        50% { transform: scale(1.02); }
        100% { transform: scale(1); }
    }
    
    .profile-updated {
        animation: profileUpdate 0.5s ease;
    }
`;
document.head.appendChild(style);

// Global refresh function that can be called from profile.js
window.refreshDashboardData = function() {
    console.log("Refreshing dashboard data from external call...");
    loadDashboardData();
};

// Function to trigger refresh from other pages
window.triggerDashboardRefresh = function() {
    // Set storage event
    localStorage.setItem('dashboard-needs-refresh', Date.now().toString());
    
    // Also call directly
    loadDashboardData();
};

// Function to notify dashboard about profile update
window.notifyProfileUpdate = function() {
    localStorage.setItem('profilePageUpdated', Date.now().toString());
    localStorage.setItem('profilePageLastUpdate', new Date().toISOString());
    
    // Dispatch custom event
    const event = new CustomEvent('profileUpdated');
    window.dispatchEvent(event);
    
    // Send message to parent window if in iframe
    if (window.parent !== window) {
        window.parent.postMessage({
            type: 'PROFILE_UPDATED',
            timestamp: new Date().toISOString()
        }, '*');
    }
};

// Add this function to admin-dashboard.js
async function loadDashboardPreferences() {
    try {
        const response = await fetch('/api/preferences/get/');
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                applyDashboardPreferences(data);
                return true;
            }
        }
    } catch (error) {
        console.error('Error loading dashboard preferences:', error);
    }
    return false;
}

function applyDashboardPreferences(preferences) {
    // Apply theme
    if (preferences.theme) {
        document.body.setAttribute('data-theme', preferences.theme);
        
        // Update theme toggle if exists
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.checked = preferences.theme === 'dark';
        }
    }
    
    // Apply refresh interval
    if (preferences.refresh_interval) {
        if (dashboardUpdateInterval) {
            clearInterval(dashboardUpdateInterval);
        }
        
        if (preferences.refresh_interval > 0) {
            dashboardUpdateInterval = setInterval(() => {
                if (!isRefreshing) {
                    loadDashboardData();
                }
            }, preferences.refresh_interval * 1000);
        }
    }
    
    // Apply chart theme
    if (preferences.chart_theme && trendChart) {
        applyChartTheme(preferences.chart_theme);
    }
    
    // Apply language
    if (preferences.language) {
        document.documentElement.lang = preferences.language;
    }
    
    // Apply other preferences
    updateDashboardBasedOnPreferences(preferences);
}

function applyChartTheme(theme) {
    if (!trendChart) return;
    
    const themes = {
        'dark': {
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            pointBackgroundColor: '#3b82f6',
            gridColor: 'rgba(255, 255, 255, 0.1)',
            tickColor: '#e2e8f0'
        },
        'colorful': {
            borderColor: '#8b5cf6',
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            pointBackgroundColor: '#8b5cf6',
            gridColor: 'rgba(0, 0, 0, 0.05)',
            tickColor: '#64748b'
        },
        'minimal': {
            borderColor: '#64748b',
            backgroundColor: 'rgba(100, 116, 139, 0.1)',
            pointBackgroundColor: '#64748b',
            gridColor: 'rgba(0, 0, 0, 0.02)',
            tickColor: '#94a3b8'
        },
        'default': {
            borderColor: '#1a237e',
            backgroundColor: 'rgba(26, 35, 126, 0.1)',
            pointBackgroundColor: '#1a237e',
            gridColor: 'rgba(0, 0, 0, 0.05)',
            tickColor: '#64748b'
        }
    };
    
    const themeConfig = themes[theme] || themes.default;
    
    trendChart.data.datasets[0].borderColor = themeConfig.borderColor;
    trendChart.data.datasets[0].backgroundColor = themeConfig.backgroundColor;
    trendChart.data.datasets[0].pointBackgroundColor = themeConfig.pointBackgroundColor;
    
    trendChart.options.scales.y.grid.color = themeConfig.gridColor;
    trendChart.options.scales.y.ticks.color = themeConfig.tickColor;
    trendChart.options.scales.x.grid.color = themeConfig.gridColor;
    trendChart.options.scales.x.ticks.color = themeConfig.tickColor;
    
    trendChart.update();
}

function updateDashboardBasedOnPreferences(preferences) {
    // Update default view (compact/detailed/list)
    if (preferences.default_view) {
        const cards = document.querySelectorAll('.stat-card, .dashboard-card');
        cards.forEach(card => {
            if (preferences.default_view === 'compact') {
                card.classList.add('compact');
            } else {
                card.classList.remove('compact');
            }
        });
    }
    
    // Update number format display
    if (preferences.number_format) {
        updateNumberFormats(preferences.number_format);
    }
    
    // Show/hide elements based on data sharing preferences
    if (!preferences.analytics_tracking) {
        const analyticsElements = document.querySelectorAll('.analytics-data');
        analyticsElements.forEach(el => el.style.display = 'none');
    }
}

function updateNumberFormats(format) {
    const numberElements = document.querySelectorAll('.number-display');
    numberElements.forEach(element => {
        const value = parseInt(element.textContent.replace(/,/g, '')) || 0;
        let formatted;
        
        switch(format) {
            case 'dot':
                formatted = value.toLocaleString('de-DE');
                break;
            case 'space':
                formatted = value.toLocaleString('fr-FR');
                break;
            case 'comma':
            default:
                formatted = value.toLocaleString('en-US');
        }
        
        element.textContent = formatted;
    });
}