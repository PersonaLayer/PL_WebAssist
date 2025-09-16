# PL_WebAssist Chrome Extension - Complete Guide

## Overview
PL_WebAssist is a Chrome extension that provides real-time web accessibility adaptations using AI-powered personalization. Users can select from 45 predefined UX profiles to instantly adapt any website to their specific needs.

## Key Features
- **45 UX Profiles**: Comprehensive coverage of accessibility needs
- **Real-time Adaptation**: Instant CSS and JavaScript modifications
- **AI-Powered**: Uses OpenRouter API (GPT-4) for intelligent adaptations
- **Side Panel Interface**: Non-intrusive control panel
- **Auto-Adaptation**: Automatically applies selected profile to new pages
- **Cost Tracking**: Monitor API usage and costs
- **Evaluation Mode**: Analyze accessibility improvements

## Installation

### Step 1: Load the Extension
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the `ModularV2/chrome-extension` folder
5. The extension icon will appear in your toolbar

### Step 2: Configure API Key
1. Click the extension icon in toolbar
2. Click "Open Side Panel"
3. In the API Configuration section, enter your OpenRouter API key
4. Click "Save Key" and then "Test Key" to verify
5. Get an API key from [openrouter.ai](https://openrouter.ai) if you don't have one

## Usage

### Basic Workflow
1. **Open Side Panel**: Click extension icon → "Open Side Panel"
2. **Select Profile**: Choose from 45 UX profiles in dropdown
3. **Enable Adaptation**: Toggle "Enable Adaptation" switch
4. **Browse**: Navigate to any website - adaptations apply automatically

### Manual Analysis
1. Select a UX profile
2. Navigate to target website
3. Click "Analyze Page" for detailed accessibility analysis
4. View metrics and recommendations in the panel

## UX Profiles Categories

### 🔍 Visual Accessibility (5 profiles)
- **Low Vision**: Magnification, bold fonts, enhanced focus
- **Color Blindness**: Color-safe palettes, patterns, labels
- **Dark Environment User**: Dark mode, reduced brightness
- **Photophobia**: Low-brightness themes, soft backgrounds
- **Alt Text Reader**: Shows alt text on hover/focus

### 🖱️ Motor & Navigation Support (4 profiles)
- **Reduced Dexterity**: Large buttons, minimal scroll
- **Keyboard-Only Navigator**: Tab/enter navigation
- **Visible Focus Tracker**: Clear focus indicators
- **Touchscreen Optimization**: Touch-friendly interfaces

### 🧠 Cognitive & Neurodivergent UX (10 profiles)
- **High Cognitive Load Sensitivity**: Simplified layouts
- **Neurodivergent (Autism, ADHD)**: Predictable structure
- **Reading Disorders (Dyslexia)**: Dyslexia-friendly fonts
- **Motion Sensitivity**: Disabled animations
- **Attention/Anxiety Issues**: Reduced clutter
- And more...

### 🎯 Personalization-Oriented (8 profiles)
- **Minimalist UX Seeker**: Clean, focused experience
- **Power User**: Keyboard shortcuts, advanced tools
- **Speed Prioritizer**: Instant actions, no animations
- **Visual Design Aesthetic Lover**: Enhanced aesthetics
- And more...

### 🧠 Behavioral & Emotional UX (13 profiles)
- **Impatient User**: Skip animations, instant feedback
- **Anxious User**: Confirmation dialogs, undo options
- **Curious Explorer**: Enhanced discoverability
- **Goal-Oriented Sprinter**: Quick task completion
- And more...

### Other Categories
- 🔊 **Hearing & Media Accessibility** (2 profiles)
- 🤖 **Input Style** (1 profile)
- 🛡️ **General Safety** (2 profiles)

## Advanced Features

### Auto-Adaptation
When enabled, the extension automatically applies your selected profile to every new page you visit. This ensures consistent accessibility across your entire browsing session.

### LLM Logging
Enable "Enable LLM Logging" to see detailed AI communication in the browser console, useful for debugging and understanding adaptation decisions.

### Evaluation Mode
Toggle "Show Evaluation" to see:
- Accessibility scores (0-100)
- WCAG compliance ratings
- Adaptation effectiveness scores
- Visual complexity metrics

### Cost Management
The extension tracks API usage costs in real-time. Monitor your spending in the footer of the side panel.

### Export Reports
Generate detailed accessibility reports for any page:
1. Enable evaluation mode
2. Analyze the page
3. Click "Export Report" to download JSON report

## Technical Details

### How It Works
1. **Profile Selection**: User chooses a UX profile
2. **Page Analysis**: Extension captures page screenshot and HTML
3. **LLM Processing**: AI generates specific CSS/JS adaptations
4. **Injection**: Content script applies adaptations to the page
5. **Persistence**: Adaptations remain active during navigation

### Adaptation Types
- **CSS Adaptations**: Style overrides using `!important` declarations
- **JavaScript Adaptations**: DOM manipulation and behavior changes

### Example Adaptations

**Low Vision Profile:**
```css
body { font-size: 150% !important; }
* { line-height: 1.8 !important; }
*:focus { outline: 4px solid blue !important; }
```

**Motion Sensitivity Profile:**
```css
* { 
  animation: none !important;
  transition: none !important;
}
```

**Dyslexia Profile:**
```css
body { 
  font-family: 'OpenDyslexic', Arial, sans-serif !important;
  letter-spacing: 0.1em !important;
}
```

## Experimental Features

### Chrome Built-in Nano
For Chrome 127+ users with AI features enabled:
1. Toggle "Use Chrome Built-in Nano"
2. This uses Chrome's local Gemini Nano model
3. Free but less capable than GPT-4
4. No internet required for adaptations

To enable Chrome AI:
1. Navigate to `chrome://flags`
2. Search for "optimization-guide-on-device-model"
3. Enable the flag and restart Chrome

## Troubleshooting

### Common Issues

**Extension not working:**
- Verify API key is saved and valid
- Check Chrome version (88+ required)
- Ensure all permissions are granted

**Adaptations not applying:**
- Check if adaptation toggle is enabled
- Some sites with strict CSP may block adaptations
- Try refreshing the page

**High API costs:**
- Use Chrome Nano for free local processing
- Limit use of "Analyze Page" feature
- Consider using GPT-4o-mini model for lower costs

### Debug Mode
1. Enable "LLM Logging" in side panel
2. Open Chrome DevTools (F12)
3. Check Console tab for detailed logs
4. Look for adaptation injection confirmations

## Best Practices

1. **Start Simple**: Begin with one profile and test thoroughly
2. **Monitor Costs**: Check API usage regularly
3. **Profile Matching**: Choose profiles that match actual needs
4. **Feedback Loop**: Use evaluation mode to verify improvements
5. **Custom Testing**: Test on variety of websites

## Privacy & Security

- **Local Processing**: Screenshots and analysis happen locally
- **Secure API**: All LLM communication uses HTTPS
- **No Data Collection**: Extension doesn't track or store browsing data
- **API Key Storage**: Keys stored securely in Chrome sync storage

## Limitations

- Cannot modify Chrome system pages (chrome://)
- Some sites with strict CSP may prevent JS adaptations
- CSS adaptations work on most sites but may conflict with inline styles
- API costs apply for OpenRouter usage

## Support & Development

### Reporting Issues
Check the console for error messages and include:
- Chrome version
- Selected UX profile
- Website URL
- Error messages from console

### Contributing
The extension is part of the PersonaLayer research project. Contributions welcome for:
- New UX profiles
- Improved adaptation algorithms
- Performance optimizations
- Bug fixes

## Academic Use

This extension is part of the PersonaLayer research project for profile-informed web personalization. When using for research:

1. **Data Collection**: Enable evaluation mode for metrics
2. **Reproducibility**: Document profile selections and websites tested
3. **Citation**: Reference the PersonaLayer project in publications

## Version History

### v1.0.0 (Current)
- 45 UX profiles across 9 categories
- OpenRouter API integration
- Chrome Nano experimental support
- Side panel interface
- Auto-adaptation capability
- Cost tracking
- Evaluation metrics

## Quick Start Checklist

- [ ] Install extension in Chrome
- [ ] Get OpenRouter API key
- [ ] Configure API key in extension
- [ ] Test API connection
- [ ] Select a UX profile
- [ ] Enable adaptation toggle
- [ ] Navigate to a website
- [ ] Verify adaptations applied

## Contact

For research inquiries about PersonaLayer and PL_WebAssist, refer to the main project documentation.