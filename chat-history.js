(function () {
  "use strict";

  const records = TTChatRecord;
  const since = Date.now();
  const paletteKey = "ttc:player-colors:" + location.origin;
  let palette = {};
  function refreshCachedColors(root) {
    for (const name of root?.querySelectorAll(".username[data-tt-display-id]:not([data-tt-original-color])") || []) {
      const entry = palette["p:" + name.dataset.ttDisplayId];
      if (!records.safeColor(entry?.color)) continue;
      if (name.style.color !== entry.color) name.style.color = entry.color;
      const stroke = records.safeColor(entry.stroke);
      if (stroke) name.style.setProperty("--stroke-colour", stroke);
    }
  }
  const markedBody = "#chat .content > .body[data-tt-chat-body]";
  async function send(action, fields) {
    const reply = await chrome.runtime.sendMessage({ channel: "tt-history", action, ...fields });
    if (!reply?.ok) throw new Error(reply?.error || "Chat history request failed");
    return reply;
  }
  let enabled = false, chunk = 50, binding, timer, writing = false;
  const pending = [];
  let legacyPending = false, detached = false, bindTimer;
  function stopIfDetached(error) {
    if (!/extension context invalidated/i.test(error?.message || "") && globalThis.chrome?.runtime?.id) return false;
    // A reloaded/uninstalled extension cannot be revived by this old page.
    // Leave persisted data (and pending memory) alone; stop using its bridge.
    detached = true;
    enabled = false;
    clearTimeout(timer);
    clearTimeout(binding?.captureTimer);
    clearInterval(bindTimer);
    binding?.observer.disconnect();
    binding?.viewport.disconnect();
    binding?.events.abort();
    return true;
  }

  function migrateLegacy() {
    if (!enabled || legacyPending) return;
    try {
      const key = "tt-chat-cache-v1";
      const legacy = JSON.parse(localStorage.getItem(key) || "null");
      if (!Array.isArray(legacy?.rows) || !legacy.rows.length) return;
      legacyPending = true;
      legacy.rows.forEach((html, i) => {
        const message = records.read({ html });
        if (message.text) pending.push({
          ...message, id: "legacy-v1-" + i, t: since - (legacy.rows.length - i) * 1000
        });
      });
      scheduleWrite();
    } catch (error) { console.warn("[TT] Could not migrate chat history", error.message); }
  }

  function scheduleWrite(delay = 200) {
    if (timer || writing || !pending.length || !enabled) return;
    timer = setTimeout(async () => {
      timer = null;
      if (!enabled) return;
      writing = true;
      const batch = pending.slice(0, 200);
      let saved = false;
      try {
        saved = (await send("add", { rows: batch })).ok;
        if (saved) {
          if (pending[0] === batch[0]) pending.splice(0, batch.length);
          if (legacyPending && enabled && !pending.some(record => record.id.startsWith("legacy-v1-"))) {
            localStorage.removeItem("tt-chat-cache-v1");
            legacyPending = false;
            if (binding) { reset(binding); load(binding); }
          }
        }
      } catch (error) { if (!stopIfDetached(error)) console.warn("[TT] Could not save chat history", error.message); }
      finally { writing = false; scheduleWrite(saved ? 200 : 3000); }
    }, delay);
  }

  const identitySignature = message => JSON.stringify([
    message.sender, message.displayId, message.nativeNames,
    message.textColor || "", message.textStroke || "", message.textParts || null, message.parts || null,
    message.foreign, message.self
  ]);

  function queueRecord(state, row, message, previous) {
    const id = previous?.id || [...crypto.getRandomValues(new Uint32Array(4))]
      .map(value => value.toString(16).padStart(8, "0")).join("");
    const record = { ...message, t: previous?.t ?? Date.now(), id };
    state.rowRecords.set(row, record);
    pending.push(record);
  }

  function capture(state, changed = new Set(), topLevel = true) {
    if (!enabled || !state.reconciled) return;
    if (!topLevel) {
      let dirty = false;
      for (const row of changed) {
        if (!row.isConnected || row.parentElement !== state.body) continue;
        const prior = state.rowRecords.get(row);
        if (!prior) continue;
        const message = records.fromRow(row);
        if (identitySignature(message) !== identitySignature(prior)) {
          state.seen.set(row, records.fingerprint(message));
          queueRecord(state, row, message, prior);
          dirty = true;
        }
      }
      if (dirty) scheduleWrite();
      return;
    }
    const rows = [...state.body.querySelectorAll(":scope > .chatMessage")];
    const rebuild = rows.length && state.previous.length && rows.every(row => !state.seen.has(row));
    const previousCounts = new Map();
    if (rebuild) {
      for (const entry of state.previous) previousCounts.set(entry, (previousCounts.get(entry) || 0) + 1);
    }
    const snapshot = [];
    for (const row of rows.reverse()) {
      if (state.seen.has(row)) {
        const prior = state.rowRecords.get(row);
        if (prior && changed.has(row)) {
          const message = records.fromRow(row);
          if (identitySignature(message) !== identitySignature(prior)) {
            state.seen.set(row, records.fingerprint(message));
            queueRecord(state, row, message, prior);
          }
        }
        snapshot.push(state.seen.get(row));
        continue;
      }
      const message = records.fromRow(row);
      if (!message.text) continue;
      const fingerprint = records.fingerprint(message);
      state.seen.set(row, fingerprint);
      snapshot.push(fingerprint);
      if (previousCounts.get(fingerprint)) {
        previousCounts.set(fingerprint, previousCounts.get(fingerprint) - 1);
      } else {
        queueRecord(state, row, message);
      }
    }
    if (snapshot.length) state.previous = snapshot;
    scheduleWrite();
  }

  function flushCapture(state) {
    if (!state) return;
    clearTimeout(state.captureTimer);
    state.captureTimer = null;
    if (!state.pendingTop && !state.pendingChanged.size) return;
    const top = state.pendingTop;
    const changed = new Set(state.pendingChanged);
    state.pendingTop = false;
    state.pendingChanged.clear();
    capture(state, changed, top);
  }

  function scheduleCapture(state) {
    if (state.captureTimer) return;
    state.captureTimer = setTimeout(() => flushCapture(state), 60);
  }

  async function load(state) {
    if (!enabled || state.loading || !state.more || !state.body.isConnected) return;
    state.loading = true;
    const cursor = state.cursor;
    let applied = false;
    try {
      const reply = await send("list", { cursor, limit: chunk });
      if (!reply?.ok || !enabled || state !== binding || cursor !== state.cursor) return;
      applied = true;
      const page = reply.data;
      state.more = page.more;
      if (page.cursor) state.cursor = page.cursor;
      // On reload the game may replay the tail of the previous conversation.
      // Suppress only a matching sequence at the history boundary.
      if (state.first && !state.reconciled) {
        const live = [...state.body.querySelectorAll(":scope > .chatMessage")];
        const current = live.map(row => records.fingerprint(records.fromRow(row)));
        const saved = page.rows.map(row => records.fingerprint(records.read(row)));
        let overlap = Math.min(current.length, saved.length);
        while (overlap && (overlap < 2 || !saved.slice(0, overlap).every((fingerprint, i) =>
          fingerprint === current[current.length - overlap + i]))) overlap--;
        for (let i = 0; i < overlap; i++) {
          const row = live[live.length - overlap + i];
          state.seen.set(row, saved[i]);
          state.rowRecords.set(row, page.rows[i]);
        }
        page.rows = page.rows.slice(overlap);
      }
      if (!page.rows.length) return;

      const body = state.body;
      const prevTop = body.scrollTop, prevHeight = body.scrollHeight;
      const reversed = body.closest("#chat").classList.contains("tt-reverse-layout");
      const wasAtLatest = reversed && (state.first || prevHeight <= body.clientHeight + 2) &&
        prevHeight - body.clientHeight - prevTop < 60;
      state.first = false;
      const list = state.list || document.createElement("div");
      list.className = "tt-cached-rows";
      const fragment = document.createDocumentFragment();
      for (const row of page.rows) fragment.append(records.create(row));
      if (reversed) body.setAttribute("data-tt-history-adjust", "");
      list.append(fragment);
      if (!list.isConnected) body.append(list);
      state.list = list;
      refreshCachedColors(list);
      if (reversed) queueMicrotask(() => {
        if (state === binding && body.isConnected) {
          body.scrollTop = wasAtLatest ? body.scrollHeight : prevTop + body.scrollHeight - prevHeight;
        }
        requestAnimationFrame(() => body.removeAttribute("data-tt-history-adjust"));
      });
    } catch (error) { if (!stopIfDetached(error)) console.warn("[TT] Could not load chat history", error.message); }
    finally {
      state.loading = false;
      if (state === binding && enabled) {
        if (!applied && cursor !== state.cursor) {
          load(state);
        } else if (!state.reconciled) {
          state.reconciled = true;
          capture(state);
        }
        if (applied && state.more) fillScrollport(state);
      }
    }
  }

  function fillScrollport(state) {
    const body = state.body;
    if (!enabled || state !== binding || !state.more || state.loading || body.clientHeight < 8 ||
        !body.closest("#chat:is(.open,.opening):not(.tt-chat-stream-transient)") ||
        body.scrollHeight > body.clientHeight + 1) return;
    requestAnimationFrame(() => {
      if (state === binding && body.clientHeight >= 8 && body.scrollHeight <= body.clientHeight + 1 &&
          body.closest("#chat:is(.open,.opening):not(.tt-chat-stream-transient)")) load(state);
    });
  }

  function reset(state) {
    state.cursor = { t: since, order: -1 };
    state.first = true;
    state.more = true;
    state.list?.remove();
    state.list = null;
  }

  function bind() {
    const body = document.querySelector(markedBody);
    if (!body || binding?.body === body) return;
    if (binding) {
      clearTimeout(binding.captureTimer);
      binding.observer.disconnect();
      binding.events.abort();
      binding.viewport.disconnect();
    }
    const state = { body, seen: new WeakMap(), rowRecords: new WeakMap(), previous: [], pendingTop: false, pendingChanged: new Set(), captureTimer: null, events: new AbortController() };
    binding = state;
    state.viewport = new ResizeObserver(() => fillScrollport(state));
    state.viewport.observe(body);
    body.addEventListener("wheel", () => fillScrollport(state), { passive: true, signal: state.events.signal });
    reset(state);
    const styleTarget = records.username + ', .messageText, .systemText, [class*="messageText" i], text, tspan';
    state.observer = new MutationObserver(mutations => {
      let any = false;
      for (const mutation of mutations) {
        if (mutation.target === body) { state.pendingTop = true; any = true; continue; }
        const element = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
        const row = element?.closest(".chatMessage");
        if (row?.parentElement === body && !row.hasAttribute("data-tt-cached") && (element.closest(styleTarget) ||
            [...mutation.addedNodes, ...mutation.removedNodes].some(node => node.nodeType === 1 &&
              (node.matches(styleTarget) || node.querySelector(styleTarget))))) {
          state.pendingChanged.add(row);
          any = true;
        }
      }
      if (any) scheduleCapture(state);
      if (state.list && !state.list.isConnected) {
        reset(state);
        load(state);
      }
    });
    state.observer.observe(body, { childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ["data-player-id", "data-tt-display-id", "style", "fill", "stroke"] });
    body.addEventListener("scroll", () => {
      if (!body.clientHeight || body.hasAttribute("data-tt-range-anchoring")) return;
      const reverse = body.closest("#chat").classList.contains("tt-reverse-layout");
      if (reverse ? body.scrollTop <= 60 : body.scrollHeight - body.clientHeight - body.scrollTop <= 60) load(state);
    }, { signal: state.events.signal });
    load(state);
  }

  function applySettings(data) {
    if (detached) return;
    const before = enabled;
    enabled = data.cacheEnabled !== false;
    chunk = Math.min(200, Math.max(10, Number(data.cacheChunk) || 50));
    if (!enabled) {
      pending.length = 0;
      legacyPending = false;
    } else if (!before) migrateLegacy();
    if (binding && before !== enabled) {
      reset(binding);
      if (enabled) { binding.reconciled = false; load(binding); }
    }
    bind();
  }

  async function readSettings() {
    if (detached) return;
    try { applySettings(await chrome.storage.local.get(["cacheEnabled", "cacheChunk"])); }
    catch (error) { if (!stopIfDetached(error)) console.warn("[TT] Could not read chat-history settings", error.message); }
  }
  // Hand pending snapshots to the extension worker on ordinary reload / navigation
  // instead of waiting for the debounce timer in a document that is going away.
  window.addEventListener("pagehide", () => {
    if (!enabled || detached) return;
    flushCapture(binding);
    if (!pending.length) return;
    for (let i = 0; i < pending.length; i += 200) {
      void send("add", { rows: pending.slice(i, i + 200) }).catch(stopIfDetached);
    }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (detached || area !== "local") return;
    if (changes.cacheEnabled || changes.cacheChunk) readSettings();
    if (changes[paletteKey]) {
      palette = changes[paletteKey].newValue?.colors || {};
      refreshCachedColors(binding?.list);
    }
  });
  chrome.storage.local.get(paletteKey).then(data => {
    palette = data[paletteKey]?.colors || {};
    refreshCachedColors(binding?.list);
  }).catch(stopIfDetached);
  readSettings().then(() => { if (!detached) bindTimer = setInterval(bind, 200); });
})();
