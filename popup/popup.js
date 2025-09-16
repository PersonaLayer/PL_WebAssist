/**
 * Popup JavaScript for UX Accessibility Adapter
 */

class PopupController {
    constructor() {
        this.currentSettings = {};
        this.init();
    }

    async init() {
        await this.loadSettings();
        this.setupEventListeners();
        this.updateUI();
        this.checkApiStatus();
    }

    async loadSettings() {
        try {
            const result = await chrome.storage.sync.get([
                'selectedProfile',
                'adaptationEnabled',
                'evaluationEnabled',
                'openrouterApiKey',
                'totalCost',
                'analysisCount'
            ]);

            this.currentSettings = result;
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    }

    setupEventListeners() {
        // Open side panel button
        document.getElementById('openSidePanelBtn').addEventListener('click', () => {
            this.openSidePanel();
        });

        // Quick toggle button
        document.getElementById('quickToggleBtn').addEventListener('click', () => {
            this.quickToggleAdaptation();
        });

        // Settings checkboxes
        document.getElementById('adaptationEnabledCheck').addEventListener('change', (e) => {
            this.updateSetting('adaptationEnabled', e.target.checked);
        });

        document.getElementById('evaluationEnabledCheck').addEventListener('change', (e) => {
            this.updateSetting('evaluationEnabled', e.target.checked);
        });

        // API configuration
        document.getElementById('configureApiBtn').addEventListener('click', () => {
            this.showApiKeyModal();
        });

        // Modal controls
        document.getElementById('modalCloseBtn').addEventListener('click', () => {
            this.hideApiKeyModal();
        });

        document.getElementById('cancelApiKeyBtn').addEventListener('click', () => {
            this.hideApiKeyModal();
        });

        document.getElementById('saveApiKeyBtn').addEventListener('click', () => {
            this.saveApiKey();
        });

        // Footer links
        document.getElementById('helpLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.openHelpPage();
        });

        document.getElementById('settingsLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.openSidePanel();
        });

        document.getElementById('aboutLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAboutInfo();
        });

        // Close modal on background click
        document.getElementById('apiKeyModal').addEventListener('click', (e) => {
            if (e.target.id === 'apiKeyModal') {
                this.hideApiKeyModal();
            }
        });

        // Enter key in API key input
        document.getElementById('apiKeyInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.saveApiKey();
            }
        });
    }

    updateUI() {
        // Update checkboxes
        document.getElementById('adaptationEnabledCheck').checked = this.currentSettings.adaptationEnabled || false;
        document.getElementById('evaluationEnabledCheck').checked = this.currentSettings.evaluationEnabled || false;

        // Update current profile
        if (this.currentSettings.selectedProfile) {
            this.loadAndDisplayProfile();
        }

        // Update stats
        this.updateStats();

        // Update quick toggle button
        this.updateQuickToggleButton();
    }

    async loadAndDisplayProfile() {
        try {
            const response = await fetch(chrome.runtime.getURL('assets/ux-profiles.json'));
            const data = await response.json();
            const profile = data.profiles.find(p => p.id === this.currentSettings.selectedProfile);
            
            if (profile) {
                document.getElementById('currentProfileName').textContent = profile.name;
                document.getElementById('currentProfileCategory').textContent = profile.category;
                document.getElementById('currentProfileSection').style.display = 'block';
                
                // Enable quick toggle if profile is selected
                document.getElementById('quickToggleBtn').disabled = false;
            }
        } catch (error) {
            console.error('Failed to load profile:', error);
        }
    }

    updateStats() {
        const totalCost = this.currentSettings.totalCost || 0;
        const analysisCount = this.currentSettings.analysisCount || 0;

        document.getElementById('totalCost').textContent = `$${totalCost.toFixed(4)}`;
        document.getElementById('analysisCount').textContent = analysisCount.toString();

        // Show stats section if there's data
        if (totalCost > 0 || analysisCount > 0) {
            document.getElementById('quickStatsSection').style.display = 'block';
        }
    }

    updateQuickToggleButton() {
        const button = document.getElementById('quickToggleBtn');
        const hasProfile = !!this.currentSettings.selectedProfile;
        const isEnabled = this.currentSettings.adaptationEnabled;

        button.disabled = !hasProfile;
        
        if (hasProfile) {
            button.textContent = isEnabled ? '⚡ Disable Adaptation' : '⚡ Enable Adaptation';
            button.className = isEnabled ? 'action-btn secondary' : 'action-btn primary';
        } else {
            button.textContent = '⚡ Quick Toggle';
            button.className = 'action-btn secondary';
        }
    }

    async checkApiStatus() {
        try {
            const response = await chrome.runtime.sendMessage({ type: 'GET_API_KEY_STATUS' });
            const statusElement = document.getElementById('apiStatus');
            
            if (response.hasApiKey) {
                statusElement.textContent = 'Connected';
                statusElement.className = 'status-value connected';
                document.getElementById('statusBadge').textContent = 'Ready';
                document.getElementById('statusBadge').className = 'status-badge active';
            } else {
                statusElement.textContent = 'Not configured';
                statusElement.className = 'status-value error';
                document.getElementById('statusBadge').textContent = 'Setup needed';
                document.getElementById('statusBadge').className = 'status-badge error';
            }
        } catch (error) {
            console.error('Failed to check API status:', error);
            document.getElementById('apiStatus').textContent = 'Error';
            document.getElementById('apiStatus').className = 'status-value error';
        }
    }

    async openSidePanel() {
        try {
            // Get current tab
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            // Open side panel for the current tab
            await chrome.sidePanel.open({ tabId: tab.id });
            
            // Close popup
            window.close();
        } catch (error) {
            console.error('Failed to open side panel:', error);
        }
    }

    async quickToggleAdaptation() {
        const newState = !this.currentSettings.adaptationEnabled;
        await this.updateSetting('adaptationEnabled', newState);
        
        // Send message to content script if needed
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (newState && this.currentSettings.selectedProfile) {
                // Apply adaptation
                await chrome.tabs.sendMessage(tab.id, {
                    type: 'APPLY_ADAPTATION',
                    profile: { id: this.currentSettings.selectedProfile }
                });
            } else {
                // Remove adaptation
                await chrome.tabs.sendMessage(tab.id, {
                    type: 'REMOVE_ADAPTATION'
                });
            }
        } catch (error) {
            console.error('Failed to toggle adaptation:', error);
        }
    }

    async updateSetting(key, value) {
        try {
            this.currentSettings[key] = value;
            await chrome.storage.sync.set({ [key]: value });
            this.updateUI();
        } catch (error) {
            console.error('Failed to update setting:', error);
        }
    }

    showApiKeyModal() {
        document.getElementById('apiKeyModal').style.display = 'flex';
        document.getElementById('apiKeyInput').focus();
    }

    hideApiKeyModal() {
        document.getElementById('apiKeyModal').style.display = 'none';
        document.getElementById('apiKeyInput').value = '';
    }

    async saveApiKey() {
        const apiKey = document.getElementById('apiKeyInput').value.trim();
        
        if (!apiKey) {
            alert('Please enter an API key');
            return;
        }

        if (!apiKey.startsWith('sk-or-')) {
            alert('Please enter a valid OpenRouter API key (starts with sk-or-)');
            return;
        }

        try {
            // Show loading state
            const saveBtn = document.getElementById('saveApiKeyBtn');
            const originalText = saveBtn.textContent;
            saveBtn.textContent = 'Saving...';
            saveBtn.disabled = true;

            // Save API key
            const response = await chrome.runtime.sendMessage({
                type: 'SET_API_KEY',
                apiKey: apiKey
            });

            if (response.success) {
                this.hideApiKeyModal();
                this.checkApiStatus();
                
                // Show success message
                this.showTemporaryMessage('API key saved successfully!', 'success');
            } else {
                throw new Error(response.error || 'Failed to save API key');
            }
        } catch (error) {
            console.error('Failed to save API key:', error);
            alert('Failed to save API key: ' + error.message);
        } finally {
            // Reset button state
            const saveBtn = document.getElementById('saveApiKeyBtn');
            saveBtn.textContent = 'Save';
            saveBtn.disabled = false;
        }
    }

    openHelpPage() {
        chrome.tabs.create({
            url: 'https://github.com/your-repo/ux-accessibility-adapter#readme'
        });
    }

    showAboutInfo() {
        alert(`UX Accessibility Adapter v1.0.0

AI-powered web accessibility adapter that personalizes websites based on UX profiles.

Features:
• 15+ UX profiles for different accessibility needs
• Real-time page adaptations
• AI-powered analysis and evaluation
• Side panel interface for easy control

Created with ❤️ for better web accessibility.`);
    }

    showTemporaryMessage(message, type = 'info') {
        // Create temporary message element
        const messageEl = document.createElement('div');
        messageEl.className = `temp-message ${type}`;
        messageEl.textContent = message;
        messageEl.style.cssText = `
            position: fixed;
            top: 10px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'success' ? '#10b981' : '#667eea'};
            color: white;
            padding: 8px 16px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 500;
            z-index: 10000;
            animation: slideDown 0.3s ease-out;
        `;

        document.body.appendChild(messageEl);

        // Remove after 3 seconds
        setTimeout(() => {
            messageEl.style.animation = 'slideUp 0.3s ease-out';
            setTimeout(() => {
                if (messageEl.parentNode) {
                    messageEl.parentNode.removeChild(messageEl);
                }
            }, 300);
        }, 3000);
    }
}

// Add CSS for temporary messages
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    @keyframes slideUp {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
    }
`;
document.head.appendChild(style);

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PopupController();
});
