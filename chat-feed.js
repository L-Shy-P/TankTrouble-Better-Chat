const TT_STREAM_DEFAULTS = Object.freeze({ minSeconds: 5, maxSeconds: 15, limit: 4 });

function normalizeChatStreamOptions(value) {
  function integer(key, max) {
    const raw = value?.[key];
    const parsed = typeof raw === "number" || typeof raw === "string" && raw.trim() ? Number(raw) : NaN;
    return Number.isFinite(parsed) ? Math.max(1, Math.min(max, Math.round(parsed))) : TT_STREAM_DEFAULTS[key];
  }
  const minSeconds = integer("minSeconds", 60);
  return {
    minSeconds,
    maxSeconds: Math.max(minSeconds, integer("maxSeconds", 60)),
    limit: integer("limit", 12)
  };
}

globalThis.TTChatFeed = (chat, body, isEditing, shouldHide) => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const easing = "cubic-bezier(.18,.78,.23,1)";
  const records = TTChatRecord;
  const layer = document.createElement("div");
  layer.className = "tt-chat-feed";
  layer.setAttribute("role", "group");
  layer.setAttribute("aria-label", document.documentElement.lang?.startsWith("zh") ? "聊天消息" : "Chat messages");
  chat.append(layer);
  chat.classList.add("tt-has-feed");
  const stack = document.createElement("div");
  stack.className = "tt-chat-feed-stack";
  layer.append(stack);

  const fillLayer = el => el.getAttribute("fill") !== "none" && !el.getAttribute("class")?.includes("Stroke");
  let enabled = false, idle = false, idleHeight = null, idleRefHeight = null, temporaryOnly = false, hideInput = false, leaveTimer;
  let options = TT_STREAM_DEFAULTS, notification;
  let previous = new Map(), previousDirty = false, lastGeoKey = "";
  let entries = [];
  let preferredSide, sideFrame = 0, pendingRestore = false;
  // A system notification has no sender. Its player names are inline
  // tokens, not a chat prefix (e.g. "Alpha and Beta have left").
  function systemParts(row) {
    const parts = [];
    function walk(node, inheritedSource) {
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          if (child.textContent) parts.push({ kind: "text", text: child.textContent, source: inheritedSource });
        } else if (child.nodeType !== Node.ELEMENT_NODE || child.matches(".tt-row-highlight, .tt-row-lower") || !fillLayer(child)) {
          continue;
        } else if (child.matches("br")) {
          parts.push({ kind: "break" });
        } else if (child.matches(records.username)) {
          parts.push({ kind: "name", text: child.textContent, source: child, id: child.dataset.playerId || child.dataset.ttDisplayId || "" });
        } else if (child.childNodes.length && child.namespaceURI !== "http://www.w3.org/2000/svg") {
          const nextSource = child.matches(".systemText, .messageText, [class*='systemText' i], [class*='messageText' i]") || child.style?.color
            ? child : inheritedSource;
          walk(child, nextSource);
        } else {
          parts.push({ kind: "text", text: child.textContent, source: child });
        }
      }
    }
    walk(row, undefined);
    return parts;
  }
  const keyOf = row => {
    const message = records.fromRow(row, true);
    return message.system
      ? JSON.stringify(["system", ...systemParts(row).map(part => [part.kind, part.id || part.text || ""])])
      : records.fingerprint(message);
  };
  const liveRows = () => [...body.querySelectorAll(":scope > .chatMessage")];
  const visibility = () => chat.matches(".open, .opening");
  const nativeWasOpen = () => chat.classList.contains("open");

  function playNotification() {
    // The game already plays this asset when its window is unfocused.
    if (!enabled || !idle || !nativeWasOpen() || !document.hasFocus()) return;
    let sound;
    try { sound = document.cookie.match(/(?:^|;\s*)sound=([^;]*)/)?.[1]; } catch (error) { return; }
    if (sound === "off") return;
    if (!notification) {
      const resource = performance.getEntriesByType("resource").find(entry => {
        const url = new URL(entry.name);
        return url.origin === location.origin &&
          /^\/(?:build\/)?assets\/audio\/ChatNotification(?:-[a-f0-9]+)?\.(?:webm|m4a)$/i.test(url.pathname);
      });
      notification = new Audio(resource?.name || "/build/assets/audio/ChatNotification-105d7206.webm");
      notification.addEventListener("error", () => {
        notification.src = "/assets/audio/ChatNotification.m4a";
        playNotification();
      }, { once: true });
    }
    if (!notification.paused) return;
    notification.volume = sound === "low" ? .1 : sound === "medium" ? .4 : 1;
    notification.play().catch(() => {});
  }

  function clear() {
    clearTimeout(leaveTimer);
    leaveTimer = null;
    entries.forEach(entry => {
      clearTimeout(entry.timer);
      entry.namesObserver?.disconnect();
    });
    entries = [];
    stack.replaceChildren();
    layer.querySelectorAll(":scope > .tt-chat-feed-exit").forEach(element => element.remove());
    delete layer.dataset.ttFeedSide;
    preferredSide = undefined;
  }

  function refresh() {
    // Keep an idle stream masked until editing resumes. Closing the native chat
    // itself also fades its list out, so unmasking it during that fade flashes history.
    const next = enabled && !isEditing();
    const transient = next && (idleHeight === 0 || temporaryOnly);
    const hideComposer = next && hideInput;
    const wasTransient = chat.classList.contains("tt-chat-stream-transient");
    const wasHideComposer = chat.classList.contains("tt-chat-stream-hide-input");
    if (transient && visibility()) {
      clearTimeout(leaveTimer);
      leaveTimer = null;
    } else if ((entries.length || layer.childElementCount > 1) && !leaveTimer) {
      // Keep the outgoing rendering intact while it fades; never rewrite its
      // rows as native history while a resize or an input click is in flight.
      if (reduced.matches) clear();
      else leaveTimer = setTimeout(clear, 205);
    }
    if (next !== idle || transient !== wasTransient) {
      body.dispatchEvent(new Event("tt-chat-range-will-change"));
      body.dispatchEvent(new CustomEvent("tt-chat-range-reveal", {
        detail: { idle: next, temporary: transient, height: idleHeight, refHeight: idleRefHeight }
      }));
    }
    chat.classList.toggle("tt-chat-stream-legacy-only", next && temporaryOnly);
    chat.classList.toggle("tt-chat-stream-transient", transient);
    chat.classList.toggle("tt-chat-stream-hide-input", hideComposer);
    const form = chat.querySelector(":scope > .content > form");
    if (form) form.inert = hideComposer;
    stack.inert = !transient || !visibility();
    if (next === idle && transient === wasTransient && hideComposer === wasHideComposer) return;
    idle = next;
    chat.classList.toggle("tt-chat-stream-idle", idle);
    body.dispatchEvent(new CustomEvent("tt-chat-filter-change", { bubbles: true }));
  }

  function feedSide() {
    return layer.dataset.ttFeedSide || (chat.classList.contains("tt-chat-above") ? "above" : "below");
  }

  function fitFeed(allowRestore = false) {
    if (!entries.length || !chat.classList.contains("tt-chat-stream-transient") ||
        !chat.classList.contains("tt-chat-viewport")) return;
    const preferred = chat.classList.contains("tt-chat-above") ? "above" : "below";
    if (preferred !== preferredSide) {
      preferredSide = preferred;
      layer.dataset.ttFeedSide = preferred;
    }
    const css = getComputedStyle(chat);
    const above = parseFloat(css.getPropertyValue("--tt-chat-feed-above"));
    const below = parseFloat(css.getPropertyValue("--tt-chat-feed-below"));
    if (!Number.isFinite(above) || !Number.isFinite(below)) return;
    const view = window.visualViewport;
    const top = view?.offsetTop || 0, bottom = top + (view?.height || window.innerHeight);
    const root = chat.getBoundingClientRect().top;
    const available = { above: root + above - top - 2, below: bottom - root - below - 2 };
    const current = feedSide(), other = current === "above" ? "below" : "above";
    // Restore preferred placement when display dimensions change enough to fit it;
    // otherwise stay on the current side while it fits so expiring lines do not jump.
    if (allowRestore && current !== preferred && stack.offsetHeight <= available[preferred] + 1) {
      layer.dataset.ttFeedSide = preferred;
      layer.querySelectorAll(":scope > .tt-chat-feed-exit").forEach(element => element.remove());
    } else if (stack.offsetHeight > available[current] + 1 && available[other] > available[current] + 4) {
      layer.dataset.ttFeedSide = other;
      layer.querySelectorAll(":scope > .tt-chat-feed-exit").forEach(element => element.remove());
    }
  }

  function scheduleFit(allowRestore = false) {
    if (allowRestore === true) pendingRestore = true;
    if (!entries.length || sideFrame) return;
    sideFrame = requestAnimationFrame(() => {
      sideFrame = 0;
      const restore = pendingRestore;
      pendingRestore = false;
      const before = measure(), side = feedSide();
      fitFeed(restore);
      if (side !== feedSide()) reposition(before);
    });
  }

  function reposition(before) {
    if (reduced.matches) return;
    for (const { element } of entries) {
      const previous = before.get(element);
      if (!previous) continue;
      element.getAnimations().forEach(animation => animation.cancel());
      const delta = previous.top - element.getBoundingClientRect().top;
      if (Math.abs(delta) > .5 || previous.opacity < .99) element.animate(
        [{ transform: "translateY(" + delta + "px)", opacity: previous.opacity }, { transform: "none", opacity: 1 }],
        { duration: 290, easing });
    }
  }

  const measure = () => new Map(entries.map(({ element }) => [element, {
    top: element.getBoundingClientRect().top, opacity: +getComputedStyle(element).opacity
  }]));

  function remove(entry, animate = true) {
    const position = entries.indexOf(entry);
    if (position === -1) return;
    const before = measure();
    clearTimeout(entry.timer);
    entry.namesObserver?.disconnect();
    entries.splice(position, 1);
    if (animate && !reduced.matches && idle) {
      const rect = entry.element.getBoundingClientRect(), box = layer.getBoundingClientRect();
      entry.element.getAnimations().forEach(animation => animation.cancel());
      entry.element.classList.add("tt-chat-feed-exit");
      entry.element.inert = true;
      entry.element.setAttribute("aria-hidden", "true");
      Object.assign(entry.element.style, {
        position: "absolute", margin: "0", top: rect.top - box.top + "px", left: "0", width: rect.width + "px"
      });
      layer.append(entry.element);
      const outward = feedSide() === "above" ? -8 : 8;
      entry.element.animate([{ opacity: before.get(entry.element).opacity }, { opacity: 0, transform: "translateY(" + outward + "px)" }],
        { duration: 210, easing, fill: "forwards" }).onfinish = () => entry.element.remove();
    } else {
      entry.element.remove();
    }
    reposition(before);
  }

  function visualElement(source) {
    if (!source || source.nodeType !== 1) return source;
    if (source.namespaceURI === "http://www.w3.org/2000/svg" && !/^(?:text|tspan)$/i.test(source.localName)) {
      const child = [...source.querySelectorAll("text, tspan")].find(fillLayer);
      if (child) return child;
    }
    return source;
  }

  function copyVisualColor(source, target, row) {
    const visual = visualElement(source);
    if (!visual) return;
    const isSvg = visual.namespaceURI === "http://www.w3.org/2000/svg";
    let rawColor = isSvg ? (visual.style?.fill || visual.getAttribute("fill") || "") : (visual.style?.color || "");
    let stroke = (visual.style?.getPropertyValue("--stroke-colour") || "").trim();
    if (!rawColor || (!stroke && isSvg)) {
      const style = getComputedStyle(visual);
      if (!rawColor) rawColor = isSvg ? style.fill : style.color;
      if (!stroke) stroke = (style.getPropertyValue("--stroke-colour") || "").trim();
    }
    if (CSS.supports("color", rawColor)) target.style.color = rawColor;
    if (!stroke && isSvg && row) {
      const strokeNode = [...row.querySelectorAll('text[fill="none"], [class*="Stroke"]')]
        .find(el => el.textContent === visual.textContent && (el.getAttribute("stroke") || el.style?.stroke));
      if (strokeNode) stroke = (strokeNode.style?.stroke || strokeNode.getAttribute("stroke") || getComputedStyle(strokeNode).stroke || "").trim();
    }
    if (CSS.supports("color", stroke)) target.style.setProperty("--stroke-colour", stroke);
    else target.style.removeProperty("--stroke-colour");
  }

  function messageSpan(row, className, text, selector, source) {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    source ||= [...row.querySelectorAll(selector)].find(el =>
      el.getAttribute("fill") !== "none" && !el.getAttribute("class")?.includes("Stroke"));
    if (source) copyVisualColor(source, span, row);
    return span;
  }

  function scheduleExpiry(entry) {
    clearTimeout(entry.timer);
    const duration = Math.min(options.maxSeconds * 1000, options.minSeconds * 1000 + entry.length * 56);
    const remaining = duration - (performance.now() - entry.started);
    function expire() {
      const selection = window.getSelection();
      if (entry.element.classList.contains("tt-row-checked") ||
          entry.element.matches(":hover") ||
          selection && !selection.isCollapsed && selection.containsNode(entry.element, true)) {
        entry.timer = setTimeout(expire, 700);
      } else remove(entry);
    }
    if (remaining <= 0) expire();
    else entry.timer = setTimeout(expire, remaining);
  }

  function add(message, row) {
    layer.querySelectorAll(":scope > .tt-chat-feed-exit").forEach(element => element.remove());
    if (entries.length >= options.limit) {
      const oldest = [...entries].reverse().find(entry => !entry.element.classList.contains("tt-row-checked"));
      if (!oldest) return;
      remove(oldest, false);
    }
    const before = measure();
    const element = document.createElement("div");
    element.className = "chatMessage tt-chat-feed-line";
    const content = document.createElement("span");
    content.className = "messageContent";
    const linkedNames = [];
    const linkedVisuals = [];
    if (message.system) {
      for (const part of systemParts(row)) {
        if (part.kind === "break") {
          content.append(document.createElement("br"));
        } else if (part.kind === "name") {
          const name = messageSpan(row, "username", part.text, records.username, part.source);
          name.setAttribute("translate", "no");
          if (part.id) {
            name.dataset.ttWhisperId = part.id;
            name.dataset.ttDisplayId = part.id;
            linkedNames.push([part.source, name]);
          }
          if (part.source) linkedVisuals.push([part.source, name]);
          content.append(name);
        } else if (part.text) {
          const span = messageSpan(row, "systemText", part.text, ".systemText", part.source);
          const colorSource = part.source || row.querySelector(".systemText");
          if (colorSource) linkedVisuals.push([colorSource, span]);
          content.append(span);
        }
      }
    } else if (message.sender) {
      const names = [...row.querySelectorAll(records.username)].filter(el =>
        fillLayer(el) && !el.parentElement?.closest(records.username));
      if (!names.length) {
        const name = messageSpan(row, "username", message.sender + ":", records.username);
        name.setAttribute("translate", "no");
        content.append(name, " ");
      } else for (const original of names) {
        const name = messageSpan(row, "username", original.textContent, records.username, original);
        name.setAttribute("translate", "no");
        const id = original.dataset.playerId || original.dataset.ttDisplayId;
        if (id) {
          name.dataset.ttWhisperId = id;
          name.dataset.ttDisplayId = id;
          linkedNames.push([original, name]);
        }
        linkedVisuals.push([original, name]);
        content.append(name, " ");
      }
    }
    if (!message.system) {
      const parts = [...row.querySelectorAll('.messageText, [class*="messageText" i]')].filter(el =>
        fillLayer(el) && !el.parentElement?.closest('.messageText, [class*="messageText" i]'));
      if (parts.length) {
        for (const source of parts) {
          const span = messageSpan(row, "messageText", source.textContent, ".messageText", source);
          linkedVisuals.push([source, span]);
          content.append(span);
        }
      } else content.append(messageSpan(row, "messageText", message.text, '.messageText, [class*="messageText" i]'));
    }
    element.append(content);
    stack.prepend(element);
    const entry = { element, row, started: performance.now(), length: Array.from(message.text).length };
    if (linkedVisuals.length) {
      // The stock name or color may be completed after the line arrived. Mirror only
      // its visible label/colors; keep the original position, lifetime and id.
      entry.namesObserver = new MutationObserver(() => {
        for (const [source, name] of linkedNames) {
          const sourceId = source.dataset.playerId || source.dataset.ttDisplayId;
          if (sourceId === name.dataset.ttWhisperId && source.textContent !== name.textContent) {
            name.textContent = source.textContent;
          }
        }
        for (const [source, target] of linkedVisuals) copyVisualColor(source, target, row);
      });
      const observed = new Set();
      for (const [source] of linkedVisuals) {
        if (observed.has(source)) continue;
        observed.add(source);
        entry.namesObserver.observe(source, {
          childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "fill", "stroke"]
        });
      }
    }
    entries.unshift(entry);
    fitFeed();
    scheduleExpiry(entry);
    reposition(before);
    if (!reduced.matches) {
      const direction = feedSide() === "above" ? 1 : -1;
      element.animate([
        { opacity: 0, transform: "translateY(" + direction * 19 + "px) scale(.97)" },
        { opacity: 1, transform: "none" }
      ], { duration: 300, easing });
    }
  }

  function collect() {
    refresh();
    if (!enabled) {
      previousDirty = true;
      return;
    }
    const live = liveRows();
    if (previousDirty) {
      previous = new Map(live.map(row => [row, keyOf(row)]));
      previousDirty = false;
      return;
    }
    const snapshot = new Map(live.map(row => [row, previous.get(row) ?? keyOf(row)]));
    const arrivals = live.filter(row => !previous.has(row));
    const rebuilt = previous.size && arrivals.length === live.length;
    const seen = new Map();
    if (rebuilt) {
      for (const key of previous.values()) seen.set(key, (seen.get(key) || 0) + 1);
    }
    const unseen = arrivals.filter(row => {
      const key = snapshot.get(row);
      const count = seen.get(key) || 0;
      if (!count) return true;
      seen.set(key, count - 1);
      return false;
    });
    previous = snapshot;
    if (!idle || !nativeWasOpen() || !unseen.length) return;
    const visible = unseen.filter(row => !shouldHide(row));
    if (chat.classList.contains("tt-chat-stream-transient")) {
      for (const row of visible.slice(0, options.limit).reverse()) {
        const message = records.fromRow(row, true);
        if (message.text || message.system && systemParts(row).some(part => part.kind === "name")) add(message, row);
      }
    }
    if (visible.some(row => {
      const message = records.identity(row);
      return !message.system && (message.foreign || row.classList.contains("reportable"));
    })) playNotification();
  }

  previous = new Map(liveRows().map(row => [row, keyOf(row)]));
  const changes = new MutationObserver(collect);
  changes.observe(body, { childList: true });
  changes.observe(chat, { attributes: true, attributeFilter: ["class"] });
  const geometry = new MutationObserver(() => {
    if (!entries.length) return;
    const key = [
      chat.classList.contains("tt-chat-above") ? 1 : 0,
      chat.classList.contains("tt-chat-stream-transient") ? 1 : 0,
      chat.style.getPropertyValue("--tt-chat-feed-above"),
      chat.style.getPropertyValue("--tt-chat-feed-below"),
      chat.style.getPropertyValue("--tt-chat-x"),
      chat.style.getPropertyValue("--tt-chat-y"),
      chat.style.getPropertyValue("--tt-chat-view-width"),
      chat.style.getPropertyValue("--tt-chat-view-height")
    ].join("|");
    if (key === lastGeoKey) return;
    lastGeoKey = key;
    scheduleFit(true);
  });
  geometry.observe(chat, { attributes: true, attributeFilter: ["style", "class"] });
  const stackSize = new ResizeObserver(() => scheduleFit(false));
  stackSize.observe(stack);
  const feedEvents = new AbortController();
  const onViewportChange = () => scheduleFit(true);
  window.addEventListener("resize", onViewportChange, { signal: feedEvents.signal });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", onViewportChange, { signal: feedEvents.signal });
    window.visualViewport.addEventListener("scroll", onViewportChange, { passive: true, signal: feedEvents.signal });
  }
  let dprQuery = null;
  function watchDpr() {
    dprQuery?.removeEventListener("change", onDprChange);
    dprQuery = typeof matchMedia === "function" ? matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`) : null;
    dprQuery?.addEventListener("change", onDprChange, { once: true });
  }
  function onDprChange() {
    if (feedEvents.signal.aborted) return;
    watchDpr();
    scheduleFit(true);
  }
  watchDpr();
  return {
    sourceRow(projection) {
      const entry = entries.find(item => item.element === projection);
      if (!entry) return null;
      if (entry.row.parentElement === body) return entry.row;
      const id = entry.row.dataset.chatMessageId;
      return id ? liveRows().find(row => row.dataset.chatMessageId === id) : null;
    },
    setIdleHeight(pixels, refPixels = undefined) {
      const height = Number.isFinite(pixels) ? Math.max(0, Math.min(32768, pixels)) : null;
      const refHeight = height !== null && Number.isFinite(refPixels) && refPixels > 0
        ? Math.max(1, Math.min(32768, Math.round(refPixels)))
        : null;
      if ((height !== idleHeight || refHeight !== idleRefHeight) && idle) {
        body.dispatchEvent(new Event("tt-chat-range-will-change"));
      }
      idleHeight = height;
      idleRefHeight = refHeight;
      if (height === null) {
        chat.style.removeProperty("--tt-stream-configured-height");
        delete chat.dataset.ttStreamConfigHeight;
        delete chat.dataset.ttStreamRefHeight;
      } else {
        chat.style.setProperty("--tt-stream-configured-height", height + "px");
        chat.dataset.ttStreamConfigHeight = String(height);
        if (refHeight !== null) chat.dataset.ttStreamRefHeight = String(refHeight);
        else delete chat.dataset.ttStreamRefHeight;
      }
      refresh();
    },
    configure(on, nextOptions, onlyTemporary = false, hideInputWhenIdle = false) {
      const next = normalizeChatStreamOptions(nextOptions);
      const timingChanged = options.minSeconds !== next.minSeconds || options.maxSeconds !== next.maxSeconds;
      const turningOn = !!on && (!enabled || previousDirty);
      options = next;
      enabled = on;
      temporaryOnly = onlyTemporary;
      hideInput = !!hideInputWhenIdle;
      if (turningOn) {
        previous = new Map(liveRows().map(row => [row, keyOf(row)]));
        previousDirty = false;
      }
      refresh();
      while (entries.length > options.limit) remove(entries.at(-1), false);
      for (const entry of [...entries]) if (shouldHide(entry.row)) remove(entry);
      if (timingChanged) entries.slice().forEach(scheduleExpiry);
    },
    refresh,
    destroy() {
      feedEvents.abort();
      dprQuery?.removeEventListener("change", onDprChange);
      dprQuery = null;
      changes.disconnect();
      geometry.disconnect();
      stackSize.disconnect();
      cancelAnimationFrame(sideFrame);
      clear();
      const form = chat.querySelector(":scope > .content > form");
      if (form) form.inert = false;
      chat.classList.remove("tt-has-feed", "tt-chat-stream-idle", "tt-chat-stream-transient", "tt-chat-stream-legacy-only", "tt-chat-stream-hide-input");
      chat.style.removeProperty("--tt-stream-configured-height");
      delete chat.dataset.ttStreamConfigHeight;
      delete chat.dataset.ttStreamRefHeight;
      layer.remove();
    }
  };
};
