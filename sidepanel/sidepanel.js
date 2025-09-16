/**
 * Side Panel JavaScript for UX Accessibility Adapter
 */

class SidePanelController {
    constructor() {
        this.uxProfiles = [];
        this.selectedProfile = null;
        this.currentTab = null;
        this.llmClient = null;
        this.totalCost = 0;
        this.isAnalyzing = false;
        this.adaptationEnabled = false;
        this.evaluationEnabled = false;
        this.llmLoggingEnabled = false;
        this.selectedModel = 'openai/gpt-4o'; // Default model
        this.availableModels = [];
        this.customModeEnabled = false;
        this.customInstructions = '';
        this.speechRecognition = null;
        this.isRecording = false;
        
        this.init();
    }

    async init() {
        await this.loadUXProfiles();
        this.setupEventListeners();
        this.setupMessageListener();
        await this.getCurrentTab();
        await this.loadSettings();
        await this.loadApiKeyFromStorage();
        this.updateUI();
    }

    async loadUXProfiles() {
        try {
            const response = await fetch(chrome.runtime.getURL('assets/ux-profiles.json'));
            const data = await response.json();
            this.uxProfiles = data.profiles;
            this.populateProfileDropdown();
        } catch (error) {
            console.error('Failed to load UX profiles:', error);
            this.updateStatus('Error loading profiles', 'error');
        }
    }

    populateProfileDropdown() {
        const select = document.getElementById('uxProfileSelect');
        select.innerHTML = '<option value="">Choose a profile...</option>';
        
        // Group profiles by category
        const categories = {};
        this.uxProfiles.forEach(profile => {
            if (!categories[profile.category]) {
                categories[profile.category] = [];
            }
            categories[profile.category].push(profile);
        });

        // Add options grouped by category
        Object.keys(categories).forEach(category => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = category;
            
            categories[category].forEach(profile => {
                const option = document.createElement('option');
                option.value = profile.id;
                option.textContent = profile.name;
                optgroup.appendChild(option);
            });
            
            select.appendChild(optgroup);
        });
    }

    setupEventListeners() {
        // Profile selection
        document.getElementById('uxProfileSelect').addEventListener('change', (e) => {
            this.onProfileSelected(e.target.value);
        });

        // Toggle switches
        document.getElementById('adaptationToggle').addEventListener('change', (e) => {
            this.onAdaptationToggle(e.target.checked);
        });

        document.getElementById('evaluationToggle').addEventListener('change', (e) => {
            this.onEvaluationToggle(e.target.checked);
        });

        document.getElementById('llmLoggingToggle').addEventListener('change', (e) => {
            this.onLlmLoggingToggle(e.target.checked);
        });

        document.getElementById('chromeNanoToggle').addEventListener('change', (e) => {
            this.onChromeNanoToggle(e.target.checked);
        });

        // Custom mode toggle
        const customModeToggle = document.getElementById('customModeToggle');
        if (customModeToggle) {
            customModeToggle.addEventListener('change', (e) => {
                this.onCustomModeToggle(e.target.checked);
            });
        }

        // Custom instructions textarea
        const customTextarea = document.getElementById('customInstructionsInput');
        if (customTextarea) {
            customTextarea.addEventListener('input', (e) => {
                this.onCustomInstructionsInput(e.target.value);
            });
        }

        // Speech to text button - Check context first
        const speechButton = document.getElementById('speechToTextButton');
        if (speechButton) {
            // Check if we're in a Chrome extension sidepanel context
            if (window.location.protocol === 'chrome-extension:' &&
                window.location.pathname.includes('sidepanel')) {
                // Disable immediately for sidepanel context
                speechButton.disabled = true;
                speechButton.style.opacity = '0.5';
                speechButton.title = 'Voice input not available in sidepanel (Chrome limitation)';
                speechButton.setAttribute('aria-label', 'Voice input not available in sidepanel');
            }
            
            speechButton.addEventListener('click', () => {
                this.toggleSpeechRecognition();
            });
        }

        // Apply custom instructions button
        const applyCustomButton = document.getElementById('applyCustomInstructionsButton');
        if (applyCustomButton) {
            applyCustomButton.addEventListener('click', () => {
                this.applyCustomInstructions();
            });
        }

        // Analyze button
        document.getElementById('analyzeButton').addEventListener('click', () => {
            this.analyzePage();
        });

        // Export report button
        document.getElementById('exportReportButton').addEventListener('click', () => {
            this.exportReport();
        });

        // API Key configuration
        document.getElementById('saveApiKeyButton').addEventListener('click', () => {
            this.saveApiKey();
        });

        document.getElementById('testApiKeyButton').addEventListener('click', () => {
            this.testApiKey();
        });

        document.getElementById('toggleApiKeyVisibility').addEventListener('click', () => {
            this.toggleApiKeyVisibility();
        });

        document.getElementById('apiKeyInput').addEventListener('input', () => {
            this.onApiKeyInput();
        });

        // Model selection
        document.getElementById('modelSelect').addEventListener('change', (e) => {
            this.onModelSelected(e.target.value);
        });

        document.getElementById('refreshModelsButton').addEventListener('click', () => {
            this.loadAvailableModels();
        });

        document.getElementById('applyChangesButton').addEventListener('click', () => {
            this.applyChanges();
        });
    }

    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.type) {
                case 'TAB_UPDATED':
                    this.onTabUpdated(message.data);
                    break;
                case 'ADAPTATION_APPLIED':
                    this.onAdaptationApplied(message.data);
                    break;
                case 'ADAPTATION_FAILED':
                    this.onAdaptationFailed(message.data);
                    break;
                case 'METRICS_UPDATED':
                    this.onMetricsUpdated(message.data);
                    break;
                case 'ANALYSIS_COMPLETE':
                    this.onAnalysisComplete(message.data);
                    break;
            }
        });
        
        // Listen for tab updates to detect navigation
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            if (changeInfo.status === 'complete' && tab.active) {
                // Check if this is the current tab
                chrome.tabs.query({ active: true, currentWindow: true }, ([activeTab]) => {
                    if (activeTab && activeTab.id === tabId) {
                        this.getCurrentTab();
                    }
                });
            }
        });
        
        // Listen for tab activation changes
        chrome.tabs.onActivated.addListener((activeInfo) => {
            this.getCurrentTab();
        });
    }

    async getCurrentTab() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            // Check if we've navigated to a new page
            if (this.currentTab && this.currentTab.url !== tab.url) {
                // Page has changed, reapply adaptations if enabled
                if (this.adaptationEnabled && this.selectedProfile) {
                    this.updateStatus('Generating adaptations for new page...', 'warning');
                    // Small delay to ensure page is ready
                    setTimeout(() => {
                        this.applyAdaptation();
                    }, 500);
                }
            }
            
            this.currentTab = tab;
            this.updatePageInfo();
        } catch (error) {
            console.error('Failed to get current tab:', error);
        }
    }

    async loadSettings() {
        try {
            const result = await chrome.storage.sync.get([
                'selectedProfile',
                'adaptationEnabled',
                'evaluationEnabled',
                'openrouterApiKey',
                'totalCost',
                'chromeNanoEnabled',
                'customModeEnabled',
                'customInstructions'
            ]);

            if (result.selectedProfile) {
                document.getElementById('uxProfileSelect').value = result.selectedProfile;
                this.onProfileSelected(result.selectedProfile);
            }

            if (result.adaptationEnabled) {
                document.getElementById('adaptationToggle').checked = true;
                this.adaptationEnabled = true;
            }

            if (result.evaluationEnabled) {
                document.getElementById('evaluationToggle').checked = true;
                this.evaluationEnabled = true;
            }

            if (result.chromeNanoEnabled) {
                document.getElementById('chromeNanoToggle').checked = true;
                this.chromeNanoEnabled = true;
                // Initialize Chrome Nano if available
                if (window.ai && window.ai.languageModel) {
                    this.llmClient = new ChromeNanoClient();
                    this.updateApiStatus('🧪 Chrome Built-in Nano enabled (Experimental)', 'success');
                    // Disable OpenRouter controls
                    document.getElementById('modelSelect').disabled = true;
                    document.getElementById('apiKeyInput').disabled = true;
                    document.getElementById('saveApiKeyButton').disabled = true;
                    document.getElementById('testApiKeyButton').disabled = true;
                }
            } else if (result.openrouterApiKey) {
                this.llmClient = new LLMClient(result.openrouterApiKey);
            }

            this.totalCost = result.totalCost || 0;
            this.updateCostDisplay();

            // Load custom mode settings
            if (result.customModeEnabled) {
                const customModeToggle = document.getElementById('customModeToggle');
                if (customModeToggle) {
                    customModeToggle.checked = true;
                    this.customModeEnabled = true;
                    this.showCustomInstructions();
                }
            }

            if (result.customInstructions) {
                this.customInstructions = result.customInstructions;
                const customTextarea = document.getElementById('customInstructionsInput');
                if (customTextarea) {
                    customTextarea.value = result.customInstructions;
                }
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    }

    async saveSettings() {
        try {
            await chrome.storage.sync.set({
                selectedProfile: this.selectedProfile?.id || '',
                adaptationEnabled: this.adaptationEnabled,
                evaluationEnabled: this.evaluationEnabled,
                totalCost: this.totalCost
            });
        } catch (error) {
            console.error('Failed to save settings:', error);
        }
    }

    onProfileSelected(profileId) {
        // Don't allow manual profile selection when custom mode is active
        if (this.customModeEnabled && profileId !== 'custom') {
            document.getElementById('uxProfileSelect').value = 'custom';
            this.updateStatus('Custom mode is active - using custom instructions', 'info');
            return;
        }

        this.selectedProfile = this.uxProfiles.find(p => p.id === profileId) || null;
        this.updateProfileInfo();
        this.updateAnalyzeButton();
        this.saveSettings();

        // Apply adaptation immediately when profile changes (if adaptation is enabled)
        if (this.selectedProfile && this.adaptationEnabled) {
            // Show clear feedback that adaptation is being applied
            this.updateStatus(`Switching to ${this.selectedProfile.name}...`, 'warning');
            
            // Remove any existing adaptation first, then apply the new one
            this.removeAdaptation().then(() => {
                this.updateStatus(`Applying ${this.selectedProfile.name} adaptations...`, 'warning');
                this.applyAdaptation();
            }).catch(() => {
                // If removal fails, still try to apply the new adaptation
                this.updateStatus(`Applying ${this.selectedProfile.name} adaptations...`, 'warning');
                this.applyAdaptation();
            });
        } else if (!this.selectedProfile && this.adaptationEnabled) {
            // If no profile selected, remove any existing adaptations
            this.updateStatus('Removing adaptations...', 'warning');
            this.removeAdaptation().then(() => {
                this.updateStatus('No profile selected', 'ready');
            });
        }
    }

    onAdaptationToggle(enabled) {
        this.adaptationEnabled = enabled;
        this.updateAnalyzeButton();
        this.saveSettings();

        if (enabled && this.selectedProfile) {
            this.applyAdaptation();
        } else if (!enabled) {
            this.removeAdaptation();
        }
    }

    onEvaluationToggle(enabled) {
        this.evaluationEnabled = enabled;
        this.saveSettings();

        if (enabled) {
            document.getElementById('metricsSection').style.display = 'block';
            document.getElementById('reportSection').style.display = 'block';
        } else {
            document.getElementById('metricsSection').style.display = 'none';
            document.getElementById('reportSection').style.display = 'none';
        }
    }

    onLlmLoggingToggle(enabled) {
        this.llmLoggingEnabled = enabled;
        this.saveSettings();

        // Send message to background script to enable/disable logging
        chrome.runtime.sendMessage({
            type: 'SET_LLM_LOGGING',
            enabled: enabled
        });

        if (enabled) {
            console.log('🔍 LLM Communication Logging ENABLED - All LLM requests and responses will be logged to console');
        } else {
            console.log('🔍 LLM Communication Logging DISABLED');
        }
    }

    async onChromeNanoToggle(enabled) {
        this.chromeNanoEnabled = enabled;
        
        // Save to storage
        await chrome.storage.sync.set({ chromeNanoEnabled: enabled });

        if (enabled) {
            // Check if Chrome AI is available
            try {
                if (!window.ai || !window.ai.languageModel) {
                    this.updateApiStatus('Chrome AI not available. Enable in chrome://flags/#optimization-guide-on-device-model', 'error');
                    document.getElementById('chromeNanoToggle').checked = false;
                    this.chromeNanoEnabled = false;
                    await chrome.storage.sync.set({ chromeNanoEnabled: false });
                    return;
                }

                // Test Chrome AI availability
                const capabilities = await window.ai.languageModel.capabilities();
                if (capabilities.available === 'no') {
                    this.updateApiStatus('Chrome AI model not available on this device', 'error');
                    document.getElementById('chromeNanoToggle').checked = false;
                    this.chromeNanoEnabled = false;
                    await chrome.storage.sync.set({ chromeNanoEnabled: false });
                    return;
                }

                this.updateApiStatus('🧪 Chrome Built-in Nano enabled (Experimental)', 'success');
                
                // Disable OpenRouter model selection when Nano is enabled
                document.getElementById('modelSelect').disabled = true;
                document.getElementById('apiKeyInput').disabled = true;
                document.getElementById('saveApiKeyButton').disabled = true;
                document.getElementById('testApiKeyButton').disabled = true;
                
                // Initialize Chrome AI client
                this.llmClient = new ChromeNanoClient();
                this.updateAnalyzeButton();

                console.log('🧪 Chrome Built-in Nano ENABLED - Using local AI model');

            } catch (error) {
                console.error('Failed to initialize Chrome AI:', error);
                this.updateApiStatus('Failed to initialize Chrome AI', 'error');
                document.getElementById('chromeNanoToggle').checked = false;
                this.chromeNanoEnabled = false;
                await chrome.storage.sync.set({ chromeNanoEnabled: false });
            }
        } else {
            // Re-enable OpenRouter controls
            document.getElementById('modelSelect').disabled = false;
            document.getElementById('apiKeyInput').disabled = false;
            document.getElementById('saveApiKeyButton').disabled = false;
            document.getElementById('testApiKeyButton').disabled = false;
            
            // Restore OpenRouter client if API key exists
            const result = await chrome.storage.sync.get(['openrouterApiKey']);
            if (result.openrouterApiKey) {
                this.llmClient = new LLMClient(result.openrouterApiKey);
                this.updateApiStatus('Switched back to OpenRouter', 'success');
            } else {
                this.llmClient = null;
                this.updateApiStatus('No API key configured', 'info');
            }
            
            this.updateAnalyzeButton();
            console.log('🧪 Chrome Built-in Nano DISABLED - Switched back to OpenRouter');
        }
    }

    updateProfileInfo() {
        const profileInfo = document.getElementById('profileInfo');
        const profileDescription = document.getElementById('profileDescription');
        const profileActions = document.getElementById('profileActions');

        if (this.selectedProfile) {
            profileDescription.textContent = this.selectedProfile.description;
            profileActions.textContent = `Recommended: ${this.selectedProfile.recommended_actions}`;
            profileInfo.style.display = 'block';
        } else {
            profileInfo.style.display = 'none';
        }
    }

    updatePageInfo() {
        const pageUrl = document.getElementById('pageUrl');
        const pageStatus = document.getElementById('pageStatus');

        if (this.currentTab) {
            pageUrl.textContent = this.currentTab.url;
            pageStatus.textContent = this.currentTab.status === 'complete' ? 'Loaded' : 'Loading...';
        } else {
            pageUrl.textContent = 'No page loaded';
            pageStatus.textContent = 'Ready';
        }
    }

    updateAnalyzeButton() {
        const button = document.getElementById('analyzeButton');
        const canAnalyze = this.selectedProfile && this.currentTab && !this.isAnalyzing && this.llmClient;
        
        button.disabled = !canAnalyze;
        
        if (this.isAnalyzing) {
            button.textContent = '🔄 Analyzing...';
        } else if (!this.llmClient) {
            button.textContent = '🔑 Configure API Key First';
        } else {
            button.textContent = '🔍 Analyze Page';
        }
    }

    updateStatus(message, type = 'ready') {
        const statusText = document.querySelector('.status-text');
        const statusDot = document.querySelector('.status-dot');
        
        statusText.textContent = message;
        statusDot.className = `status-dot ${type}`;
    }

    updateCostDisplay() {
        document.getElementById('llmCost').textContent = `Cost: $${this.totalCost.toFixed(4)}`;
    }

    updateLastUpdate() {
        document.getElementById('lastUpdate').textContent = `Last update: ${new Date().toLocaleTimeString()}`;
    }

    updateUI() {
        this.updatePageInfo();
        this.updateAnalyzeButton();
        this.updateCostDisplay();
    }

    async applyAdaptation() {
        if (!this.selectedProfile || !this.currentTab) return;

        try {
            this.updateStatus('Generating adaptations...', 'warning');
            
            // Check if we can access this tab
            if (!this.canAccessTab(this.currentTab.url)) {
                this.updateStatus('Cannot adapt this page type', 'warning');
                return;
            }

            // First, try to inject content script if it's not already there
            try {
                // Check if content script is already injected by sending a ping
                await chrome.tabs.sendMessage(this.currentTab.id, { type: 'PING' });
            } catch (pingError) {
                // Content script not injected, inject it now
                console.log('Content script not found, injecting...');
                try {
                    await chrome.scripting.executeScript({
                        target: { tabId: this.currentTab.id },
                        files: ['content/content.js']
                    });
                    
                    // Also inject the CSS
                    await chrome.scripting.insertCSS({
                        target: { tabId: this.currentTab.id },
                        files: ['content/content.css']
                    });
                    
                    // Wait a moment for the content script to initialize
                    await new Promise(resolve => setTimeout(resolve, 500));
                    console.log('Content script injected successfully');
                } catch (injectError) {
                    console.error('Failed to inject content script:', injectError);
                    this.updateStatus('Failed to inject content script - try refreshing the page', 'error');
                    return;
                }
            }

            // Update status specifically for different profile types
            const statusMessage = this.selectedProfile.id === 'custom'
                ? 'Generating custom adaptations...'
                : `Generating ${this.selectedProfile.name} adaptations...`;
            this.updateStatus(statusMessage, 'warning');

            // Now send the adaptation message
            await chrome.tabs.sendMessage(this.currentTab.id, {
                type: 'APPLY_ADAPTATION',
                profile: this.selectedProfile
            });
            // Don't update status here - wait for ADAPTATION_APPLIED message

        } catch (error) {
            console.error('Failed to apply adaptation:', error);
            if (error.message.includes('Cannot access')) {
                this.updateStatus('Cannot adapt browser pages - try a regular website', 'error');
            } else {
                this.updateStatus('Adaptation failed - try refreshing the page', 'error');
            }
        }
    }

    async removeAdaptation() {
        if (!this.currentTab) return Promise.resolve();

        try {
            await chrome.tabs.sendMessage(this.currentTab.id, {
                type: 'REMOVE_ADAPTATION'
            });
            
            this.updateStatus('Adaptation removed', 'ready');
            return Promise.resolve();
        } catch (error) {
            console.error('Failed to remove adaptation:', error);
            return Promise.reject(error);
        }
    }

    async analyzePage() {
        if (!this.selectedProfile || !this.currentTab || this.isAnalyzing) return;

        // Check if this is a custom profile
        if (this.selectedProfile.id === 'custom') {
            this.updateStatus('Analysis not available for custom profiles. Use Apply instead.', 'warning');
            return;
        }

        this.isAnalyzing = true;
        this.updateAnalyzeButton();
        this.updateStatus('Analyzing page...', 'warning');

        try {
            // Send analysis request to background script
            const response = await chrome.runtime.sendMessage({
                type: 'ANALYZE_PAGE',
                tabId: this.currentTab.id,
                profile: this.selectedProfile
            });

            if (response && response.success) {
                this.updateStatus('Analysis complete', 'ready');
            } else {
                const errorMsg = response?.error || 'Analysis failed - check API key configuration';
                console.error('Analysis error:', errorMsg);
                throw new Error(errorMsg);
            }

        } catch (error) {
            console.error('Page analysis failed:', error);
            // More helpful error messages
            if (error.message.includes('API')) {
                this.updateStatus('Analysis failed - Please configure API key', 'error');
            } else if (error.message.includes('Could not establish connection')) {
                this.updateStatus('Analysis failed - Background service unavailable', 'error');
            } else {
                this.updateStatus(`Analysis failed: ${error.message}`, 'error');
            }
        } finally {
            this.isAnalyzing = false;
            this.updateAnalyzeButton();
            this.updateLastUpdate();
        }
    }

    onTabUpdated(data) {
        this.currentTab = data.tab;
        this.updateUI();
    }

    onAdaptationApplied(data) {
        this.updateStatus('Adaptation applied', 'ready');
        
        // Show applied adaptations
        const adaptationsSection = document.getElementById('adaptationsSection');
        const adaptationsList = document.getElementById('adaptationsList');
        
        if (data.adaptations && data.adaptations.length > 0) {
            adaptationsList.innerHTML = '';
            data.adaptations.forEach(adaptation => {
                const item = document.createElement('div');
                item.className = 'adaptation-item';
                item.innerHTML = `
                    <div class="adaptation-type">${adaptation.type.toUpperCase()}</div>
                    <div class="adaptation-description">${adaptation.description}</div>
                `;
                adaptationsList.appendChild(item);
            });
            adaptationsSection.style.display = 'block';
        }
    }

    onAdaptationFailed(data) {
        const { error, profile } = data;
        this.updateStatus(`Adaptation failed: ${error}`, 'error');
        
        // Clear any existing adaptations display
        const adaptationsSection = document.getElementById('adaptationsSection');
        const adaptationsList = document.getElementById('adaptationsList');
        
        adaptationsList.innerHTML = `
            <div class="adaptation-item error">
                <div class="adaptation-type">ERROR</div>
                <div class="adaptation-description">Failed to generate ${profile} adaptations: ${error}</div>
            </div>
        `;
        adaptationsSection.style.display = 'block';
        
        console.error(`Adaptation failed for ${profile}:`, error);
    }

    onMetricsUpdated(data) {
        if (!this.evaluationEnabled) return;

        const { metrics } = data;
        
        // Update metric values
        this.updateMetricValue('accessibilityScore', metrics.accessibility_score, '%');
        this.updateMetricValue('wcagScore', metrics.wcag_compliance_score || 0, '%');
        this.updateMetricValue('adaptationScore', metrics.adaptation_score || 0, '/2');
        this.updateMetricValue('complexityScore', metrics.visual_complexity_score, '%');

        // Show metrics section
        document.getElementById('metricsSection').style.display = 'block';

        // Update cost if provided
        if (data.cost) {
            this.totalCost += data.cost;
            this.updateCostDisplay();
            this.saveSettings();
        }
    }

    updateMetricValue(elementId, value, suffix = '') {
        const element = document.getElementById(elementId);
        if (!element) return;

        const numValue = parseFloat(value) || 0;
        element.textContent = `${numValue.toFixed(1)}${suffix}`;
        
        // Add color coding
        element.className = 'metric-value';
        if (numValue >= 80) {
            element.classList.add('good');
        } else if (numValue >= 60) {
            element.classList.add('warning');
        } else {
            element.classList.add('poor');
        }
    }

    onAnalysisComplete(data) {
        if (!this.evaluationEnabled) return;

        const { report } = data;
        const reportContent = document.getElementById('reportContent');
        
        if (report) {
            reportContent.innerHTML = this.formatReport(report);
            document.getElementById('reportSection').style.display = 'block';
        }
    }

    formatReport(report) {
        let html = '';
        
        if (report.accessibility_expert) {
            html += `<div class="report-section-title">Accessibility Analysis</div>`;
            html += `<div class="report-item">${report.accessibility_expert.detailed_reasoning || 'No details available'}</div>`;
        }

        if (report.ux_expert) {
            html += `<div class="report-section-title">UX Impact</div>`;
            html += `<div class="report-item">${report.ux_expert.user_journey_impact || 'No analysis available'}</div>`;
        }

        if (report.specific_improvements_noted && report.specific_improvements_noted.length > 0) {
            html += `<div class="report-section-title">Improvements Made</div>`;
            report.specific_improvements_noted.forEach(improvement => {
                html += `<div class="report-item">• ${improvement}</div>`;
            });
        }

        if (report.missed_opportunities_noted && report.missed_opportunities_noted.length > 0) {
            html += `<div class="report-section-title">Missed Opportunities</div>`;
            report.missed_opportunities_noted.forEach(opportunity => {
                html += `<div class="report-item">• ${opportunity}</div>`;
            });
        }

        return html || '<div class="report-item">No report data available</div>';
    }

    async exportReport() {
        try {
            const reportData = {
                timestamp: new Date().toISOString(),
                profile: this.selectedProfile,
                url: this.currentTab?.url,
                metrics: this.getCurrentMetrics(),
                adaptations: this.getCurrentAdaptations(),
                totalCost: this.totalCost
            };

            const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `ux-adapter-report-${Date.now()}.json`;
            a.click();
            
            URL.revokeObjectURL(url);
            
            this.updateStatus('Report exported', 'ready');
        } catch (error) {
            console.error('Failed to export report:', error);
            this.updateStatus('Export failed', 'error');
        }
    }

    getCurrentMetrics() {
        return {
            accessibility_score: parseFloat(document.getElementById('accessibilityScore').textContent) || 0,
            wcag_score: parseFloat(document.getElementById('wcagScore').textContent) || 0,
            adaptation_score: parseFloat(document.getElementById('adaptationScore').textContent) || 0,
            complexity_score: parseFloat(document.getElementById('complexityScore').textContent) || 0
        };
    }

    getCurrentAdaptations() {
        const adaptationItems = document.querySelectorAll('.adaptation-item');
        return Array.from(adaptationItems).map(item => ({
            type: item.querySelector('.adaptation-type').textContent,
            description: item.querySelector('.adaptation-description').textContent
        }));
    }

    // API Key Management Methods
    async saveApiKey() {
        const apiKeyInput = document.getElementById('apiKeyInput');
        const apiKey = apiKeyInput.value.trim();

        if (!apiKey) {
            this.updateApiStatus('Please enter an API key', 'error');
            return;
        }

        if (!apiKey.startsWith('sk-or-')) {
            this.updateApiStatus('API key should start with "sk-or-"', 'error');
            return;
        }

        try {
            // Save to storage
            await chrome.storage.sync.set({ openrouterApiKey: apiKey });
            
            // Initialize LLM client
            this.llmClient = new LLMClient(apiKey);
            
            // Send to background script
            await chrome.runtime.sendMessage({
                type: 'SET_API_KEY',
                apiKey: apiKey
            });

            this.updateApiStatus('API key saved successfully', 'success');
            this.updateAnalyzeButton();
            
            // Automatically load models after saving API key
            await this.loadAvailableModels();
            
        } catch (error) {
            console.error('Failed to save API key:', error);
            this.updateApiStatus('Failed to save API key', 'error');
        }
    }

    async testApiKey() {
        const apiKeyInput = document.getElementById('apiKeyInput');
        const apiKey = apiKeyInput.value.trim();

        if (!apiKey) {
            this.updateApiStatus('Please enter an API key to test', 'error');
            return;
        }

        this.updateApiStatus('Testing API key...', 'info');

        try {
            const testClient = new LLMClient(apiKey);
            
            // Simple test request
            const response = await testClient.getCompletion(
                'openai/gpt-4o-mini',
                [{ role: 'user', content: 'Hello, respond with just "OK"' }],
                10,
                'test'
            );

            if (response.response && response.response.choices) {
                this.updateApiStatus('API key is working!', 'success');
            } else {
                throw new Error('Invalid response format');
            }

        } catch (error) {
            console.error('API key test failed:', error);
            this.updateApiStatus('API key test failed', 'error');
        }
    }

    toggleApiKeyVisibility() {
        const apiKeyInput = document.getElementById('apiKeyInput');
        const toggleBtn = document.getElementById('toggleApiKeyVisibility');

        if (apiKeyInput.type === 'password') {
            apiKeyInput.type = 'text';
            toggleBtn.textContent = '🙈';
        } else {
            apiKeyInput.type = 'password';
            toggleBtn.textContent = '👁️';
        }
    }

    onApiKeyInput() {
        const apiKeyInput = document.getElementById('apiKeyInput');
        const apiKey = apiKeyInput.value.trim();

        if (apiKey.length === 0) {
            this.updateApiStatus('No API key configured', 'info');
        } else if (!apiKey.startsWith('sk-or-')) {
            this.updateApiStatus('API key should start with "sk-or-"', 'warning');
        } else if (apiKey.length < 20) {
            this.updateApiStatus('API key seems too short', 'warning');
        } else {
            this.updateApiStatus('API key format looks correct', 'success');
        }
    }

    updateApiStatus(message, type = 'info') {
        const apiStatus = document.getElementById('apiStatus');
        if (!apiStatus) return;
        
        // Update the text content directly since the HTML structure is simple
        apiStatus.textContent = message;
        apiStatus.className = `api-status ${type}`;
    }

    async loadApiKeyFromStorage() {
        try {
            const result = await chrome.storage.sync.get(['openrouterApiKey', 'selectedModel']);
            if (result.openrouterApiKey) {
                const apiKeyInput = document.getElementById('apiKeyInput');
                apiKeyInput.value = result.openrouterApiKey;
                this.llmClient = new LLMClient(result.openrouterApiKey);
                this.updateApiStatus('API key loaded from storage', 'success');
                this.updateAnalyzeButton();
                
                // Load available models
                await this.loadAvailableModels();
            } else {
                this.updateApiStatus('No API key configured', 'info');
            }
            
            // Set selected model
            if (result.selectedModel) {
                this.selectedModel = result.selectedModel;
                document.getElementById('modelSelect').value = result.selectedModel;
            }
        } catch (error) {
            console.error('Failed to load API key:', error);
            this.updateApiStatus('Failed to load API key', 'error');
        }
    }

    async loadAvailableModels() {
        try {
            const modelSelect = document.getElementById('modelSelect');
            modelSelect.innerHTML = '<option value="">Loading models...</option>';
            
            // Get API key from input or storage
            let apiKey = this.llmClient?.apiKey;
            if (!apiKey) {
                const apiKeyInput = document.getElementById('apiKeyInput');
                apiKey = apiKeyInput.value.trim();
            }
            
            if (!apiKey) {
                // Try to get from storage
                const result = await chrome.storage.sync.get(['openrouterApiKey']);
                apiKey = result.openrouterApiKey;
            }
            
            if (!apiKey) {
                this.updateModelSelect([]);
                modelSelect.innerHTML = '<option value="">Save API key first</option>';
                return;
            }
            
            const response = await fetch('https://openrouter.ai/api/v1/models', {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            this.availableModels = data.data || [];
            this.updateModelSelect(this.availableModels);
            
            // Clear any previous error status
            if (this.availableModels.length > 0) {
                this.updateApiStatus('Models loaded successfully', 'success');
            }
            
        } catch (error) {
            console.error('Failed to load models:', error);
            this.updateModelSelect([]);
            
            // More specific error messages
            if (error.message.includes('401')) {
                this.updateApiStatus('Invalid API key - cannot load models', 'error');
            } else if (error.message.includes('403')) {
                this.updateApiStatus('API key lacks permission to list models', 'error');
            } else {
                this.updateApiStatus('Failed to load models - check connection', 'warning');
            }
        }
    }

    updateModelSelect(models) {
        const modelSelect = document.getElementById('modelSelect');
        
        if (models.length === 0) {
            modelSelect.innerHTML = '<option value="">No models available</option>';
            return;
        }

        // Group models by provider
        const providers = {};
        models.forEach(model => {
            const provider = model.id.split('/')[0];
            if (!providers[provider]) {
                providers[provider] = [];
            }
            providers[provider].push(model);
        });

        modelSelect.innerHTML = '<option value="">Choose a model...</option>';

        // Add popular models first
        const popularModels = [
            'openai/gpt-4o-mini',
            'openai/gpt-4o',
            'anthropic/claude-3.5-sonnet',
            'google/gemini-pro',
            'meta-llama/llama-3.1-8b-instruct'
        ];

        const popularGroup = document.createElement('optgroup');
        popularGroup.label = '🌟 Popular Models';
        
        popularModels.forEach(modelId => {
            const model = models.find(m => m.id === modelId);
            if (model) {
                const option = document.createElement('option');
                option.value = model.id;
                const price = parseFloat(model.pricing?.prompt) || 0;
                option.textContent = `${model.name} ($${price.toFixed(6)}/1K tokens)`;
                popularGroup.appendChild(option);
            }
        });
        
        if (popularGroup.children.length > 0) {
            modelSelect.appendChild(popularGroup);
        }

        // Add all models grouped by provider
        Object.keys(providers).sort().forEach(provider => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = provider.charAt(0).toUpperCase() + provider.slice(1);
            
            providers[provider]
                .sort((a, b) => a.name.localeCompare(b.name))
                .forEach(model => {
                    const option = document.createElement('option');
                    option.value = model.id;
                    const price = parseFloat(model.pricing?.prompt) || 0;
                    option.textContent = `${model.name} ($${price.toFixed(6)}/1K tokens)`;
                    optgroup.appendChild(option);
                });
            
            modelSelect.appendChild(optgroup);
        });

        // Set the selected model if it exists
        if (this.selectedModel) {
            modelSelect.value = this.selectedModel;
        }
    }

    onModelSelected(modelId) {
        this.selectedModel = modelId;
        
        // Save to storage
        chrome.storage.sync.set({ selectedModel: modelId });
        
        // Send to background script
        chrome.runtime.sendMessage({
            type: 'SET_SELECTED_MODEL',
            model: modelId
        });

        // Update LLM client if available
        if (this.llmClient) {
            this.llmClient.defaultModel = modelId;
        }

        console.log('Selected model:', modelId);
    }

    async applyChanges() {
        if (!this.selectedProfile || !this.currentTab) {
            this.updateStatus('No profile selected or tab available', 'warning');
            return;
        }

        if (!this.adaptationEnabled) {
            this.updateStatus('Adaptation is disabled', 'warning');
            return;
        }

        this.updateStatus('Applying changes...', 'warning');
        
        try {
            // Remove existing adaptations first
            await this.removeAdaptation();
            
            // Wait a moment
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Apply new adaptations
            await this.applyAdaptation();
            
        } catch (error) {
            console.error('Failed to apply changes:', error);
            this.updateStatus('Failed to apply changes', 'error');
        }
    }

    onCustomModeToggle(enabled) {
        this.customModeEnabled = enabled;
        
        if (enabled) {
            this.showCustomInstructions();
            // Automatically select Custom profile
            this.selectCustomProfile();
        } else {
            this.hideCustomInstructions();
            // Clear custom profile selection
            document.getElementById('uxProfileSelect').value = '';
            this.selectedProfile = null;
            this.updateProfileInfo();
        }
        
        this.updateAnalyzeButton();
        this.saveCustomSettings();
    }

    onCustomInstructionsInput(value) {
        this.customInstructions = value;
        this.saveCustomSettings();
        
        // Update the custom profile if it exists
        if (this.customModeEnabled) {
            this.updateCustomProfile();
        }
    }

    showCustomInstructions() {
        const container = document.getElementById('customInstructionsContainer');
        if (container) {
            container.style.display = 'block';
        }
    }

    hideCustomInstructions() {
        const container = document.getElementById('customInstructionsContainer');
        if (container) {
            container.style.display = 'none';
        }
    }

    selectCustomProfile() {
        // Check if Custom profile exists, if not create it
        let customProfile = this.uxProfiles.find(p => p.id === 'custom');
        
        if (!customProfile) {
            customProfile = {
                id: 'custom',
                name: 'Custom Instructions',
                category: 'Custom',
                description: 'User-defined accessibility requirements',
                recommended_actions: 'Apply custom adaptations based on user instructions',
                custom_instructions: this.customInstructions
            };
            this.uxProfiles.push(customProfile);
            this.populateProfileDropdown();
        }
        
        // Select the custom profile
        document.getElementById('uxProfileSelect').value = 'custom';
        this.onProfileSelected('custom');
    }

    updateCustomProfile() {
        let customProfile = this.uxProfiles.find(p => p.id === 'custom');
        if (customProfile) {
            customProfile.custom_instructions = this.customInstructions;
            // Update the selected profile if it's the custom one
            if (this.selectedProfile && this.selectedProfile.id === 'custom') {
                this.selectedProfile.custom_instructions = this.customInstructions;
            }
        }
    }

    async saveCustomSettings() {
        try {
            await chrome.storage.sync.set({
                customModeEnabled: this.customModeEnabled,
                customInstructions: this.customInstructions
            });
        } catch (error) {
            console.error('Failed to save custom settings:', error);
        }
    }

    initSpeechRecognition() {
        try {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                console.warn('Speech recognition not supported');
                return;
            }

            this.speechRecognition = new SpeechRecognition();
            this.speechRecognition.continuous = true;
            this.speechRecognition.interimResults = false; // Only get final results
            this.speechRecognition.lang = 'en-US';
            this.speechRecognition.maxAlternatives = 1;

        this.speechRecognition.onstart = () => {
            console.log('Speech recognition started');
            this.isRecording = true;
            const speechButton = document.getElementById('speechToTextButton');
            if (speechButton) {
                speechButton.classList.add('recording');
            }
        };

        this.speechRecognition.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) {
                    transcript += event.results[i][0].transcript + ' ';
                }
            }
            
            if (transcript) {
                const textarea = document.getElementById('customInstructionsInput');
                if (textarea) {
                    const currentText = textarea.value;
                    textarea.value = currentText + (currentText ? ' ' : '') + transcript;
                    this.onCustomInstructionsInput(textarea.value);
                }
            }
        };

        this.speechRecognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.stopSpeechRecognition();
            this.updateStatus(`Speech recognition error: ${event.error}`, 'error');
        };

        this.speechRecognition.onend = () => {
            console.log('Speech recognition ended');
            this.isRecording = false;
            const speechButton = document.getElementById('speechToTextButton');
            if (speechButton) {
                speechButton.classList.remove('recording');
            }
        };

            console.log('Speech recognition initialized successfully');
        } catch (error) {
            console.error('Failed to initialize speech recognition:', error);
            this.speechRecognition = null;
        }
    }

    applyCustomInstructions() {
        if (!this.customInstructions || this.customInstructions.trim() === '') {
            this.updateStatus('Please enter custom instructions first', 'warning');
            return;
        }

        if (!this.customModeEnabled) {
            this.updateStatus('Please enable Custom Instructions Mode first', 'warning');
            return;
        }

        // Ensure custom profile is selected and up to date
        this.updateCustomProfile();
        
        // Apply the adaptation with the custom profile
        if (this.adaptationEnabled) {
            this.updateStatus('Applying custom adaptations...', 'warning');
            this.applyAdaptation();
        } else {
            // Enable adaptation and apply
            document.getElementById('adaptationToggle').checked = true;
            this.onAdaptationToggle(true);
            this.updateStatus('Applying custom adaptations...', 'warning');
            this.applyAdaptation();
        }
    }

    toggleSpeechRecognition() {
        // Chrome extensions' sidepanels cannot use Web Speech API due to security restrictions
        // This is a known limitation that cannot be worked around
        
        // Immediately inform the user
        this.updateStatus('Voice input is not available in extension sidepanels (Chrome limitation)', 'info');
        
        // Disable the button to prevent further attempts
        const speechButton = document.getElementById('speechToTextButton');
        if (speechButton && !speechButton.disabled) {
            speechButton.disabled = true;
            speechButton.style.opacity = '0.5';
            speechButton.title = 'Voice input not available in sidepanel (Chrome limitation)';
            speechButton.setAttribute('aria-label', 'Voice input not available in sidepanel');
        }
        
        // Show helpful guidance in the textarea
        const textarea = document.getElementById('customInstructionsInput');
        if (textarea && !textarea.value) {
            textarea.placeholder =
                '⚠️ Voice input is not available in Chrome extension sidepanels.\n\n' +
                'Please type your accessibility requirements directly.\n\n' +
                'Examples:\n' +
                '• "Increase font size to 150% and add more spacing"\n' +
                '• "Use dark mode with yellow text for better visibility"\n' +
                '• "Remove animations and simplify the layout"\n' +
                '• "Make clickable areas larger for motor impairments"';
        }
        
        console.log('Speech recognition not available in Chrome extension sidepanel context');
    }

    startSpeechRecognition() {
        // Chrome extensions' sidepanels have known limitations with Web Speech API
        // This is a Chrome security restriction that cannot be bypassed
        console.warn('Speech recognition not available in Chrome extension sidepanels');
        
        // Update UI to inform user
        const speechButton = document.getElementById('speechToTextButton');
        if (speechButton) {
            speechButton.disabled = true;
            speechButton.style.opacity = '0.5';
            speechButton.title = 'Voice input not available in sidepanel (Chrome limitation)';
            speechButton.setAttribute('aria-label', 'Voice input not available in sidepanel');
        }
        
        // Show helpful message in textarea
        const textarea = document.getElementById('customInstructionsInput');
        if (textarea) {
            const currentValue = textarea.value;
            if (!currentValue) {
                textarea.placeholder =
                    '⚠️ Voice input is not available in Chrome extension sidepanels due to security restrictions.\n\n' +
                    'Please type your accessibility requirements directly.\n\n' +
                    'Examples:\n' +
                    '• "Make text 200% larger with high contrast"\n' +
                    '• "Use dark mode with yellow text"\n' +
                    '• "Remove all animations and simplify layout"\n' +
                    '• "Add dyslexia-friendly fonts and spacing"';
            }
        }
        
        // Update status to inform user
        this.updateStatus('Voice input unavailable in sidepanel - please type your instructions', 'info');
        
        // Log for debugging
        console.log('Speech recognition blocked: Chrome sidepanel security restriction');
    }

    showMicrophoneHelp() {
        // Add a helpful message in the custom instructions area
        const textarea = document.getElementById('customInstructionsInput');
        if (textarea && !textarea.value) {
            textarea.placeholder = 'Microphone access denied.\n\nTo enable:\n1. Click the extension icon in toolbar\n2. Right-click and select "Manage Extension"\n3. Enable "Allow access to file URLs" if needed\n4. Check browser microphone permissions\n\nOr type your instructions here...';
        }
    }

    stopSpeechRecognition() {
        if (this.speechRecognition && this.isRecording) {
            this.speechRecognition.stop();
            this.updateStatus('Speech recognition stopped', 'ready');
        }
    }

    // Helper methods
    canAccessTab(url) {
        // Check if we can access this tab (content scripts auto-injected via manifest)
        const restrictedProtocols = ['chrome:', 'chrome-extension:', 'moz-extension:', 'edge:', 'about:'];
        return !restrictedProtocols.some(protocol => url.startsWith(protocol));
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SidePanelController();
});
