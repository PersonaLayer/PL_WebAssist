/**
 * LLM Client for Chrome Extension
 * Handles communication with OpenRouter API
 */

class LLMClient {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.baseUrl = 'https://openrouter.ai/api/v1';
        this.defaultModel = 'openai/gpt-4o';
    }

    async getCompletion(model = this.defaultModel, messages, maxTokens = 1000, analysisType = 'general') {
        const startTime = Date.now();
        
        try {
            const response = await fetch(`${this.baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': chrome.runtime.getURL(''),
                    'X-Title': 'UX Accessibility Adapter'
                },
                body: JSON.stringify({
                    model: model,
                    messages: messages,
                    max_tokens: maxTokens,
                    temperature: 0.1,
                    stream: false
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            const endTime = Date.now();
            
            // Calculate metrics
            const usage = data.usage || {};
            const metrics = {
                model: model,
                prompt_tokens: usage.prompt_tokens || 0,
                completion_tokens: usage.completion_tokens || 0,
                total_tokens: usage.total_tokens || 0,
                cost: this.calculateCost(model, usage),
                response_time: (endTime - startTime) / 1000,
                analysis_type: analysisType,
                timestamp: new Date().toISOString()
            };

            return { response: data, metrics };
        } catch (error) {
            console.error('LLM API Error:', error);
            const errorMetrics = {
                model: model,
                prompt_tokens: 0,
                completion_tokens: 0,
                total_tokens: 0,
                cost: 0,
                response_time: (Date.now() - startTime) / 1000,
                analysis_type: analysisType,
                timestamp: new Date().toISOString(),
                error: error.message
            };
            throw { error, metrics: errorMetrics };
        }
    }

    calculateCost(model, usage) {
        // Simplified cost calculation - adjust based on actual OpenRouter pricing
        const costPerToken = {
            'openai/gpt-4o-mini': 0.00000015, // $0.15 per 1M tokens
            'openai/gpt-4o': 0.000005, // $5 per 1M tokens
            'anthropic/claude-3-haiku': 0.00000025 // $0.25 per 1M tokens
        };
        
        const rate = costPerToken[model] || 0.00000015;
        return (usage.total_tokens || 0) * rate;
    }

    async analyzeBotDetection(screenshotDataUrl, htmlSnapshot) {
        const messages = [
            {
                role: 'system',
                content: `You are an expert web automation specialist analyzing pages for bot detection mechanisms.

Analyze the provided screenshot and HTML to determine:
1. Is this a bot detection/blocking page?
2. What type of blocking mechanism is present?
3. Detailed reasoning for your analysis

Common bot detection patterns:
- CAPTCHA challenges (reCAPTCHA, hCaptcha, etc.)
- Cloudflare "Checking your browser" pages
- "Access Denied" or "Blocked" messages
- "Prove you are human" verification
- Rate limiting messages
- JavaScript challenges

Respond in JSON format:
{
    "is_bot_detected": true/false,
    "confidence_score": 0.0-1.0,
    "detection_type": "captcha|cloudflare|access_denied|verification|rate_limit|js_challenge|none",
    "llm_reasoning": "Detailed reasoning for the analysis",
    "technical_observations": "Technical details observed"
}`
            },
            {
                role: 'user',
                content: [
                    {
                        type: 'image_url',
                        image_url: { url: screenshotDataUrl }
                    },
                    {
                        type: 'text',
                        text: `Analyze this page for bot detection mechanisms.\n\nHTML Snapshot (first 2000 chars):\n${htmlSnapshot.substring(0, 2000)}...`
                    }
                ]
            }
        ];

        const { response, metrics } = await this.getCompletion(this.defaultModel, messages, 600, 'bot_detection');
        const content = response.choices[0].message.content;
        
        try {
            const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
            const result = JSON.parse(cleanContent);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse bot detection response:', parseError);
            return {
                result: {
                    is_bot_detected: false,
                    confidence_score: 0.0,
                    detection_type: 'error',
                    llm_reasoning: 'Failed to parse response',
                    technical_observations: content
                },
                metrics
            };
        }
    }

    async analyzeHomepageMetrics(htmlSnapshot, screenshotDataUrl) {
        const messages = [
            {
                role: 'system',
                content: `You are a scientific web accessibility and UX metrics analyzer. Calculate objective metrics based on the provided content.

Calculate these metrics:
1. elements_count: Total number of interactive and non-interactive elements
2. interactive_elements_count: Number of buttons, links, inputs, etc.
3. accessibility_score: 0-100 score based on WCAG compliance indicators
4. visual_complexity_score: 0-100 score based on layout complexity
5. color_contrast_issues: Number of potential contrast problems detected
6. text_readability_score: 0-100 score based on text density, font sizes, spacing
7. adaptation_effectiveness_score: 0-100 score for how well the page could be adapted

Respond in JSON format:
{
    "elements_count": 0,
    "interactive_elements_count": 0,
    "accessibility_score": 0.0,
    "visual_complexity_score": 0.0,
    "color_contrast_issues": 0,
    "text_readability_score": 0.0,
    "adaptation_effectiveness_score": 0.0,
    "analysis_reasoning": "Detailed explanation of the scoring"
}`
            },
            {
                role: 'user',
                content: [
                    {
                        type: 'image_url',
                        image_url: { url: screenshotDataUrl }
                    },
                    {
                        type: 'text',
                        text: `Analyze this homepage for UX metrics.\n\nHTML Content:\n${htmlSnapshot.substring(0, 3000)}...`
                    }
                ]
            }
        ];

        const { response, metrics } = await this.getCompletion(this.defaultModel, messages, 800, 'metrics_analysis');
        const content = response.choices[0].message.content;
        
        try {
            const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
            const result = JSON.parse(cleanContent);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse metrics response:', parseError);
            return {
                result: {
                    elements_count: 0,
                    interactive_elements_count: 0,
                    accessibility_score: 0.0,
                    visual_complexity_score: 0.0,
                    color_contrast_issues: 0,
                    text_readability_score: 0.0,
                    adaptation_effectiveness_score: 0.0,
                    analysis_reasoning: 'Failed to parse response'
                },
                metrics
            };
        }
    }

    async generateCustomAdaptations(customInstructions, website, screenshotDataUrl, htmlSnapshot) {
        const prompt = `You are a UX accessibility expert. Generate CSS and JavaScript adaptations based on custom user instructions.

Custom Instructions: ${customInstructions}

Website: ${website}
HTML (first 1000 chars): ${htmlSnapshot.substring(0, 1000)}...

Generate adaptations as JSON:
{
    "css": "/* CSS code */",
    "css_purpose": "What the CSS does",
    "js": "// JavaScript code",
    "js_purpose": "What the JS does"
}`;

        const { response, metrics } = await this.getCompletion('chrome-nano', [
            { role: 'user', content: prompt }
        ], 1500, 'custom_adaptation');

        const content = response.choices[0].message.content;

        try {
            const result = this.extractFirstJson(content) || JSON.parse(content);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse Chrome AI custom adaptation response:', parseError);
            return {
                result: {
                    css: '',
                    css_purpose: 'Error generating CSS with Chrome AI',
                    js: '',
                    js_purpose: 'Error generating JS with Chrome AI'
                },
                metrics
            };
        }
    }

    async generateUXAdaptations(uxProfile, website, screenshotDataUrl, htmlSnapshot) {
        const messages = [
            {
                role: 'system',
                content: `You are a creative UX accessibility expert specializing in web adaptations for diverse user needs.

Generate comprehensive CSS and JavaScript code to adapt the current page for the specific user profile.

BE CREATIVE AND SPECIFIC! Examples of adaptations:

For Low Vision:
- Dramatically increase font sizes (body { font-size: 200% !important; })
- Add high-contrast themes (body { background-color: black !important; color: yellow !important; })
- Create magnification effects on hover
- Add prominent focus indicators (*:focus { outline: 3px solid blue !important; })

For Motion Sensitivity:
- Remove all animations (* { transition: none !important; animation: none !important; })
- Add prefers-reduced-motion CSS
- Disable auto-playing content

For Reading Disorders:
- Change fonts to dyslexia-friendly ones (body { font-family: "Comic Sans MS", Arial, sans-serif !important; })
- Increase line spacing (p { line-height: 1.8 !important; letter-spacing: 0.1em !important; })

For Photophobia:
- Apply dark filters (body { filter: sepia(0.2) contrast(0.9) brightness(0.8) !important; })
- Add dark overlays

For ADHD/Attention Issues:
- Remove distracting animations
- Simplify layouts (hide non-essential sections with display:none !important;)
- Add focus management

Use !important in CSS to ensure overrides work effectively.

Respond ONLY in JSON format:
{
    "css": "/* CSS code with comments */",
    "css_purpose": "Clear explanation of what the CSS achieves",
    "js": "// JavaScript code with comments",
    "js_purpose": "Clear explanation of what the JS achieves"
}`
            },
            {
                role: 'user',
                content: [
                    {
                        type: 'image_url',
                        image_url: { url: screenshotDataUrl }
                    },
                    {
                        type: 'text',
                        text: `Generate adaptations for this page.

UX Profile: ${uxProfile.name}
Category: ${uxProfile.category}
Description: ${uxProfile.description}
Recommended Actions: ${uxProfile.recommended_actions}

Website: ${website}
HTML Content (first 2000 chars): ${htmlSnapshot.substring(0, 2000)}...`
                    }
                ]
            }
        ];

        const { response, metrics } = await this.getCompletion(this.defaultModel, messages, 1500, 'ux_adaptation');
        const content = response.choices[0].message.content;

        try {
            const result = this.extractFirstJson(content) || JSON.parse(content);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse adaptation response:', parseError);
            return {
                result: {
                    css: '',
                    css_purpose: 'Error generating CSS',
                    js: '',
                    js_purpose: 'Error generating JS'
                },
                metrics
            };
        }
    }

    // Robust JSON extraction function (ported from PL_WebEval)
    extractFirstJson(text) {
        if (!text || typeof text !== 'string') {
            return null;
        }

        let s = text.trim();

        // Strip markdown code fences if present
        if (s.startsWith('```')) {
            const parts = s.split('```');
            if (parts.length >= 2) {
                s = parts[1];
                if (s.startsWith('json')) {
                    s = s.substring(4).trim();
                }
            }
        }

        // Try direct parse first
        try {
            return JSON.parse(s);
        } catch (e) {
            // Continue with fixes
        }

        // Comprehensive JSON repair function
        function repairJson(jsonStr) {
            const result = [];
            let inString = false;
            let escapeNext = false;
            let braceStack = 0;
            let bracketStack = 0;
            let i = 0;

            while (i < jsonStr.length) {
                const char = jsonStr[i];

                if (escapeNext) {
                    result.push(char);
                    escapeNext = false;
                    i++;
                    continue;
                }

                if (char === '\\') {
                    result.push(char);
                    escapeNext = true;
                    i++;
                    continue;
                }

                if (char === '"') {
                    if (inString) {
                        if (!escapeNext) {
                            inString = false;
                        }
                        result.push(char);
                    } else {
                        inString = true;
                        result.push(char);
                    }
                    i++;
                    continue;
                }

                if (inString) {
                    // Handle newlines and tabs in strings
                    if (char === '\n') {
                        result.push('\\n');
                    } else if (char === '\r') {
                        result.push('\\r');
                    } else if (char === '\t') {
                        result.push('\\t');
                    } else {
                        result.push(char);
                    }
                } else {
                    // Track braces and brackets outside strings
                    if (char === '{') {
                        braceStack++;
                    } else if (char === '}') {
                        braceStack = Math.max(0, braceStack - 1);
                    } else if (char === '[') {
                        bracketStack++;
                    } else if (char === ']') {
                        bracketStack = Math.max(0, bracketStack - 1);
                    }
                    result.push(char);
                }

                i++;
            }

            // Close unterminated string
            if (inString) {
                result.push('"');
            }

            // Balance braces and brackets
            if (braceStack > 0) {
                result.push('}'.repeat(braceStack));
            }
            if (bracketStack > 0) {
                result.push(']'.repeat(bracketStack));
            }

            return result.join('');
        }

        // Try with comprehensive repair
        try {
            const repaired = repairJson(s);
            return JSON.parse(repaired);
        } catch (e) {
            // Continue with more fixes
        }

        // Try balanced extraction of first complete JSON object
        const start = s.indexOf('{');
        if (start !== -1) {
            let stack = 0;
            let inString = false;
            let escapeNext = false;
            
            for (let i = start; i < s.length; i++) {
                const char = s[i];

                if (escapeNext) {
                    escapeNext = false;
                    continue;
                }

                if (char === '\\') {
                    escapeNext = true;
                    continue;
                }

                if (char === '"') {
                    inString = !inString;
                    continue;
                }

                if (!inString) {
                    if (char === '{') {
                        stack++;
                    } else if (char === '}') {
                        stack--;
                        if (stack === 0) {
                            const candidate = s.substring(start, i + 1);
                            try {
                                const repairedCandidate = repairJson(candidate);
                                return JSON.parse(repairedCandidate);
                            } catch (e) {
                                try {
                                    return JSON.parse(candidate);
                                } catch (e2) {
                                    break;
                                }
                            }
                        }
                    }
                }
            }
        }

        // Last resort: Python literal replacements and retry
        try {
            let fixedStr = s.replace(/\bTrue\b/g, 'true');
            fixedStr = fixedStr.replace(/\bFalse\b/g, 'false');
            fixedStr = fixedStr.replace(/\bNone\b/g, 'null');
            fixedStr = repairJson(fixedStr);
            return JSON.parse(fixedStr);
        } catch (e) {
            return null;
        }
    }

    async generateCustomAdaptations(customInstructions, website, screenshotDataUrl, htmlSnapshot) {
        const messages = [
            {
                role: 'system',
                content: `You are a creative UX accessibility expert specializing in web adaptations based on custom user requirements.

Generate comprehensive CSS and JavaScript code to adapt the current page according to the user's specific instructions.

The user has provided custom accessibility requirements that need to be implemented.

CRITICAL CSP RESTRICTIONS - MUST FOLLOW:
1. CSS:
   - DO NOT use @import or external font URLs (like Google Fonts or CDN fonts)
   - Use ONLY system fonts or generic font families (sans-serif, serif, monospace)
   - For dyslexia-friendly fonts, use: font-family: Arial, Helvetica, sans-serif !important;
   - All styles must be inline, no external resources

2. JavaScript:
   - DO NOT use eval(), new Function(), or any string-to-code execution
   - DO NOT load external scripts or resources
   - DO NOT use setTimeout/setInterval with string arguments
   - Use ONLY direct DOM manipulation methods
   - Keep JavaScript simple and CSP-compliant

IMPLEMENTATION GUIDELINES:
- Generate specific, working CSS and JavaScript code
- Use !important in CSS to ensure overrides work effectively
- Make sure adaptations are comprehensive and address all aspects of the user's request
- If the user asks for specific colors, fonts, or sizes, implement them exactly
- If the request is vague, interpret it to provide meaningful accessibility improvements
- Always provide clear comments in the code

FONT ALTERNATIVES:
- Instead of OpenDyslexic, use: "Comic Sans MS", "Comic Sans", "Arial", sans-serif
- Instead of external fonts, use system fonts with good readability
- Increase letter-spacing and line-height for better readability

Respond ONLY in JSON format:
{
    "css": "/* CSS code with comments */",
    "css_purpose": "Clear explanation of what the CSS achieves",
    "js": "// JavaScript code with comments",
    "js_purpose": "Clear explanation of what the JS achieves"
}`
            },
            {
                role: 'user',
                content: [
                    {
                        type: 'image_url',
                        image_url: { url: screenshotDataUrl }
                    },
                    {
                        type: 'text',
                        text: `Generate adaptations for this page based on the following custom instructions:

Custom Instructions: ${customInstructions}

Website: ${website}
HTML Content (first 2000 chars): ${htmlSnapshot.substring(0, 2000)}...

Please implement these specific accessibility adaptations as requested by the user.`
                    }
                ]
            }
        ];

        const { response, metrics } = await this.getCompletion(this.defaultModel, messages, 1500, 'custom_adaptation');
        const content = response.choices[0].message.content;

        // Use robust JSON extraction
        const result = this.extractFirstJson(content);
        
        if (result) {
            return { result, metrics };
        } else {
            console.error('Failed to parse custom adaptation response. Raw content:', content);
            
            // Try to extract CSS and JS manually as fallback
            let css = '';
            let js = '';
            
            // Try to extract CSS between markers
            const cssMatch = content.match(/"css"\s*:\s*"([^"]+)"/);
            if (cssMatch) {
                css = cssMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
            }
            
            // Try to extract JS between markers
            const jsMatch = content.match(/"js"\s*:\s*"([^"]+)"/);
            if (jsMatch) {
                js = jsMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
            }
            
            return {
                result: {
                    css: css || '/* Failed to generate CSS - try again with simpler instructions */',
                    css_purpose: 'Custom adaptation CSS',
                    js: js || '// Failed to generate JS - try again with simpler instructions',
                    js_purpose: 'Custom adaptation JavaScript'
                },
                metrics
            };
        }
    }

    async generateAnalysisReport(profile, url, screenshot, html) {
        const messages = [
            {
                role: 'system',
                content: `You are an expert UX accessibility analyst. Analyze the current state of this webpage for the given user profile and provide recommendations.

Analyze the page for:
1. Current accessibility level
2. Potential improvements for the user profile
3. WCAG compliance assessment
4. UX barriers for this user type
5. Specific recommendations

Respond ONLY in JSON format:
{
    "accessibility_expert": {
        "wcag_compliance_score": 75.0,
        "detailed_reasoning": "Current accessibility analysis...",
        "current_issues": ["Issue 1", "Issue 2"],
        "recommendations": ["Recommendation 1", "Recommendation 2"]
    },
    "ux_expert": {
        "user_journey_impact": "Analysis of current UX barriers...",
        "cognitive_load_analysis": "Current cognitive load assessment...",
        "recommendations": ["UX improvement 1", "UX improvement 2"]
    },
    "adaptation_score": 0,
    "potential_improvements": ["Improvement 1", "Improvement 2"],
    "missed_opportunities_noted": ["Opportunity 1", "Opportunity 2"]
}`
            },
            {
                role: 'user',
                content: [
                    {
                        type: 'image_url',
                        image_url: { url: screenshot }
                    },
                    {
                        type: 'text',
                        text: `Analyze this page for the '${profile.name}' user profile.

Profile Details:
- Category: ${profile.category}
- Description: ${profile.description}
- Recommended Actions: ${profile.recommended_actions}

Website: ${url}
HTML Content (first 2000 chars): ${html.substring(0, 2000)}...`
                    }
                ]
            }
        ];

        const { response, metrics } = await this.getCompletion(this.defaultModel, messages, 1200, 'analysis_report');
        const content = response.choices[0].message.content;
        
        try {
            const result = this.extractFirstJson(content) || JSON.parse(content);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse analysis report response:', parseError);
            return {
                result: {
                    accessibility_expert: {
                        wcag_compliance_score: 0,
                        detailed_reasoning: 'Analysis failed',
                        current_issues: [],
                        recommendations: []
                    },
                    ux_expert: {
                        user_journey_impact: 'Analysis failed',
                        cognitive_load_analysis: 'Analysis failed',
                        recommendations: []
                    },
                    adaptation_score: 0,
                    potential_improvements: [],
                    missed_opportunities_noted: []
                },
                metrics
            };
        }
    }

    async generateVisualComparison(baselineScreenshot, adaptedScreenshot, baselineHtml, adaptedHtml, uxProfileName) {
        const messages = [
            {
                role: 'system',
                content: `You are a team of accessibility, WCAG, UX, and visual design experts. Analyze the baseline and adapted interface screenshots.

Provide comprehensive analysis covering:
1. Accessibility Improvements: Specific changes benefiting users
2. WCAG Compliance: Estimate compliance score (0-100) for adapted version
3. UX Enhancements: Impact on usability and cognitive load
4. Visual Design Critique: Aesthetic changes and clarity improvements
5. Adaptation Score (0-2): 0=No effective adaptation, 1=Partial adaptation, 2=Significant adaptation

Respond ONLY in JSON format:
{
    "accessibility_expert": {
        "wcag_compliance_score": 75.0,
        "accessibility_improvements": ["Improved color contrast", "Better focus indicators"],
        "accessibility_issues_remaining": ["Some images may lack alt text"],
        "recommendations": ["Review semantic HTML"],
        "detailed_reasoning": "The adapted version shows better contrast..."
    },
    "ux_expert": {
        "ux_score_change_estimate": 8.0,
        "user_journey_impact": "Navigation likely easier for users with low vision",
        "cognitive_load_analysis": "Reduced clutter should lower cognitive load",
        "recommendations": ["Test with actual users"]
    },
    "visual_critic": {
        "visual_design_score_change_estimate": 7.0,
        "typography_analysis": "Font changes improve readability",
        "color_scheme_analysis": "New color scheme is more accessible",
        "design_critique": "Overall cleaner design"
    },
    "adaptation_score": 1,
    "adaptation_reasoning": "Partial adaptation with font size increases",
    "specific_improvements_noted": ["Increased font size", "Higher contrast"],
    "missed_opportunities_noted": ["No keyboard navigation improvements"],
    "accessibility_impact_summary": "Moderate positive impact",
    "ux_impact_summary": "Noticeable improvement in usability",
    "improvement_score_overall": 7.5,
    "scientific_observations_summary": "Measurable changes in text size and contrast"
}`
            },
            {
                role: 'user',
                content: [
                    {
                        type: 'text',
                        text: `Compare these interfaces for the '${uxProfileName}' UX profile.\n\nBaseline HTML (first 1500 chars):\n${baselineHtml.substring(0, 1500)}\n\nAdapted HTML (first 1500 chars):\n${adaptedHtml.substring(0, 1500)}`
                    },
                    {
                        type: 'image_url',
                        image_url: { url: baselineScreenshot }
                    },
                    {
                        type: 'image_url',
                        image_url: { url: adaptedScreenshot }
                    }
                ]
            }
        ];

        const { response, metrics } = await this.getCompletion(this.defaultModel, messages, 1800, 'visual_comparison');
        const content = response.choices[0].message.content;
        
        try {
            const result = this.extractFirstJson(content) || JSON.parse(content);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse comparison response:', parseError);
            return {
                result: {
                    adaptation_score: 0,
                    adaptation_reasoning: 'Analysis failed',
                    accessibility_expert: { error: 'Parse error' },
                    ux_expert: { error: 'Parse error' },
                    visual_critic: { error: 'Parse error' },
                    specific_improvements_noted: [],
                    missed_opportunities_noted: [],
                    accessibility_impact_summary: 'Unknown due to error',
                    ux_impact_summary: 'Unknown due to error',
                    improvement_score_overall: 0.0,
                    scientific_observations_summary: 'Analysis failed'
                },
                metrics
            };
        }
    }
}

/**
 * Chrome Built-in Nano Client (Experimental)
 * Uses Chrome's built-in Gemini Nano model
 */
class ChromeNanoClient {
    constructor() {
        this.defaultModel = 'chrome-nano';
        this.session = null;
    }

    async getSession() {
        if (!this.session) {
            if (!window.ai || !window.ai.languageModel) {
                throw new Error('Chrome AI not available');
            }
            this.session = await window.ai.languageModel.create();
        }
        return this.session;
    }

    async getCompletion(model = this.defaultModel, messages, maxTokens = 1000, analysisType = 'general') {
        const startTime = Date.now();
        
        try {
            const session = await this.getSession();
            
            // Convert messages to a single prompt (Chrome AI doesn't support message format)
            const prompt = messages.map(msg => {
                if (typeof msg.content === 'string') {
                    return `${msg.role}: ${msg.content}`;
                } else if (Array.isArray(msg.content)) {
                    // Extract text content only (Chrome AI doesn't support images yet)
                    const textContent = msg.content
                        .filter(item => item.type === 'text')
                        .map(item => item.text)
                        .join('\n');
                    return `${msg.role}: ${textContent}`;
                }
                return '';
            }).join('\n\n');

            const response = await session.prompt(prompt);
            const endTime = Date.now();
            
            // Format response to match OpenRouter format
            const formattedResponse = {
                choices: [{
                    message: {
                        content: response
                    }
                }],
                usage: {
                    prompt_tokens: Math.ceil(prompt.length / 4), // Rough estimate
                    completion_tokens: Math.ceil(response.length / 4),
                    total_tokens: Math.ceil((prompt.length + response.length) / 4)
                }
            };

            const metrics = {
                model: 'chrome-nano',
                prompt_tokens: formattedResponse.usage.prompt_tokens,
                completion_tokens: formattedResponse.usage.completion_tokens,
                total_tokens: formattedResponse.usage.total_tokens,
                cost: 0, // Chrome AI is free
                response_time: (endTime - startTime) / 1000,
                analysis_type: analysisType,
                timestamp: new Date().toISOString()
            };

            return { response: formattedResponse, metrics };
        } catch (error) {
            console.error('Chrome AI Error:', error);
            const errorMetrics = {
                model: 'chrome-nano',
                prompt_tokens: 0,
                completion_tokens: 0,
                total_tokens: 0,
                cost: 0,
                response_time: (Date.now() - startTime) / 1000,
                analysis_type: analysisType,
                timestamp: new Date().toISOString(),
                error: error.message
            };
            throw { error, metrics: errorMetrics };
        }
    }

    // Implement the same methods as LLMClient but with simplified prompts for Chrome AI
    async generateUXAdaptations(uxProfile, website, screenshotDataUrl, htmlSnapshot) {
        const prompt = `You are a UX accessibility expert. Generate CSS and JavaScript adaptations for this webpage.

Profile: ${uxProfile.name}
Description: ${uxProfile.description}
Recommended Actions: ${uxProfile.recommended_actions}

Website: ${website}
HTML (first 1000 chars): ${htmlSnapshot.substring(0, 1000)}...

Generate adaptations as JSON:
{
    "css": "/* CSS code */",
    "css_purpose": "What the CSS does",
    "js": "// JavaScript code",
    "js_purpose": "What the JS does"
}`;

        const { response, metrics } = await this.getCompletion('chrome-nano', [
            { role: 'user', content: prompt }
        ], 1500, 'ux_adaptation');

        const content = response.choices[0].message.content;

        try {
            const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
            const result = JSON.parse(cleanContent);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse Chrome AI adaptation response:', parseError);
            return {
                result: {
                    css: '',
                    css_purpose: 'Error generating CSS with Chrome AI',
                    js: '',
                    js_purpose: 'Error generating JS with Chrome AI'
                },
                metrics
            };
        }
    }

    async analyzeHomepageMetrics(htmlSnapshot, screenshotDataUrl) {
        const prompt = `Analyze this webpage for accessibility metrics. Return JSON:

HTML: ${htmlSnapshot.substring(0, 2000)}...

{
    "accessibility_score": 75.0,
    "visual_complexity_score": 60.0,
    "text_readability_score": 80.0,
    "analysis_reasoning": "Brief analysis"
}`;

        const { response, metrics } = await this.getCompletion('chrome-nano', [
            { role: 'user', content: prompt }
        ], 800, 'metrics_analysis');

        const content = response.choices[0].message.content;
        
        try {
            const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
            const result = JSON.parse(cleanContent);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse Chrome AI metrics response:', parseError);
            return {
                result: {
                    accessibility_score: 50.0,
                    visual_complexity_score: 50.0,
                    text_readability_score: 50.0,
                    analysis_reasoning: 'Chrome AI analysis failed'
                },
                metrics
            };
        }
    }

    async generateAnalysisReport(profile, url, screenshot, html) {
        const prompt = `Analyze this webpage for the ${profile.name} user profile. Return JSON:

Profile: ${profile.description}
URL: ${url}
HTML: ${html.substring(0, 1500)}...

{
    "accessibility_expert": {
        "wcag_compliance_score": 75.0,
        "detailed_reasoning": "Analysis...",
        "current_issues": ["Issue 1"],
        "recommendations": ["Rec 1"]
    },
    "ux_expert": {
        "user_journey_impact": "Impact analysis...",
        "recommendations": ["UX rec 1"]
    },
    "adaptation_score": 0,
    "potential_improvements": ["Improvement 1"]
}`;

        const { response, metrics } = await this.getCompletion('chrome-nano', [
            { role: 'user', content: prompt }
        ], 1200, 'analysis_report');

        const content = response.choices[0].message.content;
        
        try {
            const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
            const result = JSON.parse(cleanContent);
            return { result, metrics };
        } catch (parseError) {
            console.error('Failed to parse Chrome AI analysis response:', parseError);
            return {
                result: {
                    accessibility_expert: {
                        wcag_compliance_score: 0,
                        detailed_reasoning: 'Chrome AI analysis failed',
                        current_issues: [],
                        recommendations: []
                    },
                    ux_expert: {
                        user_journey_impact: 'Chrome AI analysis failed',
                        recommendations: []
                    },
                    adaptation_score: 0,
                    potential_improvements: []
                },
                metrics
            };
        }
    }

    // Cleanup method
    async destroy() {
        if (this.session) {
            await this.session.destroy();
            this.session = null;
        }
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LLMClient, ChromeNanoClient };
} else if (typeof globalThis !== 'undefined') {
    globalThis.LLMClient = LLMClient;
    globalThis.ChromeNanoClient = ChromeNanoClient;
} else if (typeof self !== 'undefined') {
    self.LLMClient = LLMClient;
    self.ChromeNanoClient = ChromeNanoClient;
} else if (typeof window !== 'undefined') {
    window.LLMClient = LLMClient;
    window.ChromeNanoClient = ChromeNanoClient;
}
