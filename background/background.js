/**
 * Background Service Worker for UX Accessibility Adapter
 * Handles LLM communication, state management, and coordination
 */

// Import LLM client
importScripts('../lib/llm-client.js');

class BackgroundService {
    constructor() {
        this.llmClient = null;
        this.activeAnalyses = new Map();
        this.llmLoggingEnabled = false;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadApiKey();
    }

    setupEventListeners() {
        // Extension installation
        chrome.runtime.onInstalled.addListener((details) => {
            this.onInstalled(details);
        });

        // Tab updates
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            this.onTabUpdated(tabId, changeInfo, tab);
        });

        // Message handling
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleMessage(message, sender, sendResponse);
            return true; // Keep message channel open for async responses
        });

        // Side panel setup
        try {
            chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
        } catch (error) {
            console.log('Side panel API not available:', error);
        }
    }

    async loadApiKey() {
        try {
            const result = await chrome.storage.sync.get(['openrouterApiKey', 'selectedModel']);
            if (result.openrouterApiKey) {
                console.log('Loading API key from storage...');
                this.llmClient = new LLMClient(result.openrouterApiKey);
                if (result.selectedModel) {
                    this.llmClient.defaultModel = result.selectedModel;
                }
                console.log('LLM client initialized from storage');
                return true;
            } else {
                console.log('No API key found in storage');
                return false;
            }
        } catch (error) {
            console.error('Failed to load API key:', error);
            return false;
        }
    }

    onInstalled(details) {
        if (details.reason === 'install') {
            console.log('Extension installed successfully');
            // Could open a welcome tab here if needed
        }
    }

    async onTabUpdated(tabId, changeInfo, tab) {
        if (changeInfo.status === 'complete' && tab.url) {
            // Notify side panel about tab update
            this.sendMessageToSidePanel({
                type: 'TAB_UPDATED',
                data: { tab }
            });

            // Check if auto-adaptation is enabled and apply adaptations
            await this.checkAndApplyAutoAdaptation(tabId, tab);
        }
    }

    async checkAndApplyAutoAdaptation(tabId, tab) {
        try {
            // Get current settings from storage
            const result = await chrome.storage.sync.get([
                'adaptationEnabled',
                'selectedProfile',
                'openrouterApiKey',
                'customModeEnabled',
                'customInstructions'
            ]);

            // Only auto-apply if adaptation is enabled and we have a profile and API key
            if (!result.adaptationEnabled || !result.selectedProfile || !result.openrouterApiKey) {
                return;
            }

            // Skip restricted URLs
            if (!this.canAccessTab(tab.url)) {
                return;
            }

            console.log(`🔄 Auto-applying adaptations for profile: ${result.selectedProfile} on ${tab.url}`);

            // Load the profile data
            let profile;
            
            // Check if custom mode is enabled and create custom profile
            if (result.customModeEnabled && result.selectedProfile === 'custom') {
                profile = {
                    id: 'custom',
                    name: 'Custom Instructions',
                    category: 'Custom',
                    description: 'User-defined accessibility requirements',
                    recommended_actions: 'Apply custom adaptations based on user instructions',
                    custom_instructions: result.customInstructions
                };
            } else {
                const profilesResponse = await fetch(chrome.runtime.getURL('assets/ux-profiles.json'));
                const profilesData = await profilesResponse.json();
                profile = profilesData.profiles.find(p => p.id === result.selectedProfile);
            }

            if (!profile) {
                console.error('Selected profile not found:', result.selectedProfile);
                return;
            }

            // Wait a moment for the page to fully load
            await this.sleep(1000);

            // Try to get page content and apply adaptations
            try {
                const pageContent = await this.getTabPageContent(tabId);
                
                // Send adaptation request to content script
                await chrome.tabs.sendMessage(tabId, {
                    type: 'APPLY_ADAPTATION',
                    profile: profile
                });

                console.log(`✅ Auto-applied ${profile.name} adaptations to ${tab.url}`);

            } catch (contentScriptError) {
                // Content script not available, try to inject it first
                console.log('Content script not available, injecting...');
                
                try {
                    await chrome.scripting.executeScript({
                        target: { tabId },
                        files: ['content/content.js']
                    });

                    await chrome.scripting.insertCSS({
                        target: { tabId },
                        files: ['content/content.css']
                    });

                    // Wait a moment for content script to initialize
                    await this.sleep(500);

                    // Try again
                    await chrome.tabs.sendMessage(tabId, {
                        type: 'APPLY_ADAPTATION',
                        profile: profile
                    });

                    console.log(`✅ Auto-applied ${profile.name} adaptations to ${tab.url} (after injection)`);

                } catch (injectionError) {
                    console.error('Failed to inject content script and apply adaptations:', injectionError);
                }
            }

        } catch (error) {
            console.error('Auto-adaptation failed:', error);
        }
    }

    canAccessTab(url) {
        // Check if we can inject content scripts into this tab
        const restrictedProtocols = ['chrome:', 'chrome-extension:', 'moz-extension:', 'edge:', 'about:', 'file:'];
        return !restrictedProtocols.some(protocol => url.startsWith(protocol));
    }

    async handleMessage(message, sender, sendResponse) {
        try {
            switch (message.type) {
                case 'ANALYZE_PAGE':
                    await this.handleAnalyzePage(message, sender, sendResponse);
                    break;
                case 'GENERATE_ADAPTATIONS':
                    await this.handleGenerateAdaptations(message, sender, sendResponse);
                    break;
                case 'GET_API_KEY_STATUS':
                    sendResponse({ hasApiKey: !!this.llmClient });
                    break;
                case 'SET_API_KEY':
                    await this.handleSetApiKey(message, sendResponse);
                    break;
                case 'SET_LLM_LOGGING':
                    this.handleSetLlmLogging(message, sendResponse);
                    break;
                case 'SET_SELECTED_MODEL':
                    this.handleSetSelectedModel(message, sendResponse);
                    break;
                case 'INJECT_JS':
                    await this.handleInjectJS(message, sender, sendResponse);
                    break;
                case 'CAPTURE_SCREENSHOT':
                    await this.handleCaptureScreenshot(message, sendResponse);
                    break;
                case 'GET_PAGE_CONTENT':
                    await this.handleGetPageContent(message, sendResponse);
                    break;
                default:
                    sendResponse({ error: 'Unknown message type' });
            }
        } catch (error) {
            console.error('Error handling message:', error);
            sendResponse({ error: error.message });
        }
    }

    async handleGenerateAdaptations(message, sender, sendResponse) {
        const { profile, pageInfo } = message;
        
        console.log('handleGenerateAdaptations called with:', { profile: profile?.name, url: pageInfo?.url });
        
        // Check if this is a custom profile with custom instructions
        const isCustomProfile = profile?.id === 'custom' && profile?.custom_instructions;
        if (isCustomProfile) {
            console.log('Custom profile detected with instructions:', profile.custom_instructions);
        }
        
        // Try to load API key if client not initialized
        if (!this.llmClient) {
            console.log('LLM client not initialized, attempting to load API key...');
            await this.loadApiKey();
        }
        
        // Check again after loading
        if (!this.llmClient) {
            console.error('No LLM client available after attempting to load API key');
            sendResponse({ success: false, error: 'No API key configured. Please save your OpenRouter API key in the extension settings.' });
            return;
        }

        try {
            console.log(`Generating LLM adaptations for profile: ${profile.name}`);
            
            // Get screenshot of current tab
            console.log('Capturing screenshot...');
            const screenshot = await this.captureTabScreenshot(sender.tab.id);
            console.log('Screenshot captured, length:', screenshot ? screenshot.length : 'null');
            
            // Generate adaptations using LLM client method
            console.log('Calling LLM client generateUXAdaptations...');
            
            // Log LLM communication if enabled
            if (this.llmLoggingEnabled) {
                console.group('🔍 LLM COMMUNICATION LOG');
                console.log('📋 PROFILE SELECTED:', profile.name);
                console.log('🌐 PAGE URL:', pageInfo.url);
                console.log('📄 PAGE HTML LENGTH:', pageInfo.html?.length || 0);
                console.log('📸 SCREENSHOT LENGTH:', screenshot?.length || 0);
                console.log('⚙️ PROFILE DETAILS:', {
                    name: profile.name,
                    category: profile.category,
                    description: profile.description,
                    recommended_actions: profile.recommended_actions
                });
                console.log('🚀 SENDING REQUEST TO LLM...');

                // Also log to page console for visibility
                await chrome.scripting.executeScript({
                    target: { tabId: sender.tab.id },
                    func: (profileName, url, htmlLength, screenshotLength, profileDetails) => {
                        console.group('🔍 PersonaLayer_WebAssist - LLM COMMUNICATION LOG');
                        console.log('📋 PROFILE SELECTED:', profileName);
                        console.log('🌐 PAGE URL:', url);
                        console.log('📄 PAGE HTML LENGTH:', htmlLength);
                        console.log('📸 SCREENSHOT LENGTH:', screenshotLength);
                        console.log('⚙️ PROFILE DETAILS:', profileDetails);
                        console.log('🚀 SENDING REQUEST TO LLM...');
                    },
                    args: [
                        profile.name,
                        pageInfo.url,
                        pageInfo.html?.length || 0,
                        screenshot?.length || 0,
                        {
                            name: profile.name,
                            category: profile.category,
                            description: profile.description,
                            recommended_actions: profile.recommended_actions
                        }
                    ]
                });
            }
            
            // Pass custom instructions to LLM if available
            const adaptationResult = isCustomProfile
                ? await this.llmClient.generateCustomAdaptations(
                    profile.custom_instructions,
                    pageInfo.url,
                    screenshot,
                    pageInfo.html
                  )
                : await this.llmClient.generateUXAdaptations(
                    profile,
                    pageInfo.url,
                    screenshot,
                    pageInfo.html
                  );
            
            // Log LLM response if enabled
            if (this.llmLoggingEnabled) {
                console.log('✅ LLM RESPONSE RECEIVED:', adaptationResult);
                console.log('💰 REQUEST COST:', adaptationResult.metrics?.cost || 'Unknown');
                console.log('🔤 TOKENS USED:', {
                    prompt: adaptationResult.metrics?.prompt_tokens || 0,
                    completion: adaptationResult.metrics?.completion_tokens || 0,
                    total: adaptationResult.metrics?.total_tokens || 0
                });
                console.groupEnd();

                // Also log response to page console
                await chrome.scripting.executeScript({
                    target: { tabId: sender.tab.id },
                    func: (result, cost, tokens) => {
                        console.log('✅ LLM RESPONSE RECEIVED:', result);
                        console.log('💰 REQUEST COST:', cost);
                        console.log('🔤 TOKENS USED:', tokens);
                        console.log('📝 GENERATED CSS:', result.css ? 'Yes' : 'No');
                        console.log('⚡ GENERATED JS:', result.js ? 'Yes' : 'No');
                        console.groupEnd();
                    },
                    args: [
                        adaptationResult.result || adaptationResult,
                        adaptationResult.metrics?.cost || 'Unknown',
                        {
                            prompt: adaptationResult.metrics?.prompt_tokens || 0,
                            completion: adaptationResult.metrics?.completion_tokens || 0,
                            total: adaptationResult.metrics?.total_tokens || 0
                        }
                    ]
                });
            }
            
            console.log('Adaptation result:', adaptationResult);
            
            const adaptations = [];
            
            // Extract result from LLM client response
            const result = adaptationResult.result || adaptationResult;
            
            if (result.css) {
                adaptations.push({
                    type: 'css',
                    code: result.css,
                    description: result.css_purpose || `CSS adaptations for ${profile.name}`
                });
            }
            
            if (result.js) {
                adaptations.push({
                    type: 'js',
                    code: result.js,
                    description: result.js_purpose || `JavaScript adaptations for ${profile.name}`
                });
            }

            console.log(`Generated ${adaptations.length} adaptations for ${profile.name}`);
            sendResponse({ success: true, adaptations });

        } catch (error) {
            console.error('Failed to generate adaptations:', error);
            console.error('Error stack:', error.stack);
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleAnalyzePage(message, sender, sendResponse) {
        const { tabId, profile } = message;
        
        if (!this.llmClient) {
            sendResponse({ success: false, error: 'No API key configured' });
            return;
        }

        if (this.activeAnalyses.has(tabId)) {
            sendResponse({ success: false, error: 'Analysis already in progress for this tab' });
            return;
        }

        try {
            this.activeAnalyses.set(tabId, { profile, startTime: Date.now() });
            
            // Get current page content and screenshot (analyze current state, don't modify)
            const [screenshot, pageContent] = await Promise.all([
                this.captureTabScreenshot(tabId),
                this.getTabPageContent(tabId)
            ]);

            // Analyze current page metrics (without applying any adaptations)
            const currentMetrics = await this.analyzePageMetrics(screenshot, pageContent.html);
            
            // Generate a report on the current state and potential improvements
            const analysisReport = await this.generateAnalysisReport(profile, pageContent.url, screenshot, pageContent.html);

            // Send results to side panel
            this.sendMessageToSidePanel({
                type: 'METRICS_UPDATED',
                data: {
                    metrics: {
                        ...currentMetrics.result,
                        wcag_compliance_score: analysisReport.result.accessibility_expert?.wcag_compliance_score || 0,
                        adaptation_score: analysisReport.result.adaptation_score || 0
                    },
                    cost: currentMetrics.metrics.cost + analysisReport.metrics.cost
                }
            });

            this.sendMessageToSidePanel({
                type: 'ANALYSIS_COMPLETE',
                data: {
                    report: analysisReport.result,
                    adaptations: [] // No adaptations applied during analysis
                }
            });

            sendResponse({ success: true });

        } catch (error) {
            console.error('Page analysis failed:', error);
            sendResponse({ success: false, error: error.message });
        } finally {
            this.activeAnalyses.delete(tabId);
        }
    }

    async handleSetApiKey(message, sendResponse) {
        try {
            const { apiKey } = message;
            console.log('Setting API key in background script...');
            await chrome.storage.sync.set({ openrouterApiKey: apiKey });
            this.llmClient = new LLMClient(apiKey);
            console.log('LLM client initialized with new API key');
            sendResponse({ success: true });
        } catch (error) {
            console.error('Failed to set API key:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    handleSetLlmLogging(message, sendResponse) {
        try {
            const { enabled } = message;
            this.llmLoggingEnabled = enabled;
            console.log(`🔍 LLM Logging ${enabled ? 'ENABLED' : 'DISABLED'} in background script`);
            sendResponse({ success: true });
        } catch (error) {
            sendResponse({ success: false, error: error.message });
        }
    }

    handleSetSelectedModel(message, sendResponse) {
        try {
            const { model } = message;
            if (this.llmClient) {
                this.llmClient.defaultModel = model;
                console.log(`🤖 Selected model updated to: ${model}`);
            }
            sendResponse({ success: true });
        } catch (error) {
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleInjectJS(message, sender, sendResponse) {
        try {
            const { jsCode, description } = message;
            const tabId = sender.tab.id;
            
            console.log(`Injecting JS adaptation via background script: ${description}`);
            
            // Use chrome.scripting API to inject JavaScript directly
            // This bypasses CSP restrictions completely by executing in the main world
            await chrome.scripting.executeScript({
                target: { tabId },
                world: 'MAIN', // Execute in main world to bypass CSP
                func: (code, desc) => {
                    try {
                        console.log('Executing UX adaptation JS:', desc);
                        // Use Function constructor instead of eval to avoid CSP issues
                        const adaptationFunction = new Function(code);
                        adaptationFunction();
                        console.log('Successfully executed UX adaptation JS:', desc);
                    } catch (error) {
                        console.error('Error executing UX adaptation JS:', error);
                        console.error('JS Code that failed:', code);
                    }
                },
                args: [jsCode, description]
            });
            
            sendResponse({ success: true });
        } catch (error) {
            console.error('Failed to inject JS via background script:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleCaptureScreenshot(message, sendResponse) {
        try {
            const { tabId } = message;
            const screenshot = await this.captureTabScreenshot(tabId);
            sendResponse({ success: true, screenshot });
        } catch (error) {
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleGetPageContent(message, sendResponse) {
        try {
            const { tabId } = message;
            const content = await this.getTabPageContent(tabId);
            sendResponse({ success: true, content });
        } catch (error) {
            sendResponse({ success: false, error: error.message });
        }
    }

    async captureTabScreenshot(tabId) {
        return new Promise((resolve, reject) => {
            chrome.tabs.captureVisibleTab(null, { format: 'png', quality: 90 }, (dataUrl) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(dataUrl);
                }
            });
        });
    }

    async getTabPageContent(tabId) {
        const results = await chrome.scripting.executeScript({
            target: { tabId },
            func: () => {
                return {
                    url: window.location.href,
                    title: document.title,
                    html: document.documentElement.outerHTML,
                    text: document.body.innerText || '',
                    elementCount: document.querySelectorAll('*').length,
                    interactiveElementCount: document.querySelectorAll('a, button, input, select, textarea, [tabindex], [onclick]').length
                };
            }
        });

        return results[0].result;
    }

    async analyzePageMetrics(screenshot, html) {
        if (!this.llmClient) {
            throw new Error('LLM client not initialized');
        }

        return await this.llmClient.analyzeHomepageMetrics(html, screenshot);
    }

    async generateAdaptations(profile, url, screenshot, html) {
        if (!this.llmClient) {
            throw new Error('LLM client not initialized');
        }

        const { result, metrics } = await this.llmClient.generateUXAdaptations(profile, url, screenshot, html);
        
        const adaptations = [];
        
        if (result.css) {
            adaptations.push({
                type: 'css',
                code: result.css,
                description: result.css_purpose
            });
        }
        
        if (result.js) {
            adaptations.push({
                type: 'js',
                code: result.js,
                description: result.js_purpose
            });
        }

        return { adaptations, metrics };
    }

    async applyAdaptationsToTab(tabId, adaptations) {
        for (const adaptation of adaptations.adaptations) {
            try {
                if (adaptation.type === 'css') {
                    await chrome.scripting.insertCSS({
                        target: { tabId },
                        css: adaptation.code
                    });
                } else if (adaptation.type === 'js') {
                    await chrome.scripting.executeScript({
                        target: { tabId },
                        func: (code) => {
                            try {
                                eval(code);
                            } catch (error) {
                                console.error('Error executing adaptation JS:', error);
                            }
                        },
                        args: [adaptation.code]
                    });
                }
            } catch (error) {
                console.error(`Failed to apply ${adaptation.type} adaptation:`, error);
            }
        }

        // Notify side panel about applied adaptations
        this.sendMessageToSidePanel({
            type: 'ADAPTATION_APPLIED',
            data: { adaptations: adaptations.adaptations }
        });
    }


    async generateAnalysisReport(profile, url, screenshot, html) {
        if (!this.llmClient) {
            throw new Error('LLM client not initialized');
        }

        // Generate an analysis report without applying adaptations
        return await this.llmClient.generateAnalysisReport(profile, url, screenshot, html);
    }

    async generateVisualComparison(baselineScreenshot, adaptedScreenshot, baselineHtml, adaptedHtml, profileName) {
        if (!this.llmClient) {
            throw new Error('LLM client not initialized');
        }

        return await this.llmClient.generateVisualComparison(
            baselineScreenshot, adaptedScreenshot,
            baselineHtml, adaptedHtml,
            profileName
        );
    }

    async sendMessageToSidePanel(message) {
        try {
            // Get all tabs and send message to side panel
            const tabs = await chrome.tabs.query({});
            for (const tab of tabs) {
                try {
                    await chrome.runtime.sendMessage(message);
                    break; // Message sent successfully
                } catch (error) {
                    // Side panel might not be open, continue
                }
            }
        } catch (error) {
            console.error('Failed to send message to side panel:', error);
        }
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize background service
new BackgroundService();
