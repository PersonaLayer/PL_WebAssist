(() => {
  "use strict";

  const STYLE_ID = "pl-webassist-style";
  const META_FLAG = "data-pl-webassist";
  const TELEMETRY_EVENT = "pl:webassist:telemetry";

  function applyCSS(css) {
    try {
      let styleEl = document.getElementById(STYLE_ID);
      if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = STYLE_ID;
        styleEl.setAttribute(META_FLAG, "true");
        document.documentElement.appendChild(styleEl);
      }
      styleEl.textContent = css || "";
      return { ok: true, bytes: (css || "").length };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  }

  function applyJS(js) {
    try {
      if (!js) return { ok: true, executed: false };
      const script = document.createElement("script");
      script.setAttribute(META_FLAG, "true");
      script.textContent = `
        (function(){
          try {
            ${js}
          } catch(e) {
            console.warn('[PL-WebAssist] JS error:', e);
          }
        })();
      `;
      (document.head || document.documentElement).appendChild(script);
      // Cleanup element after injection to reduce DOM noise
      setTimeout(() => script.remove(), 25);
      return { ok: true, executed: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  }

  function resetAdaptations() {
    try {
      const styleEl = document.getElementById(STYLE_ID);
      if (styleEl) styleEl.remove();
      // Remove any transient injected scripts marked by META_FLAG (should be gone already)
      document.querySelectorAll(\`script[\${META_FLAG}]\`).forEach(el => el.remove());
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  }

  function emitTelemetry(detail) {
    try {
      const ev = new CustomEvent(TELEMETRY_EVENT, { detail });
      window.dispatchEvent(ev);
    } catch (_) {}
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    const startedAt = Date.now();
    if (!msg || !msg.type) return;

    if (msg.type === "pl_apply_adaptations") {
      const cssRes = applyCSS(msg.css || "");
      const jsRes = applyJS(msg.js || "");
      const elapsed = Date.now() - startedAt;
      const res = {
        type: "pl_apply_adaptations_result",
        ok: Boolean(cssRes.ok && jsRes.ok),
        css: cssRes,
        js: jsRes,
        profile: msg.profile || "",
        rationale: msg.rationale || "",
        runId: msg.runId || "",
        elapsed_ms: elapsed
      };
      emitTelemetry(res);
      sendResponse(res);
      return true;
    }

    if (msg.type === "pl_reset_adaptations") {
      const resetRes = resetAdaptations();
      const elapsed = Date.now() - startedAt;
      const res = { type: "pl_reset_adaptations_result", ...resetRes, elapsed_ms: elapsed };
      emitTelemetry(res);
      sendResponse(res);
      return true;
    }

    if (msg.type === "pl_ping") {
      sendResponse({ type: "pl_pong", ok: true, ts: Date.now() });
      return true;
    }
  });

  // Optional: expose a minimal debug API for manual testing
  Object.defineProperty(window, "PLWebAssist", {
    value: {
      applyCSS,
      applyJS,
      reset: resetAdaptations
    },
    writable: false
  });
})();