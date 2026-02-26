// Patient Management Script - No Login Required
console.log("Patient management script loaded.");

// API Configuration
const BASE_URL = window.location.origin;
const PATIENTS_API = `${BASE_URL}/api/patients`;
const APPOINTMENTS_API = `${BASE_URL}/api/appointments`;
const CONTACTS_API = `${BASE_URL}/api/contacts`;
const EXPORT_API = `${BASE_URL}/api/export`;

// DOM Elements
const loadingScreen = document.getElementById('loadingScreen');
const mainContent = document.getElementById('mainContent');
const patientTableBody = document.getElementById('patientTableBody');
const emptyState = document.getElementById('emptyState');
const patientModal = document.getElementById('patientModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const patientForm = document.getElementById('patientForm');
const modalTitle = document.getElementById('modalTitle');
const submitBtn = document.getElementById('submitBtn');
const addPatientBtn = document.getElementById('addPatientBtn');
const searchBar = document.getElementById('searchBar');
const statusFilter = document.getElementById('statusFilter');
const appointmentForm = document.getElementById('appointmentForm');
const appointmentList = document.getElementById('appointmentList');
const emptyAppointments = document.getElementById('emptyAppointments');
const prevPageBtn = document.getElementById('prevPage');
const nextPageBtn = document.getElementById('nextPage');
const pageInfo = document.getElementById('pageInfo');
const exportBtn = document.getElementById('exportBtn');
const deleteAllBtn = document.getElementById('deleteAllBtn');
const viewAllAppointments = document.getElementById('viewAllAppointments');

// Contact elements
const refreshContactsBtn = document.getElementById('refreshContacts');
const contactsTableBody = document.getElementById('contactsTableBody');
const emptyContacts = document.getElementById('emptyContacts');

// Appointment form elements
const appPatientNameInput = document.getElementById('appPatientName');
const appMobileInput = document.getElementById('appMobile');
const appointmentDateInput = document.getElementById('appointmentDate');
const appointmentTimeSelect = document.getElementById('appointmentTime');
const departmentSelect = document.getElementById('department');
const hospitalInput = document.getElementById('hospital');
const appointmentNotesTextarea = document.getElementById('appointmentNotes');

// Date Filter Elements
const dateFilter = document.getElementById('dateFilter');
const dateRangeFilter = document.getElementById('dateRangeFilter');
const clearDateFilter = document.getElementById('clearDateFilter');
const appointmentDateFilter = document.getElementById('appointmentDateFilter');
const appointmentStatusFilter = document.getElementById('appointmentStatusFilter');
const clearAppointmentFilters = document.getElementById('clearAppointmentFilters');
const contactDateFilter = document.getElementById('contactDateFilter');
const contactTypeFilter = document.getElementById('contactTypeFilter');
const contactStatusFilter = document.getElementById('contactStatusFilter');
const clearContactFilters = document.getElementById('clearContactFilters');

// Global variables
let currentPatientId = null;
let isEditMode = false;
let currentPage = 1;
let searchTerm = '';
let statusFilterValue = '';
let currentEditingAppointmentId = null;
let isAppointmentEditMode = false;

// Date filter variables
let patientDateFilterValue = '';
let patientDateRangeFilterValue = '';
let appointmentDateFilterValue = '';
let appointmentStatusFilterValue = '';
let contactDateFilterValue = '';
let contactTypeFilterValue = '';
let contactStatusFilterValue = '';

// ============ INITIALIZATION ============
if (loadingScreen && mainContent) {
    setTimeout(function() {
        loadingScreen.classList.add('hidden');
        
        setTimeout(function() {
            loadingScreen.style.display = 'none';
            mainContent.style.opacity = '1';
            mainContent.style.transform = 'translateY(0)';
            
            // Initialize with no date filter (show all appointments)
            loadPatients(1, '', '', '', '');
            loadAppointments('', ''); // No date filter by default
            loadContacts('', '', '');
            updatePatientStats();
            updateAppointmentStats();
            setDefaultAppointmentDate();
            updateTableHeaders();
            addStatusFieldToAppointmentForm();
            addStatusFieldToContactFilter();
            initializeCalendarUIs();
        }, 500);
    }, 1500);
}

// ============ UTILITY FUNCTIONS ============

function getCSRFToken() {
    const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');
    return csrfTokenMeta ? csrfTokenMeta.getAttribute('content') : '';
}

function showNotification(message, type = 'info') {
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

function formatDateForBackend(dateString) {
    if (!dateString) return '';
    
    // If already in YYYY-MM-DD format, return as is
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString;
    }
    
    // Try to parse MM/DD/YYYY or MM/DD/YY
    const parts = dateString.split(/[/\-.]/);
    
    if (parts.length === 3) {
        let month, day, year;
        
        if (parts[0].length === 4) {
            // YYYY/MM/DD format
            year = parts[0];
            month = parts[1].padStart(2, '0');
            day = parts[2].padStart(2, '0');
        } else {
            // MM/DD/YYYY or MM/DD/YY
            month = parts[0].padStart(2, '0');
            day = parts[1].padStart(2, '0');
            year = parts[2];
            
            // Handle 2-digit year
            if (year.length === 2) {
                year = '20' + year;
            }
        }
        
        return `${year}-${month}-${day}`;
    }
    
    throw new Error('Invalid date format. Use MM/DD/YYYY.');
}

function setDefaultAppointmentDate() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const formattedDate = tomorrow.toISOString().split('T')[0];
    
    if (appointmentDateInput) {
        appointmentDateInput.value = formattedDate;
        appointmentDateInput.min = new Date().toISOString().split('T')[0];
    }
}

// Reset appointment form to add mode
function resetAppointmentForm() {
    if (appointmentForm) {
        appointmentForm.reset();
        setDefaultAppointmentDate();
        
        // Reset button text
        const submitButton = appointmentForm.querySelector('.book-appointment-btn');
        submitButton.innerHTML = '<i class="bx bx-calendar-plus"></i> Book Appointment';
        submitButton.disabled = false;
        
        // Reset status to pending for new appointments
        const statusField = document.getElementById('appointmentStatus');
        if (statusField) {
            statusField.value = 'pending';
        }
        
        isAppointmentEditMode = false;
        currentEditingAppointmentId = null;
    }
}

// Add status field to appointment form
function addStatusFieldToAppointmentForm() {
    if (!appointmentForm) return;
    
    // Check if status field already exists
    if (document.getElementById('appointmentStatus')) return;
    
    // Find the notes textarea
    const notesField = appointmentNotesTextarea;
    if (!notesField) return;
    
    // Create status field
    const statusFieldHTML = `
        <div class="form-group">
            <label for="appointmentStatus">Status *</label>
            <div class="select-wrapper">
                <select id="appointmentStatus" name="status" required>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="completed">Completed</option>
                </select>
                <i class='bx bx-chevron-down'></i>
            </div>
        </div>
    `;
    
    // Insert status field before the book button
    const bookButton = appointmentForm.querySelector('.book-appointment-btn');
    if (bookButton) {
        bookButton.insertAdjacentHTML('beforebegin', statusFieldHTML);
    }
}

// Add status field to contact filter section
function addStatusFieldToContactFilter() {
    if (!contactStatusFilter) return;
    
    // Update the options to include all statuses
    contactStatusFilter.innerHTML = `
        <option value="">All Status</option>
        <option value="new">New</option>
        <option value="pending">Pending</option>
        <option value="responded">Responded</option>
        <option value="resolved">Resolved</option>
        <option value="active">Active</option>
        <option value="cancelled">Cancelled</option>
    `;
}

// Initialize beautiful calendar UIs
function initializeCalendarUIs() {
    // Add custom calendar icons and styling
    const dateInputs = document.querySelectorAll('input[type="date"]');
    
    dateInputs.forEach(input => {
        // Store original class
        const originalClass = input.className;
        
        // Wrap input in a styled container
        const wrapper = document.createElement('div');
        wrapper.className = 'calendar-wrapper';
        wrapper.style.cssText = `
            position: relative;
            display: inline-block;
            width: 100%;
        `;
        
        // Style the input
        input.style.cssText = `
            width: 100%;
            padding: 12px 40px 12px 15px;
            border: 2px solid #e2e8f0;
            border-radius: 8px;
            font-size: 14px;
            background: white;
            cursor: pointer;
            font-family: 'Inter', sans-serif;
            color: #334155;
        `;
        
        // Add calendar icon
        const calendarIcon = document.createElement('i');
        calendarIcon.className = 'bx bx-calendar';
        calendarIcon.style.cssText = `
            position: absolute;
            right: 15px;
            top: 50%;
            transform: translateY(-50%);
            color: #64748b;
            pointer-events: none;
            font-size: 18px;
        `;
        
        // Insert wrapper
        input.parentNode.insertBefore(wrapper, input);
        wrapper.appendChild(input);
        wrapper.appendChild(calendarIcon);
        
        // Add hover effect
        input.addEventListener('mouseenter', () => {
            input.style.borderColor = '#1a237e';
            input.style.boxShadow = '0 0 0 3px rgba(26, 35, 126, 0.1)';
        });
        
        input.addEventListener('mouseleave', () => {
            if (!input.matches(':focus')) {
                input.style.borderColor = '#e2e8f0';
                input.style.boxShadow = 'none';
            }
        });
        
        input.addEventListener('focus', () => {
            input.style.borderColor = '#1a237e';
            input.style.boxShadow = '0 0 0 3px rgba(26, 35, 126, 0.1)';
            input.style.outline = 'none';
        });
        
        input.addEventListener('blur', () => {
            input.style.borderColor = '#e2e8f0';
            input.style.boxShadow = 'none';
        });
        
        // Add date format display
        const formatDisplay = document.createElement('div');
        formatDisplay.className = 'date-format-hint';
        formatDisplay.textContent = 'YYYY-MM-DD';
        formatDisplay.style.cssText = `
            position: absolute;
            right: 45px;
            top: 50%;
            transform: translateY(-50%);
            font-size: 11px;
            color: #94a3b8;
            background: white;
            padding: 2px 6px;
            border-radius: 4px;
            pointer-events: none;
            display: none;
        `;
        
        wrapper.appendChild(formatDisplay);
        
        // Show format hint on focus
        input.addEventListener('focus', () => {
            formatDisplay.style.display = 'block';
        });
        
        input.addEventListener('blur', () => {
            formatDisplay.style.display = 'none';
        });
    });
    
    // Add custom styling to date range filter
    if (dateRangeFilter) {
        dateRangeFilter.style.cssText = `
            padding: 12px 40px 12px 15px;
            border: 2px solid #e2e8f0;
            border-radius: 8px;
            font-size: 15px;
            background: white;
            cursor: pointer;
            font-family: 'Inter', sans-serif;
            color: #334155;
            appearance: none;
            width: 100%;
        `;
        
        const wrapper = dateRangeFilter.parentElement;
        if (wrapper) {
            wrapper.style.position = 'relative';
            wrapper.style.width = '100%';
            
            const chevronIcon = document.createElement('i');
            chevronIcon.className = 'bx bx-chevron-down';
            chevronIcon.style.cssText = `
                position: absolute;
                right: 15px;
                top: 50%;
                transform: translateY(-50%);
                color: #64748b;
                pointer-events: none;
                font-size: 18px;
            `;
            wrapper.appendChild(chevronIcon);
        }
    }
}

// ============ DATE UTILITY FUNCTIONS ============

function getDateRange(range) {
    const today = new Date();
    const startDate = new Date(today);
    const endDate = new Date(today);
    
    switch(range) {
        case 'today':
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 999);
            return { start: startDate, end: endDate };
            
        case 'tomorrow':
            startDate.setDate(today.getDate() + 1);
            startDate.setHours(0, 0, 0, 0);
            endDate.setDate(today.getDate() + 1);
            endDate.setHours(23, 59, 59, 999);
            return { start: startDate, end: endDate };
            
        case 'yesterday':
            startDate.setDate(today.getDate() - 1);
            startDate.setHours(0, 0, 0, 0);
            endDate.setDate(today.getDate() - 1);
            endDate.setHours(23, 59, 59, 999);
            return { start: startDate, end: endDate };
            
        case 'this_week':
            const day = today.getDay();
            const diff = today.getDate() - day + (day === 0 ? -6 : 1);
            startDate.setDate(diff);
            startDate.setHours(0, 0, 0, 0);
            endDate.setDate(diff + 6);
            endDate.setHours(23, 59, 59, 999);
            return { start: startDate, end: endDate };
            
        case 'next_week':
            const nextWeekStart = new Date(today);
            const nextWeekDay = today.getDay();
            const nextWeekDiff = today.getDate() - nextWeekDay + (nextWeekDay === 0 ? -6 : 1) + 7;
            nextWeekStart.setDate(nextWeekDiff);
            nextWeekStart.setHours(0, 0, 0, 0);
            const nextWeekEnd = new Date(nextWeekStart);
            nextWeekEnd.setDate(nextWeekStart.getDate() + 6);
            nextWeekEnd.setHours(23, 59, 59, 999);
            return { start: nextWeekStart, end: nextWeekEnd };
            
        case 'this_month':
            startDate.setDate(1);
            startDate.setHours(0, 0, 0, 0);
            endDate.setMonth(today.getMonth() + 1, 0);
            endDate.setHours(23, 59, 59, 999);
            return { start: startDate, end: endDate };
            
        default:
            if (range.startsWith('custom:')) {
                const dates = range.split(':');
                if (dates.length === 3) {
                    const customStart = new Date(dates[1]);
                    const customEnd = new Date(dates[2]);
                    customStart.setHours(0, 0, 0, 0);
                    customEnd.setHours(23, 59, 59, 999);
                    return { start: customStart, end: customEnd };
                }
            }
            return { start: null, end: null };
    }
}

function formatDateForAPI(date) {
    if (!date) return '';
    return date.toISOString().split('T')[0];
}

function isDateToday(date) {
    if (!date) return false;
    const today = new Date();
    const checkDate = new Date(date);
    return checkDate.toDateString() === today.toDateString();
}

function isDateTomorrow(date) {
    if (!date) return false;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const checkDate = new Date(date);
    return checkDate.toDateString() === tomorrow.toDateString();
}

function updateTableHeaders() {
    // Update patient table header to include date column
    const patientTableHeader = document.querySelector('#patientTable thead tr');
    if (patientTableHeader && !patientTableHeader.innerHTML.includes('Created Date')) {
        patientTableHeader.innerHTML = `
            <th>ID</th>
            <th>Name</th>
            <th>Age</th>
            <th>Gender</th>
            <th>Contact</th>
            <th>Status</th>
            <th>Created Date</th>
            <th>Actions</th>
        `;
    }
}

// ============ PATIENT FUNCTIONS ============

async function loadPatients(page = 1, search = '', status = '', date = '', dateRange = '') {
    if (!patientTableBody) return;
    
    let url = `${PATIENTS_API}/?page=${page}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;
    if (date) url += `&date=${encodeURIComponent(date)}`;
    if (dateRange) url += `&date_range=${encodeURIComponent(dateRange)}`;
    
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        
        const data = await response.json();
        patientTableBody.innerHTML = '';
        let patients = data.patients || [];
        
        // Apply client-side date filtering if backend doesn't support it
        if (date || dateRange) {
            patients = patients.filter(patient => {
                if (!patient.created_at && !patient.created_date) return false;
                
                const patientDateStr = patient.created_at || patient.created_date;
                const patientDate = new Date(patientDateStr);
                
                if (date) {
                    const filterDate = new Date(date);
                    return patientDate.toDateString() === filterDate.toDateString();
                }
                
                if (dateRange) {
                    const range = getDateRange(dateRange);
                    if (range.start && range.end) {
                        return patientDate >= range.start && patientDate <= range.end;
                    }
                }
                
                return true;
            });
        }
        
        if (patients.length === 0) {
            emptyState.style.display = 'block';
            patientTableBody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align:center; padding:40px; color:#64748b;">
                        ${date || dateRange ? 'No patients found for the selected date filter' : 'No patients found'}
                    </td>
                </tr>`;
        } else {
            emptyState.style.display = 'none';
            
            patients.forEach(patient => {
                const row = document.createElement('tr');
                row.setAttribute('data-patient-id', patient.id);
                
                // Format created date
                let createdDate = '—';
                if (patient.created_at || patient.created_date) {
                    const dateStr = patient.created_at || patient.created_date;
                    const dateObj = new Date(dateStr);
                    createdDate = dateObj.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                    });
                    
                    // Add time if available
                    if (patient.created_at && patient.created_at.includes('T')) {
                        const time = dateObj.toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit'
                        });
                        createdDate += `<br><small style="color:#64748b;">${time}</small>`;
                    }
                }
                
                row.innerHTML = `
                    <td>${patient.id || '—'}</td>
                    <td>
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div class="patient-avatar"><i class='bx bxs-user'></i></div>
                            <div>
                                <div style="font-weight:500;">${patient.name || '—'}</div>
                                <div style="font-size:12px; color:#64748b;">${patient.email || 'No email'}</div>
                            </div>
                        </div>
                    </td>
                    <td>${patient.age || '—'}</td>
                    <td>${patient.gender || '—'}</td>
                    <td>${patient.contact || '—'}</td>
                    <td>
                        <span class="status-badge status-${patient.status || 'unknown'}">
                            ${patient.status ? patient.status.charAt(0).toUpperCase() + patient.status.slice(1) : 'Unknown'}
                        </span>
                    </td>
                    <td style="font-size: 12px; min-width: 100px;">${createdDate}</td>
                    <td>
                        <button class="action-btn edit-btn" data-id="${patient.id}">
                            <i class='bx bx-edit'></i>
                        </button>
                        <button class="action-btn delete-btn" data-id="${patient.id}">
                            <i class='bx bx-trash'></i>
                        </button>
                    </td>
                `;
                patientTableBody.appendChild(row);
            });
            
            addButtonEventListeners();
        }
        
        updatePagination(data);
        
    } catch (error) {
        console.error('Error loading patients:', error);
        patientTableBody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center; color:#ef4444; padding:40px;">
                    Failed to load patients<br>
                    <small>${error.message}</small>
                </td>
            </tr>`;
        emptyState.style.display = 'none';
    }
}

function updatePagination(data) {
    currentPage = data.current_page || 1;
    const totalPages = data.total_pages || 1;
    
    if (prevPageBtn && nextPageBtn && pageInfo) {
        prevPageBtn.disabled = currentPage === 1;
        nextPageBtn.disabled = currentPage === totalPages;
        pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
        
        prevPageBtn.onclick = () => {
            if (currentPage > 1) {
                loadPatients(currentPage - 1, searchTerm, statusFilterValue, patientDateFilterValue, patientDateRangeFilterValue);
            }
        };
        
        nextPageBtn.onclick = () => {
            if (currentPage < totalPages) {
                loadPatients(currentPage + 1, searchTerm, statusFilterValue, patientDateFilterValue, patientDateRangeFilterValue);
            }
        };
    }
}

function addButtonEventListeners() {
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.onclick = function(e) {
            e.stopPropagation();
            editPatient(this.getAttribute('data-id'));
        };
    });
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.onclick = function(e) {
            e.stopPropagation();
            showDeleteConfirmation(this.getAttribute('data-id'));
        };
    });
}

// Open add patient modal
function openAddPatientModal() {
    isEditMode = false;
    currentPatientId = null;
    
    // Reset form
    patientForm.reset();
    
    // Set default status to 'active'
    document.getElementById('patientStatus').value = 'active';
    
    modalTitle.textContent = 'Add New Patient';
    submitBtn.textContent = 'Save Patient';
    submitBtn.innerHTML = '<i class="bx bx-user-plus"></i> Save Patient';
    submitBtn.disabled = false;
    
    patientModal.classList.add('active');
}

async function editPatient(patientId) {
    try {
        const response = await fetch(`${PATIENTS_API}/`);
        if (!response.ok) throw new Error('Failed to fetch patient data');
        
        const data = await response.json();
        const patients = data.patients || [];
        const patient = patients.find(p => p.id === patientId);
        
        if (!patient) {
            showNotification('Patient not found', 'error');
            return;
        }
        
        isEditMode = true;
        currentPatientId = patientId;
        
        document.getElementById('patientName').value = patient.name || '';
        document.getElementById('patientAge').value = patient.age || '';
        document.getElementById('patientGender').value = patient.gender || '';
        document.getElementById('patientContact').value = patient.contact || '';
        document.getElementById('patientEmail').value = patient.email || '';
        document.getElementById('patientAddress').value = patient.address || '';
        document.getElementById('patientStatus').value = patient.status || 'active';
        
        modalTitle.textContent = 'Edit Patient';
        submitBtn.textContent = 'Update Patient';
        submitBtn.innerHTML = '<i class="bx bx-save"></i> Update Patient';
        submitBtn.disabled = false;
        
        patientModal.classList.add('active');
        
    } catch (error) {
        console.error('Error loading patient for edit:', error);
        showNotification('Error loading patient data', 'error');
    }
}

// Show delete confirmation modal
function showDeleteConfirmation(patientId) {
    const modal = document.getElementById('deleteConfirmationModal');
    const message = document.getElementById('deleteMessage');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    
    message.textContent = `Are you sure you want to delete patient ${patientId}?`;
    
    confirmBtn.onclick = () => {
        deletePatient(patientId);
    };
    
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
}

// Close delete confirmation modal
window.closeDeleteModal = function() {
    const modal = document.getElementById('deleteConfirmationModal');
    modal.classList.remove('active');
    setTimeout(() => {
        modal.style.display = 'none';
    }, 300);
};

async function deletePatient(patientId) {
    try {
        const response = await fetch(`${PATIENTS_API}/delete/${patientId}/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken(),
            },
            body: JSON.stringify({})
        });
        
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        
        const data = await response.json();
        
        if (data.success) {
            showNotification(data.message, 'success');
            closeDeleteModal();
            
            // Refresh BOTH patient section AND appointment section
            await loadPatients(currentPage, searchTerm, statusFilterValue, patientDateFilterValue, patientDateRangeFilterValue);
            await loadAppointments(appointmentDateFilterValue, appointmentStatusFilterValue);
            await updatePatientStats();
            await updateAppointmentStats();
            
        } else {
            showNotification(data.message || 'Error deleting patient', 'error');
        }
        
    } catch (error) {
        console.error('Error deleting patient:', error);
        showNotification('Error deleting patient', 'error');
    }
}

// Delete all patients
async function deleteAllPatients() {
    if (!confirm('⚠️ WARNING: This will delete ALL patients and their related appointments/records!\n\nThis action cannot be undone. Are you absolutely sure?')) {
        return;
    }
    
    const confirmation = prompt('Please type "DELETE ALL" to confirm deletion:');
    if (confirmation !== 'DELETE ALL') {
        showNotification('Deletion cancelled. Confirmation text did not match.', 'error');
        return;
    }
    
    try {
        const originalBtnText = deleteAllBtn.innerHTML;
        deleteAllBtn.innerHTML = '<i class="bx bx-loader bx-spin"></i> Deleting...';
        deleteAllBtn.disabled = true;
        
        const response = await fetch(`${PATIENTS_API}/delete-all/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken(),
            },
            body: JSON.stringify({ confirm: true })
        });
        
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        
        const data = await response.json();
        
        if (data.success) {
            showNotification(data.message, 'success');
            
            // Clear search and refresh BOTH sections
            searchTerm = '';
            statusFilterValue = '';
            if (searchBar) searchBar.value = '';
            if (statusFilter) statusFilter.value = '';
            
            // Refresh both sections with current date filters
            await loadPatients(1, '', '', patientDateFilterValue, patientDateRangeFilterValue);
            await loadAppointments(appointmentDateFilterValue, appointmentStatusFilterValue);
            await updatePatientStats();
            await updateAppointmentStats();
            
        } else {
            showNotification(data.message || 'Error deleting patients', 'error');
        }
        
    } catch (error) {
        console.error('Error deleting all patients:', error);
        showNotification('Error deleting patients. Please try again.', 'error');
    } finally {
        // Reset button state
        deleteAllBtn.innerHTML = '<i class="bx bx-trash"></i> Delete All';
        deleteAllBtn.disabled = false;
    }
}

// Export to Excel
async function exportToExcel() {
    try {
        const originalBtnText = exportBtn.innerHTML;
        exportBtn.innerHTML = '<i class="bx bx-loader bx-spin"></i> Exporting...';
        exportBtn.disabled = true;
        
        showNotification('Preparing export with enhanced formatting...', 'info');
        
        // Include date filters in export
        let exportUrl = `${EXPORT_API}/?type=excel&data=all&formatting=enhanced`;
        if (patientDateFilterValue) exportUrl += `&patient_date=${patientDateFilterValue}`;
        if (patientDateRangeFilterValue) exportUrl += `&patient_date_range=${patientDateRangeFilterValue}`;
        if (appointmentDateFilterValue) exportUrl += `&appointment_date=${appointmentDateFilterValue}`;
        if (contactDateFilterValue) exportUrl += `&contact_date=${contactDateFilterValue}`;
        
        const response = await fetch(exportUrl);
        
        if (!response.ok) {
            throw new Error(`Export failed: ${response.status}`);
        }
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        a.download = `Meditrip_Care_Export_${timestamp}.xlsx`;
        
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        showNotification('✅ Data exported successfully with enhanced formatting!', 'success');
        
    } catch (error) {
        console.error('Error exporting to Excel:', error);
        showNotification('❌ Error exporting data. Please try again.', 'error');
    } finally {
        exportBtn.innerHTML = '<i class="bx bx-export"></i> Export to Excel';
        exportBtn.disabled = false;
    }
}

async function updatePatientStats() {
    try {
        let url = `${PATIENTS_API}/stats/`;
        if (patientDateFilterValue) url += `?date=${patientDateFilterValue}`;
        if (patientDateRangeFilterValue) url += `${patientDateFilterValue ? '&' : '?'}date_range=${patientDateRangeFilterValue}`;
        
        const response = await fetch(url);
        if (!response.ok) return;
        
        const data = await response.json();
        
        document.getElementById('totalPatients').textContent = data.total_patients || 0;
        document.getElementById('activePatients').textContent = data.active_patients || 0;
        document.getElementById('inactivePatients').textContent = data.inactive_patients || 0;
        
    } catch (error) {
        console.error('Error updating patient stats:', error);
    }
}

// ============ APPOINTMENT FUNCTIONS ============

async function loadAppointments(date = '', status = '') {
    if (!appointmentList || !emptyAppointments) return;
    
    try {
        let url = `${APPOINTMENTS_API}/`;
        const params = [];
        if (date) params.push(`date=${encodeURIComponent(date)}`);
        if (status) params.push(`status=${encodeURIComponent(status)}`);
        if (params.length > 0) url += `?${params.join('&')}`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch appointments');
        
        const data = await response.json();
        appointmentList.innerHTML = '';
        
        let appointments = data.appointments || [];
        
        // Apply additional client-side filtering if needed
        if (date) {
            appointments = appointments.filter(appointment => {
                if (!appointment.date) return false;
                const appointmentDate = new Date(appointment.date);
                const filterDate = new Date(date);
                return appointmentDate.toDateString() === filterDate.toDateString();
            });
        }
        
        if (appointments.length === 0) {
            emptyAppointments.style.display = 'block';
            appointmentList.style.overflowY = 'hidden';
            
            // Show message based on filter
            let message = 'No appointments found';
            if (date || status) {
                message = 'No appointments match the selected filters';
                if (date) {
                    const filterDate = new Date(date);
                    const dateStr = filterDate.toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                    });
                    message = `No appointments for ${dateStr}`;
                }
            }
            
            emptyAppointments.innerHTML = `
                <i class='bx bx-calendar-x'></i>
                <p>${message}</p>
                <small>${date || status ? 'Try changing your filters' : 'Book an appointment to get started'}</small>
            `;
        } else {
            emptyAppointments.style.display = 'none';
            
            appointments.forEach(appointment => {
                const appointmentItem = document.createElement('div');
                appointmentItem.className = 'appointment-item';
                appointmentItem.setAttribute('data-id', appointment.id);
                
                const formattedDate = new Date(appointment.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                });
                
                // Format creation date if available
                let createdInfo = '';
                if (appointment.created_at) {
                    const createdDate = new Date(appointment.created_at);
                    const createdStr = createdDate.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                    });
                    const timeStr = createdDate.toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    createdInfo = `<div style="font-size:11px; color:#64748b; margin-top:4px;">Created: ${createdStr} ${timeStr}</div>`;
                }
                
                const statusClass = `status-${appointment.status}`;
                const statusText = appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1);
                
                // Check if appointment is today
                const isToday = isDateToday(appointment.date);
                if (isToday) {
                    appointmentItem.style.borderLeft = '4px solid #10b981';
                    appointmentItem.style.backgroundColor = 'rgba(16, 185, 129, 0.05)';
                }
                
                appointmentItem.innerHTML = `
                    <div class="appointment-header">
                        <div class="patient-info">
                            <h4>${appointment.patient_name} ${isToday ? '<span style="font-size:10px; background:#10b981; color:white; padding:2px 6px; border-radius:10px; margin-left:8px;">TODAY</span>' : ''}</h4>
                            <p>${appointment.department} ${createdInfo}</p>
                        </div>
                        <span class="appointment-time">${appointment.time}</span>
                    </div>
                    <div class="appointment-details">
                        <div>
                            <span><i class='bx bx-calendar'></i> ${formattedDate}</span>
                            <span style="margin: 0 8px;">•</span>
                            <span class="appointment-department"><i class='bx bx-building'></i> ${appointment.hospital}</span>
                        </div>
                        <span class="appointment-status ${statusClass}">${statusText}</span>
                    </div>
                    ${appointment.notes ? `<div class="appointment-notes"><i class='bx bx-note'></i> ${appointment.notes}</div>` : ''}
                    <div class="appointment-actions">
                        <button class="appointment-action-btn appointment-action-btn-edit" onclick="editAppointment('${appointment.id}')">
                            <i class='bx bx-edit'></i> Edit
                        </button>
                        <button class="appointment-action-btn appointment-action-btn-cancel" onclick="cancelAppointment('${appointment.id}')">
                            <i class='bx bx-x'></i> Cancel
                        </button>
                    </div>
                `;
                
                appointmentList.appendChild(appointmentItem);
            });
            
            // Add scrollbar when there are more than 3 appointments
            if (appointments.length > 3) {
                appointmentList.style.overflowY = 'auto';
                appointmentList.style.maxHeight = '400px';
            } else {
                appointmentList.style.overflowY = 'hidden';
                appointmentList.style.maxHeight = 'none';
            }
        }
        
    } catch (error) {
        console.error('Error loading appointments:', error);
        showNotification('Error loading appointments', 'error');
        emptyAppointments.style.display = 'block';
        appointmentList.style.overflowY = 'hidden';
    }
}

// ============ APPOINTMENT EDIT & CANCEL FUNCTIONS ============

// Edit appointment
window.editAppointment = async function(appointmentId) {
    try {
        console.log('Editing appointment:', appointmentId);
        
        // Fetch all appointments to find the right one
        const response = await fetch(`${APPOINTMENTS_API}/`);
        if (!response.ok) throw new Error('Failed to fetch appointment data');
        
        const data = await response.json();
        const appointments = data.appointments || [];
        const appointment = appointments.find(a => a.id === appointmentId);
        
        if (!appointment) {
            showNotification('Appointment not found', 'error');
            return;
        }
        
        // Fill the main appointment form with data
        if (appPatientNameInput) appPatientNameInput.value = appointment.patient_name;
        if (appMobileInput) appMobileInput.value = appointment.mobile;
        if (appointmentDateInput) {
            appointmentDateInput.value = appointment.date;
        }
        if (appointmentTimeSelect) appointmentTimeSelect.value = appointment.time;
        if (departmentSelect) departmentSelect.value = appointment.department;
        if (hospitalInput) hospitalInput.value = appointment.hospital;
        if (appointmentNotesTextarea) appointmentNotesTextarea.value = appointment.notes || '';
        
        // Fill status field if it exists
        const statusField = document.getElementById('appointmentStatus');
        if (statusField) {
            statusField.value = appointment.status || 'pending';
        }
        
        // Change form to edit mode
        isAppointmentEditMode = true;
        currentEditingAppointmentId = appointmentId;
        
        // Update button text
        const submitButton = appointmentForm.querySelector('.book-appointment-btn');
        if (submitButton) {
            submitButton.innerHTML = '<i class="bx bx-save"></i> Update Appointment';
        }
        
        // Scroll to appointment form
        appointmentForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        showNotification(`Editing appointment: ${appointment.patient_name}. Update the form and click "Update Appointment".`, 'info');
        
    } catch (error) {
        console.error('Error editing appointment:', error);
        showNotification('Error loading appointment data', 'error');
    }
};

// Cancel appointment
window.cancelAppointment = async function(appointmentId) {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
        showNotification('Cancelling appointment...', 'info');
        
        const response = await fetch(`${APPOINTMENTS_API}/cancel/${appointmentId}/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken(),
            },
            body: JSON.stringify({})
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Cancel error:', errorText);
            throw new Error('Failed to cancel appointment');
        }
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Appointment cancelled successfully!', 'success');
            // Refresh appointments and stats with current filters
            await loadAppointments(appointmentDateFilterValue, appointmentStatusFilterValue);
            await updateAppointmentStats();
        } else {
            showNotification(data.message || 'Error cancelling appointment', 'error');
        }
        
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        showNotification('Error cancelling appointment: ' + error.message, 'error');
    }
};

async function updateAppointmentStats() {
    try {
        let url = `${APPOINTMENTS_API}/stats/`;
        if (appointmentDateFilterValue) url += `?date=${appointmentDateFilterValue}`;
        
        const response = await fetch(url);
        if (!response.ok) return;
        
        const data = await response.json();
        
        document.getElementById('totalAppointments').textContent = data.total_appointments || 0;
        document.getElementById('confirmedAppointments').textContent = data.confirmed_appointments || 0;
        document.getElementById('pendingAppointments').textContent = data.pending_appointments || 0;
        document.getElementById('cancelledAppointments').textContent = data.cancelled_appointments || 0;
        document.getElementById('todayAppointments').textContent = data.today_appointments || 0;
        
    } catch (error) {
        console.error('Error updating appointment stats:', error);
    }
}

// ============ CONTACT FUNCTIONS ============

async function loadContacts(date = '', type = '', status = '') {
    try {
        console.log("Loading contacts...");
        
        let url = `${CONTACTS_API}/`;
        const params = [];
        if (date) params.push(`date=${encodeURIComponent(date)}`);
        if (type) params.push(`type=${encodeURIComponent(type)}`);
        if (status) params.push(`status=${encodeURIComponent(status)}`);
        if (params.length > 0) url += `?${params.join('&')}`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch contacts: ${response.status}`);
        }
        
        const data = await response.json();
        console.log("Contacts data:", data);
        
        if (!data.success) {
            throw new Error(data.message || 'Error loading contacts');
        }
        
        let contacts = data.contacts || [];
        
        // Apply additional client-side filtering if needed
        if (date) {
            contacts = contacts.filter(contact => {
                if (!contact.created_at) return false;
                const contactDate = new Date(contact.created_at);
                const filterDate = new Date(date);
                return contactDate.toDateString() === filterDate.toDateString();
            });
        }
        
        if (!contactsTableBody) {
            console.log("Contacts table body not found");
            return;
        }
        
        contactsTableBody.innerHTML = '';
        
        if (contacts.length === 0) {
            if (emptyContacts) {
                emptyContacts.style.display = 'block';
                let message = 'No contact inquiries yet';
                if (date || type || status) {
                    message = 'No contacts match the selected filters';
                }
                emptyContacts.innerHTML = `
                    <i class='bx bxs-contact'></i>
                    <p>${message}</p>
                    <small>${date || type || status ? 'Try changing your filters' : 'Contacts from the website will appear here'}</small>
                `;
            }
            updateContactStats(0, 0, 0);
            return;
        }
        
        if (emptyContacts) emptyContacts.style.display = 'none';
        
        // Update stats
        const newContacts = contacts.filter(c => c.status === 'new').length;
        const respondedContacts = contacts.filter(c => c.status === 'responded' || c.status === 'resolved').length;
        updateContactStats(contacts.length, newContacts, respondedContacts);
        
        // Populate table
        contacts.forEach(contact => {
            const row = document.createElement('tr');
            row.className = `contact-row status-${contact.status}`;
            
            // Format date
            let formattedDate = 'N/A';
            let formattedTime = '';
            try {
                const date = new Date(contact.created_at);
                formattedDate = date.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                });
                formattedTime = date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                });
            } catch (e) {
                formattedDate = contact.created_at || 'N/A';
            }
            
            // Status badge - with updated colors for active/cancelled
            let statusBadge = '';
            let statusClass = '';
            switch(contact.status) {
                case 'new':
                    statusClass = 'status-new';
                    statusBadge = '<span class="status-badge status-new">New</span>';
                    break;
                case 'pending':
                    statusClass = 'status-pending';
                    statusBadge = '<span class="status-badge status-pending">Pending</span>';
                    break;
                case 'responded':
                    statusClass = 'status-responded';
                    statusBadge = '<span class="status-badge status-responded">Responded</span>';
                    break;
                case 'resolved':
                    statusClass = 'status-resolved';
                    statusBadge = '<span class="status-badge status-resolved">Resolved</span>';
                    break;
                case 'active':
                    statusClass = 'status-active';
                    statusBadge = '<span class="status-badge status-active">Active</span>';
                    break;
                case 'cancelled':
                    statusClass = 'status-cancelled';
                    statusBadge = '<span class="status-badge status-cancelled">Cancelled</span>';
                    break;
                default:
                    statusClass = 'status-unknown';
                    statusBadge = `<span class="status-badge">${contact.status}</span>`;
            }
            
            row.innerHTML = `
                <td>${contact.id || 'N/A'}</td>
                <td>
                    <strong>${contact.name || 'N/A'}</strong>
                    <small style="display:block;color:#64748b;">${contact.email || 'No email'}</small>
                </td>
                <td>${contact.phone || 'N/A'}</td>
                <td>
                    <span class="type-badge type-${contact.contact_type || 'general'}">
                        ${contact.contact_type === 'appointment' ? 'Appointment' : 'General'}
                    </span>
                </td>
                <td>
                    ${contact.patient_id ? 
                        `<span class="patient-link" onclick="viewPatientDetails('${contact.patient_id}')">
                            ${contact.patient_name || 'Patient'} (${contact.patient_id})
                         </span>` : 
                        '—'}
                </td>
                <td>
                    ${contact.appointment_id ? 
                        `<span class="appointment-id">${contact.appointment_id}</span>` : 
                        '—'}
                </td>
                <td>${statusBadge}</td>
                <td>
                    ${formattedDate}
                    ${formattedTime ? `<br><small style="color:#64748b;">${formattedTime}</small>` : ''}
                </td>
                <td>
                    <div class="contact-actions">
                        <button class="action-btn view-btn" onclick="viewContactDetails('${contact.id}')">
                            <i class='bx bx-show'></i>
                        </button>
                        ${contact.status === 'new' || contact.status === 'pending' ? 
                            `<button class="action-btn respond-btn" onclick="markContactResponded('${contact.id}')">
                                <i class='bx bx-check'></i>
                            </button>` : ''}
                    </div>
                </td>
            `;
            
            contactsTableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading contacts:', error);
        showNotification('Error loading contacts', 'error');
        
        const contactsTableBody = document.getElementById('contactsTableBody');
        if (contactsTableBody) {
            contactsTableBody.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align: center; padding: 40px; color: #ef4444;">
                        Failed to load contacts<br>
                        <small>${error.message}</small>
                    </td>
                </tr>
            `;
        }
    }
}

// Helper functions
function viewPatientDetails(patientId) {
    showNotification(`Patient ID: ${patientId} - Details view coming soon`, 'info');
}

function viewContactDetails(contactId) {
    showNotification(`Contact ID: ${contactId} - Details view coming soon`, 'info');
}

function markContactResponded(contactId) {
    showNotification(`Marking contact ${contactId} as responded...`, 'info');
    // Implement status update here
}

function updateContactStats(total, newCount, respondedCount) {
    const totalEl = document.getElementById('totalContacts');
    const newEl = document.getElementById('newContacts');
    const respondedEl = document.getElementById('respondedContacts');
    
    if (totalEl) totalEl.textContent = total;
    if (newEl) newEl.textContent = newCount;
    if (respondedEl) respondedEl.textContent = respondedCount;
}

async function updateContactStatus(contactId, newStatus) {
    if (!confirm(`Change contact status to ${newStatus}?`)) return;
    
    try {
        const response = await fetch(`${CONTACTS_API}/update-status/${contactId}/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken(),
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        if (!response.ok) throw new Error('Failed to update status');
        
        const data = await response.json();
        
        if (data.success) {
            showNotification(data.message, 'success');
            await loadContacts(contactDateFilterValue, contactTypeFilterValue, contactStatusFilterValue);
        } else {
            showNotification(data.message || 'Error updating status', 'error');
        }
        
    } catch (error) {
        console.error('Error updating contact status:', error);
        showNotification('Error updating status', 'error');
    }
}

window.viewContact = function(contactId) {
    showNotification(`Viewing contact ${contactId} - Feature coming soon`, 'info');
}

window.viewPatient = function(patientId) {
    showNotification(`Viewing patient ${patientId} - Feature coming soon`, 'info');
}

// ============ EVENT LISTENERS ============

// Add new patient
if (addPatientBtn) {
    addPatientBtn.addEventListener('click', openAddPatientModal);
}

// Search functionality
if (searchBar) {
    searchBar.addEventListener('input', function() {
        searchTerm = this.value;
        currentPage = 1;
        loadPatients(1, searchTerm, statusFilterValue, patientDateFilterValue, patientDateRangeFilterValue);
    });
}

// Status filter
if (statusFilter) {
    statusFilter.addEventListener('change', function() {
        statusFilterValue = this.value;
        currentPage = 1;
        loadPatients(1, searchTerm, statusFilterValue, patientDateFilterValue, patientDateRangeFilterValue);
    });
}

// Modal close
function closeModalFunc() {
    patientModal.classList.remove('active');
    setTimeout(() => {
        isEditMode = false;
        currentPatientId = null;
    }, 300);
}

if (closeModal) closeModal.addEventListener('click', closeModalFunc);
if (cancelBtn) cancelBtn.addEventListener('click', closeModalFunc);

if (patientModal) {
    patientModal.addEventListener('click', function(e) {
        if (e.target === patientModal) closeModalFunc();
    });
}

// Patient form submission
if (patientForm) {
    patientForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const originalBtnText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="bx bx-loader bx-spin"></i> Saving...';
        submitBtn.disabled = true;
        
        const formData = {
            name: document.getElementById('patientName').value,
            age: parseInt(document.getElementById('patientAge').value),
            gender: document.getElementById('patientGender').value,
            contact: document.getElementById('patientContact').value,
            email: document.getElementById('patientEmail').value,
            address: document.getElementById('patientAddress').value,
            status: document.getElementById('patientStatus').value,
        };
        
        if (!formData.name || !formData.age || !formData.gender || !formData.contact) {
            showNotification('Please fill all required fields', 'error');
            submitBtn.innerHTML = originalBtnText;
            submitBtn.disabled = false;
            return;
        }
        
        try {
            let url, method;
            
            if (isEditMode) {
                url = `${PATIENTS_API}/update/${currentPatientId}/`;
                method = 'PUT';
            } else {
                url = `${PATIENTS_API}/create/`;
                method = 'POST';
            }
            
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken(),
                },
                body: JSON.stringify(formData)
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Save error:', errorText);
                throw new Error(`HTTP error ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                const message = isEditMode ? 'Patient updated successfully!' : 'Patient added successfully!';
                showNotification(message, 'success');
                
                if (isEditMode) {
                    closeModalFunc();
                } else {
                    patientForm.reset();
                    document.getElementById('patientStatus').value = 'active';
                    submitBtn.innerHTML = originalBtnText;
                    submitBtn.disabled = false;
                    document.getElementById('patientName').focus();
                    
                    if (data.patient && data.patient.id) {
                        setTimeout(() => {
                            showNotification(`Patient ID: ${data.patient.id}`, 'info');
                        }, 500);
                    }
                }
                
                await loadPatients(currentPage, searchTerm, statusFilterValue, patientDateFilterValue, patientDateRangeFilterValue);
                await updatePatientStats();
                
            } else {
                showNotification(data.message || 'Error saving patient', 'error');
                submitBtn.innerHTML = originalBtnText;
                submitBtn.disabled = false;
            }
            
        } catch (error) {
            console.error('Error saving patient:', error);
            showNotification('Error saving patient: ' + error.message, 'error');
            submitBtn.innerHTML = originalBtnText;
            submitBtn.disabled = false;
        }
    });
}

// Appointment form submission
if (appointmentForm) {
    appointmentForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitButton = this.querySelector('.book-appointment-btn');
        const originalButtonText = submitButton.innerHTML;
        
        submitButton.innerHTML = '<i class="bx bx-loader bx-spin"></i> Processing...';
        submitButton.disabled = true;
        
        const appointmentData = {
            patient_name: appPatientNameInput.value.trim(),
            mobile: appMobileInput.value.trim().replace(/\D/g, ''),
            appointment_date: appointmentDateInput.value,
            appointment_time: appointmentTimeSelect.value,
            department: departmentSelect.value,
            hospital: hospitalInput.value.trim(),
            notes: appointmentNotesTextarea.value.trim(),
        };
        
        // Get status from the new field
        const statusField = document.getElementById('appointmentStatus');
        if (statusField) {
            appointmentData.status = statusField.value;
        } else {
            appointmentData.status = 'pending'; // Default value
        }
        
        if (!appointmentData.patient_name || !appointmentData.mobile || 
            !appointmentData.appointment_date || !appointmentData.appointment_time || 
            !appointmentData.department || !appointmentData.hospital) {
            
            showNotification('Please fill all required fields', 'error');
            submitButton.innerHTML = originalButtonText;
            submitButton.disabled = false;
            return;
        }
        
        if (appointmentData.mobile.length !== 10) {
            showNotification('Please enter a valid 10-digit phone number', 'error');
            submitButton.innerHTML = originalButtonText;
            submitButton.disabled = false;
            return;
        }
        
        try {
            appointmentData.appointment_date = formatDateForBackend(appointmentData.appointment_date);
        } catch (error) {
            showNotification('Invalid date format. Please use MM/DD/YYYY format.', 'error');
            submitButton.innerHTML = originalButtonText;
            submitButton.disabled = false;
            return;
        }
        
        try {
            let url, method;
            
            if (isAppointmentEditMode && currentEditingAppointmentId) {
                url = `${APPOINTMENTS_API}/update/${currentEditingAppointmentId}/`;
                method = 'PUT';
            } else {
                url = `${APPOINTMENTS_API}/create/`;
                method = 'POST';
            }
            
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken(),
                },
                body: JSON.stringify(appointmentData)
            });
            
            if (!response.ok) throw new Error('Failed to process appointment');
            
            const data = await response.json();
            
            if (data.success) {
                const message = isAppointmentEditMode ? 
                    'Appointment updated successfully!' : 
                    'Appointment booked successfully!';
                
                showNotification(message, 'success');
                
                resetAppointmentForm();
                
                await loadAppointments(appointmentDateFilterValue, appointmentStatusFilterValue);
                await updateAppointmentStats();
                await loadPatients(currentPage, searchTerm, statusFilterValue, patientDateFilterValue, patientDateRangeFilterValue);
                await updatePatientStats();
                
                if (data.appointment_id) {
                    setTimeout(() => {
                        showNotification(`Appointment ID: ${data.appointment_id}`, 'info');
                    }, 1000);
                }
                
            } else {
                showNotification(data.message || 'Error processing appointment', 'error');
                submitButton.innerHTML = originalButtonText;
                submitButton.disabled = false;
            }
            
        } catch (error) {
            console.error('Error processing appointment:', error);
            showNotification('Error processing appointment', 'error');
            submitButton.innerHTML = originalButtonText;
            submitButton.disabled = false;
        }
    });
}

// Export to Excel button
if (exportBtn) {
    exportBtn.addEventListener('click', exportToExcel);
}

// Delete All Patients button
if (deleteAllBtn) {
    deleteAllBtn.addEventListener('click', deleteAllPatients);
}

// ============ DATE FILTER EVENT LISTENERS ============

// Patient date filters
if (dateFilter) {
    dateFilter.addEventListener('change', function() {
        patientDateFilterValue = this.value;
        patientDateRangeFilterValue = '';
        if (dateRangeFilter) dateRangeFilter.value = '';
        currentPage = 1;
        loadPatients(1, searchTerm, statusFilterValue, patientDateFilterValue, '');
        if (this.value) {
            const date = new Date(this.value);
            const dateStr = date.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            });
            showNotification(`Showing patients for: ${dateStr}`, 'info');
        }
    });
}

if (dateRangeFilter) {
    dateRangeFilter.addEventListener('change', function() {
        patientDateRangeFilterValue = this.value;
        patientDateFilterValue = '';
        if (dateFilter) dateFilter.value = '';
        
        if (this.value === 'custom') {
            const startDate = prompt('Enter start date (YYYY-MM-DD):');
            const endDate = prompt('Enter end date (YYYY-MM-DD):');
            if (startDate && endDate) {
                patientDateRangeFilterValue = `custom:${startDate}:${endDate}`;
            } else {
                this.value = '';
                patientDateRangeFilterValue = '';
                return;
            }
        }
        
        currentPage = 1;
        loadPatients(1, searchTerm, statusFilterValue, '', patientDateRangeFilterValue);
        showNotification(`Showing patients for: ${this.value.replace('_', ' ').toUpperCase()}`, 'info');
    });
}

if (clearDateFilter) {
    clearDateFilter.addEventListener('click', function() {
        patientDateFilterValue = '';
        patientDateRangeFilterValue = '';
        if (dateFilter) dateFilter.value = '';
        if (dateRangeFilter) dateRangeFilter.value = '';
        currentPage = 1;
        loadPatients(1, searchTerm, statusFilterValue, '', '');
        showNotification('Showing all patients', 'info');
    });
}

// Appointment date filters
if (appointmentDateFilter) {
    appointmentDateFilter.addEventListener('change', function() {
        appointmentDateFilterValue = this.value;
        loadAppointments(appointmentDateFilterValue, appointmentStatusFilterValue);
        if (this.value) {
            const date = new Date(this.value);
            const dateStr = date.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            });
            showNotification(`Showing appointments for: ${dateStr}`, 'info');
        }
    });
}

if (appointmentStatusFilter) {
    appointmentStatusFilter.addEventListener('change', function() {
        appointmentStatusFilterValue = this.value;
        loadAppointments(appointmentDateFilterValue, appointmentStatusFilterValue);
        if (this.value) {
            showNotification(`Showing appointments with status: ${this.value}`, 'info');
        }
    });
}

if (clearAppointmentFilters) {
    clearAppointmentFilters.addEventListener('click', function() {
        appointmentDateFilterValue = '';
        appointmentStatusFilterValue = '';
        if (appointmentDateFilter) appointmentDateFilter.value = '';
        if (appointmentStatusFilter) appointmentStatusFilter.value = '';
        loadAppointments('', '');
        showNotification('Showing all appointments', 'info');
    });
}

// Contact date filters
if (contactDateFilter) {
    contactDateFilter.addEventListener('change', function() {
        contactDateFilterValue = this.value;
        loadContacts(contactDateFilterValue, contactTypeFilterValue, contactStatusFilterValue);
        if (this.value) {
            const date = new Date(this.value);
            const dateStr = date.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            });
            showNotification(`Showing contacts for: ${dateStr}`, 'info');
        }
    });
}

if (contactTypeFilter) {
    contactTypeFilter.addEventListener('change', function() {
        contactTypeFilterValue = this.value;
        loadContacts(contactDateFilterValue, contactTypeFilterValue, contactStatusFilterValue);
        if (this.value) {
            showNotification(`Showing contacts of type: ${this.value}`, 'info');
        }
    });
}

if (contactStatusFilter) {
    contactStatusFilter.addEventListener('change', function() {
        contactStatusFilterValue = this.value;
        loadContacts(contactDateFilterValue, contactTypeFilterValue, contactStatusFilterValue);
        if (this.value) {
            showNotification(`Showing contacts with status: ${this.value}`, 'info');
        }
    });
}

if (clearContactFilters) {
    clearContactFilters.addEventListener('click', function() {
        contactDateFilterValue = '';
        contactTypeFilterValue = '';
        contactStatusFilterValue = '';
        if (contactDateFilter) contactDateFilter.value = '';
        if (contactTypeFilter) contactTypeFilter.value = '';
        if (contactStatusFilter) contactStatusFilter.value = '';
        loadContacts('', '', '');
        showNotification('Showing all contacts', 'info');
    });
}

// View All Appointments button
if (viewAllAppointments) {
    viewAllAppointments.addEventListener('click', async function() {
        try {
            const response = await fetch(`${APPOINTMENTS_API}/`);
            if (!response.ok) throw new Error('Failed to fetch appointments');
            
            const data = await response.json();
            const appointments = data.appointments || [];
            
            const modal = document.createElement('div');
            modal.className = 'modal-overlay';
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
                z-index: 1000;
            `;
            
            let appointmentsHTML = '';
            if (appointments.length > 0) {
                appointmentsHTML = `
                    <div style="overflow-x: auto;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr style="background: #f8fafc;">
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">ID</th>
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Patient</th>
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Date</th>
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Time</th>
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Department</th>
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                `;
                
                appointments.forEach(appointment => {
                    const formattedDate = new Date(appointment.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                    });
                    
                    const statusColor = appointment.status === 'confirmed' ? '#155724' :
                                     appointment.status === 'pending' ? '#856404' : 
                                     appointment.status === 'cancelled' ? '#721c24' : '#1e40af';
                    const statusBg = appointment.status === 'confirmed' ? '#d4edda' :
                                   appointment.status === 'pending' ? '#fff3cd' : 
                                   appointment.status === 'cancelled' ? '#f8d7da' : '#dbeafe';
                    
                    appointmentsHTML += `
                        <tr style="border-bottom: 1px solid #f1f5f9;">
                            <td style="padding: 12px;">${appointment.id}</td>
                            <td style="padding: 12px;">${appointment.patient_name}</td>
                            <td style="padding: 12px;">${formattedDate}</td>
                            <td style="padding: 12px;">${appointment.time}</td>
                            <td style="padding: 12px;">${appointment.department}</td>
                            <td style="padding: 12px;">
                                <span style="padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: 600; background: ${statusBg}; color: ${statusColor};">${appointment.status}</span>
                            </td>
                        </tr>
                    `;
                });
                
                appointmentsHTML += `
                            </tbody>
                        </table>
                    </div>
                `;
            }
            
            const modalContent = document.createElement('div');
            modalContent.style.cssText = `
                background: white;
                border-radius: 12px;
                padding: 30px;
                width: 90%;
                max-width: 800px;
                max-height: 80vh;
                overflow-y: auto;
            `;
            
            modalContent.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h2 style="color: #1a237e;">All Appointments (${appointments.length})</h2>
                    <button onclick="this.closest('.modal-overlay').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #64748b;">&times;</button>
                </div>
                ${appointments.length > 0 ? appointmentsHTML : `
                    <div style="text-align: center; padding: 40px;">
                        <i class='bx bx-calendar-x' style="font-size: 48px; color: #cbd5e1; margin-bottom: 15px;"></i>
                        <p>No appointments found</p>
                    </div>
                `}
            `;
            
            modal.appendChild(modalContent);
            document.body.appendChild(modal);
            
            modal.addEventListener('click', function(e) {
                if (e.target === modal) modal.remove();
            });
            
        } catch (error) {
            console.error('Error loading all appointments:', error);
            showNotification('Error loading appointments', 'error');
        }
    });
}

// Refresh Contacts button
if (refreshContactsBtn) {
    refreshContactsBtn.addEventListener('click', () => {
        loadContacts(contactDateFilterValue, contactTypeFilterValue, contactStatusFilterValue);
    });
}

// ============ INITIAL SETUP ============

document.addEventListener('DOMContentLoaded', function() {
    setDefaultAppointmentDate();
    updateTableHeaders();
    
    // Initialize features
    addStatusFieldToAppointmentForm();
    addStatusFieldToContactFilter();
    initializeCalendarUIs();
    addQuickDateButtons();
    
    // Load initial data without date filters
    loadPatients(1, '', '', '', '');
    loadAppointments('', '');
    loadContacts('', '', '');
});

function addQuickDateButtons() {
    // Add quick date buttons to all filter sections
    addQuickButtonsToSection('.date-filter-section', 'patient');
    addQuickButtonsToSection('.appointment-filters', 'appointment');
    addQuickButtonsToSection('.contacts-filters', 'contact');
}

function addQuickButtonsToSection(selector, type) {
    const section = document.querySelector(selector);
    if (!section) return;
    
    const quickButtons = document.createElement('div');
    quickButtons.className = 'quick-date-buttons';
    quickButtons.style.cssText = 'display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap;';
    
    quickButtons.innerHTML = `
        <button class="quick-date-btn" data-type="${type}" data-date="today" style="padding: 6px 12px; background: #3b82f6; color: white; border: none; border-radius: 6px; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
            <i class='bx bx-calendar'></i> Today
        </button>
        <button class="quick-date-btn" data-type="${type}" data-date="tomorrow" style="padding: 6px 12px; background: #10b981; color: white; border: none; border-radius: 6px; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
            <i class='bx bx-calendar-plus'></i> Tomorrow
        </button>
        <button class="quick-date-btn" data-type="${type}" data-date="yesterday" style="padding: 6px 12px; background: #f59e0b; color: white; border: none; border-radius: 6px; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
            <i class='bx bx-calendar-minus'></i> Yesterday
        </button>
        <button class="clear-all-btn" data-type="${type}" style="padding: 6px 12px; background: #64748b; color: white; border: none; border-radius: 6px; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
            <i class='bx bx-x'></i> Clear
        </button>
    `;
    
    section.appendChild(quickButtons);
    
    // Add event listeners to quick buttons
    quickButtons.querySelectorAll('.quick-date-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const dateType = this.getAttribute('data-date');
            const buttonType = this.getAttribute('data-type');
            let date = new Date();
            
            switch(dateType) {
                case 'today':
                    // Already today
                    break;
                case 'tomorrow':
                    date.setDate(date.getDate() + 1);
                    break;
                case 'yesterday':
                    date.setDate(date.getDate() - 1);
                    break;
            }
            
            const dateString = date.toISOString().split('T')[0];
            
            // Update the appropriate date filter
            switch(buttonType) {
                case 'patient':
                    if (dateFilter) {
                        dateFilter.value = dateString;
                        dateFilter.dispatchEvent(new Event('change'));
                    }
                    break;
                case 'appointment':
                    if (appointmentDateFilter) {
                        appointmentDateFilter.value = dateString;
                        appointmentDateFilter.dispatchEvent(new Event('change'));
                    }
                    break;
                case 'contact':
                    if (contactDateFilter) {
                        contactDateFilter.value = dateString;
                        contactDateFilter.dispatchEvent(new Event('change'));
                    }
                    break;
            }
        });
    });
    
    // Add event listener to clear button
    quickButtons.querySelector('.clear-all-btn').addEventListener('click', function() {
        const buttonType = this.getAttribute('data-type');
        
        switch(buttonType) {
            case 'patient':
                if (clearDateFilter) clearDateFilter.click();
                break;
            case 'appointment':
                if (clearAppointmentFilters) clearAppointmentFilters.click();
                break;
            case 'contact':
                if (clearContactFilters) clearContactFilters.click();
                break;
        }
    });
}

// Auto-refresh stats every 60 seconds
setInterval(() => {
    updatePatientStats();
    updateAppointmentStats();
    loadContacts(contactDateFilterValue, contactTypeFilterValue, contactStatusFilterValue);
}, 60000);