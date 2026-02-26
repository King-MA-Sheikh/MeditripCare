// Notification function (missing in your code)
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Style based on type
    if (type === 'error') {
        notification.style.background = '#f44336';
    } else if (type === 'success') {
        notification.style.background = '#4CAF50';
    } else if (type === 'info') {
        notification.style.background = '#2196F3';
    }
    
    // Add to DOM
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }, 5000);
}

// Initialize all appointment functionality
function initializeAppointmentFunctionality() {
    initializeAppointmentCalendar();
    initializeTimeSlots();
    
    // Add FAQ toggle functionality
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        question.addEventListener('click', () => {
            // Remove active class from all items
            faqItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                }
            });
            
            // Toggle current item
            item.classList.toggle('active');
        });
    });
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeAppointmentFunctionality();
    
    // Also initialize doctor slider
    if (typeof initDoctorSlider === 'function') {
        initDoctorSlider();
    }
});


// Appointment form functionality
let selectedDate = null;
let selectedTimeSlot = null;
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();

// Calendar functionality
function initializeAppointmentCalendar() {
    const appointmentDateInput = document.getElementById('appointmentDate');
    const calendarModal = document.getElementById('calendarModal');
    const calendarDays = document.getElementById('calendarDays');
    const currentMonthYear = document.getElementById('currentMonthYear');
    const prevMonthBtn = document.getElementById('prevMonth');
    const nextMonthBtn = document.getElementById('nextMonth');
    const todayBtn = document.getElementById('todayBtn');
    const cancelCalendarBtn = document.getElementById('cancelCalendar');
    const selectDateBtn = document.getElementById('selectDateBtn');
    const dateInputWrapper = document.querySelector('.date-input-wrapper');
    
    // Open calendar when clicking on date input
    if (appointmentDateInput && dateInputWrapper) {
        appointmentDateInput.addEventListener('click', openCalendar);
        dateInputWrapper.addEventListener('click', openCalendar);
    }
    
    // Calendar navigation
    if (prevMonthBtn) {
        prevMonthBtn.addEventListener('click', showPreviousMonth);
    }
    
    if (nextMonthBtn) {
        nextMonthBtn.addEventListener('click', showNextMonth);
    }
    
    if (todayBtn) {
        todayBtn.addEventListener('click', goToToday);
    }
    
    if (cancelCalendarBtn) {
        cancelCalendarBtn.addEventListener('click', closeCalendar);
    }
    
    if (selectDateBtn) {
        selectDateBtn.addEventListener('click', selectDate);
    }
    
    // Close calendar when clicking outside
    document.addEventListener('click', function(e) {
        if (calendarModal && calendarModal.classList.contains('active')) {
            if (!e.target.closest('.calendar-container') && 
                !e.target.closest('.date-input-wrapper')) {
                closeCalendar();
            }
        }
    });
    
    // Initial calendar render
    renderCalendar();
}

function openCalendar() {
    const calendarModal = document.getElementById('calendarModal');
    if (calendarModal) {
        calendarModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        renderCalendar();
    }
}

function closeCalendar() {
    const calendarModal = document.getElementById('calendarModal');
    if (calendarModal) {
        calendarModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function showPreviousMonth() {
    currentMonth--;
    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }
    renderCalendar();
}

function showNextMonth() {
    currentMonth++;
    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }
    renderCalendar();
}

function goToToday() {
    const today = new Date();
    currentMonth = today.getMonth();
    currentYear = today.getFullYear();
    selectedDate = today;
    renderCalendar();
}

function renderCalendar() {
    const calendarDays = document.getElementById('calendarDays');
    const currentMonthYear = document.getElementById('currentMonthYear');
    
    if (!calendarDays || !currentMonthYear) return;
    
    // Clear existing days
    calendarDays.innerHTML = '';
    
    // Set month and year in header
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    currentMonthYear.textContent = `${monthNames[currentMonth]} ${currentYear}`;
    
    // Get first day of month
    const firstDay = new Date(currentYear, currentMonth, 1);
    const firstDayIndex = firstDay.getDay(); // 0 = Sunday, 1 = Monday, etc.
    
    // Get last day of month
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const lastDate = lastDay.getDate();
    
    // Get previous month's last date
    const prevLastDay = new Date(currentYear, currentMonth, 0);
    const prevLastDate = prevLastDay.getDate();
    
    // Get today's date for comparison
    const today = new Date();
    
    // Create days from previous month
    for (let i = firstDayIndex; i > 0; i--) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day other-month';
        dayElement.textContent = prevLastDate - i + 1;
        calendarDays.appendChild(dayElement);
    }
    
    // Create days for current month
    for (let i = 1; i <= lastDate; i++) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        dayElement.textContent = i;
        
        const currentDate = new Date(currentYear, currentMonth, i);
        
        // Check if it's today
        if (currentDate.toDateString() === today.toDateString()) {
            dayElement.classList.add('today');
        }
        
        // Check if it's selected
        if (selectedDate && currentDate.toDateString() === selectedDate.toDateString()) {
            dayElement.classList.add('selected');
        }
        
        // Check if date is in the past (disable it)
        if (currentDate < today.setHours(0, 0, 0, 0)) {
            dayElement.classList.add('disabled');
        } else {
            dayElement.addEventListener('click', () => selectCalendarDate(currentDate));
        }
        
        calendarDays.appendChild(dayElement);
    }
    
    // Calculate next month days to fill the grid
    const totalCells = 42; // 6 rows * 7 columns
    const nextMonthDays = totalCells - (firstDayIndex + lastDate);
    
    // Create days for next month
    for (let i = 1; i <= nextMonthDays; i++) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day other-month';
        dayElement.textContent = i;
        calendarDays.appendChild(dayElement);
    }
}

function selectCalendarDate(date) {
    selectedDate = date;
    renderCalendar();
}

function selectDate() {
    if (selectedDate) {
        const appointmentDateInput = document.getElementById('appointmentDate');
        if (appointmentDateInput) {
            const formattedDate = formatDate(selectedDate);
            appointmentDateInput.value = formattedDate;
        }
    }
    closeCalendar();
}

function formatDate(date) {
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${month}/${day}/${year}`;
}

// Time slot functionality
function initializeTimeSlots() {
    const appointmentTimeInput = document.getElementById('appointmentTime');
    const timeInputWrapper = document.querySelector('.time-input-wrapper');
    const timeslotModal = document.getElementById('timeslotModal');
    const timeslotGrid = document.getElementById('timeslotGrid');
    const closeTimeslotBtn = document.getElementById('closeTimeslot');
    const customTimeBtn = document.getElementById('customTimeBtn');
    const customTimeModal = document.getElementById('customTimeModal');
    const closeCustomTimeBtn = document.getElementById('closeCustomTime');
    const cancelCustomTimeBtn = document.getElementById('cancelCustomTime');
    const saveCustomTimeBtn = document.getElementById('saveCustomTime');
    
    // Open time slot modal when clicking on time input
    if (appointmentTimeInput && timeInputWrapper) {
        appointmentTimeInput.addEventListener('click', openTimeSlotModal);
        timeInputWrapper.addEventListener('click', openTimeSlotModal);
    }
    
    // Close time slot modal
    if (closeTimeslotBtn) {
        closeTimeslotBtn.addEventListener('click', closeTimeSlotModal);
    }
    
    // Custom time button
    if (customTimeBtn) {
        customTimeBtn.addEventListener('click', openCustomTimeModal);
    }
    
    // Custom time modal buttons
    if (closeCustomTimeBtn) {
        closeCustomTimeBtn.addEventListener('click', closeCustomTimeModal);
    }
    
    if (cancelCustomTimeBtn) {
        cancelCustomTimeBtn.addEventListener('click', closeCustomTimeModal);
    }
    
    if (saveCustomTimeBtn) {
        saveCustomTimeBtn.addEventListener('click', saveCustomTime);
    }
    
    // Close modals when clicking outside
    document.addEventListener('click', function(e) {
        if (timeslotModal && timeslotModal.classList.contains('active')) {
            if (!e.target.closest('.timeslot-container') && 
                !e.target.closest('.time-input-wrapper')) {
                closeTimeSlotModal();
            }
        }
        
        if (customTimeModal && customTimeModal.classList.contains('active')) {
            if (!e.target.closest('.custom-time-container')) {
                closeCustomTimeModal();
            }
        }
    });
    
    // Initialize time slots
    renderTimeSlots();
}

function renderTimeSlots() {
    const timeslotGrid = document.getElementById('timeslotGrid');
    if (!timeslotGrid) return;
    
    // Clear existing time slots
    timeslotGrid.innerHTML = '';
    
    // Define time slots as requested
    const timeSlots = [
        { start: '10:00', end: '11:00', period: 'AM' },
        { start: '11:00', end: '12:00', period: 'AM' },
        { start: '12:00', end: '01:00', period: 'PM' },
        { start: '03:00', end: '04:00', period: 'PM' },
        { start: '04:00', end: '05:00', period: 'PM' },
        { start: '05:00', end: '06:00', period: 'PM' }
    ];
    
    // Create time slot elements
    timeSlots.forEach(slot => {
        const timeSlotElement = document.createElement('div');
        timeSlotElement.className = 'timeslot';
        timeSlotElement.textContent = `${slot.start} ${slot.period} - ${slot.end} ${slot.period}`;
        timeSlotElement.dataset.time = `${slot.start} ${slot.period}-${slot.end} ${slot.period}`;
        
        // Check if this is the selected time slot
        if (selectedTimeSlot === timeSlotElement.dataset.time) {
            timeSlotElement.classList.add('selected');
        }
        
        timeSlotElement.addEventListener('click', () => selectTimeSlot(timeSlotElement));
        timeslotGrid.appendChild(timeSlotElement);
    });
}

function openTimeSlotModal() {
    const timeslotModal = document.getElementById('timeslotModal');
    if (timeslotModal) {
        timeslotModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        renderTimeSlots();
    }
}

function closeTimeSlotModal() {
    const timeslotModal = document.getElementById('timeslotModal');
    if (timeslotModal) {
        timeslotModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function selectTimeSlot(timeSlotElement) {
    // Remove selected class from all time slots
    document.querySelectorAll('.timeslot').forEach(slot => {
        slot.classList.remove('selected');
    });
    
    // Add selected class to clicked time slot
    timeSlotElement.classList.add('selected');
    selectedTimeSlot = timeSlotElement.dataset.time;
    
    // Update time input
    const appointmentTimeInput = document.getElementById('appointmentTime');
    if (appointmentTimeInput) {
        appointmentTimeInput.value = selectedTimeSlot.replace('-', '--');
    }
    
    // Close modal after a short delay
    setTimeout(() => {
        closeTimeSlotModal();
    }, 500);
}

function openCustomTimeModal() {
    const customTimeModal = document.getElementById('customTimeModal');
    if (customTimeModal) {
        customTimeModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // Set current time as default
        const now = new Date();
        const hour = now.getHours();
        const minute = now.getMinutes();
        const period = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        
        document.getElementById('customHour').value = displayHour.toString().padStart(2, '0');
        document.getElementById('customMinute').value = minute.toString().padStart(2, '0');
        document.getElementById('customPeriod').value = period;
    }
}

function closeCustomTimeModal() {
    const customTimeModal = document.getElementById('customTimeModal');
    if (customTimeModal) {
        customTimeModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function saveCustomTime() {
    const hour = document.getElementById('customHour').value;
    const minute = document.getElementById('customMinute').value;
    const period = document.getElementById('customPeriod').value;
    
    // Validate input
    if (!hour || !minute) {
        showNotification('Please enter a valid time', 'error');
        return;
    }
    
    const hourNum = parseInt(hour);
    const minuteNum = parseInt(minute);
    
    if (hourNum < 1 || hourNum > 12 || minuteNum < 0 || minuteNum > 59) {
        showNotification('Please enter a valid time (HH:MM)', 'error');
        return;
    }
    
    // Format time
    const formattedHour = hourNum.toString().padStart(2, '0');
    const formattedMinute = minuteNum.toString().padStart(2, '0');
    
    // Update selected time slot
    selectedTimeSlot = `${formattedHour}:${formattedMinute} ${period}`;
    
    // Update time input
    const appointmentTimeInput = document.getElementById('appointmentTime');
    if (appointmentTimeInput) {
        appointmentTimeInput.value = selectedTimeSlot;
    }
    
    closeCustomTimeModal();
    closeTimeSlotModal();
    
    showNotification('Custom time set successfully', 'success');
}

// Appointment form submission
const appointmentForm = document.getElementById('appointmentForm');
const appointmentLoadingModal = document.getElementById('appointmentLoadingModal');
const loadingMessage = document.getElementById('loadingMessage');
const submitAppointmentBtn = document.getElementById('submitAppointmentBtn');
const headerAppointmentBtn = document.getElementById('headerAppointmentBtn');

// Scroll to appointment section when header button is clicked
if (headerAppointmentBtn) {
    headerAppointmentBtn.addEventListener('click', function(e) {
        e.preventDefault();
        const appointmentSection = document.querySelector('.appointment-section');
        if (appointmentSection) {
            appointmentSection.scrollIntoView({ 
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
}

// Appointment form submission
if (appointmentForm) {
    appointmentForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Get form values
        const patientName = document.getElementById('patientName').value.trim();
        const phoneNumber = document.getElementById('phoneNumber').value.trim();
        const appointmentDate = document.getElementById('appointmentDate').value;
        const appointmentTime = document.getElementById('appointmentTime').value;
        const department = document.getElementById('department').value;
        const hospital = document.getElementById('hospital').value.trim();
        
        // Validate form
        if (!patientName || !phoneNumber || !appointmentDate || !appointmentTime || !department || !hospital) {
            showNotification('Please fill in all required fields.', 'error');
            return;
        }
        
        // Validate date
        if (!selectedDate) {
            showNotification('Please select a valid date.', 'error');
            return;
        }
        
        // Format date to YYYY-MM-DD
        const formattedDate = formatDateForAPI(selectedDate);
        
        // Prepare data for API
        const appointmentData = {
            patient_name: patientName,
            mobile: phoneNumber,
            appointment_date: formattedDate,
            appointment_time: appointmentTime,
            department: department,
            hospital: hospital,
            status: 'pending'
        };
        
        // Show loading modal
        showAppointmentLoading();
        
        try {
            // Send to your API endpoint
            const response = await fetch('/api/appointments/create/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken(),
                },
                body: JSON.stringify(appointmentData)
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Complete loading animation
                completeAppointmentLoading();
                
                // Show success message
                setTimeout(() => {
                    hideAppointmentLoading();
                    showNotification(`Appointment booked successfully! ID: ${data.appointment_id}`, 'success');
                    
                    // Reset form
                    appointmentForm.reset();
                    selectedDate = null;
                    selectedTimeSlot = null;
                    
                    // Reset calendar to current month
                    const today = new Date();
                    currentMonth = today.getMonth();
                    currentYear = today.getFullYear();
                    renderCalendar();
                    renderTimeSlots();
                    
                    // Optionally redirect to patient panel
                    // window.location.href = '/patients/';
                    
                }, 1500);
            } else {
                hideAppointmentLoading();
                showNotification(data.message || 'Error booking appointment', 'error');
            }
            
        } catch (error) {
            console.error('Error booking appointment:', error);
            hideAppointmentLoading();
            showNotification('Error booking appointment. Please try again.', 'error');
        }
    });
}

// Add helper function to format date for API
function formatDateForAPI(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Update the getCSRFToken function in home.js
function getCSRFToken() {
    // Try different ways to get CSRF token
    const csrfTokenMeta = document.querySelector('meta[name="csrf-token"]');
    if (csrfTokenMeta) {
        return csrfTokenMeta.getAttribute('content');
    }
    
    const csrfCookie = document.cookie.match(/csrftoken=([^;]+)/);
    if (csrfCookie) {
        return csrfCookie[1];
    }
    
    return '';
}

// Function to show appointment loading
function showAppointmentLoading() {
    const appointmentLoadingModal = document.getElementById('appointmentLoadingModal');
    if (appointmentLoadingModal) {
        appointmentLoadingModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// Function to complete loading animation
function completeAppointmentLoading() {
    const loaderPath = document.querySelector('.loader-path');
    const loaderCheckmark = document.querySelector('.loader-checkmark');
    
    if (loaderPath && loaderCheckmark) {
        loaderPath.style.animation = 'none';
        loaderPath.style.strokeDashoffset = '0';
        loaderPath.style.stroke = '#4CAF50';
        
        setTimeout(() => {
            loaderCheckmark.classList.add('show');
            if (loadingMessage) {
                loadingMessage.textContent = 'Appointment Confirmed!';
            }
        }, 500);
    }
}

// Function to hide appointment loading
function hideAppointmentLoading() {
    const appointmentLoadingModal = document.getElementById('appointmentLoadingModal');
    if (appointmentLoadingModal) {
        appointmentLoadingModal.classList.remove('active');
        document.body.style.overflow = 'auto';
        
        // Reset loader
        const loaderPath = document.querySelector('.loader-path');
        const loaderCheckmark = document.querySelector('.loader-checkmark');
        
        if (loaderPath) {
            loaderPath.style.animation = 'dash 1.5s ease-in-out infinite';
            loaderPath.style.strokeDashoffset = '126';
            loaderPath.style.stroke = 'var(--secondary-color)';
        }
        
        if (loaderCheckmark) {
            loaderCheckmark.classList.remove('show');
        }
        
        if (loadingMessage) {
            loadingMessage.textContent = 'Scheduling your appointment...';
        }
    }
}

// Hospital search functionality
const hospitalInput = document.getElementById('hospital');
const searchIcon = document.querySelector('.search-wrapper i');
if (hospitalInput && searchIcon) {
    searchIcon.addEventListener('click', function() {
        if (hospitalInput.value.trim()) {
            performHospitalSearch(hospitalInput.value);
        }
    });
    
    hospitalInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && hospitalInput.value.trim()) {
            performHospitalSearch(hospitalInput.value);
        }
    });
}

// Hospital search function
function performHospitalSearch(query) {
    console.log('Searching for hospital:', query);
    showNotification(`Searching for: ${query}`, 'info');
    
    // Simulate search results
    setTimeout(() => {
        const hospitals = [
            "Apollo Hospital, Delhi",
            "Fortis Hospital, Mumbai",
            "Max Super Specialty Hospital, Delhi",
            "Manipal Hospital, Bangalore",
            "Artemis Hospital, Gurgaon"
        ];
        
        showHospitalResults(hospitals);
    }, 1000);
}

// Show hospital search results
function showHospitalResults(hospitals) {
    const hospitalInput = document.getElementById('hospital');
    const searchWrapper = document.querySelector('.search-wrapper');
    
    // Create results container
    let resultsContainer = document.querySelector('.hospital-results');
    if (!resultsContainer) {
        resultsContainer = document.createElement('div');
        resultsContainer.className = 'hospital-results';
        resultsContainer.style.cssText = `
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid var(--border-color);
            border-radius: 6px;
            margin-top: 5px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            z-index: 100;
            max-height: 200px;
            overflow-y: auto;
        `;
        searchWrapper.appendChild(resultsContainer);
    }
    
    // Clear previous results
    resultsContainer.innerHTML = '';
    
    // Add hospitals to results
    hospitals.forEach(hospital => {
        const resultItem = document.createElement('div');
        resultItem.className = 'hospital-result-item';
        resultItem.textContent = hospital;
        resultItem.style.cssText = `
            padding: 10px 15px;
            cursor: pointer;
            transition: background-color 0.3s ease;
            border-bottom: 1px solid var(--border-color);
        `;
        
        resultItem.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'var(--dropdown-hover)';
        });
        
        resultItem.addEventListener('mouseleave', function() {
            this.style.backgroundColor = 'transparent';
        });
        
        resultItem.addEventListener('click', function() {
            hospitalInput.value = hospital;
            resultsContainer.remove();
        });
        
        resultsContainer.appendChild(resultItem);
    });
    
    // Remove results when clicking outside
    document.addEventListener('click', function removeResults(e) {
        if (!searchWrapper.contains(e.target)) {
            if (resultsContainer) {
                resultsContainer.remove();
            }
            document.removeEventListener('click', removeResults);
        }
    });
}

// Show loading screen on refresh
window.addEventListener('beforeunload', function() {
    // Optionally save current scroll position
    sessionStorage.setItem('scrollPosition', window.pageYOffset);
});

// Restore scroll position after load
window.addEventListener('load', function() {
    const scrollPosition = sessionStorage.getItem('scrollPosition');
    if (scrollPosition) {
        window.scrollTo(0, parseInt(scrollPosition));
        sessionStorage.removeItem('scrollPosition');
    }
});





const track = document.getElementById("hospitalTrack");
const slider = document.querySelector(".hospital-slider");

let cards = document.querySelectorAll(".hospital-card");
let index = 0;
let autoSlideInterval;

// ===== CLONE FOR INFINITE LOOP =====
const firstClone = cards[0].cloneNode(true);
const lastClone = cards[cards.length - 1].cloneNode(true);

firstClone.classList.add("clone");
lastClone.classList.add("clone");

track.appendChild(firstClone);
track.insertBefore(lastClone, cards[0]);

cards = document.querySelectorAll(".hospital-card");

function cardWidth() {
  return cards[0].offsetWidth + 25;
}

function moveSlider() {
  track.style.transform = `translateX(-${index * cardWidth()}px)`;
}

index = 1;
moveSlider();

// ===== NEXT & PREV =====
function nextHospital() {
  if (index >= cards.length - 1) return;
  index++;
  track.style.transition = "transform 0.5s ease";
  moveSlider();
}

function prevHospital() {
  if (index <= 0) return;
  index--;
  track.style.transition = "transform 0.5s ease";
  moveSlider();
}

// ===== LOOP FIX =====
track.addEventListener("transitionend", () => {
  if (cards[index].classList.contains("clone")) {
    track.style.transition = "none";

    if (index === cards.length - 1) index = 1;
    if (index === 0) index = cards.length - 2;

    moveSlider();
  }
});

// ===== AUTO SLIDE =====
function startAutoSlide() {
  autoSlideInterval = setInterval(() => {
    nextHospital();
  }, 3000); // 3 seconds
}

function stopAutoSlide() {
  clearInterval(autoSlideInterval);
}

startAutoSlide();

// ===== PAUSE ON HOVER =====
slider.addEventListener("mouseenter", stopAutoSlide);
slider.addEventListener("mouseleave", startAutoSlide);

// ===== TOUCH / SWIPE =====
let startX = 0;
let isDragging = false;

slider.addEventListener("touchstart", (e) => {
  startX = e.touches[0].clientX;
  isDragging = true;
  stopAutoSlide();
});

slider.addEventListener("touchmove", (e) => {
  if (!isDragging) return;
  let currentX = e.touches[0].clientX;
  let diff = startX - currentX;

  if (diff > 60) {
    nextHospital();
    isDragging = false;
  } 
  else if (diff < -60) {
    prevHospital();
    isDragging = false;
  }
});

slider.addEventListener("touchend", () => {
  isDragging = false;
  startAutoSlide();
});

// ===== RESPONSIVE FIX =====
window.addEventListener("resize", () => {
  track.style.transition = "none";
  moveSlider();
});






// ===== DOCTOR SLIDER =====

let doctorIndex = 0;
let doctorSlider;
let doctorCards;
let doctorCardWidth;
let doctorAutoSlide;

// INIT FUNCTION (same name)
function initDoctorSlider() {
  doctorSlider = document.getElementById("doctorSlider");

  // CLONE for infinite loop
  const cards = Array.from(document.querySelectorAll(".doctor-card"));
  cards.forEach(card => {
    doctorSlider.appendChild(card.cloneNode(true));
  });

  doctorCards = document.querySelectorAll(".doctor-card");
  doctorCardWidth = doctorCards[0].offsetWidth + 30;

  startDoctorAutoSlide();

  doctorSlider.addEventListener("mouseenter", stopDoctorAutoSlide);
  doctorSlider.addEventListener("mouseleave", startDoctorAutoSlide);
}

// NEXT SLIDE
function nextDoctorSlide() {
  doctorIndex++;
  doctorSlider.style.transition = "transform 0.5s ease";
  moveDoctorSlide();

  if (doctorIndex >= doctorCards.length / 2) {
    setTimeout(() => {
      doctorSlider.style.transition = "none";
      doctorIndex = 0;
      moveDoctorSlide();
    }, 500);
  }
}

// MOVE
function moveDoctorSlide() {
  doctorSlider.style.transform =
    `translateX(-${doctorIndex * doctorCardWidth}px)`;
}

// AUTO START
function startDoctorAutoSlide() {
  doctorAutoSlide = setInterval(nextDoctorSlide, 3000);
}

// AUTO STOP
function stopDoctorAutoSlide() {
  clearInterval(doctorAutoSlide);
}

// LOAD
document.addEventListener("DOMContentLoaded", initDoctorSlider);