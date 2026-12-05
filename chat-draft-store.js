// Keep a single draft per site in extension-local storage, never in history or sync.
(() => {
  "use strict";
  const key = "ttChatDraft:" + location.hostname;
  const limit = 64 * 1024;
  let edited = false;
  document.addEventListener("tt-chat-draft-save", event => {
    const value = event.detail;
    if (typeof value !== "string" || value.length > limit) return;
    edited = true;
    try {
      (value ? chrome.storage.local.set({ [key]: value }) : chrome.storage.local.remove(key)).catch(() => {});
    } catch { /* Extension may have been reloaded while this page stayed open. */ }
  });
  chrome.storage.local.get(key).then(result => {
    if (!edited) document.dispatchEvent(new CustomEvent("tt-chat-draft-load", {
      detail: typeof result[key] === "string" ? result[key] : ""
    }));
  }).catch(() => {});
})();
