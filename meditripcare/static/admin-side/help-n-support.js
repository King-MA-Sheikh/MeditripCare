document.addEventListener('DOMContentLoaded', function() {
    // ================ INITIALIZATION ================
    const loadingOverlay = document.getElementById('loadingOverlay');
    const chatWidget = document.getElementById('chatWidget');
    const chatMessages = document.getElementById('chatMessages');
    const chatInput = document.getElementById('chatInput');
    const sendChatBtn = document.getElementById('sendChatBtn');
    const closeChatBtn = document.getElementById('closeChatBtn');
    const liveChatBtn = document.getElementById('liveChatBtn');
    const startChatBtn = document.getElementById('startChatBtn');
    
    const ticketModal = document.getElementById('ticketModal');
    const emergencyModal = document.getElementById('emergencyModal');
    const createTicketBtn = document.getElementById('createTicketBtn');
    const emergencyBtn = document.getElementById('emergencyBtn');
    const confirmEmergencyBtn = document.getElementById('confirmEmergencyBtn');
    const createFirstTicketBtn = document.getElementById('createFirstTicketBtn');
    
    const faqSearch = document.getElementById('faqSearch');
    const clearSearch = document.getElementById('clearSearch');
    const categoryTabs = document.querySelectorAll('.category-tab');
    const faqList = document.getElementById('faqList');
    
    const ticketsTableBody = document.getElementById('ticketsTableBody');
    const noTicketsMessage = document.getElementById('noTicketsMessage');
    const refreshTicketsBtn = document.getElementById('refreshTicketsBtn');
    const ticketStatusFilter = document.getElementById('ticketStatusFilter');
    const ticketPriorityFilter = document.getElementById('ticketPriorityFilter');
    const ticketDateFilter = document.getElementById('ticketDateFilter');
    
    const reportIssueBtns = document.querySelectorAll('.report-issue');
    const callSupportBtn = document.getElementById('callSupportBtn');
    const emailSupportBtn = document.getElementById('emailSupportBtn');
    const scheduleCallBtn = document.getElementById('scheduleCallBtn');
    
    const closeModalBtns = document.querySelectorAll('.close-modal');
    
    let chatOpen = false;
    let supportTickets = [];
    let currentUser = null;
    
    // ================ LOADING ================
    setTimeout(() => {
        loadingOverlay.style.display = 'none';
        loadInitialData();
    }, 1000);
    
    // ================ INITIAL DATA LOAD ================
    function loadInitialData() {
        // Load current user info
        currentUser = {
            id: 'admin-001',
            name: 'Admin User',
            email: 'admin@meditripcare.com',
            role: 'Super Admin'
        };
        
        // Load FAQs
        loadFAQs();
        
        // Load support tickets
        loadSupportTickets();
        
        // Initialize event listeners
        initEventListeners();
    }
    
    // ================ EVENT LISTENERS ================
    function initEventListeners() {
        // Chat functionality
        liveChatBtn.addEventListener('click', openChat);
        startChatBtn.addEventListener('click', openChat);
        closeChatBtn.addEventListener('click', closeChat);
        sendChatBtn.addEventListener('click', sendChatMessage);
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendChatMessage();
        });
        
        // Ticket modals
        createTicketBtn.addEventListener('click', openTicketModal);
        createFirstTicketBtn.addEventListener('click', openTicketModal);
        emergencyBtn.addEventListener('click', openEmergencyModal);
        confirmEmergencyBtn.addEventListener('click', confirmEmergency);
        
        // FAQ functionality
        clearSearch.addEventListener('click', clearFaqSearch);
        faqSearch.addEventListener('input', filterFAQs);
        categoryTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                categoryTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                filterFAQs();
            });
        });
        
        // Ticket filters
        refreshTicketsBtn.addEventListener('click', loadSupportTickets);
        ticketStatusFilter.addEventListener('change', filterTickets);
        ticketPriorityFilter.addEventListener('change', filterTickets);
        ticketDateFilter.addEventListener('change', filterTickets);
        
        // Report issue buttons
        reportIssueBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const issueType = e.target.dataset.issue;
                openTicketModal(issueType);
            });
        });
        
        // Contact buttons
        callSupportBtn.addEventListener('click', () => {
            showNotification('Opening phone app...', 'info');
            // In real app, this would trigger phone call
        });
        
        emailSupportBtn.addEventListener('click', () => {
            window.location.href = 'mailto:support@meditripcare.com';
        });
        
        scheduleCallBtn.addEventListener('click', () => {
            showNotification('Opening schedule calendar...', 'info');
        });
        
        // Modal close buttons
        closeModalBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const modal = btn.closest('.modal-overlay');
                modal.style.display = 'none';
            });
        });
        
        // Close modal when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) {
                e.target.style.display = 'none';
            }
        });
        
        // Form submission
        const ticketForm = document.getElementById('ticketForm');
        if (ticketForm) {
            ticketForm.addEventListener('submit', handleTicketSubmit);
        }
    }
    
    // ================ CHAT FUNCTIONALITY ================
    function openChat() {
        chatWidget.style.display = 'flex';
        chatOpen = true;
        chatInput.focus();
        showNotification('Chat opened with support team', 'success');
    }
    
    function closeChat() {
        chatWidget.style.display = 'none';
        chatOpen = false;
    }
    
    function sendChatMessage() {
        const message = chatInput.value.trim();
        if (!message) return;
        
        // Add user message
        addChatMessage(message, 'user');
        chatInput.value = '';
        
        // Simulate bot response
        setTimeout(() => {
            const botResponse = getBotResponse(message);
            addChatMessage(botResponse, 'bot');
        }, 1000);
    }
    
    function addChatMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${sender}`;
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = `<i class='bx bx-${sender === 'bot' ? 'bot' : 'user'}'></i>`;
        
        const content = document.createElement('div');
        content.className = 'message-content';
        
        const messageText = document.createElement('p');
        messageText.textContent = text;
        
        const time = document.createElement('small');
        time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        content.appendChild(messageText);
        content.appendChild(time);
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(content);
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    function getBotResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
            return "Hello! How can I assist you today?";
        } else if (lowerMessage.includes('password') || lowerMessage.includes('login')) {
            return "For password reset, please visit the 'Security' section in your account settings. Would you like me to guide you there?";
        } else if (lowerMessage.includes('bug') || lowerMessage.includes('error')) {
            return "Please use the 'Report Bug' button to submit a detailed bug report with steps to reproduce.";
        } else if (lowerMessage.includes('ticket') || lowerMessage.includes('support')) {
            return "You can create a support ticket using the 'Create New Ticket' button. This will ensure your issue is tracked properly.";
        } else if (lowerMessage.includes('thank')) {
            return "You're welcome! Is there anything else I can help you with?";
        } else {
            const responses = [
                "I understand you're asking about that. For detailed assistance, could you create a support ticket?",
                "I've noted your question. A support agent will be able to provide more specific help.",
                "For this type of inquiry, I recommend checking our FAQ section or creating a support ticket.",
                "I can help with general questions. For specific issues, please use the support ticket system."
            ];
            return responses[Math.floor(Math.random() * responses.length)];
        }
    }
    
    // ================ FAQ FUNCTIONALITY ================
    function loadFAQs() {
        const faqs = {
            general: [
                {
                    question: "How do I reset my password?",
                    answer: "To reset your password: 1. Go to Account Settings > Security. 2. Click 'Change Password'. 3. Enter your current password and new password. 4. Click 'Update Password'. You will receive a confirmation email."
                },
                {
                    question: "How do I update my profile information?",
                    answer: "Navigate to Account Settings > Profile. Here you can update your name, email, phone number, and other personal details. Click 'Save Changes' when done."
                },
                {
                    question: "What browsers are supported?",
                    answer: "Meditrip Care supports Chrome 80+, Firefox 75+, Safari 13+, and Edge 80+. For best experience, we recommend using the latest version of Chrome."
                }
            ],
            dashboard: [
                {
                    question: "How do I customize my dashboard?",
                    answer: "Click the 'Customize' button in the top-right corner of the dashboard. You can drag and drop widgets, resize them, and choose which metrics to display."
                },
                {
                    question: "How often does the dashboard update?",
                    answer: "The dashboard auto-refreshes every 30 seconds. You can change this interval in Account Settings > Preferences > Auto-refresh Interval."
                },
                {
                    question: "Can I export dashboard data?",
                    answer: "Yes, click the 'Export' button on any widget to export data as CSV, Excel, or PDF. For full reports, use the Reports module."
                }
            ],
            patients: [
                {
                    question: "How do I add a new patient?",
                    answer: "1. Go to Patients module. 2. Click 'Add New Patient'. 3. Fill in the required information. 4. Click 'Save'. You can also import patients using the CSV import feature."
                },
                {
                    question: "How do I search for patients?",
                    answer: "Use the search bar at the top of the Patients page. You can search by name, ID, phone number, or email. Advanced filters are available by clicking the filter icon."
                },
                {
                    question: "Can I merge duplicate patient records?",
                    answer: "Yes, select the duplicate patients and click 'Merge Records'. The system will guide you through selecting which information to keep."
                }
            ],
            appointments: [
                {
                    question: "How do I schedule an appointment?",
                    answer: "1. Go to Appointments module. 2. Click 'Schedule Appointment'. 3. Select patient, doctor, date, and time. 4. Add any notes. 5. Click 'Confirm Appointment'."
                },
                {
                    question: "How do I reschedule an appointment?",
                    answer: "Find the appointment in the list, click the three-dot menu, and select 'Reschedule'. Choose the new date/time and confirm."
                },
                {
                    question: "Can I set up appointment reminders?",
                    answer: "Yes, go to Settings > Notifications. Enable appointment reminders and configure when they should be sent (24 hours before, 1 hour before, etc.)."
                }
            ],
            settings: [
                {
                    question: "How do I change system settings?",
                    answer: "Only Super Admins can change system settings. Go to System Settings > General to configure system-wide options."
                },
                {
                    question: "How do I add new users?",
                    answer: "Go to Users & Permissions > Add User. Enter the user's email and assign a role. They will receive an invitation email."
                },
                {
                    question: "How do I configure email templates?",
                    answer: "Go to Settings > Email Templates. Here you can edit the content and design of automated emails sent by the system."
                }
            ],
            security: [
                {
                    question: "How do I enable two-factor authentication?",
                    answer: "Go to Account Settings > Security > Two-Factor Authentication. Toggle it on and follow the setup instructions."
                },
                {
                    question: "How do I check login activity?",
                    answer: "Go to Account Settings > Activity Log. Here you can see all login attempts and activities on your account."
                },
                {
                    question: "What security features are available?",
                    answer: "We offer: SSL encryption, 2FA, IP whitelisting, session management, audit logging, and regular security updates."
                }
            ]
        };
        
        renderFAQs(faqs.general);
        
        // Add event listeners for tabs
        categoryTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const category = tab.dataset.category;
                renderFAQs(faqs[category] || []);
            });
        });
    }
    
    function renderFAQs(faqs) {
        faqList.innerHTML = '';
        
        if (faqs.length === 0) {
            faqList.innerHTML = `
                <div class="no-faqs">
                    <i class='bx bx-search-alt'></i>
                    <h3>No FAQs found</h3>
                    <p>Try a different search term or category</p>
                </div>
            `;
            return;
        }
        
        faqs.forEach((faq, index) => {
            const faqItem = document.createElement('div');
            faqItem.className = 'faq-item';
            faqItem.innerHTML = `
                <div class="faq-question">
                    <span>${faq.question}</span>
                    <i class='bx bx-chevron-down faq-toggle'></i>
                </div>
                <div class="faq-answer">
                    <p>${faq.answer}</p>
                </div>
            `;
            
            const question = faqItem.querySelector('.faq-question');
            const answer = faqItem.querySelector('.faq-answer');
            const toggle = faqItem.querySelector('.faq-toggle');
            
            question.addEventListener('click', () => {
                const isActive = answer.classList.contains('active');
                
                // Close all other FAQs
                document.querySelectorAll('.faq-answer.active').forEach(item => {
                    item.classList.remove('active');
                    item.previousElementSibling.querySelector('.faq-toggle').classList.remove('active');
                });
                
                if (!isActive) {
                    answer.classList.add('active');
                    toggle.classList.add('active');
                }
            });
            
            faqList.appendChild(faqItem);
        });
    }
    
    function filterFAQs() {
        const searchTerm = faqSearch.value.toLowerCase();
        const activeCategory = document.querySelector('.category-tab.active').dataset.category;
        
        // In a real app, this would filter from the server
        // For demo, we'll just highlight matching items
        document.querySelectorAll('.faq-item').forEach(item => {
            const question = item.querySelector('.faq-question span').textContent.toLowerCase();
            const answer = item.querySelector('.faq-answer p').textContent.toLowerCase();
            
            if (searchTerm === '' || question.includes(searchTerm) || answer.includes(searchTerm)) {
                item.style.display = 'block';
                
                // Highlight search term
                if (searchTerm !== '') {
                    const questionSpan = item.querySelector('.faq-question span');
                    const answerP = item.querySelector('.faq-answer p');
                    
                    const highlightedQuestion = questionSpan.textContent.replace(
                        new RegExp(searchTerm, 'gi'),
                        match => `<span class="highlight">${match}</span>`
                    );
                    const highlightedAnswer = answerP.textContent.replace(
                        new RegExp(searchTerm, 'gi'),
                        match => `<span class="highlight">${match}</span>`
                    );
                    
                    questionSpan.innerHTML = highlightedQuestion;
                    answerP.innerHTML = highlightedAnswer;
                }
            } else {
                item.style.display = 'none';
            }
        });
    }
    
    function clearFaqSearch() {
        faqSearch.value = '';
        filterFAQs();
    }
    
    // ================ SUPPORT TICKETS ================
    function loadSupportTickets() {
        // API call to get support tickets
        fetch('/api/support/tickets/', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                supportTickets = data.tickets;
                renderTickets(supportTickets);
                showNotification('Tickets loaded successfully', 'success');
            } else {
                // If not authenticated or no tickets, show demo data
                showDemoTickets();
            }
        })
        .catch(error => {
            console.error('Error loading tickets:', error);
            showDemoTickets();
        });
    }
    
    function renderTickets(tickets) {
        ticketsTableBody.innerHTML = '';
        
        if (tickets.length === 0) {
            noTicketsMessage.style.display = 'block';
            return;
        }
        
        noTicketsMessage.style.display = 'none';
        
        tickets.forEach(ticket => {
            const row = document.createElement('tr');
            
            const statusClass = `status-${ticket.status}`;
            const priorityClass = `priority-${ticket.priority}`;
            
            row.innerHTML = `
                <td>${ticket.id}</td>
                <td>${ticket.subject}</td>
                <td><span class="status-badge ${statusClass}">${ticket.status}</span></td>
                <td><span class="priority-badge ${priorityClass}">${ticket.priority}</span></td>
                <td>${formatDate(ticket.created)}</td>
                <td>${formatDate(ticket.updated)}</td>
                <td>
                    <button class="btn-secondary btn-sm view-ticket" data-id="${ticket.id}">
                        <i class='bx bx-show'></i>
                    </button>
                </td>
            `;
            
            ticketsTableBody.appendChild(row);
        });
        
        // Add event listeners to view buttons
        document.querySelectorAll('.view-ticket').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const ticketId = e.target.closest('.view-ticket').dataset.id;
                viewTicket(ticketId);
            });
        });
    }
    
    function filterTickets() {
        const status = ticketStatusFilter.value;
        const priority = ticketPriorityFilter.value;
        const date = ticketDateFilter.value;
        
        let filtered = [...supportTickets];
        
        if (status !== 'all') {
            filtered = filtered.filter(ticket => ticket.status === status);
        }
        
        if (priority !== 'all') {
            filtered = filtered.filter(ticket => ticket.priority === priority);
        }
        
        if (date) {
            filtered = filtered.filter(ticket => ticket.created >= date);
        }
        
        renderTickets(filtered);
    }
    
    function viewTicket(ticketId) {
        const ticket = supportTickets.find(t => t.id === ticketId);
        if (ticket) {
            showNotification(`Viewing ticket: ${ticket.subject}`, 'info');
            // In real app, this would open a ticket detail modal
        }
    }
    
    // ================ TICKET MODAL ================
    function openTicketModal(issueType = '') {
        const modal = document.getElementById('ticketModal');
        const form = document.getElementById('ticketForm');
        
        // Reset form
        form.reset();
        
        // Set default values based on issue type
        if (issueType) {
            document.getElementById('ticketSubject').value = getDefaultSubject(issueType);
            document.getElementById('ticketCategory').value = getCategoryFromIssue(issueType);
            document.getElementById('ticketPriority').value = getPriorityFromIssue(issueType);
        }
        
        modal.style.display = 'flex';
    }
    
    function getDefaultSubject(issueType) {
        const subjects = {
            'system': 'System Issue: Unable to access dashboard',
            'feature': 'Feature Help: Need assistance with',
            'bug': 'Bug Report: Unexpected behavior in',
            'request': 'Feature Request: Suggestion for improvement'
        };
        return subjects[issueType] || 'Support Request';
    }
    
    function getCategoryFromIssue(issueType) {
        const categories = {
            'system': 'technical',
            'feature': 'feature',
            'bug': 'bug',
            'request': 'feature'
        };
        return categories[issueType] || 'other';
    }
    
    function getPriorityFromIssue(issueType) {
        return issueType === 'system' ? 'urgent' : 'medium';
    }
    
    function handleTicketSubmit(e) {
        e.preventDefault();
        
        const subject = document.getElementById('ticketSubject').value;
        const category = document.getElementById('ticketCategory').value;
        const priority = document.getElementById('ticketPriority').value;
        const description = document.getElementById('ticketDescription').value;
        const attachments = []; // You'll need to implement file upload handling
        
        // Get contact information
        const contactName = currentUser ? currentUser.name : 'Admin User';
        const contactEmail = currentUser ? currentUser.email : 'admin@meditripcare.com';
        const contactPhone = currentUser ? (currentUser.phone || '') : '7007319657';
        
        // Create ticket data
        const ticketData = {
            subject: subject,
            description: description,
            category: category,
            priority: priority,
            ticket_type: getTicketTypeFromCategory(category),
            contact_name: contactName,
            contact_email: contactEmail,
            contact_phone: contactPhone,
            attachments: attachments
        };
        
        // API call to create ticket
        fetch('/api/support/tickets/create/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify(ticketData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Add new ticket to local array
                const newTicket = {
                    id: data.ticket_id,
                    subject: subject,
                    status: 'open',
                    priority: priority,
                    created: new Date().toISOString().split('T')[0],
                    updated: new Date().toISOString().split('T')[0],
                    category: category,
                    description: description
                };
                
                supportTickets.unshift(newTicket);
                renderTickets(supportTickets);
                
                // Close modal
                ticketModal.style.display = 'none';
                
                // Show confirmation
                showNotification(`Ticket ${data.ticket_id} created successfully! You will receive a confirmation email.`, 'success');
                
                // Show emergency contact info for urgent tickets
                if (priority === 'urgent' || category === 'technical') {
                    setTimeout(() => {
                        showNotification(`For immediate assistance, call ${getSupportPhone()} or email ${getSupportEmail()}`, 'info');
                    }, 2000);
                }
            } else {
                showNotification(`Error: ${data.message}`, 'error');
            }
        })
        .catch(error => {
            console.error('Error creating ticket:', error);
            showNotification('Error creating ticket. Please try again.', 'error');
        });
    }

    // Add these helper functions to the JavaScript:

    function getCSRFToken() {
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('csrftoken='))
            ?.split('=')[1];
        return cookieValue || '';
    }

    function getTicketTypeFromCategory(category) {
        const typeMap = {
            'technical': 'system',
            'feature': 'feature',
            'bug': 'bug',
            'other': 'request'
        };
        return typeMap[category] || 'technical';
    }

    function getSupportPhone() {
        return '+91 70073 19657'; // Your phone number
    }

    function getSupportEmail() {
        return 'alkamahsheikh900@gmail.com'; // Your email
    }
    
    // ================ EMERGENCY MODAL ================
    function openEmergencyModal() {
        emergencyModal.style.display = 'flex';
    }
    
    function confirmEmergency() {
        // Create emergency ticket via API
        const emergencyData = {
            subject: 'EMERGENCY: Critical System Issue',
            description: 'Emergency support requested via emergency button. System is down or critical issue detected.',
            category: 'technical',
            priority: 'urgent',
            ticket_type: 'emergency',
            contact_name: currentUser ? currentUser.name : 'Emergency User',
            contact_email: currentUser ? currentUser.email : 'emergency@meditripcare.com',
            contact_phone: currentUser ? (currentUser.phone || '') : getSupportPhone(),
            attachments: []
        };
        
        fetch('/api/support/tickets/create/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify(emergencyData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showNotification('Emergency ticket created! Support team has been notified.', 'warning');
                
                // Add to local tickets
                const emergencyTicket = {
                    id: data.ticket_id,
                    subject: 'EMERGENCY: Critical System Issue',
                    status: 'open',
                    priority: 'urgent',
                    created: new Date().toISOString().split('T')[0],
                    updated: new Date().toISOString().split('T')[0],
                    category: 'technical',
                    description: 'Emergency support requested via emergency button'
                };
                
                supportTickets.unshift(emergencyTicket);
                renderTickets(supportTickets);
                
                // Show emergency contact information
                setTimeout(() => {
                    showNotification(`Call emergency hotline: ${getSupportPhone()}`, 'danger');
                    showNotification(`Email: ${getSupportEmail()}`, 'danger');
                }, 1500);
            }
            emergencyModal.style.display = 'none';
        })
        .catch(error => {
            console.error('Error creating emergency ticket:', error);
            showNotification('Error creating emergency ticket. Please call directly.', 'error');
            emergencyModal.style.display = 'none';
        });
    }
    
    // ================ UTILITY FUNCTIONS ================
    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }
    
    function showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification-toast');
        existingNotifications.forEach(notification => notification.remove());
        
        // Create notification
        const notification = document.createElement('div');
        notification.className = `notification-toast ${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 16px 24px;
            background: ${getNotificationColor(type)};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 9999;
            animation: slideIn 0.3s ease;
            display: flex;
            align-items: center;
            gap: 12px;
            max-width: 400px;
        `;
        
        const icon = type === 'success' ? 'bx-check-circle' :
                    type === 'error' || type === 'danger' ? 'bx-error-circle' :
                    type === 'warning' ? 'bx-error' : 'bx-info-circle';
        
        notification.innerHTML = `
            <i class='bx ${icon}' style="font-size: 24px;"></i>
            <div style="flex: 1;">
                <p style="margin: 0; font-weight: 500;">${message}</p>
            </div>
            <button class="close-notification" style="background: none; border: none; color: white; cursor: pointer;">
                <i class='bx bx-x'></i>
            </button>
        `;
        
        document.body.appendChild(notification);
        
        // Add close button functionality
        notification.querySelector('.close-notification').addEventListener('click', () => {
            notification.remove();
        });
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOut 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }
        }, 5000);
    }
    
    function getNotificationColor(type) {
        const colors = {
            'success': '#10b981',
            'error': '#ef4444',
            'danger': '#ef4444',
            'warning': '#f59e0b',
            'info': '#3b82f6'
        };
        return colors[type] || colors.info;
    }
    
    // Add CSS animations for notifications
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
        
        .highlight {
            background-color: #ffeb3b;
            padding: 2px 4px;
            border-radius: 4px;
        }
        
        .btn-sm {
            padding: 8px 12px !important;
            font-size: 12px !important;
        }
        
        .no-faqs {
            text-align: center;
            padding: 40px 20px;
        }
        
        .no-faqs i {
            font-size: 48px;
            color: #64748b;
            margin-bottom: 16px;
        }
        
        .no-faqs h3 {
            color: #334155;
            margin-bottom: 8px;
        }
        
        .no-faqs p {
            color: #64748b;
        }
    `;
    document.head.appendChild(style);
});