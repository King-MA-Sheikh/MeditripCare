console.log("About page loaded with FAQ accordion");

// FAQ Toggle Function
function toggleFaq(element) {
    const faqItem = element.closest('.faq-item');
    
    // If clicking on an inactive item
    if (!faqItem.classList.contains('active')) {
        // Optional: Close other items (comment out if you want multiple open)
        const allFaqItems = document.querySelectorAll('.faq-item');
        allFaqItems.forEach(item => {
            item.classList.remove('active');
            const icon = item.querySelector('.faq-icon i');
            if (icon) {
                icon.className = 'fas fa-chevron-down';
            }
        });
        
        // Open the clicked item
        faqItem.classList.add('active');
        const icon = faqItem.querySelector('.faq-icon i');
        if (icon) {
            icon.className = 'fas fa-chevron-up';
        }
    } else {
        // If clicking on active item, close it
        faqItem.classList.remove('active');
        const icon = faqItem.querySelector('.faq-icon i');
        if (icon) {
            icon.className = 'fas fa-chevron-down';
        }
    }
}

// Initialize FAQ items on page load
document.addEventListener('DOMContentLoaded', function() {
    // Set first FAQ item as active by default
    const firstFaqItem = document.querySelector('.faq-item');
    if (firstFaqItem) {
        firstFaqItem.classList.add('active');
        const icon = firstFaqItem.querySelector('.faq-icon i');
        if (icon) {
            icon.className = 'fas fa-chevron-up';
        }
    }
    
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Optional: Add AOS initialization if not already present
if (typeof AOS !== 'undefined') {
    AOS.init({
        duration: 800,
        once: true,
        easing: 'ease-in-out'
    });
}