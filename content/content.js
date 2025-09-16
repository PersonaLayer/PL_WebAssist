/**
 * Content Script for UX Accessibility Adapter
 * Handles page analysis and adaptation injection
 */

class ContentScriptController {
    constructor() {
        this.appliedAdaptations = [];
        this.adaptationStyleId = 'ux-adapter-styles';
        this.isAdaptationActive = false;
        this.init();
    }

    init() {
        this.setupMessageListener();
        this.observePageChanges();
        console.log('UX Accessibility Adapter content script loaded');
    }

    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.type) {
                case 'PING':
                    // Simple ping to check if content script is loaded
                    sendResponse({ success: true, message: 'Content script is active' });
                    break;
                case 'APPLY_ADAPTATION':
                    this.applyAdaptation(message.profile);
                    sendResponse({ success: true });
                    break;
                case 'REMOVE_ADAPTATION':
                    this.removeAdaptation();
                    sendResponse({ success: true });
                    break;
                case 'GET_PAGE_INFO':
                    sendResponse(this.getPageInfo());
                    break;
                case 'CAPTURE_PAGE_STATE':
                    sendResponse(this.capturePageState());
                    break;
                default:
                    sendResponse({ error: 'Unknown message type' });
            }
            return true; // Keep message channel open for async responses
        });
    }

    observePageChanges() {
        // Observe DOM changes to reapply adaptations if needed
        const observer = new MutationObserver((mutations) => {
            if (this.isAdaptationActive) {
                // Check if our adaptation styles are still present
                const styleElement = document.getElementById(this.adaptationStyleId);
                if (!styleElement && this.appliedAdaptations.length > 0) {
                    // Reapply adaptations if they were removed
                    this.reapplyAdaptations();
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: false
        });
    }

    async applyAdaptation(profile) {
        try {
            console.log('Applying adaptation for profile:', profile.name);
            
            // Remove any existing adaptations first
            this.removeAdaptation();
            
            // Get page information
            const pageInfo = this.getPageInfo();
            
            // Request adaptations from background script
            const response = await chrome.runtime.sendMessage({
                type: 'GENERATE_ADAPTATIONS',
                profile: profile,
                pageInfo: pageInfo
            });

            if (response.success && response.adaptations) {
                console.log('Received adaptations:', response.adaptations);
                
                // Apply each adaptation
                for (const adaptation of response.adaptations) {
                    await this.applyAdaptationCode(adaptation);
                }
                
                this.currentProfile = profile;
                this.isAdaptationActive = true;
                
                // Notify side panel of successful adaptation AFTER LLM response and application
                chrome.runtime.sendMessage({
                    type: 'ADAPTATION_APPLIED',
                    data: { 
                        adaptations: response.adaptations,
                        profile: profile.name 
                    }
                });
                
                console.log(`✅ Successfully applied ${response.adaptations.length} adaptations for ${profile.name}`);
            } else {
                throw new Error(response.error || 'Failed to generate adaptations');
            }
            
        } catch (error) {
            console.error('Failed to apply adaptation:', error);
            
            // Notify side panel of failure
            chrome.runtime.sendMessage({
                type: 'ADAPTATION_FAILED',
                data: { 
                    error: error.message,
                    profile: profile.name 
                }
            });
        }
    }

    async applyAdaptationCode(adaptation) {
        this.appliedAdaptations.push(adaptation);
        
        if (adaptation.type === 'css') {
            this.injectCSS(adaptation.code, adaptation.description);
        } else if (adaptation.type === 'js') {
            this.injectJS(adaptation.code, adaptation.description);
        }
    }

    injectCSS(cssCode, description) {
        // Remove existing style element if it exists
        const existingStyle = document.getElementById(this.adaptationStyleId);
        if (existingStyle) {
            existingStyle.remove();
        }

        // Create new style element
        const styleElement = document.createElement('style');
        styleElement.id = this.adaptationStyleId;
        styleElement.textContent = `
            /* UX Accessibility Adapter - ${description} */
            ${cssCode}
        `;

        // Insert at the end of head to ensure high priority
        document.head.appendChild(styleElement);
        
        console.log('Applied CSS adaptation:', description);
    }

    injectJS(jsCode, description) {
        try {
            console.log('Executing UX adaptation:', description);
            
            // Send JS code to background script for injection via scripting API
            // This avoids CSP restrictions that apply to content scripts
            chrome.runtime.sendMessage({
                type: 'INJECT_JS',
                jsCode: jsCode,
                description: description
            }).then(response => {
                if (response.success) {
                    console.log('Applied JS adaptation:', description);
                } else {
                    console.error('Failed to inject JS adaptation:', response.error);
                }
            }).catch(error => {
                console.error('Failed to send JS injection request:', error);
            });

        } catch (error) {
            console.error('Failed to inject JS adaptation:', error);
        }
    }

    removeAdaptation() {
        // Remove CSS adaptations
        const styleElement = document.getElementById(this.adaptationStyleId);
        if (styleElement) {
            styleElement.remove();
        }

        // Note: JS adaptations can't be easily "removed" once executed
        // They should be designed to be reversible or use feature flags

        this.appliedAdaptations = [];
        this.isAdaptationActive = false;
        
        console.log('Removed UX adaptations');
    }

    reapplyAdaptations() {
        if (this.appliedAdaptations.length > 0) {
            console.log('Reapplying UX adaptations after DOM change');
            this.injectAdaptations(this.appliedAdaptations);
        }
    }

    getPageInfo() {
        return {
            url: window.location.href,
            title: document.title,
            html: document.documentElement.outerHTML,
            text: document.body.innerText || '',
            elementCount: document.querySelectorAll('*').length,
            interactiveElementCount: document.querySelectorAll('a, button, input, select, textarea, [tabindex], [onclick]').length,
            hasImages: document.querySelectorAll('img').length > 0,
            hasVideos: document.querySelectorAll('video').length > 0,
            hasAnimations: this.detectAnimations(),
            colorScheme: this.detectColorScheme(),
            fontInfo: this.getFontInfo(),
            accessibilityFeatures: this.detectAccessibilityFeatures()
        };
    }

    capturePageState() {
        return {
            ...this.getPageInfo(),
            appliedAdaptations: this.appliedAdaptations,
            isAdaptationActive: this.isAdaptationActive,
            timestamp: new Date().toISOString()
        };
    }

    detectAnimations() {
        // Check for CSS animations and transitions
        const elementsWithAnimations = document.querySelectorAll('*');
        let hasAnimations = false;

        for (const element of elementsWithAnimations) {
            const computedStyle = window.getComputedStyle(element);
            if (computedStyle.animationName !== 'none' || 
                computedStyle.transitionProperty !== 'none') {
                hasAnimations = true;
                break;
            }
        }

        return hasAnimations;
    }

    detectColorScheme() {
        const bodyStyle = window.getComputedStyle(document.body);
        const backgroundColor = bodyStyle.backgroundColor;
        const color = bodyStyle.color;

        // Simple heuristic to detect dark/light theme
        const isDark = this.isColorDark(backgroundColor);
        
        return {
            backgroundColor,
            textColor: color,
            isDarkTheme: isDark,
            hasHighContrast: this.hasHighContrast(backgroundColor, color)
        };
    }

    isColorDark(color) {
        // Convert color to RGB and calculate luminance
        const rgb = color.match(/\d+/g);
        if (!rgb || rgb.length < 3) return false;
        
        const [r, g, b] = rgb.map(Number);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance < 0.5;
    }

    hasHighContrast(bgColor, textColor) {
        // Simplified contrast ratio calculation
        const bgRgb = bgColor.match(/\d+/g);
        const textRgb = textColor.match(/\d+/g);
        
        if (!bgRgb || !textRgb || bgRgb.length < 3 || textRgb.length < 3) {
            return false;
        }

        const bgLum = this.getLuminance(bgRgb.map(Number));
        const textLum = this.getLuminance(textRgb.map(Number));
        
        const contrast = (Math.max(bgLum, textLum) + 0.05) / (Math.min(bgLum, textLum) + 0.05);
        return contrast >= 4.5; // WCAG AA standard
    }

    getLuminance([r, g, b]) {
        const [rs, gs, bs] = [r, g, b].map(c => {
            c = c / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }

    getFontInfo() {
        const bodyStyle = window.getComputedStyle(document.body);
        return {
            fontFamily: bodyStyle.fontFamily,
            fontSize: bodyStyle.fontSize,
            lineHeight: bodyStyle.lineHeight,
            fontWeight: bodyStyle.fontWeight
        };
    }

    detectAccessibilityFeatures() {
        return {
            hasAltText: document.querySelectorAll('img[alt]').length > 0,
            hasAriaLabels: document.querySelectorAll('[aria-label]').length > 0,
            hasHeadings: document.querySelectorAll('h1, h2, h3, h4, h5, h6').length > 0,
            hasLandmarks: document.querySelectorAll('main, nav, aside, section, article, header, footer').length > 0,
            hasFocusableElements: document.querySelectorAll('[tabindex], a, button, input, select, textarea').length > 0,
            hasSkipLinks: document.querySelectorAll('a[href^="#"]').length > 0
        };
    }

}

// Initialize content script
new ContentScriptController();
