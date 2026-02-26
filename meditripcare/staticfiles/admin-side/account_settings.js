// account_settings.js - COMPLETE WITH PROFILE SYNC AND DATABASE INTEGRATION

document.addEventListener('DOMContentLoaded', function() {
    // ================ INITIALIZATION ================
    const loadingOverlay = document.getElementById('loadingOverlay');
    const settingsNav = document.getElementById('settingsNav');
    const settingsSections = document.querySelectorAll('.settings-section');
    const toastContainer = document.getElementById('toastContainer');
    const confirmationModal = document.getElementById('confirmationModal');
    const modalCancelBtn = document.getElementById('modalCancelBtn');
    const modalConfirmBtn = document.getElementById('modalConfirmBtn');
    const closeModalBtn = document.querySelector('.close-modal');
    
    let currentModalAction = null;
    let currentModalData = null;
    let profilePollingInterval = null;
    
    // ================ LOADING OVERLAY ================
    // Simulate loading delay
    setTimeout(() => {
        loadingOverlay.classList.add('hidden');
        loadUserData();
        initEventListeners();
        initializePreferences();
        startProfilePolling();
        
        // Set security as default active section
        document.querySelector('[data-section="security"]').classList.add('active');
        document.getElementById('securitySection').classList.add('active');
    }, 1000);
    
    // ================ PROFILE DATA MANAGEMENT ================

    // Function to fetch latest profile data
    async function fetchProfileData() {
        try {
            const response = await fetch('/api/profile/data/');
            if (!response.ok) throw new Error('Failed to fetch profile data');
            
            const data = await response.json();
            if (data.success) {
                updateProfileDisplay(data.profile);
                return data.profile;
            }
        } catch (error) {
            console.error('Error fetching profile data:', error);
        }
        return null;
    }

    // Function to fetch admin profile data (for dashboard)
    async function fetchAdminProfileData() {
        try {
            const response = await fetch('/api/profile/admin-data/');
            if (!response.ok) throw new Error('Failed to fetch admin profile data');
            
            const data = await response.json();
            if (data.success) {
                updateProfileDisplay(data.profile);
                return data.profile;
            }
        } catch (error) {
            console.error('Error fetching admin profile data:', error);
        }
        return null;
    }

    // Function to update profile display in header
    function updateProfileDisplay(profile) {
        // Update name
        const userNameEl = document.getElementById('currentUserName');
        if (userNameEl) {
            userNameEl.textContent = profile.fullName || profile.firstName + ' ' + profile.lastName || 'Admin User';
        }

        // Update role
        const userRoleEl = document.getElementById('currentUserRole');
        if (userRoleEl) {
            userRoleEl.textContent = profile.designation || 'Admin';
        }

        // Update last login
        const lastLoginEl = document.getElementById('lastLoginTime');
        if (lastLoginEl) {
            lastLoginEl.textContent = profile.lastLogin || 'Today, 10:30 AM';
        }

        // Update profile image
        const avatarImg = document.getElementById('profileAvatar');
        if (avatarImg) {
            if (profile.profileImage) {
                avatarImg.src = profile.profileImage + '?t=' + Date.now(); // Add timestamp to bypass cache
            } else {
                avatarImg.src = '/static/images/default-avatar.png';
            }
        }

        // Update completion badge
        const completionBadge = document.getElementById('profileCompletionBadge');
        if (completionBadge && profile.profileCompletion !== undefined) {
            completionBadge.setAttribute('data-completion', profile.profileCompletion);
            const badgeSpan = completionBadge.querySelector('span');
            if (badgeSpan) {
                badgeSpan.textContent = profile.profileCompletion + '%';
            }
            
            // Update badge color based on completion
            if (profile.profileCompletion >= 80) {
                completionBadge.style.background = '#10b981';
            } else if (profile.profileCompletion >= 50) {
                completionBadge.style.background = '#f59e0b';
            } else {
                completionBadge.style.background = '#ef4444';
            }
        }
    }

    // Function to start polling for profile updates
    function startProfilePolling() {
        // Clear existing interval
        if (profilePollingInterval) {
            clearInterval(profilePollingInterval);
        }
        
        // Start new polling interval
        profilePollingInterval = setInterval(() => {
            fetchProfileData();
        }, 30000); // 30 seconds
    }

    function stopProfilePolling() {
        if (profilePollingInterval) {
            clearInterval(profilePollingInterval);
            profilePollingInterval = null;
        }
    }

    // Listen for storage events (when profile is updated in another tab)
    window.addEventListener('storage', function(e) {
        if (e.key === 'profile_updated' && e.newValue) {
            console.log('Profile updated in another tab, refreshing data...');
            try {
                const data = JSON.parse(e.newValue);
                if (data.profile) {
                    updateProfileDisplay(data.profile);
                } else {
                    fetchProfileData();
                }
            } catch (error) {
                fetchProfileData();
            }
        }
        
        if (e.key === 'profile_image_updated' && e.newValue) {
            console.log('Profile image updated in another tab, refreshing avatar...');
            try {
                const data = JSON.parse(e.newValue);
                if (data.imageUrl) {
                    const avatarImg = document.getElementById('profileAvatar');
                    if (avatarImg) {
                        avatarImg.src = data.imageUrl + '?t=' + Date.now();
                    }
                } else {
                    fetchProfileData();
                }
            } catch (error) {
                fetchProfileData();
            }
        }
    });

    // Listen for custom events from profile page (same tab)
    document.addEventListener('profileUpdated', function(e) {
        console.log('Profile updated, refreshing data...');
        if (e.detail && e.detail.profile) {
            updateProfileDisplay(e.detail.profile);
        } else {
            fetchProfileData();
        }
    });

    document.addEventListener('profileImageUpdated', function(e) {
        console.log('Profile image updated, refreshing avatar...');
        if (e.detail && e.detail.imageUrl) {
            const avatarImg = document.getElementById('profileAvatar');
            if (avatarImg) {
                avatarImg.src = e.detail.imageUrl + '?t=' + Date.now();
            }
        } else {
            fetchProfileData();
        }
    });

    // Function to manually refresh profile data
    window.refreshProfileData = function() {
        showToast('Refreshing profile data...', 'info');
        fetchProfileData().then(profile => {
            if (profile) {
                showToast('Profile data refreshed', 'success');
            } else {
                showToast('Failed to refresh profile data', 'error');
            }
        });
    };

    // Add refresh button to header
    function addRefreshButton() {
        const headerRight = document.querySelector('.header-right');
        if (headerRight && !document.getElementById('refreshProfileBtn')) {
            const refreshBtn = document.createElement('button');
            refreshBtn.id = 'refreshProfileBtn';
            refreshBtn.className = 'btn-icon';
            refreshBtn.innerHTML = '<i class="bx bx-refresh"></i>';
            refreshBtn.title = 'Refresh profile data';
            refreshBtn.style.cssText = `
                background: transparent;
                border: none;
                font-size: 20px;
                color: #64748b;
                cursor: pointer;
                padding: 8px;
                border-radius: 8px;
                transition: all 0.2s ease;
                margin-left: 10px;
            `;
            refreshBtn.onmouseover = () => {
                refreshBtn.style.background = '#f1f5f9';
                refreshBtn.style.color = '#1a237e';
            };
            refreshBtn.onmouseout = () => {
                refreshBtn.style.background = 'transparent';
                refreshBtn.style.color = '#64748b';
            };
            refreshBtn.onclick = refreshProfileData;
            headerRight.appendChild(refreshBtn);
        }
    }

    // ================ LOAD USER DATA ================
    async function loadUserData() {
        try {
            // First try to fetch profile data
            await fetchProfileData();
            
            // Load preferences from database
            const savedPreferences = await loadPreferencesFromStorage();
            
            // For demo purposes, we'll use mock data (excluding profile data)
            const userData = {
                fullName: document.getElementById('currentUserName')?.textContent || "Admin User",
                email: "admin@meditripcare.com",
                role: document.getElementById('currentUserRole')?.textContent || "Super Admin",
                lastLogin: document.getElementById('lastLoginTime')?.textContent || "Today, 10:30 AM",
                lastPasswordChange: "Jan 20, 2024",
                securityScore: 85,
                is2FAEnabled: savedPreferences.twoFactorEnabled || true,
                isLoginNotifications: savedPreferences.loginNotifications !== undefined ? savedPreferences.loginNotifications : true,
                isFailedLoginProtection: savedPreferences.failedLoginProtection !== undefined ? savedPreferences.failedLoginProtection : true,
                sessionTimeout: savedPreferences.sessionTimeout || "30",
                emailNotifications: savedPreferences.emailNotifications !== undefined ? savedPreferences.emailNotifications : true,
                pushNotifications: savedPreferences.pushNotifications !== undefined ? savedPreferences.pushNotifications : true,
                smsNotifications: savedPreferences.smsNotifications !== undefined ? savedPreferences.smsNotifications : false,
                defaultView: savedPreferences.defaultView || "detailed",
                refreshInterval: savedPreferences.refreshInterval || "30",
                theme: savedPreferences.theme || "light",
                chartTheme: savedPreferences.chartTheme || "default",
                dateFormat: savedPreferences.dateFormat || "dd/mm/yyyy",
                timeFormat: savedPreferences.timeFormat || "12h",
                numberFormat: savedPreferences.numberFormat || "comma",
                language: savedPreferences.language || "en",
                timezone: savedPreferences.timezone || "UTC-5",
                dataSharing: savedPreferences.dataSharing !== undefined ? savedPreferences.dataSharing : true,
                analyticsTracking: savedPreferences.analyticsTracking !== undefined ? savedPreferences.analyticsTracking : true,
                activityLogging: savedPreferences.activityLogging !== undefined ? savedPreferences.activityLogging : true,
                dataRetention: savedPreferences.dataRetention || "90",
                defaultFilters: savedPreferences.defaultFilters || ""
            };
            
            // Populate user info in header only (profile already updated)
            document.getElementById('currentUserRole').textContent = userData.role;
            document.getElementById('currentRole').textContent = userData.role;
            document.getElementById('lastPasswordChange').textContent = userData.lastPasswordChange;
            
            // Set security score
            const scoreCircle = document.querySelector('.score-circle');
            if (scoreCircle) {
                scoreCircle.style.background = `conic-gradient(#10b981 ${userData.securityScore}%, #e2e8f0 0)`;
                const scoreSpan = scoreCircle.querySelector('span');
                if (scoreSpan) {
                    scoreSpan.textContent = `${userData.securityScore}%`;
                }
            }
            
            // Set toggle states
            const twoFactorToggle = document.getElementById('twoFactorToggle');
            if (twoFactorToggle) twoFactorToggle.checked = userData.is2FAEnabled;
            
            const loginNotifications = document.getElementById('loginNotifications');
            if (loginNotifications) loginNotifications.checked = userData.isLoginNotifications;
            
            const failedLoginProtection = document.getElementById('failedLoginProtection');
            if (failedLoginProtection) failedLoginProtection.checked = userData.isFailedLoginProtection;
            
            const sessionTimeout = document.getElementById('sessionTimeout');
            if (sessionTimeout) sessionTimeout.value = userData.sessionTimeout;
            
            const emailNotificationsToggle = document.getElementById('emailNotificationsToggle');
            if (emailNotificationsToggle) emailNotificationsToggle.checked = userData.emailNotifications;
            
            const pushNotificationsToggle = document.getElementById('pushNotificationsToggle');
            if (pushNotificationsToggle) pushNotificationsToggle.checked = userData.pushNotifications;
            
            const smsNotificationsToggle = document.getElementById('smsNotificationsToggle');
            if (smsNotificationsToggle) smsNotificationsToggle.checked = userData.smsNotifications;
            
            // Initialize password strength
            updatePasswordStrength();
            
        } catch (error) {
            console.error('Error loading user data:', error);
            showToast('Error loading user data', 'error');
        }
    }
    
    // ================ PREFERENCES INITIALIZATION ================
    async function initializePreferences() {
        try {
            // Load saved preferences from database
            const preferences = await loadPreferencesFromStorage();
            
            // Set theme
            setTheme(preferences.theme || 'light', false);
            
            // Set other preferences
            const defaultView = document.getElementById('defaultView');
            if (defaultView) defaultView.value = preferences.defaultView || 'detailed';
            
            const refreshInterval = document.getElementById('refreshInterval');
            if (refreshInterval) refreshInterval.value = preferences.refreshInterval || '30';
            
            const defaultFilters = document.getElementById('defaultFilters');
            if (defaultFilters) defaultFilters.value = preferences.defaultFilters || '';
            
            const chartTheme = document.getElementById('chartTheme');
            if (chartTheme) chartTheme.value = preferences.chartTheme || 'default';
            
            const dateFormat = document.getElementById('dateFormat');
            if (dateFormat) dateFormat.value = preferences.dateFormat || 'dd/mm/yyyy';
            
            const timeFormat = document.getElementById('timeFormat');
            if (timeFormat) timeFormat.value = preferences.timeFormat || '12h';
            
            const numberFormat = document.getElementById('numberFormat');
            if (numberFormat) numberFormat.value = preferences.numberFormat || 'comma';
            
            const language = document.getElementById('language');
            if (language) language.value = preferences.language || 'en';
            
            const timezone = document.getElementById('timezone');
            if (timezone) timezone.value = preferences.timezone || 'UTC-5';
            
            const dataSharing = document.getElementById('dataSharing');
            if (dataSharing) dataSharing.checked = preferences.dataSharing !== undefined ? preferences.dataSharing : true;
            
            const analyticsTracking = document.getElementById('analyticsTracking');
            if (analyticsTracking) analyticsTracking.checked = preferences.analyticsTracking !== undefined ? preferences.analyticsTracking : true;
            
            const activityLogging = document.getElementById('activityLogging');
            if (activityLogging) activityLogging.checked = preferences.activityLogging !== undefined ? preferences.activityLogging : true;
            
            const dataRetention = document.getElementById('dataRetention');
            if (dataRetention) dataRetention.value = preferences.dataRetention || '90';
            
            // Update live preview
            updateLivePreview();
            
        } catch (error) {
            console.error('Error initializing preferences:', error);
        }
    }
    
    // ================ EVENT LISTENERS INITIALIZATION ================
    function initEventListeners() {
        // Navigation
        settingsNav.addEventListener('click', handleNavClick);
        
        // Security Section
        const passwordForm = document.getElementById('passwordForm');
        if (passwordForm) passwordForm.addEventListener('submit', handlePasswordChange);
        
        const twoFactorToggle = document.getElementById('twoFactorToggle');
        if (twoFactorToggle) twoFactorToggle.addEventListener('change', handle2FAToggle);
        
        document.querySelectorAll('.toggle-password').forEach(btn => {
            btn.addEventListener('click', togglePasswordVisibility);
        });
        
        const newPassword = document.getElementById('newPassword');
        if (newPassword) newPassword.addEventListener('input', updatePasswordStrength);
        
        const confirmPassword = document.getElementById('confirmPassword');
        if (confirmPassword) confirmPassword.addEventListener('input', checkPasswordMatch);
        
        const generateBackupCodes = document.getElementById('generateBackupCodes');
        if (generateBackupCodes) generateBackupCodes.addEventListener('click', generateBackupCodes);
        
        const logoutAllSessions = document.getElementById('logoutAllSessions');
        if (logoutAllSessions) logoutAllSessions.addEventListener('click', logoutAllSessions);
        
        document.querySelectorAll('.session-logout').forEach(btn => {
            btn.addEventListener('click', handleSessionLogout);
        });
        
        const sessionTimeout = document.getElementById('sessionTimeout');
        if (sessionTimeout) sessionTimeout.addEventListener('change', updateSessionTimeout);
        
        const loginNotifications = document.getElementById('loginNotifications');
        if (loginNotifications) loginNotifications.addEventListener('change', updateLoginNotifications);
        
        const failedLoginProtection = document.getElementById('failedLoginProtection');
        if (failedLoginProtection) failedLoginProtection.addEventListener('change', updateFailedLoginProtection);
        
        // Notifications Section
        const emailNotificationsToggle = document.getElementById('emailNotificationsToggle');
        if (emailNotificationsToggle) emailNotificationsToggle.addEventListener('change', toggleEmailNotifications);
        
        const pushNotificationsToggle = document.getElementById('pushNotificationsToggle');
        if (pushNotificationsToggle) pushNotificationsToggle.addEventListener('change', togglePushNotifications);
        
        const smsNotificationsToggle = document.getElementById('smsNotificationsToggle');
        if (smsNotificationsToggle) smsNotificationsToggle.addEventListener('change', toggleSMSNotifications);
        
        const testEmailBtn = document.getElementById('testEmailBtn');
        if (testEmailBtn) testEmailBtn.addEventListener('click', testEmailNotification);
        
        const testPushBtn = document.getElementById('testPushBtn');
        if (testPushBtn) testPushBtn.addEventListener('click', testPushNotification);
        
        const testSMSBtn = document.getElementById('testSMSBtn');
        if (testSMSBtn) testSMSBtn.addEventListener('click', testSMSNotification);
        
        // Preferences Section - DYNAMIC UPDATES
        document.querySelectorAll('.theme-option').forEach(option => {
            option.addEventListener('click', handleThemeChange);
        });
        
        // Real-time preference updates
        const defaultView = document.getElementById('defaultView');
        if (defaultView) defaultView.addEventListener('change', updateDefaultView);
        
        const refreshInterval = document.getElementById('refreshInterval');
        if (refreshInterval) refreshInterval.addEventListener('change', updateRefreshInterval);
        
        const defaultFilters = document.getElementById('defaultFilters');
        if (defaultFilters) {
            defaultFilters.addEventListener('input', updateDefaultFilters);
            defaultFilters.addEventListener('blur', () => updateDefaultFilters({ type: 'change' }));
        }
        
        const chartTheme = document.getElementById('chartTheme');
        if (chartTheme) chartTheme.addEventListener('change', updateChartTheme);
        
        const dateFormat = document.getElementById('dateFormat');
        if (dateFormat) dateFormat.addEventListener('change', updateDateFormat);
        
        const timeFormat = document.getElementById('timeFormat');
        if (timeFormat) timeFormat.addEventListener('change', updateTimeFormat);
        
        const numberFormat = document.getElementById('numberFormat');
        if (numberFormat) numberFormat.addEventListener('change', updateNumberFormat);
        
        const language = document.getElementById('language');
        if (language) language.addEventListener('change', updateLanguage);
        
        const timezone = document.getElementById('timezone');
        if (timezone) timezone.addEventListener('change', updateTimezone);
        
        const dataSharing = document.getElementById('dataSharing');
        if (dataSharing) dataSharing.addEventListener('change', updateDataSharing);
        
        const analyticsTracking = document.getElementById('analyticsTracking');
        if (analyticsTracking) analyticsTracking.addEventListener('change', updateAnalyticsTracking);
        
        const activityLogging = document.getElementById('activityLogging');
        if (activityLogging) activityLogging.addEventListener('change', updateActivityLogging);
        
        const dataRetention = document.getElementById('dataRetention');
        if (dataRetention) dataRetention.addEventListener('change', updateDataRetention);
        
        // Add save preferences button
        const savePreferencesBtn = document.createElement('button');
        savePreferencesBtn.className = 'btn-primary';
        savePreferencesBtn.innerHTML = '<i class="bx bxs-save"></i> Save All Preferences';
        savePreferencesBtn.addEventListener('click', saveAllPreferences);
        savePreferencesBtn.style.cssText = `
            margin: 20px 0;
            padding: 12px 24px;
            background: linear-gradient(135deg, #1a237e 0%, #283593 100%);
            color: white;
            border: none;
            border-radius: 8px;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 10px;
            transition: all 0.3s ease;
        `;
        
        const preferencesHeader = document.querySelector('#preferencesSection .section-header');
        if (preferencesHeader) {
            preferencesHeader.insertAdjacentElement('afterend', savePreferencesBtn);
        }
        
        // Permissions Section
        const requestRoleChange = document.getElementById('requestRoleChange');
        if (requestRoleChange) requestRoleChange.addEventListener('click', requestRoleChange);
        
        document.querySelectorAll('.perm-checkbox input[type="checkbox"]:not(:disabled)').forEach(checkbox => {
            checkbox.addEventListener('change', updateModulePermission);
        });
        
        document.querySelectorAll('.copy-token').forEach(btn => {
            btn.addEventListener('click', copyAPIToken);
        });
        
        document.querySelectorAll('.revoke-token').forEach(btn => {
            btn.addEventListener('click', revokeAPIToken);
        });
        
        const generateTokenBtn = document.getElementById('generateTokenBtn');
        if (generateTokenBtn) generateTokenBtn.addEventListener('click', generateAPIToken);
        
        // Integrations Section
        document.querySelectorAll('.test-api-btn').forEach(btn => {
            btn.addEventListener('click', testAPIConnection);
        });
        
        document.querySelectorAll('.test-email-btn').forEach(btn => {
            btn.addEventListener('click', testEmailIntegration);
        });
        
        document.querySelectorAll('.test-sms-btn').forEach(btn => {
            btn.addEventListener('click', testSMSIntegration);
        });
        
        document.querySelectorAll('.backup-btn').forEach(btn => {
            btn.addEventListener('click', backupNow);
        });
        
        document.querySelectorAll('.test-webhook').forEach(btn => {
            btn.addEventListener('click', testWebhook);
        });
        
        const addWebhookBtn = document.getElementById('addWebhookBtn');
        if (addWebhookBtn) addWebhookBtn.addEventListener('click', addWebhook);
        
        // Activity Section
        const activityType = document.getElementById('activityType');
        if (activityType) activityType.addEventListener('change', filterActivities);
        
        const timeRange = document.getElementById('timeRange');
        if (timeRange) timeRange.addEventListener('change', filterActivities);
        
        const activityStatus = document.getElementById('activityStatus');
        if (activityStatus) activityStatus.addEventListener('change', filterActivities);
        
        const exportActivityBtn = document.getElementById('exportActivityBtn');
        if (exportActivityBtn) exportActivityBtn.addEventListener('click', exportActivities);
        
        const refreshActivities = document.getElementById('refreshActivities');
        if (refreshActivities) refreshActivities.addEventListener('click', refreshActivities);
        
        const clearActivities = document.getElementById('clearActivities');
        if (clearActivities) clearActivities.addEventListener('click', clearActivityFilters);
        
        const prevPageBtn = document.getElementById('prevPageBtn');
        if (prevPageBtn) prevPageBtn.addEventListener('click', prevActivityPage);
        
        const nextPageBtn = document.getElementById('nextPageBtn');
        if (nextPageBtn) nextPageBtn.addEventListener('click', nextActivityPage);
        
        document.querySelectorAll('.export-btn[data-format]').forEach(btn => {
            btn.addEventListener('click', exportActivityFormat);
        });
        
        // Modal
        if (modalCancelBtn) modalCancelBtn.addEventListener('click', closeModal);
        if (modalConfirmBtn) modalConfirmBtn.addEventListener('click', confirmModalAction);
        if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
        
        // Close modal when clicking outside
        if (confirmationModal) {
            confirmationModal.addEventListener('click', (e) => {
                if (e.target === confirmationModal) {
                    closeModal();
                }
            });
        }
        
        // Keyboard shortcuts
        document.addEventListener('keydown', handleKeyboardShortcuts);

        // Add refresh button after header is loaded
        setTimeout(addRefreshButton, 1500);
    }
    
    // ================ NAVIGATION ================
    function handleNavClick(e) {
        const li = e.target.closest('li');
        if (!li) return;
        
        // If clicking on profile, redirect to Django profile page
        if (li.dataset.section === 'profile') {
            window.location.href = "/my-profile/";
            return;
        }
        
        const sectionId = li.dataset.section + 'Section';
        
        // Update active nav item
        document.querySelectorAll('.settings-nav li').forEach(item => {
            item.classList.remove('active');
        });
        li.classList.add('active');
        
        // Show corresponding section
        settingsSections.forEach(section => {
            section.classList.remove('active');
            if (section.id === sectionId) {
                section.classList.add('active');
            }
        });
        
        // Update URL hash
        window.location.hash = li.dataset.section;
    }
    
    // Check URL hash on load
    if (window.location.hash) {
        const hash = window.location.hash.substring(1);
        
        // Don't handle profile hash - redirect to profile page
        if (hash === 'profile') {
            window.location.href = "/my-profile/";
        } else {
            const sectionId = hash + 'Section';
            const navItem = document.querySelector(`[data-section="${hash}"]`);
            const section = document.getElementById(sectionId);
            
            if (navItem && section) {
                document.querySelectorAll('.settings-nav li').forEach(item => item.classList.remove('active'));
                navItem.classList.add('active');
                
                settingsSections.forEach(s => s.classList.remove('active'));
                section.classList.add('active');
            }
        }
    }
    
    // ================ SECURITY SECTION ================
    function handlePasswordChange(e) {
        e.preventDefault();
        
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        // Validate current password
        if (!currentPassword) {
            showToast('Current password is required', 'error');
            return;
        }
        
        // Validate new password
        if (!newPassword) {
            showToast('New password is required', 'error');
            return;
        }
        
        if (newPassword.length < 8) {
            showToast('Password must be at least 8 characters long', 'error');
            return;
        }
        
        // Check password strength
        const strength = calculatePasswordStrength(newPassword);
        if (strength < 3) {
            showToast('Please use a stronger password', 'error');
            return;
        }
        
        // Check password match
        if (newPassword !== confirmPassword) {
            showToast('Passwords do not match', 'error');
            return;
        }
        
        // Simulate API call
        simulateLoading(() => {
            // Update last password change
            const now = new Date();
            const formattedDate = formatDate(now, 'mmm dd, yyyy');
            const lastPasswordChange = document.getElementById('lastPasswordChange');
            if (lastPasswordChange) {
                lastPasswordChange.textContent = formattedDate;
            }
            
            // Clear password fields
            document.getElementById('passwordForm').reset();
            
            // Update security score
            const newScore = 90; // Improved score after password change
            updateSecurityScore(newScore);
            
            // Add activity log
            addActivityLog('Password Changed', 'Password successfully updated', 'security');
            
            showToast('Password updated successfully', 'success');
        });
    }
    
    function calculatePasswordStrength(password) {
        let score = 0;
        
        // Length check
        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        
        // Complexity checks
        if (/[A-Z]/.test(password)) score++; // Uppercase
        if (/[a-z]/.test(password)) score++; // Lowercase
        if (/[0-9]/.test(password)) score++; // Numbers
        if (/[^A-Za-z0-9]/.test(password)) score++; // Special characters
        
        return Math.min(score, 5); // Max score 5
    }
    
    function updatePasswordStrength() {
        const password = document.getElementById('newPassword').value;
        const strengthBar = document.getElementById('passwordStrengthBar');
        const strengthText = document.getElementById('passwordStrengthText');
        
        if (!strengthBar || !strengthText) return;
        
        if (!password) {
            strengthBar.style.width = '0%';
            strengthBar.style.background = '#ef4444';
            strengthText.textContent = 'Password strength';
            return;
        }
        
        const strength = calculatePasswordStrength(password);
        let width = 0;
        let color = '#ef4444';
        let text = 'Very Weak';
        
        switch(strength) {
            case 1:
                width = 20;
                color = '#ef4444';
                text = 'Weak';
                break;
            case 2:
                width = 40;
                color = '#f59e0b';
                text = 'Fair';
                break;
            case 3:
                width = 60;
                color = '#f59e0b';
                text = 'Good';
                break;
            case 4:
                width = 80;
                color = '#10b981';
                text = 'Strong';
                break;
            case 5:
                width = 100;
                color = '#10b981';
                text = 'Very Strong';
                break;
        }
        
        strengthBar.style.width = width + '%';
        strengthBar.style.background = color;
        strengthText.textContent = text;
    }
    
    function checkPasswordMatch() {
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const matchIndicator = document.getElementById('passwordMatchIndicator');
        
        if (!matchIndicator) return;
        
        if (!newPassword || !confirmPassword) {
            matchIndicator.classList.remove('show');
            return;
        }
        
        if (newPassword === confirmPassword) {
            matchIndicator.innerHTML = '<i class="bx bx-check" style="color: #10b981;"></i><span>Passwords match</span>';
            matchIndicator.classList.add('show');
        } else {
            matchIndicator.innerHTML = '<i class="bx bx-x" style="color: #ef4444;"></i><span>Passwords don\'t match</span>';
            matchIndicator.classList.add('show');
        }
    }
    
    function togglePasswordVisibility(e) {
        const button = e.currentTarget;
        const targetId = button.dataset.target;
        const input = document.getElementById(targetId);
        const icon = button.querySelector('i');
        
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('bx-hide');
            icon.classList.add('bx-show');
        } else {
            input.type = 'password';
            icon.classList.remove('bx-show');
            icon.classList.add('bx-hide');
        }
    }
    
    function handle2FAToggle(e) {
        const isEnabled = e.target.checked;
        
        if (isEnabled) {
            showToast('Two-factor authentication enabled', 'success');
            savePreference('twoFactorEnabled', true);
        } else {
            showConfirmationModal(
                'Disable Two-Factor Authentication',
                'Are you sure you want to disable two-factor authentication? This will reduce your account security.',
                () => {
                    e.target.checked = false;
                    savePreference('twoFactorEnabled', false);
                    showToast('Two-factor authentication disabled', 'warning');
                }
            );
        }
    }
    
    function generateBackupCodes() {
        showConfirmationModal(
            'Generate New Backup Codes',
            'Generating new backup codes will invalidate all your existing codes. Are you sure?',
            () => {
                const codesGrid = document.getElementById('backupCodes');
                if (!codesGrid) return;
                
                codesGrid.innerHTML = '';
                
                // Generate 6 new codes
                for (let i = 0; i < 6; i++) {
                    const code = generateRandomCode();
                    const codeElement = document.createElement('div');
                    codeElement.className = 'code-item';
                    codeElement.textContent = code;
                    codesGrid.appendChild(codeElement);
                }
                
                showToast('New backup codes generated', 'success');
            }
        );
    }
    
    function generateRandomCode() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = '';
        for (let i = 0; i < 8; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }
    
    function logoutAllSessions() {
        showConfirmationModal(
            'Logout All Other Sessions',
            'This will log you out from all other devices except this one. Are you sure?',
            () => {
                // Remove all sessions except current
                const sessionsList = document.getElementById('sessionsList');
                if (!sessionsList) return;
                
                const sessions = sessionsList.querySelectorAll('.session-item:not(.current)');
                
                sessions.forEach(session => {
                    session.style.opacity = '0.5';
                    session.style.pointerEvents = 'none';
                    const logoutBtn = session.querySelector('.session-logout');
                    if (logoutBtn) logoutBtn.textContent = 'Logged out';
                });
                
                showToast('Logged out from all other sessions', 'success');
            }
        );
    }
    
    function handleSessionLogout(e) {
        const sessionId = e.currentTarget.dataset.sessionId;
        const sessionItem = e.currentTarget.closest('.session-item');
        
        if (sessionItem.classList.contains('current')) {
            showConfirmationModal(
                'Logout Current Session',
                'This will log you out from this device. You will need to login again. Are you sure?',
                () => {
                    // In real app, this would redirect to logout
                    showToast('Logging out...', 'info');
                    setTimeout(() => {
                        window.location.href = '/logout/';
                    }, 1500);
                }
            );
        } else {
            showConfirmationModal(
                'Logout Session',
                'Are you sure you want to logout from this device?',
                () => {
                    sessionItem.style.opacity = '0.5';
                    sessionItem.style.pointerEvents = 'none';
                    e.currentTarget.textContent = 'Logged out';
                    e.currentTarget.disabled = true;
                    
                    showToast('Session logged out successfully', 'success');
                }
            );
        }
    }
    
    function updateSecurityScore(newScore) {
        const scoreCircle = document.querySelector('.score-circle');
        if (!scoreCircle) return;
        
        scoreCircle.style.background = `conic-gradient(#10b981 ${newScore}%, #e2e8f0 0)`;
        const scoreSpan = scoreCircle.querySelector('span');
        if (scoreSpan) {
            scoreSpan.textContent = `${newScore}%`;
        }
    }
    
    function updateSessionTimeout(e) {
        const value = e.target.value;
        savePreference('sessionTimeout', value);
        showToast(`Session timeout set to ${value} minutes`, 'info');
    }
    
    function updateLoginNotifications(e) {
        const isEnabled = e.target.checked;
        savePreference('loginNotifications', isEnabled);
        showToast(`Login notifications ${isEnabled ? 'enabled' : 'disabled'}`, 'info');
    }
    
    function updateFailedLoginProtection(e) {
        const isEnabled = e.target.checked;
        savePreference('failedLoginProtection', isEnabled);
        showToast(`Failed login protection ${isEnabled ? 'enabled' : 'disabled'}`, 'info');
    }
    
    // ================ NOTIFICATIONS SECTION ================
    function toggleEmailNotifications(e) {
        const isEnabled = e.target.checked;
        const settingsDiv = document.getElementById('emailSettings');
        
        if (settingsDiv) {
            if (isEnabled) {
                settingsDiv.style.display = 'block';
                showToast('Email notifications enabled', 'success');
            } else {
                settingsDiv.style.display = 'none';
                showToast('Email notifications disabled', 'info');
            }
        }
        
        savePreference('emailNotifications', isEnabled);
    }
    
    function togglePushNotifications(e) {
        const isEnabled = e.target.checked;
        const settingsDiv = document.getElementById('pushSettings');
        
        if (settingsDiv) {
            if (isEnabled) {
                settingsDiv.style.display = 'block';
                showToast('Push notifications enabled', 'success');
            } else {
                settingsDiv.style.display = 'none';
                showToast('Push notifications disabled', 'info');
            }
        }
        
        savePreference('pushNotifications', isEnabled);
    }
    
    function toggleSMSNotifications(e) {
        const isEnabled = e.target.checked;
        const settingsDiv = document.getElementById('smsSettings');
        
        if (settingsDiv) {
            if (isEnabled) {
                settingsDiv.style.display = 'block';
                showToast('SMS notifications enabled', 'success');
            } else {
                settingsDiv.style.display = 'none';
                showToast('SMS notifications disabled', 'info');
            }
        }
        
        savePreference('smsNotifications', isEnabled);
    }
    
    function testEmailNotification() {
        simulateLoading(() => {
            showToast('Test email sent successfully', 'success');
        });
    }
    
    function testPushNotification() {
        // Request permission for notifications
        if (!("Notification" in window)) {
            showToast('Push notifications not supported in this browser', 'error');
            return;
        }
        
        if (Notification.permission === "granted") {
            showTestNotification();
        } else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    showTestNotification();
                }
            });
        }
    }
    
    function showTestNotification() {
        new Notification("Meditrip Care Test", {
            body: "This is a test push notification from your account settings.",
            icon: "/static/images/logo.png"
        });
        showToast('Test push notification sent', 'success');
    }
    
    function testSMSNotification() {
        // Since we don't have profile data, show a generic error
        showToast('Please add your phone number in profile settings first', 'error');
    }
    
    // ================ PREFERENCES SECTION - DYNAMIC FUNCTIONS ================
    function handleThemeChange(e) {
        const themeOption = e.currentTarget;
        const theme = themeOption.dataset.theme;
        
        // Update active theme
        document.querySelectorAll('.theme-option').forEach(option => {
            option.classList.remove('active');
        });
        themeOption.classList.add('active');
        
        // Set theme
        setTheme(theme, true);
        
        // Update live preview
        updateLivePreview();
    }
    
    function setTheme(theme, showToastMessage = true) {
        // Save to database
        savePreference('theme', theme);
        
        // Apply theme to the entire site
        document.body.setAttribute('data-theme', theme);
        
        // Update theme in admin dashboard via localStorage event
        localStorage.setItem('dashboard-theme', theme);
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'dashboard-theme',
            newValue: theme
        }));
        
        if (showToastMessage) {
            showToast(`Theme changed to ${theme}`, 'success');
        }
    }
    
    function updateDefaultView(e) {
        const value = e.target.value;
        savePreference('defaultView', value);
        showToast(`Default view set to ${e.target.options[e.target.selectedIndex].text}`, 'info');
        updateLivePreview();
    }
    
    function updateRefreshInterval(e) {
        const value = e.target.value;
        savePreference('refreshInterval', value);
        if (value === '0') {
            showToast('Auto-refresh disabled', 'info');
        } else {
            showToast(`Auto-refresh interval set to ${value} seconds`, 'info');
        }
    }
    
    function updateDefaultFilters(e) {
        const value = e.target.value;
        savePreference('defaultFilters', value);
        // Don't show toast for every keystroke, only on blur
        if (e.type === 'change') {
            showToast('Default filters updated', 'info');
        }
    }
    
    function updateChartTheme(e) {
        const value = e.target.value;
        savePreference('chartTheme', value);
        showToast(`Chart theme set to ${e.target.options[e.target.selectedIndex].text}`, 'info');
        updateLivePreview();
    }
    
    function updateDateFormat(e) {
        const value = e.target.value;
        savePreference('dateFormat', value);
        
        // Update date format example
        const now = new Date();
        let formattedDate;
        
        switch(value) {
            case 'mm/dd/yyyy':
                formattedDate = now.toLocaleDateString('en-US');
                break;
            case 'dd/mm/yyyy':
                formattedDate = now.toLocaleDateString('en-GB');
                break;
            case 'yyyy-mm-dd':
                formattedDate = now.toISOString().split('T')[0];
                break;
        }
        
        showToast(`Date format updated (Example: ${formattedDate})`, 'info');
        updateLivePreview();
    }
    
    function updateTimeFormat(e) {
        const value = e.target.value;
        savePreference('timeFormat', value);
        
        // Update time format example
        const now = new Date();
        let formattedTime;
        
        if (value === '12h') {
            formattedTime = now.toLocaleTimeString('en-US', { hour12: true });
        } else {
            formattedTime = now.toLocaleTimeString('en-US', { hour12: false });
        }
        
        showToast(`Time format updated (Example: ${formattedTime})`, 'info');
        updateLivePreview();
    }
    
    function updateNumberFormat(e) {
        const value = e.target.value;
        savePreference('numberFormat', value);
        
        // Update number format example
        let formattedNumber;
        const number = 1234567.89;
        
        switch(value) {
            case 'comma':
                formattedNumber = number.toLocaleString('en-US');
                break;
            case 'dot':
                formattedNumber = number.toLocaleString('de-DE');
                break;
            case 'space':
                formattedNumber = number.toLocaleString('fr-FR');
                break;
        }
        
        showToast(`Number format updated (Example: ${formattedNumber})`, 'info');
        updateLivePreview();
    }
    
    function updateLanguage(e) {
        const value = e.target.value;
        const languageName = e.target.options[e.target.selectedIndex].text;
        savePreference('language', value);
        
        // Simulate language change
        document.documentElement.lang = value;
        
        showToast(`Language changed to ${languageName}`, 'info');
        updateLivePreview();
    }
    
    function updateTimezone(e) {
        const value = e.target.value;
        const timezoneName = e.target.options[e.target.selectedIndex].text;
        savePreference('timezone', value);
        
        showToast(`Timezone changed to ${timezoneName}`, 'info');
        updateLivePreview();
    }
    
    function updateDataSharing(e) {
        const isEnabled = e.target.checked;
        savePreference('dataSharing', isEnabled);
        showToast(`Data sharing ${isEnabled ? 'enabled' : 'disabled'}`, 'info');
    }
    
    function updateAnalyticsTracking(e) {
        const isEnabled = e.target.checked;
        savePreference('analyticsTracking', isEnabled);
        showToast(`Analytics tracking ${isEnabled ? 'enabled' : 'disabled'}`, 'info');
    }
    
    function updateActivityLogging(e) {
        const isEnabled = e.target.checked;
        savePreference('activityLogging', isEnabled);
        showToast(`Activity logging ${isEnabled ? 'enabled' : 'disabled'}`, 'info');
    }
    
    function updateDataRetention(e) {
        const value = e.target.value;
        const retentionText = e.target.options[e.target.selectedIndex].text;
        savePreference('dataRetention', value);
        showToast(`Data retention period set to ${retentionText}`, 'info');
    }
    
    function updateLivePreview() {
        const preview = document.getElementById('themePreview');
        if (!preview) return;
        
        // Get current preferences from form
        const preferences = {
            theme: document.querySelector('.theme-option.active')?.dataset.theme || 'light',
            defaultView: document.getElementById('defaultView')?.value || 'detailed',
            chartTheme: document.getElementById('chartTheme')?.value || 'default'
        };
        
        // Update preview cards based on default view
        const cards = preview.querySelectorAll('.preview-card');
        cards.forEach(card => {
            card.style.transition = 'all 0.3s ease';
            
            if (preferences.defaultView === 'compact') {
                card.style.height = '60px';
                card.style.margin = '5px';
            } else if (preferences.defaultView === 'detailed') {
                card.style.height = '80px';
                card.style.margin = '10px';
            } else {
                card.style.height = '70px';
                card.style.margin = '8px';
            }
        });
        
        // Update chart theme colors in preview
        const chartColors = getChartColors(preferences.chartTheme);
        preview.style.setProperty('--chart-color-1', chartColors[0]);
        preview.style.setProperty('--chart-color-2', chartColors[1]);
        preview.style.setProperty('--chart-color-3', chartColors[2]);
    }
    
    function getChartColors(theme) {
        switch(theme) {
            case 'dark':
                return ['#3b82f6', '#8b5cf6', '#10b981'];
            case 'colorful':
                return ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];
            case 'minimal':
                return ['#64748b', '#94a3b8', '#cbd5e1'];
            default:
                return ['#1a237e', '#3949ab', '#5c6bc0'];
        }
    }
    
    async function saveAllPreferences() {
        const preferences = {
            theme: document.querySelector('.theme-option.active')?.dataset.theme || 'light',
            defaultView: document.getElementById('defaultView')?.value || 'detailed',
            refreshInterval: document.getElementById('refreshInterval')?.value || '30',
            defaultFilters: document.getElementById('defaultFilters')?.value || '',
            chartTheme: document.getElementById('chartTheme')?.value || 'default',
            dateFormat: document.getElementById('dateFormat')?.value || 'dd/mm/yyyy',
            timeFormat: document.getElementById('timeFormat')?.value || '12h',
            numberFormat: document.getElementById('numberFormat')?.value || 'comma',
            language: document.getElementById('language')?.value || 'en',
            timezone: document.getElementById('timezone')?.value || 'UTC-5',
            dataSharing: document.getElementById('dataSharing')?.checked || false,
            analyticsTracking: document.getElementById('analyticsTracking')?.checked || false,
            activityLogging: document.getElementById('activityLogging')?.checked || false,
            dataRetention: document.getElementById('dataRetention')?.value || '90'
        };
        
        // Save all preferences to database
        await savePreferencesToStorage(preferences);
        
        // Simulate API call to save to server
        simulateLoading(() => {
            showToast('All preferences saved successfully', 'success');
            addActivityLog('Preferences Updated', 'System preferences saved', 'settings');
        });
    }
    
    // ================ DATABASE STORAGE FUNCTIONS ================
    async function savePreference(key, value) {
        try {
            const response = await fetch('/api/preferences/save-single/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify({ key, value })
            });
            
            const data = await response.json();
            if (!data.success) {
                console.error('Error saving preference:', data.error);
                // Fallback to localStorage
                fallbackSavePreference(key, value);
            }
        } catch (error) {
            console.error('Error saving preference to server:', error);
            // Fallback to localStorage
            fallbackSavePreference(key, value);
        }
    }
    
    async function savePreferencesToStorage(preferences) {
        try {
            const response = await fetch('/api/preferences/save-all/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify(preferences)
            });
            
            const data = await response.json();
            if (!data.success) {
                console.error('Error saving all preferences:', data.error);
                // Fallback to localStorage
                fallbackSavePreferencesToStorage(preferences);
            }
        } catch (error) {
            console.error('Error saving preferences to server:', error);
            // Fallback to localStorage
            fallbackSavePreferencesToStorage(preferences);
        }
    }
    
    async function loadPreferencesFromStorage() {
        try {
            // Try to load from server first
            const response = await fetch('/api/preferences/get/');
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    // Remove the success flag from the data
                    delete data.success;
                    // Also save to localStorage as backup
                    localStorage.setItem('meditrip_preferences', JSON.stringify(data));
                    return data;
                }
            }
        } catch (error) {
            console.error('Error loading preferences from server:', error);
        }
        
        // Fallback to localStorage
        return fallbackLoadPreferencesFromStorage();
    }
    
    // Fallback functions (localStorage)
    function fallbackSavePreference(key, value) {
        const preferences = fallbackLoadPreferencesFromStorage();
        preferences[key] = value;
        localStorage.setItem('meditrip_preferences', JSON.stringify(preferences));
    }
    
    function fallbackSavePreferencesToStorage(preferences) {
        localStorage.setItem('meditrip_preferences', JSON.stringify(preferences));
    }
    
    function fallbackLoadPreferencesFromStorage() {
        try {
            const saved = localStorage.getItem('meditrip_preferences');
            return saved ? JSON.parse(saved) : {};
        } catch (e) {
            console.error('Error loading preferences from localStorage:', e);
            return {};
        }
    }
    
    // Helper function to get CSRF token
    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }
    
    // ================ PERMISSIONS SECTION ================
    function requestRoleChange() {
        showConfirmationModal(
            'Request Role Change',
            'Your request will be sent to the system administrator for approval. Are you sure you want to proceed?',
            () => {
                showToast('Role change request submitted successfully', 'success');
            }
        );
    }
    
    function updateModulePermission(e) {
        const checkbox = e.target;
        const permission = checkbox.nextElementSibling.textContent;
        const moduleCard = checkbox.closest('.module-card');
        const moduleName = moduleCard.querySelector('h4').textContent;
        
        const action = checkbox.checked ? 'enabled' : 'disabled';
        showToast(`${permission} permission ${action} for ${moduleName}`, 'info');
    }
    
    function copyAPIToken(e) {
        const token = e.currentTarget.dataset.token;
        
        // Use Clipboard API if available
        if (navigator.clipboard) {
            navigator.clipboard.writeText(token).then(() => {
                showToast('API token copied to clipboard', 'success');
            }).catch(() => {
                fallbackCopyText(token);
            });
        } else {
            fallbackCopyText(token);
        }
    }
    
    function fallbackCopyText(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            document.execCommand('copy');
            showToast('API token copied to clipboard', 'success');
        } catch (err) {
            showToast('Failed to copy token', 'error');
        }
        
        document.body.removeChild(textArea);
    }
    
    function revokeAPIToken(e) {
        const tokenItem = e.currentTarget.closest('.token-item');
        const tokenName = tokenItem.querySelector('h4').textContent;
        
        showConfirmationModal(
            'Revoke API Token',
            `Are you sure you want to revoke the token "${tokenName}"? This action cannot be undone.`,
            () => {
                tokenItem.style.opacity = '0.5';
                tokenItem.style.pointerEvents = 'none';
                
                const actionsDiv = tokenItem.querySelector('.token-actions');
                if (actionsDiv) {
                    actionsDiv.innerHTML = '<span style="color: #ef4444; font-size: 12px;">Revoked</span>';
                }
                
                showToast('API token revoked successfully', 'success');
            }
        );
    }
    
    function generateAPIToken() {
        showConfirmationModal(
            'Generate New API Token',
            'Generating a new token will give it full access based on your current permissions. Are you sure?',
            () => {
                const tokensList = document.getElementById('tokensList');
                if (!tokensList) return;
                
                // Generate random token
                const token = 'sk_live_' + generateRandomString(24);
                
                // Create new token item
                const tokenItem = document.createElement('div');
                tokenItem.className = 'token-item';
                tokenItem.innerHTML = `
                    <div class="token-info">
                        <h4>New Integration</h4>
                        <p>Expires: ${formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'mmm dd, yyyy')}</p>
                        <code class="token-code">${token}</code>
                    </div>
                    <div class="token-actions">
                        <button class="btn-secondary copy-token" data-token="${token}">
                            <i class='bx bx-copy'></i> Copy
                        </button>
                        <button class="btn-danger revoke-token">
                            <i class='bx bx-trash'></i> Revoke
                        </button>
                    </div>
                `;
                
                tokensList.prepend(tokenItem);
                
                // Add event listeners to new buttons
                tokenItem.querySelector('.copy-token').addEventListener('click', copyAPIToken);
                tokenItem.querySelector('.revoke-token').addEventListener('click', revokeAPIToken);
                
                showToast('New API token generated successfully', 'success');
            }
        );
    }
    
    function generateRandomString(length) {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
    
    // ================ INTEGRATIONS SECTION ================
    function testAPIConnection() {
        simulateLoading(() => {
            showToast('API connection test successful', 'success');
        });
    }
    
    function testEmailIntegration() {
        const smtpUser = document.getElementById('smtpUser')?.value;
        if (!smtpUser) {
            showToast('Please enter SMTP username first', 'error');
            return;
        }
        
        simulateLoading(() => {
            showToast('Test email sent successfully', 'success');
        });
    }
    
    function testSMSIntegration() {
        const apiKey = document.getElementById('smsApiKey')?.value;
        if (!apiKey) {
            showToast('Please enter API key first', 'error');
            return;
        }
        
        simulateLoading(() => {
            showToast('Test SMS sent successfully', 'success');
        });
    }
    
    function backupNow() {
        simulateLoading(() => {
            showToast('Backup completed successfully', 'success');
        });
    }
    
    function testWebhook(e) {
        const webhookItem = e.currentTarget.closest('.webhook-item');
        const webhookName = webhookItem.querySelector('h4').textContent;
        
        simulateLoading(() => {
            showToast(`Webhook "${webhookName}" test successful`, 'success');
        });
    }
    
    function addWebhook() {
        showConfirmationModal(
            'Add New Webhook',
            'This will open the webhook configuration wizard. Do you want to proceed?',
            () => {
                showToast('Webhook configuration wizard opened', 'info');
                // In real app, this would open a modal or redirect to webhook setup
            }
        );
    }
    
    // ================ ACTIVITY SECTION ================
    function filterActivities() {
        const type = document.getElementById('activityType')?.value;
        const timeRange = document.getElementById('timeRange')?.value;
        const status = document.getElementById('activityStatus')?.value;
        
        // In real app, this would fetch filtered data from API
        // For demo, we'll just show a toast
        showToast('Activities filtered', 'info');
    }
    
    function exportActivities() {
        simulateLoading(() => {
            showToast('Activity logs exported successfully', 'success');
        });
    }
    
    function refreshActivities() {
        simulateLoading(() => {
            showToast('Activities refreshed', 'success');
        });
    }
    
    function clearActivityFilters() {
        const activityType = document.getElementById('activityType');
        if (activityType) activityType.value = 'all';
        
        const timeRange = document.getElementById('timeRange');
        if (timeRange) timeRange.value = 'week';
        
        const activityStatus = document.getElementById('activityStatus');
        if (activityStatus) activityStatus.value = 'all';
        
        showToast('Filters cleared', 'info');
    }
    
    function prevActivityPage() {
        const currentPage = document.querySelector('.page-number.active')?.textContent;
        if (currentPage && parseInt(currentPage) > 1) {
            // In real app, this would fetch previous page
            showToast(`Loading page ${parseInt(currentPage) - 1}`, 'info');
        }
    }
    
    function nextActivityPage() {
        const currentPage = document.querySelector('.page-number.active')?.textContent;
        if (currentPage) {
            // In real app, this would fetch next page
            showToast(`Loading page ${parseInt(currentPage) + 1}`, 'info');
        }
    }
    
    function exportActivityFormat(e) {
        const format = e.currentTarget.dataset.format;
        
        simulateLoading(() => {
            showToast(`Activities exported in ${format.toUpperCase()} format`, 'success');
        });
    }
    
    function addActivityLog(title, description, type) {
        const activityList = document.getElementById('activityList');
        if (!activityList) return;
        
        const now = new Date();
        
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        
        let iconClass = 'bx bxs-user-check';
        let iconBg = 'success';
        
        switch(type) {
            case 'profile':
                iconClass = 'bx bxs-user';
                iconBg = 'profile';
                break;
            case 'security':
                iconClass = 'bx bxs-shield';
                iconBg = 'security';
                break;
            case 'settings':
                iconClass = 'bx bxs-cog';
                iconBg = 'settings';
                break;
        }
        
        activityItem.innerHTML = `
            <div class="activity-icon ${iconBg}">
                <i class="${iconClass}"></i>
            </div>
            <div class="activity-info">
                <h4>${title}</h4>
                <p>${description}</p>
                <small>${formatTimeAgo(now)}</small>
            </div>
            <div class="activity-time">
                <span>Just now</span>
            </div>
        `;
        
        // Add to top of list
        activityList.insertBefore(activityItem, activityList.firstChild);
        
        // Update stats
        updateActivityStats();
    }
    
    function updateActivityStats() {
        // In real app, this would update from API data
        // For demo, we'll just increment the counts
        const totalElement = document.getElementById('totalActivities');
        if (totalElement) {
            const total = parseInt(totalElement.textContent.replace(',', '')) + 1;
            totalElement.textContent = total.toLocaleString();
        }
        
        const successElement = document.getElementById('successActivities');
        if (successElement) {
            const success = parseInt(successElement.textContent.replace(',', '')) + 1;
            successElement.textContent = success.toLocaleString();
        }
        
        const lastActivity = document.getElementById('lastActivity');
        if (lastActivity) {
            lastActivity.textContent = 'Just now';
        }
    }
    
    function formatTimeAgo(date) {
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} minutes ago`;
        if (diffHours < 24) return `${diffHours} hours ago`;
        if (diffDays === 1) return 'Yesterday';
        return `${diffDays} days ago`;
    }
    
    // ================ MODAL SYSTEM ================
    function showConfirmationModal(title, message, confirmCallback, confirmText = 'Confirm', cancelText = 'Cancel') {
        currentModalAction = confirmCallback;
        
        const modalTitle = document.getElementById('modalTitle');
        if (modalTitle) modalTitle.textContent = title;
        
        const modalMessage = document.getElementById('modalMessage');
        if (modalMessage) modalMessage.textContent = message;
        
        const modalConfirmBtn = document.getElementById('modalConfirmBtn');
        if (modalConfirmBtn) modalConfirmBtn.textContent = confirmText;
        
        const modalCancelBtn = document.getElementById('modalCancelBtn');
        if (modalCancelBtn) modalCancelBtn.textContent = cancelText;
        
        if (confirmationModal) {
            confirmationModal.style.display = 'flex';
        }
    }
    
    function confirmModalAction() {
        if (currentModalAction) {
            currentModalAction();
        }
        closeModal();
    }
    
    function closeModal() {
        if (confirmationModal) {
            confirmationModal.style.display = 'none';
        }
        currentModalAction = null;
        currentModalData = null;
    }
    
    // ================ TOAST SYSTEM ================
    function showToast(message, type = 'info', duration = 5000) {
        if (!toastContainer) return;
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'bx bx-info-circle';
        let title = 'Information';
        
        switch(type) {
            case 'success':
                icon = 'bx bx-check-circle';
                title = 'Success';
                break;
            case 'error':
                icon = 'bx bx-error-circle';
                title = 'Error';
                break;
            case 'warning':
                icon = 'bx bx-error';
                title = 'Warning';
                break;
        }
        
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="${icon}"></i>
            </div>
            <div class="toast-content">
                <h4>${title}</h4>
                <p>${message}</p>
            </div>
            <button class="toast-close">
                <i class='bx bx-x'></i>
            </button>
        `;
        
        toast.style.cssText = `
            position: relative;
            display: flex;
            align-items: center;
            gap: 12px;
            background: white;
            border-radius: 8px;
            padding: 12px 20px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            margin-bottom: 10px;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            border-left: 4px solid ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#3b82f6'};
        `;
        
        toastContainer.appendChild(toast);
        
        // Trigger animation
        setTimeout(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(0)';
        }, 10);
        
        // Close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            removeToast(toast);
        });
        
        // Auto remove
        if (duration > 0) {
            setTimeout(() => {
                removeToast(toast);
            }, duration);
        }
    }
    
    function removeToast(toast) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        
        setTimeout(() => {
            if (toast.parentNode === toastContainer) {
                toastContainer.removeChild(toast);
            }
        }, 300);
    }
    
    // ================ UTILITY FUNCTIONS ================
    function simulateLoading(callback, delay = 1000) {
        if (loadingOverlay) {
            loadingOverlay.classList.remove('hidden');
        }
        
        setTimeout(() => {
            callback();
            if (loadingOverlay) {
                loadingOverlay.classList.add('hidden');
            }
        }, delay);
    }
    
    function formatDate(date, format) {
        const options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        };
        
        if (format === 'mmm dd, yyyy') {
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        }
        
        return date.toLocaleDateString();
    }
    
    function handleKeyboardShortcuts(e) {
        // Close modal with Escape key
        if (e.key === 'Escape' && confirmationModal && confirmationModal.style.display === 'flex') {
            closeModal();
        }
        
        // Save with Ctrl+S (where applicable)
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            const activeSection = document.querySelector('.settings-section.active');
            
            if (activeSection && activeSection.id === 'securitySection') {
                const passwordForm = document.getElementById('passwordForm');
                if (passwordForm) {
                    passwordForm.dispatchEvent(new Event('submit'));
                }
            } else if (activeSection && activeSection.id === 'preferencesSection') {
                saveAllPreferences();
            }
        }
    }
    
    // ================ INITIAL SETUP ================
    // Set initial states for notification channels
    const emailSettings = document.getElementById('emailSettings');
    if (emailSettings) emailSettings.style.display = 'block';
    
    const pushSettings = document.getElementById('pushSettings');
    if (pushSettings) pushSettings.style.display = 'block';
    
    const smsSettings = document.getElementById('smsSettings');
    if (smsSettings) smsSettings.style.display = 'none';
    
    // Initialize password match check
    checkPasswordMatch();
    
    // Initialize live preview
    setTimeout(updateLivePreview, 100);

    // Clean up polling when page is unloaded
    window.addEventListener('beforeunload', function() {
        stopProfilePolling();
    });
});