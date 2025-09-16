// PL-WebAssist MV3 Service Worker (relay between popup and content script)

const RELAY_TYPES = new Set([
  "pl_apply_adaptations",
  "pl_reset_adaptations",
  "pl_ping"
]);

chrome.runtime.onInstalled.addListener(() => {
  console.log("[PL-WebAssist] Service worker installed");
});

async function getActiveTabId() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs[0] && tabs[0].id != null) return tabs[0].id;
  } catch (e) {
    console.warn("[PL-WebAssist] getActiveTabId failed:", e);
  }
  return null;
}

async function relayToActiveTab(message) {
  const tabId = await getActiveTabId();
  if (tabId == null) {
    throw new Error("No active tab to relay to.");
  }
  try {
    const resp = await chrome.tabs.sendMessage(tabId, message);
    return resp;
  } catch (e) {
    // Try to programmatically inject content script once, then retry
    console.warn("[PL-WebAssist] sendMessage failed, attempting script injection:", e);
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["src/content/content.js"]
      });
      const resp2 = await chrome.tabs.sendMessage(tabId, message);
      return resp2;
    } catch (e2) {
      console.error("[PL-WebAssist] Injection retry failed:", e2);
      throw e2;
    }
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (!msg || !msg.type) {
        sendResponse({ ok: false, error: "Invalid message" });
        return;
      }
      if (RELAY_TYPES.has(msg.type)) {
        const started = Date.now();
        const resp = await relayToActiveTab(msg);
        sendResponse({ ok: true, relayed: true, elapsed_ms: Date.now() - started, response: resp });
        return;
      }
      // Unknown message
      sendResponse({ ok: false, error: "Unknown message type", type: msg.type });
    } catch (e) {
      sendResponse({ ok: false, error: String(e) });
    }
  })();
  return true; // keep channel open for async
});

// Optional: action click to open popup (default in manifest via action.default_popup)
chrome.action.onClicked?.addListener(async (tab) => {
  try {
    console.log("[PL-WebAssist] Action clicked on tab", tab?.id);
  } catch (_) {}
});