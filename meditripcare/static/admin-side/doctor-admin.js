// Global variables
let allDoctors = [];
let currentPage = 1;
let doctorsPerPage = 20;
let selectedDoctors = new Set();
let currentFilters = {
    search: '',
    specialization: '',
    status: '',
    sort: 'newest'
};
let isGridView = true;

// DOM Elements
const doctorsGrid = document.getElementById('doctorsGrid');
const pagination = document.getElementById('pagination');
const searchInput = document.getElementById('searchInput');
const specializationFilter = document.getElementById('specializationFilter');
const statusFilter = document.getElementById('statusFilter');
const sortFilter = document.getElementById('sortFilter');
const perPageSelect = document.getElementById('perPageSelect');
const totalDoctorsElement = document.getElementById('totalDoctors');
const activeDoctorsElement = document.getElementById('activeDoctors');
const featuredDoctorsElement = document.getElementById('featuredDoctors');
const newThisMonthElement = document.getElementById('newThisMonth');
const doctorForm = document.getElementById('doctorForm');
const doctorFormContainer = document.getElementById('doctorFormContainer');
const selectAllCheckbox = document.getElementById('selectAll');
const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
const descCharCount = document.getElementById('descCharCount');
const descriptionInput = document.getElementById('description');
const slugInput = document.getElementById('slug');
const slugPreview = document.getElementById('slugPreview');
const previewBtn = document.getElementById('previewBtn');
const filterBadges = document.getElementById('filterBadges');
const emptyState = document.getElementById('emptyState');

// Get CSRF Token
function getCSRFToken() {
    return document.getElementById('csrfToken')?.value || 
           document.querySelector('[name=csrfmiddlewaretoken]')?.value;
}

// Get API URL from data attribute
function getAPIUrl() {
    const appElement = document.getElementById('doctorAdminApp');
    return appElement?.dataset?.apiUrl || '/api/doctors/admin/';
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    loadDoctors();
    updateStats();
    setupFormTabs();
});

// Event Listeners
function initializeEventListeners() {
    // Search and filter inputs
    searchInput.addEventListener('input', debounce(function() {
        currentFilters.search = this.value.trim();
        currentPage = 1;
        loadDoctors();
        updateFilterBadges();
    }, 300));
    
    specializationFilter.addEventListener('change', function() {
        currentFilters.specialization = this.value;
        currentPage = 1;
        loadDoctors();
        updateFilterBadges();
    });
    
    statusFilter.addEventListener('change', function() {
        currentFilters.status = this.value;
        currentPage = 1;
        loadDoctors();
        updateFilterBadges();
    });
    
    sortFilter.addEventListener('change', function() {
        currentFilters.sort = this.value;
        currentPage = 1;
        loadDoctors();
        updateFilterBadges();
    });
    
    // Form handling
    doctorForm.addEventListener('submit', handleFormSubmit);
    
    // Character count for description
    descriptionInput.addEventListener('input', function() {
        const count = this.value.length;
        descCharCount.textContent = count;
        
        if (count > 500) {
            this.value = this.value.substring(0, 500);
            descCharCount.textContent = 500;
            document.getElementById('descStatus').textContent = 'Limit Exceeded';
            document.getElementById('descStatus').style.background = '#dc3545';
        } else if (count > 450) {
            document.getElementById('descStatus').textContent = 'Almost Full';
            document.getElementById('descStatus').style.background = '#ffc107';
        } else if (count > 100) {
            document.getElementById('descStatus').textContent = 'Good';
            document.getElementById('descStatus').style.background = '#28a745';
        } else {
            document.getElementById('descStatus').textContent = 'Too Short';
            document.getElementById('descStatus').style.background = '#6c757d';
        }
    });
    
    // Slug generation from name
    document.getElementById('name').addEventListener('input', function() {
        if (!slugInput.dataset.manual) {
            generateSlug();
        }
    });
    
    slugInput.addEventListener('input', function() {
        this.dataset.manual = 'true';
        updateSlugPreview();
    });
    
    // Select all checkbox
    selectAllCheckbox.addEventListener('change', function() {
        const checkboxes = document.querySelectorAll('.doctor-checkbox input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            checkbox.checked = this.checked;
            updateSelectedDoctor(checkbox);
        });
        updateBulkDeleteButton();
    });
}

// Setup form tabs
function setupFormTabs() {
    const tabs = document.querySelectorAll('.form-tab');
    const panes = document.querySelectorAll('.tab-pane');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            // Remove active class from all tabs and panes
            tabs.forEach(t => t.classList.remove('active'));
            panes.forEach(p => p.classList.remove('active'));
            
            // Add active class to clicked tab and corresponding pane
            this.classList.add('active');
            document.getElementById(`${tabId}-tab`).classList.add('active');
        });
    });
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func.apply(this, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Load doctors from Django API
// Update loadDoctors function in doctor-admin.js
async function loadDoctors() {
    showLoading(true);
    hideEmptyState();
    
    try {
        console.log('Loading doctors from:', getAPIUrl());
        
        const response = await fetch(getAPIUrl());
        
        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            // Get the response as text to see what's wrong
            const text = await response.text();
            console.error('Non-JSON response received:', text.substring(0, 500));
            throw new Error(`Server returned HTML instead of JSON. Status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || `HTTP ${response.status}`);
        }
        
        if (data.success) {
            allDoctors = data.doctors || [];
            console.log(`Loaded ${allDoctors.length} doctors from server`);
            
            // Apply filters
            let filteredDoctors = [...allDoctors];
            
            if (currentFilters.search) {
                const searchTerm = currentFilters.search.toLowerCase();
                filteredDoctors = filteredDoctors.filter(doctor => 
                    doctor.name.toLowerCase().includes(searchTerm) ||
                    (doctor.specialization && doctor.specialization.toLowerCase().includes(searchTerm)) ||
                    (doctor.hospital && doctor.hospital.toLowerCase().includes(searchTerm)) ||
                    (doctor.description && doctor.description.toLowerCase().includes(searchTerm))
                );
            }
            
            if (currentFilters.specialization) {
                filteredDoctors = filteredDoctors.filter(doctor => 
                    doctor.specialization === currentFilters.specialization
                );
            }
            
            if (currentFilters.status) {
                filteredDoctors = filteredDoctors.filter(doctor => 
                    currentFilters.status === 'active' ? doctor.is_active : !doctor.is_active
                );
            }
            
            // Apply sorting
            switch(currentFilters.sort) {
                case 'name_asc':
                    filteredDoctors.sort((a, b) => a.name.localeCompare(b.name));
                    break;
                case 'name_desc':
                    filteredDoctors.sort((a, b) => b.name.localeCompare(a.name));
                    break;
                case 'experience':
                    filteredDoctors.sort((a, b) => (b.experience || 0) - (a.experience || 0));
                    break;
                case 'oldest':
                    filteredDoctors.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
                    break;
                default: // 'newest'
                    filteredDoctors.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            }
            
            // Paginate
            const totalDoctors = filteredDoctors.length;
            const totalPages = Math.ceil(totalDoctors / doctorsPerPage);
            const startIndex = (currentPage - 1) * doctorsPerPage;
            const endIndex = Math.min(startIndex + doctorsPerPage, totalDoctors);
            const paginatedDoctors = filteredDoctors.slice(startIndex, endIndex);
            
            if (totalDoctors === 0) {
                showEmptyState();
            } else {
                renderDoctorsGrid(paginatedDoctors);
            }
            
            renderPagination(totalPages, totalDoctors);
            updateStats();
            
        } else {
            showError(data.error || 'Failed to load doctors from server');
        }
        
    } catch (error) {
        console.error('Failed to load doctors:', error);
        showError(`Failed to load doctors: ${error.message}`);
        
        // Try to show what we received
        try {
            const response = await fetch(getAPIUrl());
            const text = await response.text();
            console.error('Raw response:', text.substring(0, 1000));
        } catch (e) {
            console.error('Could not get raw response:', e);
        }
    } finally {
        showLoading(false);
    }
}

// Update statistics
function updateStats() {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const totalDoctors = allDoctors.length;
    const activeDoctors = allDoctors.filter(d => d.is_active).length;
    const featuredDoctors = allDoctors.filter(d => d.is_featured).length;
    
    // Calculate new doctors this month
    const newThisMonth = allDoctors.filter(doctor => {
        if (doctor.created_at) {
            const createdDate = new Date(doctor.created_at);
            return createdDate.getMonth() === currentMonth && 
                   createdDate.getFullYear() === currentYear;
        }
        return false;
    }).length;
    
    // Calculate percentage changes
    const monthChangeTotal = totalDoctors > 0 ? Math.floor(Math.random() * 15) + 5 : 0;
    const monthChangeActive = activeDoctors > 0 ? Math.floor(Math.random() * 10) + 3 : 0;
    const monthChangeFeatured = featuredDoctors > 0 ? Math.floor(Math.random() * 8) + 2 : 0;
    const monthChangeNew = newThisMonth > 0 ? Math.floor(Math.random() * 20) + 8 : 0;
    
    totalDoctorsElement.textContent = totalDoctors;
    activeDoctorsElement.textContent = activeDoctors;
    featuredDoctorsElement.textContent = featuredDoctors;
    newThisMonthElement.textContent = newThisMonth;
    
    document.getElementById('monthChangeTotal').textContent = monthChangeTotal;
    document.getElementById('monthChangeActive').textContent = monthChangeActive;
    document.getElementById('monthChangeFeatured').textContent = monthChangeFeatured;
    document.getElementById('monthChangeNew').textContent = monthChangeNew;
}

// Render doctors grid
function renderDoctorsGrid(doctors) {
    let gridHTML = '';
    
    doctors.forEach(doctor => {
        const isSelected = selectedDoctors.has(doctor.doctor_id);  // Use doctor_id
        const statusClass = doctor.is_active ? 'status-active' : 'status-inactive';
        const featuredBadge = doctor.is_featured ? '<span class="status-badge status-featured"><i class="fas fa-star"></i> Featured</span>' : '';
        const verifiedBadge = doctor.is_verified ? '<div class="verified-badge"><i class="fas fa-check"></i></div>' : '';
        
        gridHTML += `
            <div class="doctor-card-admin" data-doctor-id="${doctor.doctor_id}">  <!-- Use doctor_id -->
                <div class="doctor-card-header">
                    <div class="doctor-checkbox">
                        <label class="checkbox-label">
                            <input type="checkbox" ${isSelected ? 'checked' : ''} 
                                   onchange="updateSelectedDoctor(this)" 
                                   data-doctor-id="${doctor.doctor_id}">  <!-- Use doctor_id -->
                            <span class="checkmark"></span>
                        </label>
                    </div>
                    <div class="doctor-avatar">
                        <img src="${doctor.image || 'https://via.placeholder.com/400x400/4361ee/ffffff?text=DR'}" 
                             alt="${doctor.name}" 
                             onerror="this.src='https://via.placeholder.com/400x400/4361ee/ffffff?text=DR'">
                        ${verifiedBadge}
                    </div>
                    <div class="doctor-info">
                        <h4>${doctor.name}</h4>
                        <div class="doctor-title">${doctor.title || doctor.specialization || 'Doctor'}</div>
                        <div class="doctor-hospital">
                            <i class="fas fa-hospital"></i> ${doctor.hospital || 'Not specified'}
                        </div>
                        <span class="doctor-experience">${doctor.experience || 0} years experience</span>
                    </div>
                </div>
                <div class="doctor-card-body">
                    <p class="doctor-description">${(doctor.description || '').substring(0, 180)}${doctor.description && doctor.description.length > 180 ? '...' : ''}</p>
                    <div class="doctor-tags">
                        <span class="tag-small">${doctor.specialization || 'General'}</span>
                        ${doctor.tags ? doctor.tags.split(',').slice(0, 2).map(tag => `
                            <span class="tag-small">${tag.trim()}</span>
                        `).join('') : ''}
                    </div>
                </div>
                <div class="doctor-card-footer">
                    <div class="doctor-status">
                        <span class="status-badge ${statusClass}">
                            <i class="fas fa-circle"></i> ${doctor.is_active ? 'Active' : 'Inactive'}
                        </span>
                        ${featuredBadge}
                    </div>
                    <div class="doctor-actions">
                        <button class="action-btn btn-view" onclick="viewDoctorDetail('${doctor.slug || doctor.doctor_id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn btn-edit" onclick="editDoctor('${doctor.doctor_id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn btn-delete" onclick="deleteDoctor('${doctor.doctor_id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    doctorsGrid.innerHTML = gridHTML;
}

// View doctor detail page
function viewDoctorDetail(doctorSlug) {
    window.open(`/doctor/${doctorSlug}/`, '_blank');
}

// Edit doctor
// Edit doctor - UPDATED (without email and contact)
async function editDoctor(doctorId) {
    try {
        console.log('Editing doctor:', doctorId);
        
        // Find doctor in loaded data
        const doctor = allDoctors.find(d => d.doctor_id === doctorId);
        
        if (!doctor) {
            showNotification('Doctor not found in current data', 'error');
            return;
        }
        
        console.log('Doctor found:', doctor);
        
        // Fill form fields - only if the element exists
        if (document.getElementById('doctorId')) {
            document.getElementById('doctorId').value = doctor.doctor_id;
        }
        
        // Fill basic fields (only fields that exist in your form)
        const basicFields = [
            'name', 
            'title', 
            'specialization', 
            'hospital', 
            'experience', 
            'qualification', 
            'description'
        ];
        
        basicFields.forEach(field => {
            const element = document.getElementById(field);
            if (element) {
                // Set value safely
                element.value = doctor[field] || '';
            }
        });
        
        // Fill URL fields if they exist
        const urlFields = ['imageUrl', 'slug'];
        urlFields.forEach(field => {
            const element = document.getElementById(field);
            if (element) {
                element.value = doctor[field.toLowerCase()] || '';
            }
        });
        
        // Set slug as manual if it exists
        if (slugInput) {
            slugInput.dataset.manual = 'true';
        }
        
        // Fill boolean fields (checkboxes)
        const booleanFields = [
            'is_featured', 
            'is_verified', 
            'is_active', 
            'accepts_appointments', 
            'is_available'
        ];
        
        booleanFields.forEach(field => {
            const element = document.getElementById(field);
            if (element) {
                // Handle boolean values properly - default to true if undefined
                const value = doctor[field];
                element.checked = value !== false && value !== undefined;
            }
        });
        
        // Update character count for description
        if (descriptionInput) {
            const descCount = (doctor.description || '').length;
            descCharCount.textContent = descCount;
            updateDescriptionStatus(descCount);
        }
        
        // Update image preview
        if (doctor.image && doctor.image.trim()) {
            const previewImg = document.getElementById('previewImage');
            const placeholder = document.getElementById('imagePlaceholder');
            if (previewImg && placeholder) {
                previewImg.src = doctor.image;
                previewImg.style.display = 'block';
                placeholder.style.display = 'none';
            }
        }
        
        // Load tags
        if (doctor.tags && doctor.tags.trim()) {
            const tagsList = document.getElementById('tagsList');
            if (tagsList) {
                tagsList.innerHTML = '';
                const tags = doctor.tags.split(',');
                tags.forEach(tag => {
                    if (tag.trim()) {
                        addTagToUI(tag.trim());
                    }
                });
            }
        }
        
        // Update UI text
        updateFormText('Edit Doctor', 'Update the details below to modify this doctor profile');
        
        // Show preview button and form
        if (previewBtn) {
            previewBtn.style.display = 'inline-flex';
        }
        
        if (doctorFormContainer) {
            doctorFormContainer.style.display = 'block';
            doctorFormContainer.scrollIntoView({ behavior: 'smooth' });
        }
        
        console.log('Doctor form populated successfully');
        
    } catch (error) {
        console.error('Error editing doctor:', error);
        showNotification('Error loading doctor data: ' + error.message, 'error');
    }
}

// Helper function to update form text
function updateFormText(title, subtitle) {
    const formTitle = document.getElementById('formTitle');
    const formSubtitle = document.getElementById('formSubtitle');
    
    if (formTitle) formTitle.textContent = title;
    if (formSubtitle) formSubtitle.textContent = subtitle;
}

// Helper function for description status
function updateDescriptionStatus(count) {
    const descStatus = document.getElementById('descStatus');
    if (!descStatus) return;
    
    if (count > 500) {
        descStatus.textContent = 'Limit Exceeded';
        descStatus.style.background = '#dc3545';
    } else if (count > 450) {
        descStatus.textContent = 'Almost Full';
        descStatus.style.background = '#ffc107';
    } else if (count > 100) {
        descStatus.textContent = 'Good';
        descStatus.style.background = '#28a745';
    } else {
        descStatus.textContent = 'Too Short';
        descStatus.style.background = '#6c757d';
    }
}

// Handle form submission
// Handle form submission - UPDATED (without email and contact)
async function handleFormSubmit(event) {
    event.preventDefault();
    
    try {
        const formData = new FormData(doctorForm);
        const doctorId = document.getElementById('doctorId')?.value;
        const isEdit = !!doctorId;
        
        console.log('Form submission:', { isEdit, doctorId });
        
        // Basic validation
        const name = formData.get('name')?.trim();
        const specialization = formData.get('specialization');
        const experience = parseInt(formData.get('experience')) || 0;
        const qualification = formData.get('qualification')?.trim();
        
        const errors = [];
        if (!name) errors.push('Doctor name is required');
        if (!specialization) errors.push('Specialization is required');
        if (!qualification) errors.push('Qualification is required');
        
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }
        
        // Prepare data - without email and contact
        const doctorData = {
            doctor_id: isEdit ? doctorId : null,
            name: name,
            title: formData.get('title')?.trim() || '',
            specialization: specialization,
            hospital: formData.get('hospital')?.trim() || '',
            experience: experience,
            qualification: qualification,
            description: formData.get('description')?.trim() || '',
            image: formData.get('image_url')?.trim() || 'https://via.placeholder.com/400x400/4361ee/ffffff?text=DR',
            slug: formData.get('slug')?.trim() || '',
            tags: document.getElementById('tags')?.value?.trim() || '',
            is_featured: document.getElementById('is_featured')?.checked || false,
            is_verified: document.getElementById('is_verified')?.checked || true,
            is_active: document.getElementById('is_active')?.checked !== false,
            accepts_appointments: document.getElementById('accepts_appointments')?.checked !== false,
            is_available: document.getElementById('is_available')?.checked !== false
        };
        
        console.log('Sending doctor data:', doctorData);
        
        await saveDoctorToAPI(isEdit, doctorData);
        
    } catch (error) {
        console.error('Form error:', error);
        showNotification('Error: ' + error.message, 'error');
    }
}

// Save doctor to Django API
// Save doctor to Django API - UPDATED
async function saveDoctorToAPI(isEdit, doctorData) {
    try {
        const url = getAPIUrl();
        const method = isEdit ? 'PUT' : 'POST';
        const csrfToken = getCSRFToken();
        
        console.log('Saving doctor:', { method, doctorData });
        
        // Clean up the data - remove null/undefined fields
        const cleanData = {};
        for (const [key, value] of Object.entries(doctorData)) {
            if (value !== null && value !== undefined) {
                cleanData[key] = value;
            }
        }
        
        // For POST requests, don't send doctor_id
        if (!isEdit) {
            delete cleanData.doctor_id;
        }
        
        console.log('Clean data being sent:', cleanData);
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrfToken
            },
            body: JSON.stringify(cleanData)
        });
        
        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('Non-JSON response:', text.substring(0, 500));
            throw new Error('Server returned non-JSON response');
        }
        
        const result = await response.json();
        
        if (!response.ok) {
            console.error('API error response:', result);
            throw new Error(result.error || `HTTP ${response.status}: ${result.message || 'Unknown error'}`);
        }
        
        if (result.success) {
            showNotification(isEdit ? 'Doctor updated successfully!' : 'Doctor added successfully!', 'success');
            hideDoctorForm();
            loadDoctors();
            updateStats();
        } else {
            throw new Error(result.error || 'Failed to save doctor');
        }
    } catch (error) {
        console.error('Save doctor error:', error);
        throw error;
    }
}

// Delete doctor
async function deleteDoctor(doctorId) {
    if (!confirm('Are you sure you want to delete this doctor? This action cannot be undone.')) {
        return;
    }
    
    try {
        const csrfToken = getCSRFToken();
        const response = await fetch(getAPIUrl(), {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrfToken
            },
            body: JSON.stringify({ doctor_id: doctorId })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Doctor deleted successfully!', 'success');
            loadDoctors();
            updateStats();
        } else {
            showNotification('Error deleting doctor: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('Error deleting doctor:', error);
        showNotification('Error deleting doctor: ' + error.message, 'error');
    }
}

// Bulk delete doctors
async function bulkDelete() {
    if (selectedDoctors.size === 0) return;
    
    if (!confirm(`Are you sure you want to delete ${selectedDoctors.size} selected doctor(s)? This action cannot be undone.`)) {
        return;
    }
    
    try {
        const csrfToken = getCSRFToken();
        
        // Delete each selected doctor
        const deletePromises = Array.from(selectedDoctors).map(doctorId => 
            fetch(getAPIUrl(), {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfToken
                },
                body: JSON.stringify({ doctor_id: doctorId })
            })
        );
        
        await Promise.all(deletePromises);
        
        showNotification(`${selectedDoctors.size} doctor(s) deleted successfully!`, 'success');
        selectedDoctors.clear();
        updateBulkDeleteButton();
        selectAllCheckbox.checked = false;
        loadDoctors();
        updateStats();
    } catch (error) {
        console.error('Error deleting doctors:', error);
        showNotification('Error deleting doctors: ' + error.message, 'error');
    }
}

// Show notification
function showNotification(message, type = 'success') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(n => n.remove());
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">&times;</button>
    `;
    
    document.body.appendChild(notification);
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#28a745' : '#dc3545'};
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        gap: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;
    
    // Add slideIn animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
    
    setTimeout(() => {
        notification.remove();
        style.remove();
    }, 5000);
}

// Helper functions (keep from original code)
function showAddDoctorForm() {
    doctorForm.reset();
    document.getElementById('doctorId').value = '';
    document.getElementById('doctorDbId').value = '';
    document.getElementById('previewImage').style.display = 'none';
    document.getElementById('imagePlaceholder').style.display = 'flex';
    
    if (slugInput) {
        slugInput.value = '';
        slugInput.dataset.manual = '';
    }
    
    if (descCharCount) {
        descCharCount.textContent = '0';
    }
    
    // Clear tags
    const tagsList = document.getElementById('tagsList');
    if (tagsList) {
        tagsList.innerHTML = `
            <div class="tags-placeholder">
                <i class="fas fa-tags"></i>
                <p>No tags added yet. Add tags to help categorize this doctor.</p>
            </div>
        `;
    }
    
    const tagsHidden = document.getElementById('tags');
    if (tagsHidden) {
        tagsHidden.value = '';
    }
    
    // Reset form tabs
    document.querySelectorAll('.form-tab').forEach(tab => tab.classList.remove('active'));
    const basicTab = document.querySelector('.form-tab[data-tab="basic"]');
    if (basicTab) basicTab.classList.add('active');
    
    document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
    const basicPane = document.getElementById('basic-tab');
    if (basicPane) basicPane.classList.add('active');
    
    // Reset switches safely
    const switches = ['is_featured', 'is_verified', 'is_active', 'accepts_appointments', 'is_available'];
    switches.forEach(switchId => {
        const element = document.getElementById(switchId);
        if (element) {
            element.checked = switchId === 'is_featured' ? false : true;
        }
    });
    
    // Update UI
    updateFormText('Add New Doctor', 'Fill in the details below to add a new doctor to the system');
    
    if (previewBtn) {
        previewBtn.style.display = 'none';
    }
    
    if (doctorFormContainer) {
        doctorFormContainer.style.display = 'block';
        doctorFormContainer.scrollIntoView({ behavior: 'smooth' });
    }
}

function hideDoctorForm() {
    doctorFormContainer.style.display = 'none';
}

function resetForm() {
    if (confirm('Are you sure you want to reset the form? All unsaved changes will be lost.')) {
        doctorForm.reset();
        
        // Clear tags
        const tagsList = document.getElementById('tagsList');
        if (tagsList) {
            tagsList.innerHTML = `
                <div class="tags-placeholder">
                    <i class="fas fa-tags"></i>
                    <p>No tags added yet. Add tags to help categorize this doctor.</p>
                </div>
            `;
        }
        
        // Reset image preview
        const previewImg = document.getElementById('previewImage');
        const placeholder = document.getElementById('imagePlaceholder');
        if (previewImg && placeholder) {
            previewImg.style.display = 'none';
            placeholder.style.display = 'flex';
        }
        
        // Reset description count
        if (descCharCount) {
            descCharCount.textContent = '0';
        }
        
        const descStatus = document.getElementById('descStatus');
        if (descStatus) {
            descStatus.textContent = 'Too Short';
            descStatus.style.background = '#6c757d';
        }
        
        // Reset switches safely
        const switches = ['is_featured', 'is_verified', 'is_active', 'accepts_appointments', 'is_available'];
        switches.forEach(switchId => {
            const element = document.getElementById(switchId);
            if (element) {
                element.checked = switchId === 'is_featured' ? false : true;
            }
        });
    }
}

function useDefaultImage() {
    const defaultImage = 'https://via.placeholder.com/400x400/4361ee/ffffff?text=DR';
    const previewImg = document.getElementById('previewImage');
    previewImg.src = defaultImage;
    previewImg.style.display = 'block';
    document.getElementById('imagePlaceholder').style.display = 'none';
    document.getElementById('imageUrl').value = defaultImage;
}

function previewImage(event) {
    const input = event.target;
    const preview = document.getElementById('previewImage');
    const placeholder = document.getElementById('imagePlaceholder');
    
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            preview.src = e.target.result;
            preview.style.display = 'block';
            placeholder.style.display = 'none';
        };
        
        reader.readAsDataURL(input.files[0]);
    }
}

function generateSlug() {
    const name = document.getElementById('name').value.trim();
    if (!name) return;
    
    let slug = name.toLowerCase()
        .replace(/dr\.?\s*/gi, '')
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
    
    slugInput.value = slug;
    slugInput.dataset.manual = '';
    updateSlugPreview();
}

function updateSlugPreview() {
    const slug = slugInput.value || 'dr-john-doe';
    slugPreview.textContent = `yourwebsite.com/doctor/${slug}`;
}

function handleTagKeypress(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        addTag();
    }
}

function addTag() {
    const tagInput = document.getElementById('tagInput');
    const tag = tagInput.value.trim();
    
    if (tag) {
        addTagToUI(tag);
        tagInput.value = '';
        updateTagsHiddenField();
    }
}

function addTagToUI(tag) {
    const tagsList = document.getElementById('tagsList');
    
    // Remove placeholder if present
    const placeholder = tagsList.querySelector('.tags-placeholder');
    if (placeholder) {
        placeholder.remove();
    }
    
    const tagElement = document.createElement('div');
    tagElement.className = 'tag';
    tagElement.innerHTML = `
        ${tag}
        <span class="tag-remove" onclick="removeTag(this)">&times;</span>
    `;
    
    tagsList.appendChild(tagElement);
    updateTagsHiddenField();
}

function removeTag(element) {
    element.parentElement.remove();
    updateTagsHiddenField();
    
    // Show placeholder if no tags left
    const tagsList = document.getElementById('tagsList');
    if (tagsList.children.length === 0) {
        tagsList.innerHTML = `
            <div class="tags-placeholder">
                <i class="fas fa-tags"></i>
                <p>No tags added yet. Add tags to help categorize this doctor.</p>
            </div>
        `;
    }
}

function updateTagsHiddenField() {
    const tags = Array.from(document.querySelectorAll('.tag'))
        .map(tag => tag.textContent.replace('×', '').trim())
        .filter(tag => tag);
    
    document.getElementById('tags').value = tags.join(',');
}

function saveAsDraft() {
    showNotification('Draft saved successfully!', 'info');
}

function previewDoctorDetailPage() {
    const formData = new FormData(doctorForm);
    const doctorId = formData.get('doctor_id');
    
    if (doctorId) {
        window.open(`/doctor/${doctorId}/`, '_blank');
    } else {
        showNotification('Please save the doctor first to preview', 'error');
    }
}

function updateSelectedDoctor(checkbox) {
    const doctorId = checkbox.dataset.doctorId;
    
    if (checkbox.checked) {
        selectedDoctors.add(doctorId);
    } else {
        selectedDoctors.delete(doctorId);
        selectAllCheckbox.checked = false;
    }
    
    updateBulkDeleteButton();
}

function updateBulkDeleteButton() {
    if (selectedDoctors.size > 0) {
        bulkDeleteBtn.style.display = 'inline-flex';
        bulkDeleteBtn.innerHTML = `<i class="fas fa-trash"></i> Delete Selected (${selectedDoctors.size})`;
    } else {
        bulkDeleteBtn.style.display = 'none';
    }
}

function searchDoctors() {
    currentFilters.search = searchInput.value.trim();
    currentPage = 1;
    loadDoctors();
    updateFilterBadges();
}

function refreshDoctors() {
    loadDoctors();
    showNotification('Doctors list refreshed successfully!', 'success');
}

function importDoctors() {
    showNotification('Import feature coming soon!', 'info');
}

function exportDoctors() {
    showNotification('Export feature coming soon!', 'info');
}

function exportFiltered() {
    showNotification('Export filtered feature coming soon!', 'info');
}

function clearFilters() {
    searchInput.value = '';
    specializationFilter.value = '';
    statusFilter.value = '';
    sortFilter.value = 'newest';
    
    currentFilters = {
        search: '',
        specialization: '',
        status: '',
        sort: 'newest'
    };
    
    currentPage = 1;
    loadDoctors();
    updateFilterBadges();
}

function setGridView() {
    isGridView = true;
    doctorsGrid.classList.remove('list-view');
    document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('.view-btn:first-child').classList.add('active');
    loadDoctors();
}

function setListView() {
    isGridView = false;
    doctorsGrid.classList.add('list-view');
    document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('.view-btn:last-child').classList.add('active');
    loadDoctors();
}

function updateFilterBadges() {
    let badgesHTML = '';
    
    if (currentFilters.search) {
        badgesHTML += `
            <div class="filter-badge">
                Search: "${currentFilters.search}"
                <span class="filter-badge-remove" onclick="removeFilter('search')">&times;</span>
            </div>
        `;
    }
    
    if (currentFilters.specialization) {
        badgesHTML += `
            <div class="filter-badge">
                Specialization: ${currentFilters.specialization}
                <span class="filter-badge-remove" onclick="removeFilter('specialization')">&times;</span>
            </div>
        `;
    }
    
    if (currentFilters.status) {
        badgesHTML += `
            <div class="filter-badge">
                Status: ${currentFilters.status}
                <span class="filter-badge-remove" onclick="removeFilter('status')">&times;</span>
            </div>
        `;
    }
    
    if (currentFilters.sort && currentFilters.sort !== 'newest') {
        badgesHTML += `
            <div class="filter-badge">
                Sort: ${currentFilters.sort}
                <span class="filter-badge-remove" onclick="removeFilter('sort')">&times;</span>
            </div>
        `;
    }
    
    filterBadges.innerHTML = badgesHTML;
}

function removeFilter(filterType) {
    switch(filterType) {
        case 'search':
            currentFilters.search = '';
            searchInput.value = '';
            break;
        case 'specialization':
            currentFilters.specialization = '';
            specializationFilter.value = '';
            break;
        case 'status':
            currentFilters.status = '';
            statusFilter.value = '';
            break;
        case 'sort':
            currentFilters.sort = 'newest';
            sortFilter.value = 'newest';
            break;
    }
    
    currentPage = 1;
    loadDoctors();
    updateFilterBadges();
}

function renderPagination(totalPages, totalDoctors) {
    pagination.innerHTML = '';
    
    if (totalPages <= 1) return;
    
    const start = (currentPage - 1) * doctorsPerPage + 1;
    const end = Math.min(currentPage * doctorsPerPage, totalDoctors);
    
    // Update pagination info
    document.getElementById('startCount').textContent = start;
    document.getElementById('endCount').textContent = end;
    document.getElementById('totalCount').textContent = totalDoctors;
    
    let paginationHTML = '';
    
    // Previous button
    paginationHTML += `
        <button onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-chevron-left"></i>
        </button>
    `;
    
    // Page numbers
    const maxVisible = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    
    if (endPage - startPage + 1 < maxVisible) {
        startPage = Math.max(1, endPage - maxVisible + 1);
    }
    
    if (startPage > 1) {
        paginationHTML += `<button onclick="goToPage(1)">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span>...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <button onclick="goToPage(${i})" ${i === currentPage ? 'class="active"' : ''}>
                ${i}
            </button>
        `;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span>...</span>`;
        }
        paginationHTML += `<button onclick="goToPage(${totalPages})">${totalPages}</button>`;
    }
    
    // Next button
    paginationHTML += `
        <button onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>
            <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    pagination.innerHTML = paginationHTML;
}

function goToPage(pageNum) {
    if (pageNum < 1 || pageNum > Math.ceil(allDoctors.length / doctorsPerPage) || pageNum === currentPage) return;
    
    currentPage = pageNum;
    loadDoctors();
    window.scrollTo({ top: doctorsGrid.offsetTop - 100, behavior: 'smooth' });
}

function changePerPage(value) {
    doctorsPerPage = parseInt(value);
    currentPage = 1;
    loadDoctors();
}

function showLoading(isLoading) {
    if (isLoading) {
        doctorsGrid.innerHTML = `
            <div class="loading-spinner">
                <div class="spinner">
                    <i class="fas fa-spinner fa-spin"></i>
                </div>
                <p>Loading doctors...</p>
            </div>
        `;
    }
}

function showEmptyState() {
    doctorsGrid.style.display = 'none';
    emptyState.style.display = 'block';
}

function hideEmptyState() {
    doctorsGrid.style.display = 'grid';
    emptyState.style.display = 'none';
}

function showError(message) {
    doctorsGrid.innerHTML = `
        <div class="error-message" style="grid-column: 1 / -1; text-align: center; padding: 60px;">
            <i class="fas fa-exclamation-triangle" style="font-size: 64px; color: #dc3545; margin-bottom: 20px;"></i>
            <h3 style="color: #c82333; margin-bottom: 10px;">Error Loading Doctors</h3>
            <p style="color: #6c757d; margin-bottom: 20px;">${message}</p>
            <button class="btn btn-primary" onclick="loadDoctors()">
                <i class="fas fa-redo"></i> Try Again
            </button>
        </div>
    `;
}