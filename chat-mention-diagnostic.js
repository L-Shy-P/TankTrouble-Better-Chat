/* Local manual diagnostic; never reads names, message text, or input value. */
(() => {
  const BUILD = "N21-1493af68e31e";
  chrome.runtime.onMessage.addListener((req, sender, respond) => {
    if (req?.channel !== "tt-mention-diagnostic" || sender.id !== chrome.runtime.id || window !== window.top) return;
    const chat = document.getElementById("chat");
    const input = chat?.querySelector(".content > form textarea");
    const body = chat?.querySelector(".content > .body");
    const live = body ? Array.from(body.querySelectorAll(":scope > .chatMessage .username.foreign[data-player-id]")) : [];
    function hit(el) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || getComputedStyle(el).visibility !== "visible") return false;
      const target = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return !!(target && (target === el || el.contains(target)));
    }
    const count = sel => chat?.querySelectorAll(sel).length || 0;
    respond({
      build: BUILD,
      adapter: chat?.dataset.ttMentionDiagnosticVersion || null,
      factory: chat?.dataset.ttMentionDiagnosticFactory === "yes",
      site: document.querySelector('meta[name="version"]')?.content || null,
      route: location.pathname === "/game" || location.pathname === "/" ? location.pathname : "other",
      state: !chat ? "absent" : chat.classList.contains("tt-chat-stream-idle") ? "stream" : chat.matches(".open, .opening") ? "list" : "closed",
      composer: !input ? "absent" : input.disabled || input.readOnly ? "disabled" : "enabled",
      live: live.length,
      liveHit: live.filter(hit).length,
      stream: count(".tt-chat-feed .username[data-tt-whisper-id]"),
      streamReady: count(".tt-chat-feed .username[data-tt-whisper-ready]"),
      cache: count(".tt-cached-rows .username"),
      cacheId: count(".tt-cached-rows .username[data-tt-whisper-id]"),
      cacheReady: count(".tt-cached-rows .username[data-tt-whisper-ready]")
    });
  });
})();