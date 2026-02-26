// doctor-all.js - Enhanced with admin-like search & filter functionality
// Global variables
let currentPage = 1;
let doctorsPerPage = 20;
let searchTerm = '';
let specializationFilter = '';
let hospitalFilter = '';
let sortFilter = 'name_asc';
let isGridView = true;
let totalDoctors = 0;
let totalPages = 0;
let searchTimeout = null;

// DOM Elements
const doctorsGrid = document.getElementById('doctorsGrid');
const searchInput = document.getElementById('searchInput');
const searchForm = document.getElementById('searchForm');
const specializationSelect = document.getElementById('specializationFilter');
const hospitalSelect = document.getElementById('hospitalFilter');
const sortSelect = document.getElementById('sortFilter');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');
const perPageSelect = document.getElementById('perPageSelect');
const gridViewBtn = document.getElementById('gridViewBtn');
const listViewBtn = document.getElementById('listViewBtn');
const liveSearchResults = document.getElementById('liveSearchResults');
const filterBadges = document.getElementById('filterBadges');
const searchResultsInfo = document.getElementById('searchResultsInfo');

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', function() {
    // Load data from Django template
    if (window.djangoData) {
        searchTerm = window.djangoData.searchQuery || '';
        specializationFilter = window.djangoData.specializationFilter || '';
        hospitalFilter = window.djangoData.hospitalFilter || '';
        sortFilter = window.djangoData.sortFilter || 'name_asc';
        currentPage = parseInt(window.djangoData.currentPage) || 1;
        doctorsPerPage = parseInt(window.djangoData.perPage) || 20;
        totalDoctors = parseInt(window.djangoData.totalDoctors) || 0;
        totalPages = parseInt(window.djangoData.totalPages) || 0;
    }
    
    initializeEventListeners();
    initializeFilterValues();
    updateFilterBadges();
    updatePaginationInfo();
    initializeDoctorCards();
});

// ============ EVENT LISTENERS ============
function initializeEventListeners() {
    // Search input with debounce for live search only (no page refresh)
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            searchTerm = this.value.trim();
            
            // Live search for suggestions only
            if (searchTerm.length >= 2) {
                performLiveSearch(searchTerm);
            } else {
                liveSearchResults.style.display = 'none';
            }
            
            // Clear previous timeout
            if (searchTimeout) {
                clearTimeout(searchTimeout);
            }
        });
        
        // Handle Enter key - refresh page with search
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchTerm = this.value.trim();
                // Refresh page with search term
                window.location.href = updateQueryStringParameter(window.location.href, 'search', searchTerm);
            }
        });
        
        // Focus on search input
        searchInput.focus();
    }
    
    // Prevent form submission (page refresh) when typing
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            searchTerm = searchInput.value.trim();
            // Only refresh if Enter was pressed (handled above) or search button clicked
            // This prevents refresh on every keystroke
        });
    }
    
    // Search button click - refresh page
    const searchButton = document.querySelector('.search-button');
    if (searchButton) {
        searchButton.addEventListener('click', function(e) {
            e.preventDefault();
            searchTerm = searchInput.value.trim();
            window.location.href = updateQueryStringParameter(window.location.href, 'search', searchTerm);
        });
    }
    
    // Filter change events - refresh page
    if (specializationSelect) {
        specializationSelect.addEventListener('change', function() {
            specializationFilter = this.value;
            updateFilterBadges();
            refreshPageWithFilters();
        });
    }
    
    if (hospitalSelect) {
        hospitalSelect.addEventListener('change', function() {
            hospitalFilter = this.value;
            updateFilterBadges();
            refreshPageWithFilters();
        });
    }
    
    if (sortSelect) {
        sortSelect.addEventListener('change', function() {
            sortFilter = this.value;
            updateFilterBadges();
            refreshPageWithFilters();
        });
    }
    
    // Clear filters button
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearAllFilters);
    }
    
    // Per page selector
    if (perPageSelect) {
        perPageSelect.addEventListener('change', function() {
            doctorsPerPage = parseInt(this.value);
            currentPage = 1;
            refreshPageWithFilters();
        });
    }
    
    // View toggle
    if (gridViewBtn) {
        gridViewBtn.addEventListener('click', function() {
            setGridView(true);
        });
    }
    
    if (listViewBtn) {
        listViewBtn.addEventListener('click', function() {
            setGridView(false);
        });
    }
    
    // Close live search when clicking outside
    document.addEventListener('click', function(e) {
        if (searchInput && !searchInput.contains(e.target) && 
            liveSearchResults && !liveSearchResults.contains(e.target)) {
            liveSearchResults.style.display = 'none';
        }
    });
}

// ============ FILTER FUNCTIONS ============
function initializeFilterValues() {
    // Set filter select values from URL/backend
    if (specializationSelect && specializationFilter) {
        specializationSelect.value = specializationFilter;
    }
    
    if (hospitalSelect && hospitalFilter) {
        hospitalSelect.value = hospitalFilter;
    }
    
    if (sortSelect && sortFilter) {
        sortSelect.value = sortFilter;
    }
}

function updateFilterBadges() {
    if (!filterBadges) return;
    
    let badgesHTML = '';
    
    if (searchTerm) {
        badgesHTML += `
            <div class="filter-badge">
                Search: "${searchTerm}"
                <span class="filter-badge-remove" onclick="removeFilter('search')">&times;</span>
            </div>
        `;
    }
    
    if (specializationFilter) {
        badgesHTML += `
            <div class="filter-badge">
                Specialization: ${specializationFilter}
                <span class="filter-badge-remove" onclick="removeFilter('specialization')">&times;</span>
            </div>
        `;
    }
    
    if (hospitalFilter) {
        badgesHTML += `
            <div class="filter-badge">
                Hospital: ${hospitalFilter}
                <span class="filter-badge-remove" onclick="removeFilter('hospital')">&times;</span>
            </div>
        `;
    }
    
    if (sortFilter && sortFilter !== 'name_asc') {
        let sortText = sortFilter.replace('_', ' ').replace('asc', '↑').replace('desc', '↓');
        badgesHTML += `
            <div class="filter-badge">
                Sort: ${sortText}
                <span class="filter-badge-remove" onclick="removeFilter('sort')">&times;</span>
            </div>
        `;
    }
    
    filterBadges.innerHTML = badgesHTML;
    
    // Show/hide clear filters button
    if (clearFiltersBtn) {
        if (searchTerm || specializationFilter || hospitalFilter || (sortFilter && sortFilter !== 'name_asc')) {
            clearFiltersBtn.style.display = 'inline-flex';
        } else {
            clearFiltersBtn.style.display = 'none';
        }
    }
}

// Make removeFilter function global
window.removeFilter = function(filterType) {
    switch(filterType) {
        case 'search':
            searchTerm = '';
            if (searchInput) searchInput.value = '';
            break;
        case 'specialization':
            specializationFilter = '';
            if (specializationSelect) specializationSelect.value = '';
            break;
        case 'hospital':
            hospitalFilter = '';
            if (hospitalSelect) hospitalSelect.value = '';
            break;
        case 'sort':
            sortFilter = 'name_asc';
            if (sortSelect) sortSelect.value = 'name_asc';
            break;
    }
    
    currentPage = 1;
    updateFilterBadges();
    refreshPageWithFilters();
};

function clearAllFilters() {
    searchTerm = '';
    specializationFilter = '';
    hospitalFilter = '';
    sortFilter = 'name_asc';
    currentPage = 1;
    
    if (searchInput) searchInput.value = '';
    if (specializationSelect) specializationSelect.value = '';
    if (hospitalSelect) hospitalSelect.value = '';
    if (sortSelect) sortSelect.value = 'name_asc';
    
    updateFilterBadges();
    
    // Redirect to clean URL (no filters)
    window.location.href = window.location.pathname;
}

// ============ SEARCH FUNCTIONS ============
function refreshPageWithFilters() {
    // Build URL with all filters
    let url = window.location.pathname + '?';
    let params = [];
    
    if (searchTerm) params.push('search=' + encodeURIComponent(searchTerm));
    if (specializationFilter) params.push('specialization=' + encodeURIComponent(specializationFilter));
    if (hospitalFilter) params.push('hospital=' + encodeURIComponent(hospitalFilter));
    if (sortFilter && sortFilter !== 'name_asc') params.push('sort=' + encodeURIComponent(sortFilter));
    if (currentPage > 1) params.push('page=' + currentPage);
    if (doctorsPerPage !== 20) params.push('per_page=' + doctorsPerPage);
    
    url += params.join('&');
    
    // Navigate to filtered URL (page refresh)
    window.location.href = url;
}

function performLiveSearch(searchTerm) {
    if (searchTerm.length < 2) return;
    
    fetch(`/api/doctors/search/?q=${encodeURIComponent(searchTerm)}&limit=5`)
        .then(response => response.json())
        .then(data => {
            if (data.success && data.doctors.length > 0) {
                displayLiveSearchResults(data.doctors);
            } else {
                liveSearchResults.innerHTML = '<div class="no-live-results">No doctors found. Try different keywords.</div>';
                liveSearchResults.style.display = 'block';
            }
        })
        .catch(error => {
            console.error('Live search error:', error);
            liveSearchResults.style.display = 'none';
        });
}

function displayLiveSearchResults(doctors) {
    let html = '<div class="live-results-container">';
    html += `<div class="live-results-header">Found ${doctors.length} doctor${doctors.length !== 1 ? 's' : ''}</div>`;
    
    doctors.forEach(doctor => {
        html += `
            <div class="live-result-item" data-doctor-id="${doctor.doctor_id}">
                <div class="live-result-img">
                    <img src="${doctor.image || 'https://via.placeholder.com/40x40/4f6df5/ffffff?text=DR'}" 
                         alt="${doctor.name}"
                         onerror="this.src='https://via.placeholder.com/40x40/4f6df5/ffffff?text=DR'">
                </div>
                <div class="live-result-info">
                    <h4>${doctor.name}</h4>
                    <p>${doctor.specialization || 'Medical Specialist'}</p>
                    ${doctor.hospital ? `<span class="live-result-hospital">${doctor.hospital}</span>` : ''}
                </div>
            </div>
        `;
    });
    
    html += `<div class="live-result-view-all" onclick="performFullSearch('${searchTerm}')">
                View all ${doctors.length} results <i class="fas fa-arrow-right"></i>
             </div>`;
    html += '</div>';
    
    liveSearchResults.innerHTML = html;
    liveSearchResults.style.display = 'block';
    
    // Add click handlers
    document.querySelectorAll('.live-result-item').forEach(item => {
        item.addEventListener('click', function() {
            const doctorId = this.getAttribute('data-doctor-id');
            if (doctorId) {
                window.location.href = `/doctors/${doctorId}/`;
            }
        });
    });
}

// Make performFullSearch global
window.performFullSearch = function(term) {
    if (term) {
        window.location.href = `?search=${encodeURIComponent(term)}`;
    }
};

// ============ VIEW TOGGLE FUNCTIONS ============
function setGridView(gridMode) {
    isGridView = gridMode;
    
    if (doctorsGrid) {
        if (isGridView) {
            doctorsGrid.classList.remove('list-view');
            doctorsGrid.classList.add('grid-view');
            gridViewBtn?.classList.add('active');
            listViewBtn?.classList.remove('active');
        } else {
            doctorsGrid.classList.remove('grid-view');
            doctorsGrid.classList.add('list-view');
            listViewBtn?.classList.add('active');
            gridViewBtn?.classList.remove('active');
        }
        
        // Save preference to localStorage
        localStorage.setItem('doctorViewMode', isGridView ? 'grid' : 'list');
    }
}

// ============ PAGINATION FUNCTIONS ============
function updatePaginationInfo() {
    const startCount = document.getElementById('startCount');
    const endCount = document.getElementById('endCount');
    const totalCount = document.getElementById('totalCount');
    
    if (startCount && endCount && totalCount) {
        let start = window.djangoData?.startIndex || 1;
        let end = window.djangoData?.endIndex || 0;
        let total = window.djangoData?.totalDoctors || 0;
        
        startCount.textContent = start;
        endCount.textContent = end;
        totalCount.textContent = total;
    }
}

// ============ DOCTOR CARD FUNCTIONS ============
function initializeDoctorCards() {
    const doctorCards = document.querySelectorAll('.doctor-card');
    
    doctorCards.forEach(card => {
        // Make entire card clickable (except view profile link)
        card.addEventListener('click', function(e) {
            if (!e.target.closest('.view-profile')) {
                const link = this.querySelector('.view-profile');
                if (link && link.href) {
                    window.location.href = link.href;
                }
            }
        });
        
        // Handle image errors
        const img = card.querySelector('.doctor-img img');
        if (img) {
            img.addEventListener('error', function() {
                this.src = 'https://via.placeholder.com/140x140/4f6df5/ffffff?text=DR';
            });
        }
    });
}

// ============ UTILITY FUNCTIONS ============
function updateQueryStringParameter(uri, key, value) {
    const re = new RegExp("([?&])" + key + "=.*?(&|$)", "i");
    const separator = uri.indexOf('?') !== -1 ? "&" : "?";
    
    if (uri.match(re)) {
        return uri.replace(re, '$1' + key + "=" + encodeURIComponent(value) + '$2');
    } else {
        return uri + separator + key + "=" + encodeURIComponent(value);
    }
}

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

function showLoading(isLoading) {
    if (isLoading && doctorsGrid) {
        // Don't replace content, just add loading overlay if needed
        if (!document.querySelector('.loading-overlay')) {
            const overlay = document.createElement('div');
            overlay.className = 'loading-overlay';
            overlay.innerHTML = '<div class="spinner"><i class="fas fa-spinner fa-spin"></i></div><p>Loading doctors...</p>';
            doctorsGrid.style.position = 'relative';
            doctorsGrid.appendChild(overlay);
        }
    } else {
        const overlay = document.querySelector('.loading-overlay');
        if (overlay) overlay.remove();
    }
}

// ============ LOAD USER PREFERENCES ============
function loadUserPreferences() {
    // Load view mode preference
    const savedViewMode = localStorage.getItem('doctorViewMode');
    if (savedViewMode) {
        setGridView(savedViewMode === 'grid');
    }
}

// Initialize preferences
loadUserPreferences();

// ============ EXPORT FUNCTIONS ============
window.printPage = function() {
    window.print();
};

window.sharePage = function() {
    if (navigator.share) {
        navigator.share({
            title: 'Our Expert Doctors - IndiaMedTrip',
            text: 'Find the best medical specialists in India',
            url: window.location.href
        });
    }
};

// Make functions globally available
window.clearAllFilters = clearAllFilters;
window.setGridView = setGridView;
window.refreshPageWithFilters = refreshPageWithFilters;