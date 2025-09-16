# PL_WebAssist Troubleshooting Guide

## Issue: "No API key configured" Error Despite Successful Test

### Symptoms
- API key test passes successfully
- Error message: "Failed to generate [Profile] adaptations: No API key configured"
- No adaptations are applied to the page

### Solution Steps

1. **Reload the Extension**
   - Go to `chrome://extensions/`
   - Find "UX Accessibility Adapter"
   - Click the refresh icon (↻)
   - This reloads the background script with the fixes

2. **Re-save Your API Key**
   - Open the side panel
   - Enter your API key again
   - Click "Save Key"
   - Click "Test Key" to verify
   - You should see console logs confirming initialization

3. **Check Browser Console**
   - Open Chrome DevTools (F12)
   - Go to the Console tab
   - Enable "LLM Logging" in the side panel
   - Try to apply an adaptation
   - Look for these messages:
     - "Loading API key from storage..."
     - "LLM client initialized from storage"
     - "Generating LLM adaptations for profile: [Profile Name]"

4. **Clear Storage and Re-configure**
   ```javascript
   // Run this in extension's background page console
   chrome.storage.sync.clear();
   ```
   Then re-enter your API key

### Debug Checklist

#### In Side Panel
- [ ] API key starts with "sk-or-"
- [ ] "Save Key" button clicked
- [ ] "Test Key" shows success
- [ ] Profile selected from dropdown
- [ ] "Enable Adaptation" toggle is ON

#### In Background Script Console
To access: `chrome://extensions/` → UX Accessibility Adapter → "Inspect views: service worker"

Check for:
- [ ] "LLM client initialized" message
- [ ] No errors about missing API key
- [ ] "handleGenerateAdaptations called" when applying profile

### Common Fixes

1. **Force Reload Everything**
   ```bash
   1. Close all Chrome tabs
   2. Go to chrome://extensions/
   3. Toggle extension OFF then ON
   4. Reload the extension
   5. Re-open side panel
   ```

2. **Check Permissions**
   Ensure the extension has permissions for:
   - Active tab
   - Storage
   - Scripting

3. **Test on Different Website**
   Some sites to test:
   - https://wikipedia.org (good for all profiles)
   - https://example.com (simple, no restrictions)
   - Avoid chrome:// pages (cannot be modified)

### Working Example Flow

1. **Setup Phase**
   ```
   Open Side Panel → Enter API Key → Save → Test (✓)
   ```

2. **Profile Selection**
   ```
   Select "Low Vision" → Enable Adaptation (ON)
   ```

3. **Navigate & Apply**
   ```
   Go to wikipedia.org → Wait for page load
   → Adaptations auto-apply (or click Apply Changes)
   ```

4. **Expected Result**
   - Font size increases to 150%
   - Focus indicators become thick blue outlines
   - Line height increases

### If Still Not Working

1. **Check API Key in Storage**
   ```javascript
   // In extension console
   chrome.storage.sync.get(['openrouterApiKey'], (result) => {
     console.log('Stored key:', result.openrouterApiKey ? 'Present' : 'Missing');
   });
   ```

2. **Manually Initialize Client**
   ```javascript
   // In background script console
   chrome.storage.sync.get(['openrouterApiKey'], async (result) => {
     if (result.openrouterApiKey) {
       this.llmClient = new LLMClient(result.openrouterApiKey);
       console.log('Client manually initialized');
     }
   });
   ```

3. **Test Direct Adaptation**
   ```javascript
   // In content script console (on any webpage)
   const testCSS = `
     body { font-size: 150% !important; }
     * { line-height: 1.8 !important; }
   `;
   const style = document.createElement('style');
   style.textContent = testCSS;
   document.head.appendChild(style);
   ```
   If this works, the issue is with API communication.

### Error Messages Explained

| Error | Meaning | Fix |
|-------|---------|-----|
| "No API key configured" | Background script can't find key | Re-save key, reload extension |
| "Failed to generate adaptations" | LLM API call failed | Check API key validity, balance |
| "Cannot access this page" | Chrome restriction | Try different website |
| "Content script not available" | Script injection failed | Refresh page |

### Quick Test Commands

Run these in the extension's service worker console:

```javascript
// Check if client exists
console.log('LLM Client:', this.llmClient ? 'Initialized' : 'Not initialized');

// Check stored settings
chrome.storage.sync.get(null, (items) => {
  console.log('All stored settings:', items);
});

// Test screenshot capability
chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
  chrome.tabs.captureVisibleTab(null, {format: 'png'}, (dataUrl) => {
    console.log('Screenshot:', dataUrl ? 'Success' : 'Failed');
  });
});
```

### Contact Support

If issues persist after trying all solutions:
1. Note the exact error message
2. Check browser console for errors
3. Include:
   - Chrome version
   - Extension version
   - Website URL where it fails
   - Selected profile
   - Console error messages