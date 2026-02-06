// my-profile.js - Complete Database Integrated Version
document.addEventListener('DOMContentLoaded', function() {
    // ================ INITIALIZATION ================
    const loadingOverlay = document.getElementById('loadingOverlay');
    const profileTabs = document.querySelectorAll('.profile-tab');
    const tabPanes = document.querySelectorAll('.tab-pane');
    
    const avatarContainer = document.getElementById('avatarContainer');
    const avatarInput = document.getElementById('avatarInput');
    const changeAvatarBtn = document.getElementById('changeAvatarBtn');
    const removeAvatarBtn = document.getElementById('removeAvatarBtn');
    const avatarModal = document.getElementById('avatarModal');
    
    const saveProfileBtn = document.getElementById('saveProfileBtn');
    const printProfileBtn = document.getElementById('printProfileBtn');
    const saveAllBtn = document.getElementById('saveAllBtn');
    const cancelChangesBtn = document.getElementById('cancelChangesBtn');
    
    const skillsContainer = document.getElementById('skillsContainer');
    const skillInput = document.getElementById('skillInput');
    
    const confirmationModal = document.getElementById('confirmationModal');
    const modalConfirmBtn = document.getElementById('modalConfirmBtn');
    const closeModalBtns = document.querySelectorAll('.close-modal');
    
    let currentUser = null;
    let unsavedChanges = false;
    let cameraStream = null;
    let cameraModal = null;
    let originalProfileData = null;
    
    // ================ LOADING FUNCTIONS ================
    function showLoading(message = 'Loading profile...') {
        loadingOverlay.innerHTML = `
            <div class="loading-spinner">
                <i class='bx bx-user-circle'></i>
                <div class="loader">
                    <div class="loader-bar"></div>
                    <div class="loader-bar"></div>
                    <div class="loader-bar"></div>
                    <div class="loader-bar"></div>
                </div>
                <p>${message}</p>
            </div>
        `;
        loadingOverlay.classList.remove('hidden');
        loadingOverlay.style.display = 'flex';

        // Listen for dashboard requests
        window.addEventListener('message', function(event) {
            if (event.data && event.data.type === 'GET_ADMIN_DATA') {
                // Send admin data back to dashboard
                window.parent.postMessage({
                    type: 'ADMIN_DATA',
                    data: getAdminDashboardData()
                }, '*');
            }
        });
        window.getAdminProfileData = getAdminDashboardData;
    }
    
    function hideLoading() {
        loadingOverlay.classList.add('hidden');
        setTimeout(() => {
            loadingOverlay.style.display = 'none';
        }, 500);
    }
    
    function showButtonLoading(button, message = 'Loading...') {
        const originalHTML = button.innerHTML;
        button.innerHTML = `
            <i class='bx bx-loader-circle bx-spin loading-small'></i> ${message}
        `;
        button.disabled = true;
        return originalHTML;
    }
    
    function hideButtonLoading(button, originalHTML) {
        button.innerHTML = originalHTML;
        button.disabled = false;
    }
    
    // ================ LOAD PROFILE FROM DATABASE ================
    function loadUserProfile() {
        showLoading('Loading your profile...');
        
        fetch('/api/profile/data/')
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                if (data.success) {
                    currentUser = data.profile;
                    originalProfileData = JSON.parse(JSON.stringify(currentUser));
                    
                    updateProfileDisplay();
                    updateFormData();
                    hideLoading();
                } else {
                    throw new Error(data.error || 'Failed to load profile');
                }
            })
            .catch(error => {
                console.error('Error loading profile:', error);
                showNotification('Failed to load profile from database. Using local data.', 'warning');
                hideLoading();
                loadFallbackData();
            });
    }

    function notifyDashboardUpdate() {
        console.log('Notifying dashboard about profile update...');
        
        // Set localStorage event
        localStorage.setItem('profileUpdated', Date.now().toString());
        localStorage.setItem('profilePageLastUpdate', new Date().toISOString());
        
        // Dispatch custom event
        const event = new CustomEvent('profileUpdated');
        window.dispatchEvent(event);
        
        // Send message to parent window (dashboard)
        if (window.parent !== window) {
            window.parent.postMessage({
                type: 'PROFILE_UPDATED',
                timestamp: new Date().toISOString(),
                data: getAdminDashboardData()
            }, '*');
        }
        
        // Also trigger refresh if function exists
        if (window.parent && window.parent.triggerDashboardRefresh) {
            window.parent.triggerDashboardRefresh();
        }
        
        // For same window, refresh dashboard data
        if (window.refreshDashboardData) {
            window.refreshDashboardData();
        }
    }

    
    function loadFallbackData() {
        // Fallback data if API fails
        currentUser = {
            id: 'PRO001',
            firstName: 'Mohd Ikrar',
            lastName: 'Ahmad',
            email: 'ahmadiqrar67@gmail.com',
            phone: '+91 7905224477',
            mobile: '+91 7905224477',
            dateOfBirth: '1998-08-25',
            gender: 'male',
            address: '110025 Firdaus Masjid, B - 77, near Shaheen Bagh, Thokar No 8, Shaheen Bagh, Jamia Nagar Okhla, New Delhi, Delhi, 110025',
            city: 'New Delhi',
            state: 'Delhi',
            zipCode: '110025',
            country: 'India',
            designation: 'Super Admin',
            department: 'administration',
            skills: ['System Administration', 'Database Management', 'Healthcare IT'],
            bio: 'System administrator with full access to all modules and settings. Responsible for maintaining system integrity and user management.',
            socialProfiles: {
                linkedin: '',
                twitter: '',
                facebook: '',
                github: '',
                instagram: ''
            },
            profileVisibility: 'team',
            memberSince: 'Jan 15, 2024',
            lastLogin: 'Today, 10:30 AM',
            completedTasks: '142',
            patientsAdded: '248',
            appointmentsManaged: '189',
            profileCompletion: '85',
            profileImage: ''
        };
        
        originalProfileData = JSON.parse(JSON.stringify(currentUser));
        updateProfileDisplay();
        updateFormData();
    }
    
    function updateProfileDisplay() {
        // Update profile overview
        document.getElementById('profileName').textContent = currentUser.fullName || `${currentUser.firstName} ${currentUser.lastName}`;
        document.getElementById('profileRole').innerHTML = `<i class='bx bxs-shield'></i> <span>${currentUser.designation}</span>`;
        document.getElementById('profileEmail').textContent = currentUser.email;
        document.getElementById('memberSince').textContent = currentUser.memberSince;
        document.getElementById('lastLogin').textContent = currentUser.lastLogin;
        document.getElementById('completedTasks').textContent = currentUser.completedTasks;
        document.getElementById('patientsAdded').textContent = currentUser.patientsAdded;
        document.getElementById('appointmentsManaged').textContent = currentUser.appointmentsManaged;
        
        // Update profile image if exists
        if (currentUser.profileImage) {
            document.getElementById('profileAvatar').src = currentUser.profileImage;
        }
        
        // Update profile completion circle
        updateProfileCompletion(currentUser.profileCompletion || 85);
    }
    
    function updateFormData() {
        // Personal info
        document.getElementById('firstName').value = currentUser.firstName;
        document.getElementById('lastName').value = currentUser.lastName;
        document.getElementById('email').value = currentUser.email;
        document.getElementById('phone').value = currentUser.phone || '';
        document.getElementById('mobile').value = currentUser.mobile || '';
        document.getElementById('dateOfBirth').value = currentUser.dateOfBirth || '';
        document.getElementById('gender').value = currentUser.gender || 'male';
        document.getElementById('address').value = currentUser.address || '';
        document.getElementById('city').value = currentUser.city || '';
        document.getElementById('state').value = currentUser.state || '';
        document.getElementById('zipCode').value = currentUser.zipCode || '';
        document.getElementById('country').value = currentUser.country || 'IN';
        document.getElementById('bio').value = currentUser.bio || '';
        
        // Update skills
        updateSkillsDisplay();
        
        // Update social profiles
        updateSocialProfilesDisplay();
        
        // Update privacy settings
        updatePrivacySettings();
    }
    
    function updateSkillsDisplay() {
        skillsContainer.innerHTML = '';
        
        if (currentUser.skills && currentUser.skills.length > 0) {
            currentUser.skills.forEach(skill => {
                const skillTag = document.createElement('div');
                skillTag.className = 'skill-tag';
                skillTag.innerHTML = `
                    <span>${skill}</span>
                    <button type="button" class="remove-skill" title="Remove skill">&times;</button>
                `;
                skillsContainer.appendChild(skillTag);
            });
        }
        
        skillsContainer.appendChild(skillInput);
        
        // Add event listeners to remove buttons
        document.querySelectorAll('.remove-skill').forEach(btn => {
            btn.addEventListener('click', function() {
                const skill = this.previousElementSibling.textContent;
                removeSkill(skill);
            });
        });
    }
    
    function updateSocialProfilesDisplay() {
        const socialProfiles = currentUser.socialProfiles || {};
        
        // Update LinkedIn
        const linkedinInput = document.querySelector('.social-profile:nth-child(1) input');
        if (linkedinInput) linkedinInput.value = socialProfiles.linkedin || '';
        
        // Update Twitter
        const twitterInput = document.querySelector('.social-profile:nth-child(2) input');
        if (twitterInput) twitterInput.value = socialProfiles.twitter || '';
        
        // Update Facebook
        const facebookInput = document.querySelector('.social-profile:nth-child(3) input');
        if (facebookInput) facebookInput.value = socialProfiles.facebook || '';
        
        // Update GitHub
        const githubInput = document.querySelector('.social-profile:nth-child(4) input');
        if (githubInput) githubInput.value = socialProfiles.github || '';
        
        // Update Instagram
        const instagramInput = document.querySelector('.social-profile:nth-child(5) input');
        if (instagramInput) instagramInput.value = socialProfiles.instagram || '';
    }
    
    function updatePrivacySettings() {
        const visibility = currentUser.profileVisibility || 'team';
        const radioBtn = document.querySelector(`input[name="visibility"][value="${visibility}"]`);
        if (radioBtn) {
            radioBtn.checked = true;
        }
    }
    
    function updateProfileCompletion(percentage) {
        const circle = document.querySelector('.circle');
        const percentageText = document.querySelector('.percentage');
        
        if (circle && percentageText) {
            circle.style.strokeDasharray = `${percentage}, 100`;
            percentageText.textContent = `${percentage}%`;
        }
    }
    
    // ================ SAVE PROFILE TO DATABASE ================
    function saveProfileToDatabase() {
        const formData = collectFormData();
        const originalBtnHTML = showButtonLoading(saveAllBtn || saveProfileBtn, 'Saving...');
        
        fetch('/api/profile/save/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify(formData)
        })
        .then(response => response.json())
        .then(data => {
            hideButtonLoading(saveAllBtn || saveProfileBtn, originalBtnHTML);
            
            if (data.success) {
                showNotification('Profile saved successfully!', 'success');
                unsavedChanges = false;
                
                // Update current user data
                currentUser = { ...currentUser, ...formData.personalInfo };
                originalProfileData = JSON.parse(JSON.stringify(currentUser));
                
                // Update profile completion
                if (data.profileCompletion) {
                    updateProfileCompletion(data.profileCompletion);
                }
                
                // ✅ NOTIFY DASHBOARD OF UPDATE
                notifyDashboardUpdate();
                
                // Success animation
                const saveBtn = saveAllBtn || saveProfileBtn;
                saveBtn.innerHTML = '<i class="bx bx-check"></i> Saved!';
                saveBtn.style.background = 'var(--doctor-success)';
                
                setTimeout(() => {
                    saveBtn.innerHTML = originalBtnHTML;
                    saveBtn.style.background = '';
                }, 2000);
            } else {
                throw new Error(data.error || 'Failed to save profile');
            }
        })
        .catch(error => {
            hideButtonLoading(saveAllBtn || saveProfileBtn, originalBtnHTML);
            console.error('Error saving profile:', error);
            showNotification(`Failed to save profile: ${error.message}`, 'error');
        });
    }


    function getAdminDashboardData() {
        return {
            adminProfile: {
                firstName: currentUser.firstName,
                lastName: currentUser.lastName,
                fullName: `${currentUser.firstName} ${currentUser.lastName}`,
                email: currentUser.email,
                phone: currentUser.phone,
                mobile: currentUser.mobile,
                designation: currentUser.designation,
                department: currentUser.department,
                profileImage: currentUser.profileImage,
                memberSince: currentUser.memberSince,
                lastLogin: currentUser.lastLogin,
                completedTasks: currentUser.completedTasks,
                patientsAdded: currentUser.patientsAdded,
                appointmentsManaged: currentUser.appointmentsManaged,
                profileCompletion: currentUser.profileCompletion,
                address: currentUser.address,
                city: currentUser.city,
                state: currentUser.state,
                country: currentUser.country,
                bio: currentUser.bio,
                skills: currentUser.skills
            }
        };
    }
    
    function collectFormData() {
        const formData = {
            personalInfo: {
                firstName: document.getElementById('firstName').value,
                lastName: document.getElementById('lastName').value,
                email: document.getElementById('email').value,
                phone: document.getElementById('phone').value,
                mobile: document.getElementById('mobile').value,
                dateOfBirth: document.getElementById('dateOfBirth').value,
                gender: document.getElementById('gender').value,
                address: document.getElementById('address').value,
                city: document.getElementById('city').value,
                state: document.getElementById('state').value,
                zipCode: document.getElementById('zipCode').value,
                country: document.getElementById('country').value,
                bio: document.getElementById('bio').value,
                designation: currentUser.designation,
                department: currentUser.department
            },
            skills: Array.from(document.querySelectorAll('.skill-tag span')).map(span => span.textContent),
            socialProfiles: collectSocialProfiles(),
            profileVisibility: document.querySelector('input[name="visibility"]:checked').value
        };
        
        return formData;
    }
    
    function collectSocialProfiles() {
        const profiles = {};
        
        document.querySelectorAll('.social-profile').forEach((profile, index) => {
            const input = profile.querySelector('input');
            const icon = profile.querySelector('.social-icon i');
            
            if (icon && input) {
                const iconClass = icon.className;
                let platform = '';
                
                if (iconClass.includes('bxl-linkedin')) platform = 'linkedin';
                else if (iconClass.includes('bxl-twitter')) platform = 'twitter';
                else if (iconClass.includes('bxl-facebook')) platform = 'facebook';
                else if (iconClass.includes('bxl-github')) platform = 'github';
                else if (iconClass.includes('bxl-instagram')) platform = 'instagram';
                
                if (platform) {
                    profiles[platform] = input.value.trim();
                }
            }
        });
        
        return profiles;
    }
    
    // ================ PROFILE IMAGE MANAGEMENT ================
    function uploadProfileImage(file) {
        const formData = new FormData();
        formData.append('image', file);
        
        const originalBtnHTML = showButtonLoading(saveAllBtn || saveProfileBtn, 'Uploading...');
        
        fetch('/api/profile/image/upload/', {
            method: 'POST',
            headers: {
                'X-CSRFToken': getCSRFToken()
            },
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            hideButtonLoading(saveAllBtn || saveProfileBtn, originalBtnHTML);
            
            if (data.success) {
                document.getElementById('profileAvatar').src = data.imageUrl;
                currentUser.profileImage = data.imageUrl;
                showNotification('Profile image updated successfully', 'success');
                
                // ✅ NOTIFY DASHBOARD OF UPDATE
                notifyDashboardUpdate();
                
                // Add success animation
                const avatar = document.getElementById('profileAvatar');
                avatar.style.animation = 'pulse 0.5s ease';
                setTimeout(() => {
                    avatar.style.animation = '';
                }, 500);
            } else {
                throw new Error(data.error);
            }
        })
        .catch(error => {
            hideButtonLoading(saveAllBtn || saveProfileBtn, originalBtnHTML);
            console.error('Error uploading image:', error);
            showNotification(`Failed to upload image: ${error.message}`, 'error');
        });
    }

    function removeProfileImage() {
        showConfirmation(
            'Remove Profile Photo',
            'Are you sure you want to remove your profile photo?',
            () => {
                const originalBtnHTML = showButtonLoading(saveAllBtn || saveProfileBtn, 'Removing...');
                
                fetch('/api/profile/image/remove/', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': getCSRFToken()
                    }
                })
                .then(response => response.json())
                .then(data => {
                    hideButtonLoading(saveAllBtn || saveProfileBtn, originalBtnHTML);
                    
                    if (data.success) {
                        document.getElementById('profileAvatar').src = '/static/images/logo.png';
                        currentUser.profileImage = '';
                        showNotification('Profile image removed', 'success');
                        
                        // ✅ NOTIFY DASHBOARD OF UPDATE
                        notifyDashboardUpdate();
                        
                        // Add fade animation
                        const avatar = document.getElementById('profileAvatar');
                        avatar.style.opacity = '0.5';
                        setTimeout(() => {
                            avatar.style.transition = 'opacity 0.3s ease';
                            avatar.style.opacity = '1';
                        }, 10);
                    } else {
                        throw new Error(data.error);
                    }
                })
                .catch(error => {
                    hideButtonLoading(saveAllBtn || saveProfileBtn, originalBtnHTML);
                    console.error('Error removing image:', error);
                    showNotification(`Failed to remove image: ${error.message}`, 'error');
                });
            }
        );
    }

    
    // ================ SKILLS MANAGEMENT ================
    function addSkill(skill) {
        if (!currentUser.skills.includes(skill)) {
            currentUser.skills.push(skill);
            updateSkillsDisplay();
            unsavedChanges = true;
            
            // Animate new skill
            const newSkill = skillsContainer.querySelector('.skill-tag:last-child');
            if (newSkill) {
                newSkill.style.transform = 'scale(0)';
                setTimeout(() => {
                    newSkill.style.transition = 'transform 0.3s ease';
                    newSkill.style.transform = 'scale(1)';
                }, 10);
            }
            
            showNotification(`Skill "${skill}" added`, 'success');
        }
    }
    
    function removeSkill(skill) {
        const index = currentUser.skills.indexOf(skill);
        if (index > -1) {
            currentUser.skills.splice(index, 1);
            updateSkillsDisplay();
            unsavedChanges = true;
            showNotification(`Skill "${skill}" removed`, 'info');
        }
    }
    
    // ================ UTILITY FUNCTIONS ================
    function getCSRFToken() {
        const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]');
        return csrfToken ? csrfToken.value : '';
    }
    
    function showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification-toast');
        existingNotifications.forEach(notification => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        });
        
        // Create notification
        const notification = document.createElement('div');
        notification.className = `notification-toast ${type}`;
        
        const colors = {
            'success': 'var(--doctor-success)',
            'error': 'var(--doctor-danger)',
            'warning': 'var(--doctor-warning)',
            'info': 'var(--doctor-info)'
        };
        
        const icons = {
            'success': 'bx-check-circle',
            'error': 'bx-error-circle',
            'warning': 'bx-error',
            'info': 'bx-info-circle'
        };
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${colors[type] || colors.info};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: var(--radius-sm);
            box-shadow: var(--doctor-shadow-lg);
            z-index: 10000;
            animation: slideInRight 0.3s ease;
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 0.75rem;
            max-width: 400px;
            min-width: 300px;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
        `;
        
        notification.innerHTML = `
            <i class='bx ${icons[type] || icons.info}' style="font-size: 1.5rem;"></i>
            <div style="flex: 1;">
                <p style="margin: 0; font-weight: 500; font-size: 0.875rem;">${message}</p>
            </div>
            <button class="close-notification" style="background: rgba(255,255,255,0.2); border: none; color: white; cursor: pointer; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                <i class='bx bx-x'></i>
            </button>
        `;
        
        document.body.appendChild(notification);
        
        // Add close button functionality
        notification.querySelector('.close-notification').addEventListener('click', () => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        });
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOut 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }
        }, 5000);
    }
    
    function showConfirmation(title, message, confirmCallback) {
        if (!confirmationModal || !modalConfirmBtn) return;
        
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalMessage').textContent = message;
        
        openModal(confirmationModal);
        
        // Set up confirm button
        modalConfirmBtn.onclick = function() {
            if (confirmCallback) confirmCallback();
            closeModal(confirmationModal);
        };
    }
    
    // ================ MODAL MANAGEMENT ================
    function openModal(modal) {
        modal.style.display = 'flex';
        setTimeout(() => {
            modal.style.animation = 'modalSlideIn 0.3s ease';
            document.body.style.overflow = 'hidden';
        }, 10);
    }
    
    function closeModal(modal) {
        if (modal) {
            modal.style.animation = 'modalSlideIn 0.3s ease reverse';
            setTimeout(() => {
                modal.style.display = 'none';
                modal.style.animation = '';
                document.body.style.overflow = '';
            }, 300);
        }
    }
    
    function closeCurrentModal() {
        const openModal = document.querySelector('.modal-overlay[style*="display: flex"]');
        if (openModal) {
            closeModal(openModal);
        }
    }
    
    // ================ CAMERA FUNCTIONALITY ================
    function openCameraModal() {
        // Create camera modal
        cameraModal = document.createElement('div');
        cameraModal.className = 'modal-overlay camera-modal-overlay';
        cameraModal.innerHTML = `
            <div class="modal camera-modal">
                <div class="modal-header">
                    <h3><i class='bx bx-camera'></i> Take Photo</h3>
                    <button class="close-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="camera-permission-warning" id="cameraPermissionWarning">
                        <i class='bx bx-camera-off'></i>
                        <p>Camera access is required to take photos.</p>
                        <p>Please allow camera permissions when prompted.</p>
                        <button class="btn-primary" id="requestCameraPermission">
                            <i class='bx bx-camera'></i> Allow Camera Access
                        </button>
                    </div>
                    <div class="camera-container">
                        <video id="cameraVideo" autoplay playsinline></video>
                        <div class="camera-loading" id="cameraLoading">
                            <i class='bx bx-loader-circle bx-spin'></i>
                            <p>Initializing camera...</p>
                        </div>
                    </div>
                    <canvas id="captureCanvas" style="display: none;"></canvas>
                    <div class="camera-preview" id="cameraPreview">
                        <p>Preview:</p>
                        <img id="capturedImage" src="" alt="Captured photo">
                    </div>
                    <div class="camera-controls">
                        <button class="camera-btn" id="capturePhotoBtn" title="Capture Photo">
                            <i class='bx bx-camera'></i>
                        </button>
                        <button class="camera-btn danger" id="retakePhotoBtn" title="Retake Photo" style="display: none;">
                            <i class='bx bx-refresh'></i>
                        </button>
                        <button class="camera-btn" id="savePhotoBtn" title="Save Photo" style="display: none;">
                            <i class='bx bx-save'></i>
                        </button>
                    </div>
                </div>
                <div class="modal-actions">
                    <button class="btn-cancel" id="closeCameraModal">Cancel</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(cameraModal);
        openModal(cameraModal);
        
        // Initialize camera
        setTimeout(() => {
            initializeCamera();
        }, 100);
        
        // Add event listeners for camera modal
        cameraModal.querySelector('#requestCameraPermission').addEventListener('click', initializeCamera);
        cameraModal.querySelector('#capturePhotoBtn').addEventListener('click', capturePhoto);
        cameraModal.querySelector('#retakePhotoBtn').addEventListener('click', retakePhoto);
        cameraModal.querySelector('#savePhotoBtn').addEventListener('click', savePhotoToDatabase);
        cameraModal.querySelector('#closeCameraModal').addEventListener('click', () => {
            stopCamera();
            closeModal(cameraModal);
            setTimeout(() => {
                if (cameraModal && cameraModal.parentNode) {
                    cameraModal.parentNode.removeChild(cameraModal);
                }
            }, 300);
        });
        cameraModal.querySelector('.close-modal').addEventListener('click', () => {
            stopCamera();
            closeModal(cameraModal);
            setTimeout(() => {
                if (cameraModal && cameraModal.parentNode) {
                    cameraModal.parentNode.removeChild(cameraModal);
                }
            }, 300);
        });
    }
    
    async function initializeCamera() {
        const video = document.getElementById('cameraVideo');
        const loading = document.getElementById('cameraLoading');
        const warning = document.getElementById('cameraPermissionWarning');
        
        if (!video) return;
        
        // Show loading
        if (loading) loading.style.display = 'flex';
        if (warning) warning.classList.remove('show');
        
        try {
            // Check if browser supports mediaDevices
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('Camera not supported in this browser');
            }
            
            // Request camera access
            cameraStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });
            
            // Set video source
            video.srcObject = cameraStream;
            
            // Hide loading and warning
            if (loading) loading.style.display = 'none';
            if (warning) warning.classList.remove('show');
            
            // Show capture button
            const captureBtn = document.getElementById('capturePhotoBtn');
            if (captureBtn) captureBtn.style.display = 'flex';
            
        } catch (error) {
            console.error('Camera error:', error);
            
            // Hide loading
            if (loading) loading.style.display = 'none';
            
            // Show permission warning
            if (warning) {
                warning.classList.add('show');
                if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
                    warning.innerHTML = `
                        <i class='bx bx-error-circle'></i>
                        <p>Camera access was denied.</p>
                        <p>Please enable camera permissions in your browser settings.</p>
                        <button class="btn-primary" id="retryCameraPermission">
                            <i class='bx bx-refresh'></i> Retry
                        </button>
                    `;
                    warning.querySelector('#retryCameraPermission').addEventListener('click', initializeCamera);
                } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
                    warning.innerHTML = `
                        <i class='bx bx-camera-off'></i>
                        <p>No camera found on this device.</p>
                        <p>Please connect a camera or use the upload option.</p>
                    `;
                } else {
                    warning.innerHTML = `
                        <i class='bx bx-error'></i>
                        <p>Could not access camera: ${error.message}</p>
                        <p>Please try again or use the upload option.</p>
                        <button class="btn-primary" id="retryCameraPermission">
                            <i class='bx bx-refresh'></i> Retry
                        </button>
                    `;
                    warning.querySelector('#retryCameraPermission').addEventListener('click', initializeCamera);
                }
            }
            
            showNotification('Could not access camera', 'error');
        }
    }
    
    function stopCamera() {
        if (cameraStream) {
            cameraStream.getTracks().forEach(track => {
                track.stop();
            });
            cameraStream = null;
        }
        
        const video = document.getElementById('cameraVideo');
        if (video) {
            video.srcObject = null;
        }
    }
    
    function capturePhoto() {
        const video = document.getElementById('cameraVideo');
        const canvas = document.getElementById('captureCanvas');
        const preview = document.getElementById('cameraPreview');
        const capturedImage = document.getElementById('capturedImage');
        const captureBtn = document.getElementById('capturePhotoBtn');
        const retakeBtn = document.getElementById('retakePhotoBtn');
        const saveBtn = document.getElementById('savePhotoBtn');
        
        if (!video || !canvas || !capturedImage) return;
        
        // Set canvas dimensions to match video
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Draw video frame to canvas
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to data URL
        const imageData = canvas.toDataURL('image/jpeg', 0.9);
        
        // Show preview
        capturedImage.src = imageData;
        if (preview) preview.style.display = 'block';
        
        // Show retake and save buttons, hide capture button
        if (captureBtn) captureBtn.style.display = 'none';
        if (retakeBtn) retakeBtn.style.display = 'flex';
        if (saveBtn) saveBtn.style.display = 'flex';
        
        // Stop camera stream
        stopCamera();
        
        // Add flash effect
        const cameraContainer = document.querySelector('.camera-container');
        if (cameraContainer) {
            cameraContainer.style.transition = 'none';
            cameraContainer.style.filter = 'brightness(2)';
            setTimeout(() => {
                cameraContainer.style.transition = 'filter 0.3s ease';
                cameraContainer.style.filter = 'brightness(1)';
            }, 100);
        }
        
        showNotification('Photo captured!', 'success');
    }
    
    function retakePhoto() {
        const preview = document.getElementById('cameraPreview');
        const captureBtn = document.getElementById('capturePhotoBtn');
        const retakeBtn = document.getElementById('retakePhotoBtn');
        const saveBtn = document.getElementById('savePhotoBtn');
        
        // Hide preview and buttons
        if (preview) preview.style.display = 'none';
        if (captureBtn) captureBtn.style.display = 'flex';
        if (retakeBtn) retakeBtn.style.display = 'none';
        if (saveBtn) saveBtn.style.display = 'none';
        
        // Restart camera
        initializeCamera();
    }
    
    function savePhotoToDatabase() {
        const capturedImage = document.getElementById('capturedImage');
        if (!capturedImage || !capturedImage.src) {
            showNotification('No photo to save', 'error');
            return;
        }
        
        const saveBtn = document.getElementById('savePhotoBtn');
        const originalHTML = saveBtn ? saveBtn.innerHTML : '';
        if (saveBtn) {
            saveBtn.innerHTML = '<i class="bx bx-loader-circle bx-spin"></i> Saving...';
            saveBtn.disabled = true;
        }
        
        // Prepare form data
        const formData = new FormData();
        formData.append('imageData', capturedImage.src);
        
        fetch('/api/profile/image/upload/', {
            method: 'POST',
            headers: {
                'X-CSRFToken': getCSRFToken()
            },
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (saveBtn) {
                setTimeout(() => {
                    saveBtn.innerHTML = originalHTML;
                    saveBtn.disabled = false;
                }, 1000);
            }
            
            if (data.success) {
                // Close camera modal
                stopCamera();
                closeModal(cameraModal);
                setTimeout(() => {
                    if (cameraModal && cameraModal.parentNode) {
                        cameraModal.parentNode.removeChild(cameraModal);
                    }
                }, 300);
                
                // Update avatar
                document.getElementById('profileAvatar').src = data.imageUrl;
                currentUser.profileImage = data.imageUrl;
                
                showNotification('Profile photo saved successfully!', 'success');
                
                // Add success animation
                const avatar = document.getElementById('profileAvatar');
                avatar.style.animation = 'pulse 0.5s ease';
                setTimeout(() => {
                    avatar.style.animation = '';
                }, 500);
            } else {
                throw new Error(data.error);
            }
        })
        .catch(error => {
            if (saveBtn) {
                saveBtn.innerHTML = originalHTML;
                saveBtn.disabled = false;
            }
            console.error('Error saving photo:', error);
            showNotification(`Failed to save photo: ${error.message}`, 'error');
        });
    }
    
    // ================ PRINT FUNCTIONALITY ================
    function printProfile() {
        const originalBtnHTML = showButtonLoading(printProfileBtn, 'Preparing...');
        
        // Create print window
        const printWindow = window.open('', '_blank');
        const printContent = generatePrintContent();
        
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.focus();
        
        setTimeout(() => {
            printWindow.print();
            setTimeout(() => {
                printWindow.close();
                hideButtonLoading(printProfileBtn, originalBtnHTML);
                showNotification('Print completed', 'success');
            }, 500);
        }, 500);
    }
    
    function generatePrintContent() {
        const printDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>${currentUser.firstName} ${currentUser.lastName} - Profile</title>
                <style>
                    body { 
                        font-family: Arial, sans-serif; 
                        line-height: 1.6; 
                        color: #2d3748; 
                        max-width: 800px; 
                        margin: 0 auto; 
                        padding: 20px; 
                        background: white;
                    }
                    .header { 
                        text-align: center; 
                        border-bottom: 3px solid #1a5f7a; 
                        padding-bottom: 20px; 
                        margin-bottom: 30px; 
                    }
                    .header h1 { 
                        color: #1a5f7a; 
                        margin-bottom: 10px;
                    }
                    .section { 
                        margin-bottom: 30px; 
                        page-break-inside: avoid;
                    }
                    .section h2 { 
                        color: #1a5f7a; 
                        border-bottom: 2px solid #e2e8f0; 
                        padding-bottom: 10px; 
                        margin-bottom: 15px;
                    }
                    .info-grid { 
                        display: grid; 
                        grid-template-columns: 1fr 1fr; 
                        gap: 15px; 
                    }
                    .info-item { 
                        margin-bottom: 10px; 
                        padding: 8px;
                        border-bottom: 1px solid #f0f0f0;
                    }
                    .info-label { 
                        font-weight: bold; 
                        color: #718096; 
                        display: block;
                        margin-bottom: 5px;
                    }
                    .info-value {
                        color: #2d3748;
                    }
                    .footer { 
                        margin-top: 40px; 
                        padding-top: 20px; 
                        border-top: 2px solid #e2e8f0; 
                        text-align: center; 
                        color: #718096; 
                        font-size: 12px; 
                    }
                    .skills { 
                        display: flex; 
                        flex-wrap: wrap; 
                        gap: 8px; 
                        margin-top: 10px;
                    }
                    .skill-tag { 
                        background: #e0f7fa; 
                        color: #1a5f7a; 
                        padding: 4px 12px; 
                        border-radius: 16px; 
                        font-size: 12px;
                        border: 1px solid #b2ebf2;
                    }
                    @media print { 
                        .no-print { display: none; } 
                        body { font-size: 12pt; }
                        .section { margin-bottom: 20px; }
                    }
                    @page {
                        margin: 20mm;
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>${currentUser.firstName} ${currentUser.lastName}</h1>
                    <p style="color: #718096; font-size: 16px;">
                        ${currentUser.designation} • ${currentUser.department}<br>
                        ${currentUser.email} • ${currentUser.phone}
                    </p>
                    <p style="color: #a0aec0; font-size: 12px;">
                        Printed: ${printDate}
                    </p>
                </div>
                
                <div class="section">
                    <h2>Personal Information</h2>
                    <div class="info-grid">
                        <div class="info-item">
                            <span class="info-label">Full Name:</span>
                            <span class="info-value">${currentUser.firstName} ${currentUser.lastName}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Email:</span>
                            <span class="info-value">${currentUser.email}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Phone:</span>
                            <span class="info-value">${currentUser.phone}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Mobile:</span>
                            <span class="info-value">${currentUser.mobile}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Date of Birth:</span>
                            <span class="info-value">${currentUser.dateOfBirth ? new Date(currentUser.dateOfBirth).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Not specified'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Gender:</span>
                            <span class="info-value">${currentUser.gender ? currentUser.gender.charAt(0).toUpperCase() + currentUser.gender.slice(1) : 'Not specified'}</span>
                        </div>
                        <div class="info-item" style="grid-column: 1 / -1;">
                            <span class="info-label">Address:</span>
                            <span class="info-value">${currentUser.address || 'Not specified'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">City:</span>
                            <span class="info-value">${currentUser.city || 'Not specified'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">State:</span>
                            <span class="info-value">${currentUser.state || 'Not specified'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">ZIP Code:</span>
                            <span class="info-value">${currentUser.zipCode || 'Not specified'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Country:</span>
                            <span class="info-value">${currentUser.country || 'India'}</span>
                        </div>
                    </div>
                </div>
                
                <div class="section">
                    <h2>Professional Information</h2>
                    <div class="info-grid">
                        <div class="info-item">
                            <span class="info-label">Designation:</span>
                            <span class="info-value">${currentUser.designation}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Department:</span>
                            <span class="info-value">${currentUser.department}</span>
                        </div>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Bio:</span>
                        <span class="info-value">${currentUser.bio || 'Not specified'}</span>
                    </div>
                </div>
                
                <div class="section">
                    <h2>Professional Skills</h2>
                    <div class="skills">
                        ${currentUser.skills && currentUser.skills.length > 0 ? currentUser.skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('') : '<p>No skills added</p>'}
                    </div>
                </div>
                
                <div class="section">
                    <h2>Statistics</h2>
                    <div class="info-grid">
                        <div class="info-item">
                            <span class="info-label">Member Since:</span>
                            <span class="info-value">${currentUser.memberSince}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Last Login:</span>
                            <span class="info-value">${currentUser.lastLogin}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Completed Tasks:</span>
                            <span class="info-value">${currentUser.completedTasks}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Patients Added:</span>
                            <span class="info-value">${currentUser.patientsAdded}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Appointments Managed:</span>
                            <span class="info-value">${currentUser.appointmentsManaged}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Profile Completion:</span>
                            <span class="info-value">${currentUser.profileCompletion}%</span>
                        </div>
                    </div>
                </div>
                
                <div class="footer">
                    <p>Meditrip Care Admin Profile • ${currentUser.memberSince}</p>
                    <p>This document is confidential and intended for authorized use only.</p>
                </div>
            </body>
            </html>
        `;
    }
    
    // ================ EVENT LISTENERS ================
    function initEventListeners() {
        // Tab navigation
        profileTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const tabId = tab.dataset.tab;
                
                // Update active tab with animation
                profileTabs.forEach(t => {
                    t.classList.remove('active');
                    t.style.transform = 'translateY(0)';
                });
                tab.classList.add('active');
                tab.style.transform = 'translateY(-2px)';
                
                // Show corresponding tab content
                tabPanes.forEach(pane => {
                    pane.classList.remove('active');
                    if (pane.id === `${tabId}Tab`) {
                        pane.classList.add('active');
                    }
                });
            });
        });
        
        // Avatar functionality
        if (avatarContainer) {
            avatarContainer.addEventListener('click', openAvatarModal);
        }
        
        if (changeAvatarBtn) {
            changeAvatarBtn.addEventListener('click', openAvatarModal);
        }
        
        if (removeAvatarBtn) {
            removeAvatarBtn.addEventListener('click', removeProfileImage);
        }
        
        if (avatarInput) {
            avatarInput.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (file) {
                    uploadProfileImage(file);
                }
            });
        }
        
        // Save buttons
        if (saveProfileBtn) {
            saveProfileBtn.addEventListener('click', saveProfileToDatabase);
        }
        
        if (saveAllBtn) {
            saveAllBtn.addEventListener('click', saveProfileToDatabase);
        }
        
        if (cancelChangesBtn) {
            cancelChangesBtn.addEventListener('click', () => {
                if (!unsavedChanges) {
                    showNotification('No changes to discard', 'info');
                    return;
                }
                
                showConfirmation(
                    'Discard Changes',
                    'Are you sure you want to discard all unsaved changes?',
                    () => {
                        updateFormData();
                        unsavedChanges = false;
                        showNotification('Changes discarded', 'info');
                    }
                );
            });
        }
        
        // Print button
        if (printProfileBtn) {
            printProfileBtn.addEventListener('click', printProfile);
        }
        
        // Skills management
        if (skillInput) {
            skillInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const skill = this.value.trim();
                    if (skill && (!currentUser.skills || !currentUser.skills.includes(skill))) {
                        addSkill(skill);
                        this.value = '';
                    }
                }
            });
        }
        
        // Modal functionality
        if (closeModalBtns.length > 0) {
            closeModalBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    closeCurrentModal();
                });
            });
        }
        
        // Close modal when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) {
                closeCurrentModal();
            }
        });
        
        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeCurrentModal();
                if (cameraStream) {
                    stopCamera();
                }
            }
        });
        
        // Form change detection
        const forms = document.querySelectorAll('form');
        forms.forEach(form => {
            form.addEventListener('change', () => {
                unsavedChanges = true;
                showNotification('You have unsaved changes', 'warning');
            });
            form.addEventListener('input', () => {
                unsavedChanges = true;
            });
        });
        
        // Before unload warning
        window.addEventListener('beforeunload', (e) => {
            if (unsavedChanges) {
                e.preventDefault();
                e.returnValue = '';
            }
        });
        
        // Avatar modal options
        const avatarOptions = document.querySelectorAll('.avatar-option');
        avatarOptions.forEach(option => {
            option.addEventListener('click', function() {
                const optionId = this.id;
                
                if (optionId === 'uploadAvatarOption') {
                    if (avatarInput) avatarInput.click();
                } else if (optionId === 'captureAvatarOption') {
                    openCameraModal();
                } else if (optionId === 'gravatarOption') {
                    useGravatar();
                }
                
                if (avatarModal) {
                    closeModal(avatarModal);
                }
            });
        });
        
        // Social profile connect buttons
        document.querySelectorAll('.btn-sm').forEach(btn => {
            if (btn.textContent.includes('Connect')) {
                btn.addEventListener('click', function() {
                    const socialProfile = this.closest('.social-profile');
                    const input = socialProfile.querySelector('input');
                    if (input.value.trim()) {
                        showNotification('Social profile connected successfully!', 'success');
                        this.innerHTML = '<i class="bx bx-check"></i> Connected';
                        this.disabled = true;
                        this.style.background = 'var(--doctor-success)';
                        this.style.borderColor = 'var(--doctor-success)';
                        
                        // Update current user data
                        const icon = socialProfile.querySelector('.social-icon i');
                        const iconClass = icon.className;
                        let platform = '';
                        
                        if (iconClass.includes('bxl-linkedin')) platform = 'linkedin';
                        else if (iconClass.includes('bxl-twitter')) platform = 'twitter';
                        else if (iconClass.includes('bxl-facebook')) platform = 'facebook';
                        else if (iconClass.includes('bxl-github')) platform = 'github';
                        else if (iconClass.includes('bxl-instagram')) platform = 'instagram';
                        
                        if (platform) {
                            if (!currentUser.socialProfiles) {
                                currentUser.socialProfiles = {};
                            }
                            currentUser.socialProfiles[platform] = input.value.trim();
                            unsavedChanges = true;
                        }
                    } else {
                        showNotification('Please enter a valid URL', 'error');
                    }
                });
            }
        });
        
        // Initialize form change detection
        const inputs = document.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.addEventListener('change', () => {
                unsavedChanges = true;
            });
        });
    }
    
    // ================ GRAVATAR FUNCTION ================
    function useGravatar() {
        const email = currentUser.email;
        if (!email) {
            showNotification('Email is required for Gravatar', 'error');
            return;
        }
        
        // Simple hash function for Gravatar (for demo)
        function simpleHash(str) {
            let hash = 0;
            for (let i = 0; i < str.length; i++) {
                const char = str.charCodeAt(i);
                hash = ((hash << 5) - hash) + char;
                hash = hash & hash;
            }
            return Math.abs(hash).toString(16);
        }
        
        const hash = simpleHash(email.trim().toLowerCase());
        const gravatarUrl = `https://www.gravatar.com/avatar/${hash}?s=400&d=identicon`;
        
        showLoading('Loading Gravatar...');
        
        const avatar = document.getElementById('profileAvatar');
        if (avatar) {
            const testImage = new Image();
            testImage.onload = function() {
                avatar.src = gravatarUrl;
                currentUser.profileImage = gravatarUrl;
                hideLoading();
                showNotification('Gravatar profile picture loaded', 'success');
                
                // Add animation
                avatar.style.animation = 'pulse 0.5s ease';
                setTimeout(() => {
                    avatar.style.animation = '';
                }, 500);
                
                // Save to database
                saveGravatarToDatabase(gravatarUrl);
            };
            testImage.onerror = function() {
                hideLoading();
                showNotification('Failed to load Gravatar', 'error');
            };
            testImage.src = gravatarUrl;
        }
    }
    
    function saveGravatarToDatabase(imageUrl) {
        const formData = new FormData();
        formData.append('imageData', imageUrl);
        
        fetch('/api/profile/image/upload/', {
            method: 'POST',
            headers: {
                'X-CSRFToken': getCSRFToken()
            },
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                console.log('Gravatar saved to database');
            }
        })
        .catch(error => {
            console.error('Error saving gravatar:', error);
        });
    }
    
    function openAvatarModal() {
        if (avatarModal) {
            openModal(avatarModal);
        }
    }
    
    // ================ INITIALIZE ANIMATIONS ================
    function initAnimations() {
        // Add animation to stat items on load
        const statItems = document.querySelectorAll('.stat-item, .stat-item-small');
        statItems.forEach((item, index) => {
            item.style.opacity = '0';
            item.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                item.style.transition = 'all 0.5s ease';
                item.style.opacity = '1';
                item.style.transform = 'translateY(0)';
            }, 100 * index);
        });
        
        // Animate badges
        const badgeItems = document.querySelectorAll('.badge-item');
        badgeItems.forEach((item, index) => {
            item.style.opacity = '0';
            item.style.transform = 'scale(0.8)';
            
            setTimeout(() => {
                item.style.transition = 'all 0.4s ease';
                item.style.opacity = '1';
                item.style.transform = 'scale(1)';
            }, 200 + (100 * index));
        });
    }
    
    // ================ INITIALIZATION ================
    setTimeout(() => {
        hideLoading();
        loadUserProfile();
        initEventListeners();
        initAnimations();
    }, 1000);
    
    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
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
        
        @keyframes fadeIn {
            from {
                opacity: 0;
                transform: translateY(10px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        
        @keyframes pulse {
            0% { 
                transform: scale(1);
            }
            50% { 
                transform: scale(1.05);
            }
            100% { 
                transform: scale(1);
            }
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(style);
});