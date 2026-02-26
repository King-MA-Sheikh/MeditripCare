// ================= CONFIGURATION =================
const ITEMS_PER_PAGE_ADMIN = 9;
let currentPageAdmin = 1;
let allAdminHospitals = [];
let totalAdminHospitals = 0;
let totalAdminPages = 1;
let hospitalToDelete = null;
let editMode = false;
let isLoading = false;

// ================= API ENDPOINTS =================
const API_ENDPOINTS = {
    HOSPITALS: '/api/hospitals/admin/',
    LIST: '/api/hospitals/list/',
    SEARCH: '/api/hospitals/search/',
    IMPORT: '/api/hospitals/import/'
};

// ================= DOM ELEMENTS =================
const hospitalsAdminGrid = document.getElementById('hospitalsAdminGrid');
const adminPagination = document.getElementById('adminPagination');
const adminSearchInput = document.getElementById('adminSearchInput');
const statusFilter = document.getElementById('statusFilter');
const sortFilter = document.getElementById('sortFilter');
const hospitalModal = document.getElementById('hospitalModal');
const deleteModal = document.getElementById('deleteModal');
const statsBar = document.getElementById('statsBar');
const hospitalForm = document.getElementById('hospitalForm');
const importFileInput = document.getElementById('importFile');

// ================= INITIALIZATION =================
function initAdminDashboard() {
    console.log('Initializing admin dashboard...');
    
    // Setup event listeners
    setupEventListeners();
    
    // Setup keyboard shortcuts
    setupKeyboardShortcuts();
    
    // Setup action dots
    setupActionDots();
    
    // Load initial data
    initializeHospitals();
}

// Initialize hospitals
async function initializeHospitals() {
    console.log('Loading initial hospitals...');
    const result = await loadHospitalsFromAPI(1);
    if (!result.success) {
        showHospitalErrorState();
    } else {
        loadAdminHospitals();
        createAdminPagination();
        updateStatistics();
    }
}

// ================= UTILITY FUNCTIONS =================

// Get CSRF token for Django
function getCsrfToken() {
    const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]');
    return csrfToken ? csrfToken.value : '';
}

// Show toast notification
function showToast(message, type = 'info') {
    // Remove existing toast
    const existingToast = document.querySelector('.toast-notification');
    if (existingToast) {
        existingToast.remove();
    }
    
    // Create new toast
    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    
    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-${icons[type] || 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Show toast
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.remove();
            }
        }, 300);
    }, 3000);
}

// Show loading state
function showLoading(message = 'Loading...') {
    if (!document.querySelector('.admin-loading')) {
        const overlay = document.createElement('div');
        overlay.className = 'admin-loading';
        overlay.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner fa-spin"></i>
                <p>${message}</p>
            </div>
        `;
        document.body.appendChild(overlay);
    } else {
        document.querySelector('.admin-loading .loading-spinner p').textContent = message;
    }
}

// Hide loading state
function hideLoading() {
    const overlay = document.querySelector('.admin-loading');
    if (overlay) {
        overlay.remove();
    }
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    } catch (e) {
        return 'Invalid Date';
    }
}

// Slugify text
function slugify(text) {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

// Get current sort value for API
function getCurrentSort() {
    const sortValue = sortFilter.value;
    switch(sortValue) {
        case 'newest': return '-created_at';
        case 'oldest': return 'created_at';
        case 'name-asc': return 'name';
        case 'name-desc': return '-name';
        default: return '-created_at';
    }
}

// ================= SETUP FUNCTIONS =================

// Set up event listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Search input - debounced
    let searchTimeout;
    if (adminSearchInput) {
        adminSearchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchHospitalsAdmin();
            }, 500);
        });
    }
    
    // Slug preview when name changes
    const hospitalNameInput = document.getElementById('hospitalName');
    if (hospitalNameInput) {
        hospitalNameInput.addEventListener('input', function() {
            updateSlugPreview();
        });
        
        // Auto-slug generation
        hospitalNameInput.addEventListener('blur', function() {
            if (!editMode && !document.getElementById('hospitalSlug').value) {
                const slug = slugify(this.value);
                document.getElementById('hospitalSlug').value = slug;
                updateSlugPreview();
            }
        });
    }
    
    // Auto-generate specialties from description
    const hospitalDescription = document.getElementById('hospitalDescription');
    if (hospitalDescription) {
        hospitalDescription.addEventListener('blur', function() {
            autoGenerateSpecialties();
        });
    }
    
    // Status filter change
    if (statusFilter) {
        statusFilter.addEventListener('change', function() {
            filterByStatus();
        });
    }
    
    // Sort filter change
    if (sortFilter) {
        sortFilter.addEventListener('change', function() {
            sortHospitals();
        });
    }
    
    // Modal close on overlay click
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                if (this.id === 'hospitalModal') closeModal();
                if (this.id === 'deleteModal') closeDeleteModal();
            }
        });
    });
    
    // Close modals with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            if (hospitalModal.style.display === 'flex') closeModal();
            if (deleteModal.style.display === 'flex') closeDeleteModal();
        }
    });
    
    console.log('Event listeners setup complete');
}

// Setup action dots menu functionality
function setupActionDots() {
    console.log('Setting up action dots...');
    
    document.addEventListener('click', function(e) {
        // Close all action menus when clicking outside
        if (!e.target.closest('.action-dots-btn') && !e.target.closest('.action-dots-menu')) {
            document.querySelectorAll('.action-dots-menu').forEach(menu => {
                menu.classList.remove('show');
            });
            document.querySelectorAll('.action-dots-btn').forEach(btn => {
                btn.classList.remove('active');
            });
        }
    });
    
    // Handle action dots button clicks
    document.addEventListener('click', function(e) {
        const dotsBtn = e.target.closest('.action-dots-btn');
        if (dotsBtn) {
            e.stopPropagation();
            const menu = dotsBtn.parentElement.querySelector('.action-dots-menu');
            const isVisible = menu.classList.contains('show');
            
            // Close all other menus
            document.querySelectorAll('.action-dots-menu').forEach(m => {
                m.classList.remove('show');
            });
            document.querySelectorAll('.action-dots-btn').forEach(b => {
                b.classList.remove('active');
            });
            
            // Toggle current menu
            if (!isVisible) {
                menu.classList.add('show');
                dotsBtn.classList.add('active');
            }
        }
    });
    
    // Handle menu item clicks
    document.addEventListener('click', function(e) {
        const menuItem = e.target.closest('.action-dots-menu button');
        if (menuItem) {
            const menu = menuItem.closest('.action-dots-menu');
            const card = menu.closest('.hospital-card-admin');
            const hospitalId = card.dataset.id;
            
            // Close menu
            menu.classList.remove('show');
            menu.parentElement.querySelector('.action-dots-btn').classList.remove('active');
            
            // Handle different actions
            if (menuItem.classList.contains('edit-btn')) {
                editHospital(hospitalId);
            } else if (menuItem.classList.contains('preview-btn')) {
                previewHospital(hospitalId);
            } else if (menuItem.classList.contains('status-btn')) {
                toggleHospitalStatus(hospitalId);
            } else if (menuItem.classList.contains('delete-btn')) {
                openDeleteModal(hospitalId);
            }
        }
    });
}

// Set up keyboard shortcuts
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + K to focus search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            if (adminSearchInput) {
                adminSearchInput.focus();
                adminSearchInput.select();
            }
        }
        
        // F5 to refresh
        if (e.key === 'F5') {
            e.preventDefault();
            refreshHospitals();
        }
        
        // Ctrl/Cmd + N to add new hospital
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            openAddHospitalModal();
        }
    });
}

// ================= API FUNCTIONS =================

// Load hospitals from Django API with pagination
async function loadHospitalsFromAPI(page = currentPageAdmin) {
    try {
        showLoading('Loading hospitals...');
        
        // Build URL with pagination parameters
        const params = new URLSearchParams({
            page: page,
            per_page: ITEMS_PER_PAGE_ADMIN,
            sort: getCurrentSort()
        });
        
        // Add search filter if present
        const searchTerm = adminSearchInput ? adminSearchInput.value.trim() : '';
        if (searchTerm) {
            params.append('search', searchTerm);
        }
        
        // Add status filter if not 'all'
        const status = statusFilter ? statusFilter.value : 'all';
        if (status !== 'all') {
            params.append('status', status);
        }
        
        const url = `/api/hospitals/admin/?${params.toString()}`;
        console.log('Fetching hospitals from:', url);
        
        const response = await fetch(url, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Hospitals data received:', data);
        
        if (data.success) {
            // Store hospitals for current page only
            allAdminHospitals = data.hospitals.map(hospital => ({
                id: hospital.hospital_id || hospital.id,
                name: hospital.name,
                slug: hospital.slug,
                description: hospital.description,
                short_description: hospital.short_description || '',
                image: hospital.image || 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png',
                status: hospital.status,
                tag: hospital.tag || 'HOSPITAL',
                hero_text: hospital.hero_text || '',
                about_text: hospital.about_text || '',
                why_choose_points: hospital.why_choose_points || [],
                specialties: hospital.specialties || '',
                location: hospital.location || '',
                doctors_text: hospital.doctors_text || 'Doctor profiles will appear here once added for this hospital.',
                created_at: hospital.created_at,
                updated_at: hospital.updated_at,
                created_by: hospital.created_by,
                updated_by: hospital.updated_by
            }));
            
            // Update pagination info from API response
            totalAdminHospitals = data.total || 0;
            totalAdminPages = data.total_pages || 1;
            currentPageAdmin = data.page || 1;
            
            return { success: true, data: data };
        } else {
            throw new Error(data.message || 'Failed to load hospitals');
        }
    } catch (error) {
        console.error('Error loading hospitals:', error);
        showToast('Error loading hospitals: ' + error.message, 'error');
        return { success: false, message: error.message };
    } finally {
        hideLoading();
    }
}

// Save hospital via API
async function saveHospitalAPI(hospitalData) {
    try {
        const method = editMode ? 'PUT' : 'POST';
        
        // Get CSRF token properly
        const csrfToken = getCsrfToken();
        if (!csrfToken) {
            throw new Error('CSRF token not found. Please refresh the page.');
        }
        
        const headers = {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfToken,
            'X-Requested-With': 'XMLHttpRequest'
        };
        
        showLoading(editMode ? 'Updating hospital...' : 'Creating hospital...');
        
        let url = API_ENDPOINTS.HOSPITALS;
        if (editMode && hospitalData.hospital_id) {
            url = `${API_ENDPOINTS.HOSPITALS}?hospital_id=${hospitalData.hospital_id}`;
        }
        
        console.log('Saving hospital:', { method, url, hospitalData });
        
        const response = await fetch(url, {
            method: method,
            headers: headers,
            body: JSON.stringify(hospitalData),
            credentials: 'same-origin'
        });
        
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            const text = await response.text();
            console.error('Non-JSON response:', text.substring(0, 200));
            throw new Error(`Server returned non-JSON response (${response.status})`);
        }
        
        const data = await response.json();
        console.log('Save response:', data);
        
        if (!response.ok) {
            throw new Error(data.message || `HTTP ${response.status}`);
        }
        
        if (data.success) {
            showToast(
                editMode ? 'Hospital updated successfully!' : 'Hospital created successfully!',
                'success'
            );
            return { success: true, data };
        } else {
            throw new Error(data.message || 'Operation failed');
        }
    } catch (error) {
        console.error('Error saving hospital:', error);
        showToast('Error saving hospital: ' + error.message, 'error');
        return { success: false, message: error.message };
    } finally {
        hideLoading();
    }
}

// Delete hospital via API
async function deleteHospitalAPI(hospitalId) {
    try {
        showLoading('Deleting hospital...');
        
        const response = await fetch(`${API_ENDPOINTS.HOSPITALS}?hospital_id=${hospitalId}`, {
            method: 'DELETE',
            headers: {
                'X-CSRFToken': getCsrfToken(),
                'X-Requested-With': 'XMLHttpRequest'
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || `HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Hospital deleted successfully!', 'success');
            return { success: true };
        } else {
            throw new Error(data.message || 'Delete failed');
        }
    } catch (error) {
        console.error('Error deleting hospital:', error);
        showToast('Error deleting hospital: ' + error.message, 'error');
        return { success: false, message: error.message };
    } finally {
        hideLoading();
    }
}

// ================= HOSPITAL MANAGEMENT FUNCTIONS =================

// Load hospitals for admin view
function loadAdminHospitals() {
    console.log('Loading admin hospitals display...');
    if (!hospitalsAdminGrid) return;
    
    hospitalsAdminGrid.innerHTML = '';
    
    if (allAdminHospitals.length === 0) {
        showEmptyState();
        return;
    }
    
    allAdminHospitals.forEach((hospital, index) => {
        const hospitalCard = createHospitalCard(hospital, index);
        hospitalsAdminGrid.appendChild(hospitalCard);
    });
}

// Create hospital card element
function createHospitalCard(hospital, index) {
    const card = document.createElement('div');
    card.className = 'hospital-card-admin';
    card.dataset.id = hospital.id;
    card.dataset.index = index;
    
    // Format dates
    const createdDate = formatDate(hospital.created_at);
    const updatedDate = formatDate(hospital.updated_at);
    
    // Extract specialties for display
    const specialties = hospital.specialties ? hospital.specialties.split(',').slice(0, 3) : [];
    const specialtiesHtml = specialties.map(spec => 
        `<span class="specialty-tag">${spec.trim()}</span>`
    ).join('');
    
    // Status badge
    const statusBadge = hospital.status === 'published' 
        ? `<div class="card-status status-published">Published</div>`
        : `<div class="card-status status-draft">Draft</div>`;
    
    // Why choose points count
    const whyChooseCount = hospital.why_choose_points ? hospital.why_choose_points.length : 0;
    
    card.innerHTML = `
        <!-- Action Dots Menu -->
        <div class="card-actions-dots">
            <button class="action-dots-btn">
                <i class="fas fa-ellipsis-v"></i>
            </button>
            <div class="action-dots-menu">
                <button class="edit-btn">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="preview-btn">
                    <i class="fas fa-eye"></i> Preview
                </button>
                <button class="status-btn">
                    <i class="fas fa-toggle-${hospital.status === 'published' ? 'off' : 'on'}"></i>
                    ${hospital.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>
                <button class="delete-btn">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
        
        ${statusBadge}
        
        <div class="card-image">
            <img src="${hospital.image}" 
                 alt="${hospital.name}" 
                 onerror="this.src='https://indiamedtrip.com/assets/images/hospitals_placeholder.png'">
        </div>
        
        <div class="card-content">
            <h3 class="card-title">${hospital.name}</h3>
            <span class="card-slug">/${hospital.slug}</span>
            
            <p class="card-description">${hospital.short_description || (hospital.description ? hospital.description.substring(0, 100) + '...' : 'No description')}</p>
            
            ${specialties.length > 0 ? `
                <div class="card-specialties">
                    ${specialtiesHtml}
                    ${hospital.specialties && hospital.specialties.split(',').length > 3 ? 
                        `<span class="specialty-tag">+${hospital.specialties.split(',').length - 3} more</span>` : ''}
                </div>
            ` : ''}
            
            <div class="card-meta">
                <div class="meta-item">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${hospital.location || 'Location not set'}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-list-check"></i>
                    <span>Why Choose: ${whyChooseCount} points</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-calendar"></i>
                    <span>Created: ${createdDate}</span>
                </div>
            </div>
            
            <div class="card-footer">
                <div class="quick-actions">
                    <button class="quick-action-btn edit-btn" data-tooltip="Edit" onclick="event.stopPropagation(); editHospital('${hospital.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="quick-action-btn preview-btn" data-tooltip="Preview" onclick="event.stopPropagation(); previewHospital('${hospital.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="quick-action-btn delete-btn" data-tooltip="Delete" onclick="event.stopPropagation(); openDeleteModal('${hospital.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <button class="btn-view-details" onclick="event.stopPropagation(); viewHospitalDetails('${hospital.id}')">
                    View Details <i class="fas fa-arrow-right"></i>
                </button>
            </div>
        </div>
    `;
    
    // Add click event for card selection
    card.addEventListener('click', function(e) {
        if (!e.target.closest('.action-dots-btn') && 
            !e.target.closest('.action-dots-menu') &&
            !e.target.closest('.quick-actions') &&
            !e.target.closest('.btn-view-details')) {
            toggleCardSelection(this);
        }
    });
    
    return card;
}

// Show empty state
function showEmptyState() {
    const searchTerm = adminSearchInput ? adminSearchInput.value.trim() : '';
    const status = statusFilter ? statusFilter.value : 'all';
    
    let message = '';
    let icon = 'fas fa-hospital';
    let action = '';
    
    if (searchTerm) {
        message = `No hospitals found matching "${searchTerm}"`;
        icon = 'fas fa-search';
        action = `<button class="btn-clear-filters" onclick="clearFilters()">
                    <i class="fas fa-times"></i> Clear Search
                  </button>`;
    } else if (status !== 'all') {
        message = `No ${status} hospitals found`;
        icon = 'fas fa-filter';
        action = `<button class="btn-clear-filters" onclick="clearFilters()">
                    <i class="fas fa-times"></i> Clear Filter
                  </button>`;
    } else {
        message = 'No hospitals found. Get started by adding your first hospital!';
        icon = 'fas fa-plus-circle';
        action = `<button class="btn-add-hospital" onclick="openAddHospitalModal()">
                    <i class="fas fa-plus-circle"></i> Add Your First Hospital
                  </button>`;
    }
    
    hospitalsAdminGrid.innerHTML = `
        <div class="no-results">
            <i class="${icon}"></i>
            <h3>${message}</h3>
            <p>${searchTerm || status !== 'all' ? 'Try adjusting your search or filters' : 'Create your first hospital to get started with the management system.'}</p>
            <div class="action-buttons" style="margin-top: 20px;">
                ${action}
                <button class="btn-refresh" onclick="refreshHospitals()">
                    <i class="fas fa-sync-alt"></i> Refresh
                </button>
            </div>
        </div>
    `;
}

// Show error state
function showHospitalErrorState() {
    hospitalsAdminGrid.innerHTML = `
        <div class="no-results">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Failed to load hospitals</h3>
            <p>Please check your connection and try again.</p>
            <button class="btn-refresh" onclick="refreshHospitals()" style="margin-top: 15px;">
                <i class="fas fa-sync-alt"></i> Retry
            </button>
        </div>
    `;
}

// ================= SEARCH AND FILTER FUNCTIONS =================

// Search hospitals in admin
async function searchHospitalsAdmin() {
    // Reset to first page when searching
    currentPageAdmin = 1;
    
    // Reload hospitals from API with current filters
    const success = await loadHospitalsFromAPI(1);
    if (success) {
        loadAdminHospitals();
        createAdminPagination();
    }
}

// Filter by status
async function filterByStatus() {
    // Reset to first page when filtering
    currentPageAdmin = 1;
    
    const success = await loadHospitalsFromAPI(1);
    if (success) {
        loadAdminHospitals();
        createAdminPagination();
    }
}

// Sort hospitals
async function sortHospitals() {
    // Reset to first page when sorting
    currentPageAdmin = 1;
    
    const success = await loadHospitalsFromAPI(1);
    if (success) {
        loadAdminHospitals();
        createAdminPagination();
        showToast(`Sorted by: ${getSortDisplayName(sortFilter.value)}`, 'info');
    }
}

// Get display name for sort option
function getSortDisplayName(sortValue) {
    switch(sortValue) {
        case 'newest': return 'Newest First';
        case 'oldest': return 'Oldest First';
        case 'name-asc': return 'Name (A-Z)';
        case 'name-desc': return 'Name (Z-A)';
        default: return 'Default';
    }
}

// Clear all filters
function clearFilters() {
    if (adminSearchInput) adminSearchInput.value = '';
    if (statusFilter) statusFilter.value = 'all';
    if (sortFilter) sortFilter.value = 'newest';
    searchHospitalsAdmin();
    showToast('Filters cleared', 'info');
}

// Show all hospitals
function showAllHospitals() {
    clearFilters();
}

// Refresh hospitals
async function refreshHospitals() {
    const success = await loadHospitalsFromAPI(currentPageAdmin);
    if (success) {
        loadAdminHospitals();
        createAdminPagination();
        showToast('Hospital list refreshed', 'success');
    }
}

// ================= MODAL FUNCTIONS =================

// Open add hospital modal
function openAddHospitalModal() {
    editMode = false;
    document.getElementById('modalTitle').textContent = 'Add New Hospital';
    document.getElementById('hospitalId').value = '';
    document.getElementById('hospitalName').value = '';
    document.getElementById('hospitalSlug').value = '';
    document.getElementById('hospitalDescription').value = '';
    document.getElementById('hospitalImage').value = 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png';
    document.getElementById('hospitalStatus').value = 'published';
    document.getElementById('hospitalTag').value = 'HOSPITAL';
    document.getElementById('hospitalHeroText').value = '';
    document.getElementById('hospitalAboutText').value = '';
    document.getElementById('hospitalWhyChoose1').value = '';
    document.getElementById('hospitalWhyChoose2').value = '';
    document.getElementById('hospitalWhyChoose3').value = '';
    document.getElementById('hospitalWhyChoose4').value = '';
    document.getElementById('hospitalWhyChoose5').value = '';
    document.getElementById('hospitalSpecialties').value = '';
    document.getElementById('hospitalLocation').value = '';
    document.getElementById('hospitalDoctorsText').value = 'Doctor profiles will appear here once added for this hospital.';
    
    updateSlugPreview();
    hospitalModal.style.display = 'flex';
    
    // Focus on first input
    setTimeout(() => {
        document.getElementById('hospitalName').focus();
    }, 100);
}

// Open edit hospital modal
function editHospital(hospitalId) {
    const hospital = allAdminHospitals.find(h => h.id === hospitalId);
    if (!hospital) {
        showToast('Hospital not found on current page. Try searching for it.', 'warning');
        return;
    }
    
    editMode = true;
    document.getElementById('modalTitle').textContent = 'Edit Hospital';
    document.getElementById('hospitalId').value = hospital.id;
    document.getElementById('hospitalName').value = hospital.name;
    document.getElementById('hospitalSlug').value = hospital.slug;
    document.getElementById('hospitalDescription').value = hospital.description;
    document.getElementById('hospitalImage').value = hospital.image || 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png';
    document.getElementById('hospitalStatus').value = hospital.status;
    document.getElementById('hospitalTag').value = hospital.tag || 'HOSPITAL';
    document.getElementById('hospitalHeroText').value = hospital.hero_text || '';
    document.getElementById('hospitalAboutText').value = hospital.about_text || '';
    
    // Set why choose points
    if (hospital.why_choose_points && Array.isArray(hospital.why_choose_points)) {
        document.getElementById('hospitalWhyChoose1').value = hospital.why_choose_points[0] || '';
        document.getElementById('hospitalWhyChoose2').value = hospital.why_choose_points[1] || '';
        document.getElementById('hospitalWhyChoose3').value = hospital.why_choose_points[2] || '';
        document.getElementById('hospitalWhyChoose4').value = hospital.why_choose_points[3] || '';
        document.getElementById('hospitalWhyChoose5').value = hospital.why_choose_points[4] || '';
    }
    
    document.getElementById('hospitalSpecialties').value = hospital.specialties || '';
    document.getElementById('hospitalLocation').value = hospital.location || '';
    document.getElementById('hospitalDoctorsText').value = hospital.doctors_text || 'Doctor profiles will appear here once added for this hospital.';
    
    updateSlugPreview();
    hospitalModal.style.display = 'flex';
}

// Update slug preview
function updateSlugPreview() {
    const slugInput = document.getElementById('hospitalSlug');
    const slugPreview = document.getElementById('slugPreview');
    
    if (slugInput && slugPreview) {
        slugPreview.textContent = slugInput.value || 'hospital-slug';
    }
}

// Auto-generate specialties from description
function autoGenerateSpecialties() {
    if (editMode) return;
    
    const description = document.getElementById('hospitalDescription').value.toLowerCase();
    const specialtiesInput = document.getElementById('hospitalSpecialties');
    
    if (description && !specialtiesInput.value) {
        const commonSpecialties = [
            'Cardiology', 'Oncology', 'Neurology', 'Orthopedics', 'Pediatrics',
            'Gynecology', 'Dermatology', 'Ophthalmology', 'Dentistry', 'Psychiatry',
            'Surgery', 'Radiology', 'Anesthesiology', 'Pathology', 'Emergency Medicine'
        ];
        
        const foundSpecialties = commonSpecialties.filter(spec => 
            description.includes(spec.toLowerCase())
        );
        
        if (foundSpecialties.length > 0) {
            specialtiesInput.value = foundSpecialties.join(', ');
            showToast('Auto-generated specialties from description', 'info');
        }
    }
}

// Save hospital
async function saveHospital() {
    // Collect form data
    const formData = {
        name: document.getElementById('hospitalName').value.trim(),
        slug: document.getElementById('hospitalSlug').value.trim(),
        description: document.getElementById('hospitalDescription').value.trim(),
        short_description: document.getElementById('hospitalDescription').value.trim().substring(0, 150) + '...',
        image: document.getElementById('hospitalImage').value.trim() || 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png',
        status: document.getElementById('hospitalStatus').value,
        tag: document.getElementById('hospitalTag').value.trim() || 'HOSPITAL',
        hero_text: document.getElementById('hospitalHeroText').value.trim(),
        about_text: document.getElementById('hospitalAboutText').value.trim(),
        specialties: document.getElementById('hospitalSpecialties').value.trim(),
        location: document.getElementById('hospitalLocation').value.trim(),
        doctors_text: document.getElementById('hospitalDoctorsText').value.trim()
    };
    
    // Add hospital_id for edit mode
    if (editMode) {
        const hospitalId = document.getElementById('hospitalId').value;
        if (hospitalId) {
            formData.hospital_id = hospitalId;
        }
    }
    
    // Collect why choose points
    const whyChoosePoints = [
        document.getElementById('hospitalWhyChoose1').value.trim(),
        document.getElementById('hospitalWhyChoose2').value.trim(),
        document.getElementById('hospitalWhyChoose3').value.trim(),
        document.getElementById('hospitalWhyChoose4').value.trim(),
        document.getElementById('hospitalWhyChoose5').value.trim()
    ].filter(point => point && point.length > 0);
    
    formData.why_choose_points = whyChoosePoints;
    
    // Validate
    if (whyChoosePoints.length < 2) {
        showToast('Please provide at least 2 "Why Choose Us" points', 'error');
        return;
    }
    
    if (!formData.slug) {
        showToast('Please enter a URL slug', 'error');
        return;
    }
    
    try {
        const result = await saveHospitalAPI(formData);
        
        if (result.success) {
            // Update slug in form if it was changed by the server
            if (result.data.slug && result.data.slug !== formData.slug) {
                document.getElementById('hospitalSlug').value = result.data.slug;
                updateSlugPreview();
                showToast('Slug was adjusted to be unique', 'info');
            }
            
            // Close modal
            closeModal();
            
            // Reload hospitals for current page
            await loadHospitalsFromAPI(currentPageAdmin);
            loadAdminHospitals();
            createAdminPagination();
        } else {
            // Handle duplicate slug error specifically
            if (result.message && result.message.includes('Slug')) {
                // Extract suggested slug from error message
                const match = result.message.match(/Try using: (\S+)/);
                if (match && match[1]) {
                    const suggestedSlug = match[1];
                    showToast(`Suggested slug: ${suggestedSlug}`, 'info');
                    document.getElementById('hospitalSlug').value = suggestedSlug;
                    updateSlugPreview();
                }
            }
        }
        
    } catch (error) {
        showToast(`Error: ${error.message}`, 'error');
        
        // Handle duplicate slug error
        if (error.message.includes('slug') || error.message.includes('Slug')) {
            // Suggest alternative slug
            const currentSlug = formData.slug;
            const alternativeSlug = currentSlug + '-' + Math.floor(Math.random() * 100);
            showToast(`Try using: ${alternativeSlug}`, 'info');
            
            // Auto-fill alternative slug
            document.getElementById('hospitalSlug').value = alternativeSlug;
            updateSlugPreview();
        }
    }
}

// Close modal
function closeModal() {
    hospitalModal.style.display = 'none';
    if (hospitalForm) {
        hospitalForm.reset();
    }
}

// Preview from form (without saving)
function previewFromForm() {
    // Get form data
    const name = document.getElementById('hospitalName').value.trim() || 'Sample Hospital';
    const slug = document.getElementById('hospitalSlug').value.trim() || 'sample-hospital';
    const description = document.getElementById('hospitalDescription').value.trim() || 'Hospital description goes here...';
    const image = document.getElementById('hospitalImage').value.trim() || 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png';
    const tag = document.getElementById('hospitalTag').value.trim() || 'HOSPITAL';
    const heroText = document.getElementById('hospitalHeroText').value.trim() || description.substring(0, 150) + '...';
    const aboutText = document.getElementById('hospitalAboutText').value.trim() || description;
    const specialties = document.getElementById('hospitalSpecialties').value.trim() || 'Cardiology, Oncology, Neurology, Orthopedics';
    const location = document.getElementById('hospitalLocation').value.trim() || 'Location details will be updated soon.';
    const doctorsText = document.getElementById('hospitalDoctorsText').value.trim() || 'Doctor profiles will appear here once added for this hospital.';
    
    // Collect why choose points
    const whyChoose = [];
    for (let i = 1; i <= 5; i++) {
        const point = document.getElementById(`hospitalWhyChoose${i}`).value.trim();
        if (point) whyChoose.push(point);
    }
    
    // Create temporary hospital object
    const tempHospital = {
        name: name,
        slug: slug,
        description: description,
        image: image,
        tag: tag,
        hero_text: heroText,
        about_text: aboutText,
        why_choose_points: whyChoose.length > 0 ? whyChoose : [
            'Advanced medical infrastructure',
            'Experienced specialist doctors',
            'Patient-friendly facilities',
            'Modern treatment technologies',
            '24/7 emergency care'
        ],
        specialties: specialties,
        location: location,
        doctors_text: doctorsText
    };
    
    // Generate preview
    generatePreview(tempHospital);
}

// Generate preview window
function generatePreview(hospital) {
    const previewWindow = window.open('', '_blank');
    
    const previewHtml = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Preview: ${hospital.name}</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
                    margin: 0;
                    padding: 20px;
                    background: #f5f5f5;
                }
                
                .preview-header {
                    background: #ff9800;
                    color: white;
                    padding: 15px;
                    border-radius: 8px;
                    margin-bottom: 20px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .preview-content {
                    background: white;
                    border-radius: 8px;
                    padding: 30px;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }
                
                .hospital-info {
                    display: grid;
                    grid-template-columns: 1fr 2fr;
                    gap: 30px;
                    margin-bottom: 30px;
                }
                
                .hospital-image img {
                    width: 100%;
                    border-radius: 8px;
                }
                
                .hospital-details h2 {
                    margin-top: 0;
                    color: #333;
                }
                
                .tag {
                    display: inline-block;
                    background: #e3f2fd;
                    color: #1976d2;
                    padding: 5px 10px;
                    border-radius: 4px;
                    font-size: 14px;
                    margin-bottom: 10px;
                }
                
                .section {
                    margin-bottom: 20px;
                    padding-bottom: 20px;
                    border-bottom: 1px solid #eee;
                }
                
                .section:last-child {
                    border-bottom: none;
                }
                
                .section h3 {
                    color: #555;
                    margin-bottom: 10px;
                }
                
                ul {
                    padding-left: 20px;
                }
                
                li {
                    margin-bottom: 5px;
                }
                
                .specialties {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 5px;
                }
                
                .specialty {
                    background: #f0f0f0;
                    padding: 3px 8px;
                    border-radius: 12px;
                    font-size: 12px;
                }
                
                .close-btn {
                    background: #d32f2f;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 4px;
                    cursor: pointer;
                }
                
                .close-btn:hover {
                    background: #b71c1c;
                }
            </style>
        </head>
        <body>
            <div class="preview-header">
                <h2><i class="fas fa-eye"></i> PREVIEW: ${hospital.name}</h2>
                <button class="close-btn" onclick="window.close()">Close Preview</button>
            </div>
            
            <div class="preview-content">
                <div class="hospital-info">
                    <div class="hospital-image">
                        <img src="${hospital.image}" alt="${hospital.name}">
                    </div>
                    <div class="hospital-details">
                        <span class="tag">${hospital.tag}</span>
                        <h2>${hospital.name}</h2>
                        <p><strong>URL Slug:</strong> /hospital/${hospital.slug}/</p>
                        <p><strong>Description:</strong> ${hospital.description}</p>
                    </div>
                </div>
                
                <div class="section">
                    <h3>Hero Text</h3>
                    <p>${hospital.hero_text}</p>
                </div>
                
                <div class="section">
                    <h3>About Hospital</h3>
                    <p>${hospital.about_text}</p>
                </div>
                
                <div class="section">
                    <h3>Why Choose Us</h3>
                    <ul>
                        ${hospital.why_choose_points.map(point => `<li>${point}</li>`).join('')}
                    </ul>
                </div>
                
                <div class="section">
                    <h3>Specialties</h3>
                    <div class="specialties">
                        ${hospital.specialties.split(',').map(spec => 
                            `<span class="specialty">${spec.trim()}</span>`
                        ).join('')}
                    </div>
                </div>
                
                <div class="section">
                    <h3>Location</h3>
                    <p>${hospital.location}</p>
                </div>
                
                <div class="section">
                    <h3>Doctors Section Text</h3>
                    <p>${hospital.doctors_text}</p>
                </div>
            </div>
            
            <script>
                // Add Font Awesome
                const fa = document.createElement('link');
                fa.rel = 'stylesheet';
                fa.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
                document.head.appendChild(fa);
            </script>
        </body>
        </html>
    `;
    
    previewWindow.document.write(previewHtml);
    previewWindow.document.close();
    
    showToast('Opening preview in new tab...', 'info');
}

// Preview hospital
function previewHospital(hospitalId) {
    const hospital = allAdminHospitals.find(h => h.id === hospitalId);
    if (!hospital) {
        showToast('Hospital not found on current page', 'error');
        return;
    }
    
    generatePreview(hospital);
}

// View hospital details (public page)
function viewHospitalDetails(hospitalId) {
    const hospital = allAdminHospitals.find(h => h.id === hospitalId);
    if (!hospital) {
        showToast('Hospital not found on current page', 'error');
        return;
    }
    
    window.open(`/hospital/${hospital.slug}/`, '_blank');
}

// Toggle hospital status
async function toggleHospitalStatus(hospitalId) {
    const hospital = allAdminHospitals.find(h => h.id === hospitalId);
    if (!hospital) {
        showToast('Hospital not found on current page', 'error');
        return;
    }
    
    const newStatus = hospital.status === 'published' ? 'draft' : 'published';
    const confirmMessage = newStatus === 'published' 
        ? `Publish "${hospital.name}"?` 
        : `Unpublish "${hospital.name}"?`;
    
    if (!confirm(confirmMessage)) return;
    
    const formData = {
        hospital_id: hospital.id,
        name: hospital.name,
        slug: hospital.slug,
        description: hospital.description,
        short_description: hospital.short_description,
        image: hospital.image,
        status: newStatus,
        tag: hospital.tag,
        hero_text: hospital.hero_text,
        about_text: hospital.about_text,
        why_choose_points: hospital.why_choose_points,
        specialties: hospital.specialties,
        location: hospital.location,
        doctors_text: hospital.doctors_text
    };
    
    const result = await saveHospitalAPI(formData);
    
    if (result.success) {
        // Reload current page data
        await loadHospitalsFromAPI(currentPageAdmin);
        loadAdminHospitals();
        createAdminPagination();
        showToast(`Hospital ${newStatus === 'published' ? 'published' : 'unpublished'} successfully!`, 'success');
    }
}

// ================= DELETE FUNCTIONS =================

// Open delete confirmation modal
function openDeleteModal(hospitalId) {
    const hospital = allAdminHospitals.find(h => h.id === hospitalId);
    if (!hospital) {
        showToast('Hospital not found on current page', 'error');
        return;
    }
    
    hospitalToDelete = hospitalId;
    document.getElementById('deleteHospitalName').textContent = hospital.name;
    deleteModal.style.display = 'flex';
}

// Close delete modal
function closeDeleteModal() {
    deleteModal.style.display = 'none';
    hospitalToDelete = null;
}

// Confirm deletion
async function confirmDelete() {
    if (!hospitalToDelete) return;
    
    const result = await deleteHospitalAPI(hospitalToDelete);
    
    if (result.success) {
        // Reload current page data
        await loadHospitalsFromAPI(currentPageAdmin);
        loadAdminHospitals();
        createAdminPagination();
        updateStatistics();
        
        closeDeleteModal();
    }
}

// ================= PAGINATION =================

// Create admin pagination
function createAdminPagination() {
    if (!adminPagination) return;
    
    adminPagination.innerHTML = '';
    
    if (totalAdminPages <= 1) return;
    
    // Previous button
    const prevBtn = document.createElement('button');
    prevBtn.className = `pagination-btn ${currentPageAdmin === 1 ? 'disabled' : ''}`;
    prevBtn.innerHTML = '<i class="fas fa-chevron-left"></i> Previous';
    prevBtn.disabled = currentPageAdmin === 1;
    prevBtn.onclick = async () => {
        if (currentPageAdmin > 1) {
            const result = await loadHospitalsFromAPI(currentPageAdmin - 1);
            if (result.success) {
                loadAdminHospitals();
                createAdminPagination();
                scrollToTopAdmin();
            }
        }
    };
    adminPagination.appendChild(prevBtn);
    
    // Page numbers
    const maxPagesToShow = 5;
    let startPage = Math.max(1, currentPageAdmin - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(totalAdminPages, startPage + maxPagesToShow - 1);
    
    if (endPage - startPage + 1 < maxPagesToShow) {
        startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    
    // First page
    if (startPage > 1) {
        const firstBtn = document.createElement('button');
        firstBtn.className = 'pagination-btn';
        firstBtn.textContent = '1';
        firstBtn.onclick = async () => {
            const result = await loadHospitalsFromAPI(1);
            if (result.success) {
                loadAdminHospitals();
                createAdminPagination();
                scrollToTopAdmin();
            }
        };
        adminPagination.appendChild(firstBtn);
        
        if (startPage > 2) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'pagination-ellipsis';
            ellipsis.textContent = '...';
            adminPagination.appendChild(ellipsis);
        }
    }
    
    // Page numbers
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `pagination-btn ${i === currentPageAdmin ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.onclick = async () => {
            if (i !== currentPageAdmin) {
                const result = await loadHospitalsFromAPI(i);
                if (result.success) {
                    loadAdminHospitals();
                    createAdminPagination();
                    scrollToTopAdmin();
                }
            }
        };
        adminPagination.appendChild(pageBtn);
    }
    
    // Last page
    if (endPage < totalAdminPages) {
        if (endPage < totalAdminPages - 1) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'pagination-ellipsis';
            ellipsis.textContent = '...';
            adminPagination.appendChild(ellipsis);
        }
        
        const lastBtn = document.createElement('button');
        lastBtn.className = 'pagination-btn';
        lastBtn.textContent = totalAdminPages;
        lastBtn.onclick = async () => {
            const result = await loadHospitalsFromAPI(totalAdminPages);
            if (result.success) {
                loadAdminHospitals();
                createAdminPagination();
                scrollToTopAdmin();
            }
        };
        adminPagination.appendChild(lastBtn);
    }
    
    // Next button
    const nextBtn = document.createElement('button');
    nextBtn.className = `pagination-btn ${currentPageAdmin === totalAdminPages ? 'disabled' : ''}`;
    nextBtn.innerHTML = 'Next <i class="fas fa-chevron-right"></i>';
    nextBtn.disabled = currentPageAdmin === totalAdminPages;
    nextBtn.onclick = async () => {
        if (currentPageAdmin < totalAdminPages) {
            const result = await loadHospitalsFromAPI(currentPageAdmin + 1);
            if (result.success) {
                loadAdminHospitals();
                createAdminPagination();
                scrollToTopAdmin();
            }
        }
    };
    adminPagination.appendChild(nextBtn);
}

// Scroll to top for admin
function scrollToTopAdmin() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// ================= STATISTICS =================

// Update statistics
function updateStatistics() {
    const total = totalAdminHospitals;
    const published = allAdminHospitals.filter(h => h.status === 'published').length;
    const draft = allAdminHospitals.filter(h => h.status === 'draft').length;
    
    // Count specialties for current page only
    const allSpecialties = new Set();
    allAdminHospitals.forEach(hospital => {
        if (hospital.specialties) {
            hospital.specialties.split(',').forEach(spec => {
                if (spec.trim()) {
                    allSpecialties.add(spec.trim());
                }
            });
        }
    });
    
    const totalHospitalsEl = document.getElementById('totalHospitals');
    const publishedHospitalsEl = document.getElementById('publishedHospitals');
    const draftHospitalsEl = document.getElementById('draftHospitals');
    const totalSpecialtiesEl = document.getElementById('totalSpecialties');
    
    if (totalHospitalsEl) totalHospitalsEl.textContent = total;
    if (publishedHospitalsEl) publishedHospitalsEl.textContent = published;
    if (draftHospitalsEl) draftHospitalsEl.textContent = draft;
    if (totalSpecialtiesEl) totalSpecialtiesEl.textContent = allSpecialties.size;
}

// Toggle stats bar
function toggleStats() {
    if (statsBar.style.display === 'none' || statsBar.style.display === '') {
        statsBar.style.display = 'flex';
        updateStatistics();
        showToast('Statistics shown', 'info');
    } else {
        statsBar.style.display = 'none';
        showToast('Statistics hidden', 'info');
    }
}

// ================= EXPORT/IMPORT FUNCTIONS =================

// Export hospitals data (for backup)
function exportHospitals() {
    showToast('Exporting all hospital data...', 'info');
    
    fetch(`${API_ENDPOINTS.HOSPITALS}?per_page=1000`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const exportData = {
                    exported_at: new Date().toISOString(),
                    count: data.total,
                    hospitals: data.hospitals.map(hospital => ({
                        name: hospital.name,
                        slug: hospital.slug,
                        description: hospital.description,
                        image: hospital.image,
                        status: hospital.status,
                        tag: hospital.tag,
                        hero_text: hospital.hero_text,
                        about_text: hospital.about_text,
                        why_choose_points: hospital.why_choose_points,
                        specialties: hospital.specialties,
                        location: hospital.location,
                        doctors_text: hospital.doctors_text
                    }))
                };
                
                const dataStr = JSON.stringify(exportData, null, 2);
                const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
                
                const exportFileDefaultName = `hospitals-backup-${new Date().toISOString().split('T')[0]}.json`;
                
                const linkElement = document.createElement('a');
                linkElement.setAttribute('href', dataUri);
                linkElement.setAttribute('download', exportFileDefaultName);
                linkElement.click();
                
                showToast('Hospital data exported successfully!', 'success');
            } else {
                showToast('Failed to fetch hospital data for export', 'error');
            }
        })
        .catch(error => {
            console.error('Export error:', error);
            showToast('Error exporting hospital data', 'error');
        });
}

// Import hospitals data from JSON file
function importHospitals(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    
    reader.onload = async function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            
            if (!importedData.hospitals || !Array.isArray(importedData.hospitals)) {
                throw new Error('Invalid data format: hospitals array not found');
            }
            
            const confirmed = confirm(
                `This will attempt to import ${importedData.hospitals.length} hospital(s).\n` +
                'Note: Hospitals with existing slugs will be skipped.\n' +
                'Do you want to continue?'
            );
            
            if (!confirmed) {
                event.target.value = '';
                return;
            }
            
            showLoading(`Importing ${importedData.hospitals.length} hospitals...`);
            
            let importedCount = 0;
            let skippedCount = 0;
            let errorCount = 0;
            
            for (const hospitalData of importedData.hospitals) {
                try {
                    const existing = allAdminHospitals.find(h => h.slug === hospitalData.slug);
                    if (existing) {
                        skippedCount++;
                        continue;
                    }
                    
                    const formData = {
                        name: hospitalData.name,
                        slug: hospitalData.slug,
                        description: hospitalData.description,
                        short_description: hospitalData.description.substring(0, 150) + '...',
                        image: hospitalData.image || 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png',
                        status: hospitalData.status || 'published',
                        tag: hospitalData.tag || 'HOSPITAL',
                        hero_text: hospitalData.hero_text || '',
                        about_text: hospitalData.about_text || '',
                        why_choose_points: hospitalData.why_choose_points || [],
                        specialties: hospitalData.specialties || '',
                        location: hospitalData.location || '',
                        doctors_text: hospitalData.doctors_text || 'Doctor profiles will appear here once added for this hospital.'
                    };
                    
                    const result = await saveHospitalAPI(formData);
                    
                    if (result.success) {
                        importedCount++;
                    } else {
                        errorCount++;
                        console.error('Failed to import:', hospitalData.name, result.message);
                    }
                    
                } catch (error) {
                    errorCount++;
                    console.error('Error importing hospital:', hospitalData.name, error);
                }
            }
            
            await loadHospitalsFromAPI(currentPageAdmin);
            
            let message = `Imported ${importedCount} hospital(s).`;
            if (skippedCount > 0) {
                message += ` Skipped ${skippedCount} existing hospital(s).`;
            }
            if (errorCount > 0) {
                message += ` ${errorCount} hospital(s) failed to import.`;
            }
            
            showToast(message, importedCount > 0 ? 'success' : 'warning');
            
        } catch (error) {
            console.error('Error parsing import file:', error);
            showToast('Error importing hospitals. Please check the file format.', 'error');
        } finally {
            hideLoading();
            event.target.value = '';
        }
    };
    
    reader.readAsText(file);
}

// ================= ADMIN FUNCTIONS =================

// Logout/Back to Dashboard function
function logout() {
    // Get the button that was clicked
    const logoutBtn = event.target.closest('.btn-logout');
    const dashboardUrl = logoutBtn?.dataset.dashboardUrl || '/admin/dashboard/';
    
    if (confirm('Are you sure you want to go back to dashboard?')) {
        showToast('Returning to dashboard...', 'info');
        setTimeout(() => {
            window.location.href = dashboardUrl;
        }, 1000);
    }
}

// View public page
function viewPublicPage() {
    window.open('/hospitals/', '_blank');
}

// ================= GLOBAL FUNCTIONS =================

// Toggle card selection
function toggleCardSelection(card) {
    const isSelected = card.classList.contains('selected');
    
    // Clear other selections if not holding Ctrl/Cmd
    if (!event.ctrlKey && !event.metaKey) {
        document.querySelectorAll('.hospital-card-admin.selected').forEach(c => {
            c.classList.remove('selected');
        });
    }
    
    card.classList.toggle('selected', !isSelected);
}

// ================= MAKE FUNCTIONS GLOBAL =================
window.searchHospitalsAdmin = searchHospitalsAdmin;
window.filterByStatus = filterByStatus;
window.sortHospitals = sortHospitals;
window.openAddHospitalModal = openAddHospitalModal;
window.editHospital = editHospital;
window.saveHospital = saveHospital;
window.closeModal = closeModal;
window.previewFromForm = previewFromForm;
window.openDeleteModal = openDeleteModal;
window.closeDeleteModal = closeDeleteModal;
window.confirmDelete = confirmDelete;
window.previewHospital = previewHospital;
window.logout = logout;
window.exportHospitals = exportHospitals;
window.importHospitals = importHospitals;
window.toggleStats = toggleStats;
window.clearFilters = clearFilters;
window.showAllHospitals = showAllHospitals;
window.refreshHospitals = refreshHospitals;
window.toggleHospitalStatus = toggleHospitalStatus;
window.viewHospitalDetails = viewHospitalDetails;
window.viewPublicPage = viewPublicPage;
window.loadHospitalsFromAPI = loadHospitalsFromAPI;
window.updateStatistics = updateStatistics;
window.showToast = showToast;
window.showLoading = showLoading;
window.hideLoading = hideLoading;

// Auto-initialize on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        console.log('DOM loaded, initializing admin...');
        setTimeout(initAdminDashboard, 100);
    });
} else {
    console.log('DOM already loaded, initializing admin...');
    setTimeout(initAdminDashboard, 100);
}