// Hospital Management System for Django
// ================= CONFIGURATION =================
const ITEMS_PER_PAGE = 9;
let currentPage = 1;
let filteredHospitals = [];
let selectedHospitalIndex = -1;
let searchResults = [];
let isLoading = false;
let totalPages = 1;
let totalHospitals = 0;

// ================= DOM ELEMENTS =================
const hospitalGrid = document.getElementById('hospitalGrid');
const paginationContainer = document.getElementById('pagination');
const searchInput = document.getElementById('searchInput');
const searchButton = document.querySelector('.search-section button');

// ================= API FUNCTIONS =================

// Load hospitals from Django API
async function loadHospitalsFromAPI(page = 1, search = '') {
    try {
        isLoading = true;
        showLoading();
        
        const url = `/api/hospitals/list/?page=${page}&per_page=${ITEMS_PER_PAGE}&search=${encodeURIComponent(search)}`;
        const response = await fetch(url);
        
        if (response.ok) {
            const data = await response.json();
            
            if (data.success) {
                // Map API data to our format
                filteredHospitals = data.hospitals.map(hospital => ({
                    id: hospital.id,
                    name: hospital.name,
                    description: hospital.description,
                    image: hospital.image || 'https://indiamedtrip.com/assets/images/hospitals_placeholder.png',
                    slug: hospital.slug,
                    url: `/hospital/${hospital.slug}/`,
                    specialties: hospital.specialties,
                    location: hospital.location,
                    createdAt: hospital.created_at || new Date().toISOString()
                }));
                
                currentPage = data.page;
                totalPages = data.total_pages;
                totalHospitals = data.total;
                
                return {
                    success: true,
                    hospitals: filteredHospitals,
                    page: currentPage,
                    totalPages: totalPages,
                    totalHospitals: data.total,
                    hasNext: data.has_next,
                    hasPrevious: data.has_previous
                };
            } else {
                throw new Error(data.error || 'Failed to load hospitals');
            }
        } else {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
    } catch (error) {
        console.error('Error loading hospitals:', error);
        showToast('Error loading hospitals. Please try again.', 'error');
        return {
            success: false,
            error: error.message
        };
    } finally {
        isLoading = false;
        hideLoading();
    }
}

// Search hospitals in real-time (for header search)
async function searchHospitalsAPI(searchQuery) {
    try {
        const url = `/api/hospitals/search/?q=${encodeURIComponent(searchQuery)}`;
        const response = await fetch(url);
        
        if (response.ok) {
            const data = await response.json();
            
            if (data.success) {
                return {
                    success: true,
                    hospitals: data.hospitals,
                    count: data.count,
                    total: data.total_available
                };
            }
        }
        throw new Error('Search failed');
    } catch (error) {
        console.error('Search error:', error);
        return {
            success: false,
            error: error.message,
            hospitals: [],
            count: 0
        };
    }
}

// ================= INITIALIZATION =================
document.addEventListener('DOMContentLoaded', async function() {
    // Get page number and search term from URL
    const urlParams = new URLSearchParams(window.location.search);
    const pageParam = urlParams.get('page');
    const searchParam = urlParams.get('search') || '';
    
    if (pageParam) {
        currentPage = parseInt(pageParam);
    }
    
    if (searchParam) {
        searchInput.value = searchParam;
        await performSearch(searchParam);
    } else {
        await loadInitialHospitals();
    }
    
    // Add event listeners
    searchInput.addEventListener('input', function() {
        handleRealTimeSearch(this.value.trim());
    });
    
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleEnterKey();
        }
    });
    
    if (searchButton) {
        searchButton.addEventListener('click', function() {
            handleSearchButton();
        });
    }
    
    // Focus on search input
    searchInput.focus();
});

// ================= MAIN FUNCTIONS =================

// Load initial hospitals
async function loadInitialHospitals() {
    const result = await loadHospitalsFromAPI(currentPage, '');
    
    if (result.success && filteredHospitals.length > 0) {
        renderHospitalGrid();
        createPagination();
    } else {
        showNoResults('No hospitals found. Please try again later.');
    }
}

// Perform search
async function performSearch(searchTerm) {
    if (searchTerm === '') {
        // If search is empty, show all hospitals
        const result = await loadHospitalsFromAPI(1, '');
        if (result.success) {
            filteredHospitals = result.hospitals;
            currentPage = 1;
            renderHospitalGrid();
            createPagination();
            updateURL();
        }
        return;
    }
    
    // Show loading state
    showLoading();
    
    const result = await loadHospitalsFromAPI(1, searchTerm);
    
    if (result.success) {
        if (result.hospitals.length > 0) {
            renderHospitalGrid();
            createPagination();
            updateURL();
            
            selectedHospitalIndex = 0;
            highlightSelectedHospital();
            
            // Show search results count
            showToast(`Found ${result.totalHospitals} hospital(s)`, 'info');
        } else {
            showNoResults(`No hospitals found matching "${searchTerm}"`);
            createPagination(); // Clear pagination
        }
    }
    
    hideLoading();
}

// Handle real-time search (debounced)
let searchTimeout;
function handleRealTimeSearch(searchTerm) {
    clearTimeout(searchTimeout);
    
    if (searchTerm === '') {
        // Clear search immediately
        clearSearch();
        return;
    }
    
    searchTimeout = setTimeout(async () => {
        if (searchTerm.length >= 2) { // Only search if at least 2 characters
            const result = await loadHospitalsFromAPI(1, searchTerm);
            if (result.success) {
                filteredHospitals = result.hospitals;
                currentPage = 1;
                renderHospitalGrid();
                createPagination();
                
                if (filteredHospitals.length > 0) {
                    selectedHospitalIndex = 0;
                    highlightSelectedHospital();
                }
            }
        }
    }, 500); // 500ms debounce
}

// Handle Enter key
function handleEnterKey() {
    const searchTerm = searchInput.value.trim();
    if (searchTerm) {
        performSearch(searchTerm);
    }
}

// Handle search button click
function handleSearchButton() {
    const searchTerm = searchInput.value.trim();
    performSearch(searchTerm);
}

// Clear search
function clearSearch() {
    searchInput.value = '';
    filteredHospitals = [];
    currentPage = 1;
    loadInitialHospitals();
    updateURL();
}

// ================= RENDER FUNCTIONS =================

// Render hospital grid
function renderHospitalGrid() {
    hospitalGrid.innerHTML = '';
    
    if (filteredHospitals.length === 0) {
        showNoResults('No hospitals found. Try a different search term.');
        return;
    }
    
    filteredHospitals.forEach((hospital, index) => {
        const hospitalCard = createHospitalCard(hospital, index);
        hospitalGrid.appendChild(hospitalCard);
    });
}

// Create hospital card
function createHospitalCard(hospital, index) {
    const card = document.createElement('div');
    card.className = 'hospital-card';
    card.dataset.index = index;
    card.dataset.id = hospital.id;
    
    // Add special class for Medanta hospitals
    const imgClass = hospital.name.includes('Medanta') ? 'real-img' : '';
    
    // Format specialties for display
    const specialties = hospital.specialties ? hospital.specialties.split(',').slice(0, 2) : [];
    const specialtiesHtml = specialties.length > 0 ? 
        `<div class="specialty-tags">${specialties.map(s => `<span class="specialty-tag">${s.trim()}</span>`).join('')}</div>` : '';
    
    // Format date
    const createdDate = new Date(hospital.createdAt);
    const formattedDate = createdDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short'
    });
    
    card.innerHTML = `
        <div class="img-box ${imgClass}">
            <img src="${hospital.image}" 
                 alt="${hospital.name}" 
                 loading="lazy"
                 onerror="this.src='https://indiamedtrip.com/assets/images/hospitals_placeholder.png'">
        </div>
        <div class="card-content">
            <h3>${hospital.name}</h3>
            <p>${hospital.description}</p>
            
            ${specialtiesHtml}
            
            ${hospital.location ? `<p class="location"><i class="fas fa-map-marker-alt"></i> ${hospital.location}</p>` : ''}
            
            <div class="card-footer">
                <span class="date">Added: ${formattedDate}</span>
                <a href="${hospital.url}" class="details" data-hospital-id="${hospital.id}">
                    View Details <i class="fas fa-arrow-right"></i>
                </a>
            </div>
        </div>
    `;
    
    // Add click events
    card.addEventListener('click', function(e) {
        if (!e.target.classList.contains('details') && !e.target.closest('.details')) {
            // Highlight selection
            document.querySelectorAll('.hospital-card.selected').forEach(c => {
                c.classList.remove('selected');
            });
            this.classList.add('selected');
            selectedHospitalIndex = index;
            
            // Scroll to center if needed
            this.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
    
    // Add keyboard navigation support
    card.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            const detailsLink = this.querySelector('.details');
            if (detailsLink) {
                window.location.href = detailsLink.href;
            }
        }
    });
    
    // Make card focusable
    card.setAttribute('tabindex', '0');
    
    return card;
}

// Show no results message
function showNoResults(message = 'No hospitals found') {
    hospitalGrid.innerHTML = `
        <div class="no-results" style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
            <div class="no-results-icon">
                <i class="fas fa-hospital"></i>
            </div>
            <h3>${message}</h3>
            <p>Try searching with different keywords or browse all hospitals.</p>
            <button class="btn-clear-search" onclick="clearSearch()" style="margin-top: 20px;">
                <i class="fas fa-times"></i> Clear Search
            </button>
        </div>
    `;
}

// Show loading state
function showLoading() {
    if (!document.querySelector('.loading-overlay')) {
        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Loading hospitals...</p>
            </div>
        `;
        document.body.appendChild(overlay);
    }
}

// Hide loading state
function hideLoading() {
    const overlay = document.querySelector('.loading-overlay');
    if (overlay) {
        overlay.remove();
    }
}

// ================= PAGINATION =================

// Create pagination
function createPagination() {
    paginationContainer.innerHTML = '';
    
    if (totalPages <= 1) {
        return;
    }
    
    // Previous button
    if (currentPage > 1) {
        const prevBtn = createPaginationButton('«', 'Previous', () => {
            goToPage(currentPage - 1);
        });
        prevBtn.classList.add('prev-btn');
        paginationContainer.appendChild(prevBtn);
    }
    
    // Page numbers
    const maxPagesToShow = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);
    
    if (endPage - startPage + 1 < maxPagesToShow) {
        startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    
    // First page
    if (startPage > 1) {
        const firstBtn = createPaginationButton('1', 'First page', () => goToPage(1));
        paginationContainer.appendChild(firstBtn);
        
        if (startPage > 2) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'pagination-ellipsis';
            ellipsis.textContent = '...';
            paginationContainer.appendChild(ellipsis);
        }
    }
    
    // Page numbers
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = createPaginationButton(
            i.toString(),
            `Page ${i}`,
            () => goToPage(i)
        );
        
        if (i === currentPage) {
            pageBtn.classList.add('active');
        }
        
        paginationContainer.appendChild(pageBtn);
    }
    
    // Last page
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'pagination-ellipsis';
            ellipsis.textContent = '...';
            paginationContainer.appendChild(ellipsis);
        }
        
        const lastBtn = createPaginationButton(
            totalPages.toString(),
            'Last page',
            () => goToPage(totalPages)
        );
        paginationContainer.appendChild(lastBtn);
    }
    
    // Next button
    if (currentPage < totalPages) {
        const nextBtn = createPaginationButton('»', 'Next', () => {
            goToPage(currentPage + 1);
        });
        nextBtn.classList.add('next-btn');
        paginationContainer.appendChild(nextBtn);
    }
}

// Create pagination button
function createPaginationButton(text, title, onClick) {
    const button = document.createElement('button');
    button.className = 'page-btn';
    button.textContent = text;
    button.title = title;
    button.onclick = onClick;
    return button;
}

// Go to specific page
async function goToPage(page) {
    if (page < 1 || page > totalPages || page === currentPage) {
        return;
    }
    
    currentPage = page;
    const searchTerm = searchInput.value.trim();
    
    const result = await loadHospitalsFromAPI(page, searchTerm);
    
    if (result.success) {
        renderHospitalGrid();
        createPagination();
        updateURL();
        scrollToTop();
        
        // Reset selection
        selectedHospitalIndex = -1;
    }
}

// ================= SELECTION & NAVIGATION =================

// Highlight selected hospital
function highlightSelectedHospital() {
    // Remove previous selection
    document.querySelectorAll('.hospital-card.selected').forEach(card => {
        card.classList.remove('selected');
    });
    
    // Highlight current selection if within visible range
    if (selectedHospitalIndex >= 0 && selectedHospitalIndex < filteredHospitals.length) {
        const cards = document.querySelectorAll('.hospital-card');
        if (cards[selectedHospitalIndex]) {
            cards[selectedHospitalIndex].classList.add('selected');
            cards[selectedHospitalIndex].focus();
            scrollToCard(cards[selectedHospitalIndex]);
        }
    }
}

// Scroll to card
function scrollToCard(card) {
    if (card) {
        card.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    }
}

// Scroll to top
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// ================= URL MANAGEMENT =================

// Update URL without reloading
function updateURL() {
    const urlParams = new URLSearchParams();
    
    if (currentPage > 1) {
        urlParams.set('page', currentPage);
    }
    
    const searchTerm = searchInput.value.trim();
    if (searchTerm) {
        urlParams.set('search', searchTerm);
    }
    
    const newUrl = `${window.location.pathname}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
    window.history.replaceState({}, '', newUrl);
}

// ================= KEYBOARD NAVIGATION =================

// Add keyboard navigation for the whole page
document.addEventListener('keydown', function(e) {
    // Only handle if we have hospitals and user isn't typing in search
    if (filteredHospitals.length === 0 || 
        document.activeElement === searchInput || 
        document.activeElement.tagName === 'INPUT' || 
        document.activeElement.tagName === 'TEXTAREA') {
        return;
    }
    
    const cards = document.querySelectorAll('.hospital-card');
    if (cards.length === 0) return;
    
    switch(e.key) {
        case 'ArrowDown':
            e.preventDefault();
            if (selectedHospitalIndex < filteredHospitals.length - 1) {
                selectedHospitalIndex++;
                highlightSelectedHospital();
                
                // Check if we need to change page
                const itemsPerPage = ITEMS_PER_PAGE;
                const currentPageIndex = selectedHospitalIndex % itemsPerPage;
                if (currentPageIndex === 0 && selectedHospitalIndex > 0) {
                    goToPage(currentPage + 1);
                }
            }
            break;
            
        case 'ArrowUp':
            e.preventDefault();
            if (selectedHospitalIndex > 0) {
                selectedHospitalIndex--;
                highlightSelectedHospital();
                
                // Check if we need to change page
                const itemsPerPage = ITEMS_PER_PAGE;
                if (selectedHospitalIndex % itemsPerPage === itemsPerPage - 1) {
                    goToPage(currentPage - 1);
                }
            }
            break;
            
        case 'Enter':
            if (selectedHospitalIndex >= 0) {
                const selectedHospital = filteredHospitals[selectedHospitalIndex];
                if (selectedHospital) {
                    window.location.href = selectedHospital.url;
                }
            }
            break;
            
        case 'Escape':
            searchInput.focus();
            searchInput.select();
            break;
    }
});

// ================= UTILITY FUNCTIONS =================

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
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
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

// ================= GLOBAL FUNCTIONS =================

// Make functions available globally
window.searchHospitals = async function() {
    const searchTerm = searchInput.value.trim();
    await performSearch(searchTerm);
};

window.clearSearch = clearSearch;
window.goToPage = goToPage;

// Initialize on window load
window.addEventListener('load', function() {
    // Add CSS for toast notifications
    if (!document.querySelector('#toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            .toast-notification {
                position: fixed;
                top: 20px;
                right: 20px;
                background: white;
                padding: 15px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                z-index: 1000;
                transform: translateX(150%);
                transition: transform 0.3s ease;
                max-width: 350px;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            
            .toast-notification.show {
                transform: translateX(0);
            }
            
            .toast-success {
                border-left: 4px solid #4CAF50;
                background: #f0fff4;
            }
            
            .toast-error {
                border-left: 4px solid #f44336;
                background: #fff0f0;
            }
            
            .toast-info {
                border-left: 4px solid #2196F3;
                background: #f0f8ff;
            }
            
            .toast-content i {
                font-size: 18px;
            }
            
            .toast-success .toast-content i {
                color: #4CAF50;
            }
            
            .toast-error .toast-content i {
                color: #f44336;
            }
            
            .toast-info .toast-content i {
                color: #2196F3;
            }
            
            .loading-overlay {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(255, 255, 255, 0.9);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 9999;
            }
            
            .loading-spinner {
                text-align: center;
            }
            
            .loading-spinner i {
                font-size: 40px;
                color: #2196F3;
                margin-bottom: 10px;
            }
            
            .no-results {
                text-align: center;
                padding: 40px 20px;
            }
            
            .no-results-icon {
                font-size: 48px;
                color: #ccc;
                margin-bottom: 20px;
            }
            
            .btn-clear-search {
                background: #f0f0f0;
                border: none;
                padding: 8px 16px;
                border-radius: 4px;
                cursor: pointer;
                transition: background 0.3s;
            }
            
            .btn-clear-search:hover {
                background: #e0e0e0;
            }
            
            .specialty-tags {
                display: flex;
                flex-wrap: wrap;
                gap: 5px;
                margin: 10px 0;
            }
            
            .specialty-tag {
                background: #e3f2fd;
                color: #1976d2;
                padding: 3px 8px;
                border-radius: 12px;
                font-size: 12px;
            }
            
            .card-footer {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-top: 15px;
                padding-top: 10px;
                border-top: 1px solid #eee;
            }
            
            .card-footer .date {
                color: #666;
                font-size: 12px;
            }
            
            .hospital-card {
                cursor: pointer;
                transition: transform 0.3s, box-shadow 0.3s;
            }
            
            .hospital-card:hover {
                transform: translateY(-2px);
                box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            
            .hospital-card.selected {
                border: 2px solid #2196F3;
                box-shadow: 0 0 0 3px rgba(33, 150, 243, 0.1);
            }
        `;
        document.head.appendChild(style);
    }
});