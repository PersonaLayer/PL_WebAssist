/* PL-WebAssist Popup JS (MV3)
   Sends messages to background service worker, which relays to the active tab's content script.
*/

const $ = (sel) => document.querySelector(sel);
const statusText = $("#statusText");
const resultBox = $("#resultBox");

const profileEl = $("#profile");
const rationaleEl = $("#rationale");
const cssEl = $("#css");
const jsEl = $("#js");

const applyBtn = $("#applyBtn");
const resetBtn = $("#resetBtn");
const pingBtn = $("#pingBtn");

function setStatus(text, isError = false) {
  statusText.textContent = text;
  statusText.style.color = isError ? "#f87171" : "#94a3b8";
}

function showResult(obj) {
  try {
    resultBox.textContent = JSON.stringify(obj, null, 2);
  } catch {
    resultBox.textContent = String(obj);
  }
}

function nowRunId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `run_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

async function sendToBackground(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (resp) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(resp);
    });
  });
}

applyBtn?.addEventListener("click", async () => {
  setStatus("Applying adaptations...");
  const msg = {
    type: "pl_apply_adaptations",
    css: cssEl.value || "",
    js: jsEl.value || "",
    profile: profileEl.value || "",
    rationale: rationaleEl.value || "",
    runId: nowRunId()
  };
  const resp = await sendToBackground(msg);
  if (resp?.ok) {
    setStatus("Adaptations applied.");
  } else {
    setStatus("Failed to apply adaptations.", true);
  }
  showResult(resp || { ok: false, error: "No response" });
});

resetBtn?.addEventListener("click", async () => {
  setStatus("Resetting adaptations...");
  const resp = await sendToBackground({ type: "pl_reset_adaptations" });
  if (resp?.ok) {
    setStatus("Adaptations reset.");
  } else {
    setStatus("Failed to reset adaptations.", true);
  }
  showResult(resp || { ok: false, error: "No response" });
});

pingBtn?.addEventListener("click", async () => {
  setStatus("Pinging tab...");
  const resp = await sendToBackground({ type: "pl_ping" });
  if (resp?.ok) {
    setStatus("Ping OK.");
  } else {
    setStatus("Ping failed.", true);
  }
  showResult(resp || { ok: false, error: "No response" });
});

// Initialize
setStatus("Ready.");
showResult({ message: "Idle." });