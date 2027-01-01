(function () {
  "use strict";

  const key = "chatFilters";
  const HOVER_DELAY = 240;
  const APPEARANCE = { messageSize: [12, 10, 24], inputSize: [13, 11, 24], lineSpacing: [117, 100, 180] };
  const record = TTChatRecord;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const labels = {
    en: { title: "Chat settings", system: "Hide system messages", stream: "Stream new messages", players: "Muted players",
      temporaryOnly: "Temporary messages only", temporaryHint: "Use timed messages with no height limit. Turn this off to restore the saved history height.",
      hideInput: "Hide input box when idle", hideInputHint: "Hide the text box and controls when not typing. Press Enter or click the chat bubble to type.",
      streamOptions: "Stream display settings", minSeconds: "Shortest display (sec)", maxSeconds: "Longest display (sec)",
      limit: "Most messages at once", streamDefaults: "Restore defaults",
      resetRange: "Reset message area size", appearance: "Appearance", messageSize: "Message font size (px)", inputSize: "Input font size (px)",
      lineSpacing: "Message line height (%)",
      back: "Back", name: "Find a player", mute: "Mute", unmute: "Unmute", suggestions: "Recent players",
      alreadyMuted: "Already muted", noMuted: "No muted players.", noMatch: "No matching players.",
      empty: "Other players will appear here after they chat.", send: "Send", close: "Close chat",
      lightTheme: "Light mode", copyLast: "Copy last", copyBtn: "Copy", copied: "Copied",
      native: "Local filter. The game's /i and /u commands work separately." },
    zh: { title: "聊天设置", system: "隐藏系统消息", stream: "流式消息", players: "屏蔽玩家",
      temporaryOnly: "仅临时显示新消息", temporaryHint: "只按条数和时长显示，不设高度。关闭后恢复原来的常显高度。",
      hideInput: "空闲时隐藏输入框", hideInputHint: "不打字时隐藏输入框和设置；按回车或点击聊天气泡可重新输入。",
      streamOptions: "流式显示设置", minSeconds: "最短停留（秒）", maxSeconds: "最长停留（秒）",
      limit: "最多显示条数", streamDefaults: "恢复默认",
      resetRange: "重置消息区大小", appearance: "外观设置", messageSize: "消息字号（像素）", inputSize: "输入字号（像素）", lineSpacing: "消息行高（%）",
      back: "返回", name: "搜索玩家", mute: "屏蔽", unmute: "取消屏蔽", suggestions: "最近发言的玩家",
      alreadyMuted: "已屏蔽", noMuted: "暂无已屏蔽的玩家。", noMatch: "没有匹配的玩家。",
      empty: "其他玩家发言后，名称会显示在这里。", send: "发送", close: "收起聊天",
      lightTheme: "浅色模式", copyLast: "复制最近", copyBtn: "复制", copied: "已复制",
      native: "这是本地显示过滤。游戏的 /i 和 /u 命令可独立使用。" }
  };
  const canonical = name => (record.mentionName(name) || name).normalize("NFKC").trim().toLowerCase();
  let language = "en", preferences = {
    system: false, stream: false, temporaryOnly: false, hideInput: false, players: [], streamOptions: TT_STREAM_DEFAULTS, appearance: normalizeAppearance()
  }, state, savedListOpen, savedCopyLastCount = 10;

  function normalizeAppearance(value) {
    return Object.fromEntries(Object.entries(APPEARANCE).map(([key, [fallback, min, max]]) => {
      const number = value?.[key];
      return [key, Number.isFinite(number) ? Math.max(min, Math.min(max, Math.round(number))) : fallback];
    }));
  }

  function applyAppearance(chat) {
    const { messageSize, inputSize, lineSpacing } = preferences.appearance;
    const customMessage = messageSize !== APPEARANCE.messageSize[0];
    chat.classList.toggle("tt-chat-message-font", customMessage);
    chat.classList.toggle("tt-chat-input-font", inputSize !== APPEARANCE.inputSize[0]);
    chat.classList.toggle("tt-chat-line-spacing", customMessage || lineSpacing !== APPEARANCE.lineSpacing[0]);
    const css = {
      "--tt-chat-message-size": messageSize + "px", "--tt-chat-input-size": inputSize + "px",
      "--tt-chat-line-spacing": lineSpacing + "%"
    };
    for (const [name, value] of Object.entries(css)) {
      if (chat.style.getPropertyValue(name) !== value) chat.style.setProperty(name, value);
    }
  }

  function make(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  function button(cls, text) {
    const el = make("button", cls, text);
    el.type = "button";
    return el;
  }

  function rows(body) {
    return body.querySelectorAll(":scope > .chatMessage, :scope > .tt-cached-rows > .chatMessage");
  }

  function shouldHide(message, muted) {
    return message.system ? preferences.system : muted.has(canonical(message.sender));
  }

  function applyFilters(ctx, animate, candidates = rows(ctx.body)) {
    let changed = false;
    for (const row of candidates) {
      const hide = shouldHide(record.identity(row), ctx.muted);
      if (row.hasAttribute("data-tt-filtered") === hide) continue;
      changed = true;
      ctx.rowAnimations.get(row)?.cancel();
      row.toggleAttribute("data-tt-filtered", hide);
      if (!animate || reduced.matches || !isOpen(ctx)) {
        row.removeAttribute("data-tt-filter-leaving");
        continue;
      }
      row.toggleAttribute("data-tt-filter-leaving", hide);
      const height = row.getBoundingClientRect().height + "px";
      const full = { maxHeight: height, opacity: 1, transform: "none" };
      const folded = { maxHeight: "0px", paddingBlock: "0px", opacity: 0, transform: "translateY(-4px)" };
      const motion = row.animate(hide ? [full, folded] : [folded, full],
        { duration: 210, easing: "cubic-bezier(.2,.75,.25,1)", fill: "both" });
      ctx.rowAnimations.set(row, motion);
      motion.onfinish = () => {
        if (ctx.rowAnimations.get(row) !== motion) return;
        ctx.rowAnimations.delete(row);
        row.removeAttribute("data-tt-filter-leaving");
        motion.cancel();
        ctx.body.dispatchEvent(new Event("scroll"));
      };
    }
    if (changed) ctx.body.dispatchEvent(new CustomEvent("tt-chat-filter-change", { bubbles: true }));
  }

  function save(next) {
    preferences = next;
    updateState();
    chrome.storage.local.set({ [key]: next }).catch(() => {
      chrome.storage.local.get([key, "lang"]).then(readSettings);
    });
  }

  function isOpen(ctx) { return ctx.chat.matches(".open, .opening"); }

  function currentBubble(ctx) {
    return [...ctx.chat.querySelectorAll(".status.button")].find(el => el.getClientRects().length);
  }

  function trackChatToggle(ctx) {
    const action = { open: isOpen(ctx) };
    ctx.toggleAction = action;
    setTimeout(() => { if (ctx.toggleAction === action) ctx.toggleAction = null; }, 0);
  }

  function saveChatToggle(ctx) {
    if (!ctx.toggleAction || !ctx.chat.isConnected) return;
    const open = isOpen(ctx);
    if (open === ctx.toggleAction.open) return;
    ctx.toggleAction = null;
    savedListOpen = open;
    chrome.storage.local.set({ chatListOpen: open }).catch(() => {});
  }

  function restoreChatToggle(ctx) {
    if (ctx.restoredToggle || !ctx.chat.hasAttribute("data-tt-chat-layout-ready")) return;
    ctx.restoredToggle = true;
    if (typeof savedListOpen !== "boolean" || savedListOpen === isOpen(ctx)) return;
    const focused = document.activeElement;
    const editing = ctx.editing;
    currentBubble(ctx)?.click();
    // The game's native open() focuses the input as part of a normal click.
    if (document.activeElement === ctx.input && focused !== ctx.input) {
      ctx.input.blur();
      ctx.editing = editing;
      ctx.feed?.refresh();
      if (focused?.isConnected) focused.focus({ preventScroll: true });
    }
  }

  function observeNames(ctx, candidates) {
    const names = [...candidates].map(row => {
      for (const name of row.querySelectorAll(record.username)) {
        if (name.getAttribute("translate") !== "no") name.setAttribute("translate", "no");
        if (!name.hasAttribute("data-tt-account")) {
          const account = record.mentionName(name.textContent);
          if (account) name.setAttribute("data-tt-account", account);
        }
      }
      return record.identity(row);
    }).filter(message => message.sender);
    const observedOwn = new Set();
    const now = Date.now();
    if (!ctx.ownScannedAt || !ctx.own.size || now - ctx.ownScannedAt > 5000) {
      ctx.ownScannedAt = now;
      for (const el of document.querySelectorAll("[data-current-username]")) {
        observedOwn.add(canonical(el.dataset.currentUsername || ""));
      }
    }
    for (const message of names) {
      const id = canonical(message.sender);
      if (message.self) observedOwn.add(id);
      if (message.foreign && record.mentionName(message.sender)) {
        ctx.recent.delete(id);
        ctx.recent.set(id, message.sender);
      }
    }
    // Native incoming private messages may have no .foreign marker. Only
    // explicit current-user identities prove a sender is us.
    for (const id of observedOwn) if (id) ctx.own.add(id);
    while (ctx.recent.size > 200) ctx.recent.delete(ctx.recent.keys().next().value);
  }

  function changeMute(ctx, name, on) {
    const id = canonical(name);
    if (!id || ctx.own.has(id)) return;
    const players = preferences.players.filter(player => canonical(player) !== id);
    if (on && players.length < 500) players.push(name);
    save({ ...preferences, players });
  }

  function renderPlayers(ctx) {
    const t = labels[language], search = canonical(ctx.search.value);
    const matches = name => !search || canonical(name).includes(search);
    const suggested = [...ctx.recent.entries()].reverse().filter(([id, name]) =>
      !ctx.own.has(id) && !ctx.muted.has(id) && matches(name)).map(([, name]) => name).slice(0, 30);
    const muted = preferences.players.filter(matches);
    const key = JSON.stringify([language, !!search, suggested, muted, preferences.players.length]);
    if (ctx.playerKey === key) return;
    ctx.playerKey = key;
    const oldFocus = document.activeElement;
    const restore = oldFocus.dataset?.player;
    const fragment = document.createDocumentFragment();
    for (const [title, names, isMuted] of [[t.alreadyMuted, muted, true], [t.suggestions, suggested, false]]) {
      const group = make("section", "tt-filter-player-group" + (isMuted ? " tt-filter-player-group-muted" : ""));
      const heading = make("h3", "tt-filter-group-title");
      heading.append(make("span", "", title), make("span", "tt-filter-group-count", String(names.length)));
      group.append(heading);
      if (!names.length) group.append(make("p", "tt-filter-empty", search ? t.noMatch : isMuted ? t.noMuted : t.empty));
      for (const name of names) {
        const option = button("tt-filter-option tt-filter-player");
        option.dataset.player = canonical(name);
        option.append(make("span", "", name), make("span", "tt-filter-player-action", isMuted ? t.unmute : t.mute));
        option.addEventListener("click", () => changeMute(ctx, name, !isMuted));
        group.append(option);
      }
      fragment.append(group);
    }
    ctx.list.replaceChildren(fragment);
    if (restore && ctx.keyboard && ctx.view === 1) {
      const next = [...ctx.list.querySelectorAll("button")].find(el => el.dataset.player === restore);
      select(ctx, next || ctx.search);
    }
    if (ctx.open && ctx.view === 1 && !reduced.matches) {
      ctx.list.animate([{ opacity: .5, transform: "translateY(3px)" }, { opacity: 1, transform: "none" }],
        { duration: 180, easing: "ease-out" });
    }
    fit(ctx);
  }

  function updateState() {
    if (!state) return;
    const ctx = state, t = labels[language];
    ctx.muted = new Set(preferences.players.map(canonical));
    ctx.gear.title = t.title;
    ctx.gear.setAttribute("aria-label", t.title);
    updateHeading(ctx);
    ctx.send.textContent = t.send;
    ctx.system.firstChild.textContent = t.system;
    ctx.system.setAttribute("aria-checked", preferences.system);
    ctx.stream.firstChild.textContent = t.stream;
    ctx.stream.setAttribute("aria-checked", preferences.stream);
    ctx.lightThemeBtn.firstChild.textContent = t.lightTheme;
    ctx.lightThemeBtn.setAttribute("aria-checked", String(document.documentElement.dataset.ttTheme === "light"));
    ctx.copyLastLabel.textContent = t.copyLast;
    if (!ctx.copyLastTimer) ctx.copyLastBtn.textContent = t.copyBtn;
    if (document.activeElement !== ctx.copyLastInput) ctx.copyLastInput.value = String(savedCopyLastCount);
    ctx.streamOptions.firstChild.textContent = t.streamOptions;
    ctx.temporary.firstChild.textContent = t.temporaryOnly;
    ctx.temporary.setAttribute("aria-checked", preferences.temporaryOnly);
    ctx.temporaryHint.textContent = t.temporaryHint;
    ctx.hideInput.firstChild.textContent = t.hideInput;
    ctx.hideInput.setAttribute("aria-checked", preferences.hideInput);
    ctx.hideInputHint.textContent = t.hideInputHint;
    ctx.appearanceOptions.firstChild.textContent = t.appearance;
    ctx.resetRange.firstChild.textContent = t.resetRange;
    ctx.players.firstChild.textContent = t.players;
    ctx.count.textContent = preferences.players.length || "";
    ctx.back.textContent = "‹ " + t.back;
    for (const [name, panel] of Object.entries(ctx.numberPanels)) {
      panel.back.textContent = "‹ " + t.back;
      panel.reset.textContent = t.streamDefaults;
      for (const [key, entry] of Object.entries(panel.fields)) {
        entry.caption.textContent = t[key];
        if (document.activeElement !== entry.field) entry.field.value = preferences[name][key];
      }
    }
    ctx.search.placeholder = t.name;
    ctx.search.setAttribute("aria-label", t.name);
    ctx.add.textContent = t.mute;
    ctx.native.textContent = t.native;
    applyAppearance(ctx.chat);
    renderPlayers(ctx);
    applyFilters(ctx, true);
    ctx.feed.configure(preferences.stream, preferences.streamOptions, preferences.temporaryOnly, preferences.hideInput);
    layout(ctx);
  }

  function saveNumberField(field) {
    const group = field.dataset.numberGroup;
    const name = field.dataset.numberField;
    if (!/^\d{1,3}$/.test(field.value.trim())) {
      field.value = preferences[group][name];
      return;
    }
    const value = { ...preferences[group], [name]: Number(field.value) };
    if (name === "maxSeconds" && value.maxSeconds < value.minSeconds) value.minSeconds = value.maxSeconds;
    const normalized = group === "appearance" ? normalizeAppearance(value) : normalizeChatStreamOptions(value);
    field.value = normalized[name];
    if (JSON.stringify(normalized) !== JSON.stringify(preferences[group])) {
      save({ ...preferences, [group]: normalized });
    }
  }

  function scheduleLayout(ctx) {
    if (ctx.layoutFrame) return;
    ctx.layoutFrame = requestAnimationFrame(() => {
      ctx.layoutFrame = 0;
      if (state === ctx && ctx.chat.isConnected) layout(ctx);
    });
  }

  function syncRaximgButton(ctx) {
    if (!document.documentElement.hasAttribute("data-raximg-active")) return;
    const picker = document.querySelector(".tt-picker-toggle");
    if (!picker) return;
    const form = ctx.form.getBoundingClientRect();
    if (!form.width || !form.height) return;
    const bubble = currentBubble(ctx)?.getBoundingClientRect();
    const anchorLeft = bubble && bubble.width ? Math.min(form.left, bubble.left) : form.left;
    const left = Math.max(4, Math.round(anchorLeft - 28));
    const top = Math.max(4, Math.min(window.innerHeight - 28, Math.round(form.top + (form.height - 23) / 2)));
    picker.classList.add("tt-bc-raximg-left");
    if (picker.style.getPropertyValue("--tt-raximg-left") !== left + "px") {
      picker.style.setProperty("--tt-raximg-left", left + "px");
    }
    if (picker.style.getPropertyValue("--tt-raximg-top") !== top + "px") {
      picker.style.setProperty("--tt-raximg-top", top + "px");
    }
  }

  function trackChatSlide(ctx, ms = 240) {
    ctx.slideUntil = Math.max(ctx.slideUntil || 0, performance.now() + ms);
    if (ctx.slideFrame) return;
    const tick = now => {
      ctx.slideFrame = 0;
      if (state !== ctx || !ctx.chat.isConnected) return;
      layout(ctx);
      if (now < ctx.slideUntil) ctx.slideFrame = requestAnimationFrame(tick);
    };
    ctx.slideFrame = requestAnimationFrame(tick);
  }

  function layout(ctx, opening = false) {
    if (!isOpen(ctx) || !ctx.chat.isConnected ||
        (preferences.stream && preferences.hideInput && !ctx.editing && !ctx.open && !ctx.pinned && !ctx.keyboard)) {
      clearTimeout(ctx.hoverTimer);
      ctx.hover = ctx.pinned = ctx.keyboard = false;
      syncOpen(ctx);
      ctx.dock.classList.remove("tt-dock-active");
      return;
    }
    ctx.dock.hidden = false;
    ctx.dock.classList.add("tt-dock-active");
    const view = window.visualViewport;
    const left = view?.offsetLeft || 0, top = view?.offsetTop || 0;
    const right = left + (view?.width || document.documentElement.clientWidth);
    const bottom = top + (view?.height || document.documentElement.clientHeight);
    const form = ctx.form.getBoundingClientRect();
    const gearTop = Math.max(top, Math.min(form.top + (form.height - 26) / 2, bottom - 26));
    const rect = { left: form.right + 6, right: form.right + 34, top: gearTop, bottom: gearTop + 26 };
    const rightInset = Math.min(8, Math.max(0, right - rect.right));
    const preferred = Math.max(28, Math.min(265, right - left - 16));
    const roomRight = right - rightInset - rect.left;
    const width = roomRight >= Math.min(210, preferred) ? Math.min(preferred, roomRight) : preferred;
    const x = Math.max(Math.min(left + 8, rect.left), Math.min(rect.left, right - rightInset - width));
    const overlapsInput = x < form.right && x + width > form.left;
    const clearAbove = overlapsInput ? Math.max(0, rect.bottom - form.top + 5) : 0;
    const clearBelow = overlapsInput ? Math.max(0, form.bottom - rect.top + 5) : 0;
    const above = rect.bottom - top - 8 - clearAbove, below = bottom - rect.top - 8 - clearBelow;
    const preferAbove = !ctx.chat.classList.contains("tt-chat-above");
    if (ctx.above === undefined || (!ctx.resettingRange && (opening ||
        (ctx.open && (ctx.above ? above < 75 && below > above : below < 75 && above > below))))) {
      ctx.above = preferAbove ? above >= 156 || above >= below : below < 156 && above > below;
    }
    ctx.menu.classList.toggle("tt-filter-up", ctx.above);
    ctx.menu.classList.toggle("tt-filter-overlap", overlapsInput);
    const gearOnLeft = rect.left - x <= x + width - rect.right;
    const options = {
      "--tt-dock-x": rect.right + "px", "--tt-dock-y": rect.top + "px", "--tt-shell-width": width + "px",
      "--tt-shell-overhang": x + width - rect.right + "px",
      "--tt-shell-clearance": (ctx.above ? clearAbove : clearBelow) + "px",
      "--tt-heading-left": (!ctx.above && gearOnLeft ? Math.max(12, rect.right - x + 8) : 12) + "px",
      "--tt-heading-right": (!ctx.above && !gearOnLeft ? Math.max(12, x + width - rect.left + 8) : 12) + "px",
      "--tt-shell-room": Math.min(340, Math.max(26, ctx.above ? above : below)) + "px"
    };
    for (const [name, value] of Object.entries(options)) {
      if (ctx.dock.style.getPropertyValue(name) !== value) ctx.dock.style.setProperty(name, value);
    }
    syncRaximgButton(ctx);
  }

  function fit(ctx) {
    if (!ctx.open) return;
    const value = ctx.views[ctx.view].offsetHeight + "px";
    if (ctx.menu.style.getPropertyValue("--tt-view-height") !== value) ctx.menu.style.setProperty("--tt-view-height", value);
    moveCursor(ctx, ctx.active);
  }

  function moveCursor(ctx, el) {
    const cursor = ctx.cursors[ctx.view];
    if (!el || !ctx.views[ctx.view].contains(el)) {
      cursor.style.opacity = "0";
      return;
    }
    cursor.style.transform = "translateY(" + el.offsetTop + "px)";
    cursor.style.height = el.offsetHeight + "px";
    cursor.style.opacity = "1";
  }

  function select(ctx, el) {
    if (!el) return;
    ctx.active = el;
    el.focus({ preventScroll: true });
    const panel = ctx.views[ctx.view];
    const top = el.offsetTop, bottom = top + el.offsetHeight;
    const next = Math.min(top, Math.max(panel.scrollTop, bottom - panel.clientHeight));
    if (next !== panel.scrollTop) panel.scrollTo({ top: next, behavior: reduced.matches ? "instant" : "smooth" });
    moveCursor(ctx, el);
  }

  function showView(ctx, index, focus) {
    const previous = ctx.view;
    ctx.view = index;
    ctx.menu.dataset.view = index;
    updateHeading(ctx);
    ctx.views.forEach((view, i) => { view.inert = i !== index; });
    if (index === 1) {
      observeNames(ctx, rows(ctx.body));
      renderPlayers(ctx);
    }
    if (focus) {
      const backTo = [null, ctx.players, ctx.streamOptions, ctx.appearanceOptions];
      const target = [backTo[previous] || ctx.players, ctx.search, ctx.numberPanels.streamOptions.fields.minSeconds.field,
        ctx.numberPanels.appearance.fields.messageSize.field];
      select(ctx, target[index]);
    }
    fit(ctx);
  }

  function updateHeading(ctx) {
    const t = labels[language];
    ctx.heading.textContent = [t.title, t.players, t.streamOptions, t.appearance][ctx.view];
  }

  function syncOpen(ctx, keepEditing = true) {
    const open = isOpen(ctx) && !!(ctx.hover || ctx.pinned || ctx.keyboard || ctx.resetKeepOpen);
    if (ctx.open === open) return;
    if (open) layout(ctx, true);
    ctx.open = open;
    if (!open && ctx.contents.contains(document.activeElement) && document.activeElement.matches("[data-number-field]")) {
      saveNumberField(document.activeElement);
    }
    ctx.gear.setAttribute("aria-expanded", open);
    ctx.gear.setAttribute("aria-pressed", ctx.pinned);
    ctx.menu.classList.toggle("tt-filter-visible", open);
    if (!open && keepEditing && ctx.editing && isOpen(ctx) && ctx.menu.contains(document.activeElement)) {
      ctx.input.focus({ preventScroll: true });
    }
    ctx.contents.inert = !open;
    if (open) showView(ctx, 0, false);
  }

  function dismiss(ctx, focusInput = false, keepEditing = true) {
    clearTimeout(ctx.hoverTimer);
    ctx.resetKeepOpen = false;
    ctx.hover = ctx.pinned = ctx.keyboard = false;
    ctx.gear.setAttribute("aria-pressed", "false");
    if (focusInput && isOpen(ctx)) {
      ctx.input.focus({ preventScroll: true });
      ctx.input.setSelectionRange(ctx.input.value.length, ctx.input.value.length);
    } else if (ctx.menu.contains(document.activeElement)) {
      if (keepEditing && ctx.editing && isOpen(ctx)) ctx.input.focus({ preventScroll: true });
      else document.activeElement.blur();
    }
    syncOpen(ctx, keepEditing);
  }

  function sendDraft(ctx) {
    if (!isOpen(ctx) || !ctx.input.value.trim() || ctx.input.disabled || ctx.composing) return;
    const now = Date.now();
    if (now - (ctx.lastSendAt || 0) < 400) return;
    ctx.lastSendAt = now;
    ctx.input.focus({ preventScroll: true });
    ctx.input.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
    }));
  }

  function activeInput(ctx) {
    return ctx.form.querySelector("textarea[data-tt-offline-draft]:not([hidden]), textarea:not([data-tt-draft-source]):not([data-tt-offline-draft])") || ctx.input;
  }

  function handleKey(ctx, event) {
    ctx.pointer = false;
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target, key = event.key;
    if (event.isTrusted && preferences.stream && preferences.hideInput && isOpen(ctx)) {
      if (!ctx.editing && key === "Enter" &&
          !target?.closest?.("input, textarea, select, button, a, [role=button], [contenteditable]:not([contenteditable=false]), [role=textbox], .tt-lobby-tools") &&
          !ctx.contents.contains(target)) {
        event.preventDefault();
        event.stopPropagation();
        ctx.editing = true;
        ctx.feed.refresh();
        layout(ctx);
        activeInput(ctx)?.focus({ preventScroll: true });
        return;
      }
      if (ctx.editing && key === "Escape" && ctx.form.contains(target) && target.matches("textarea")) {
        event.preventDefault();
        event.stopPropagation();
        stopEditing(ctx);
        return;
      }
    }
    if (event.isTrusted && !event.defaultPrevented && preferences.stream && ctx.editing && isOpen(ctx) &&
        !ctx.composing && !event.getModifierState("AltGraph") &&
        !target?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=textbox]") &&
        !ctx.contents.contains(target) && target !== ctx.gear &&
        (Array.from(key).length === 1 || /^Arrow(?:Up|Down|Left|Right)$/.test(key)) &&
        !(key === " " && target?.closest?.("button, a, [role=button], .tt-check, .tt-mbtn"))) {
      ctx.editing = false;
      ctx.feed.refresh();
      layout(ctx);
      // Do not preventDefault or stop propagation: the stock game needs this key.
    }
    const stop = () => { event.preventDefault(); event.stopPropagation(); };
    if (event.isTrusted && (key === "Enter" || key === "Escape" ||
        (key === " " && ctx.chat.contains(target) && target.matches(".status.button")))) trackChatToggle(ctx);
    if (target === ctx.input && !event.shiftKey && isOpen(ctx)) {
      const dropdown = ctx.form.querySelector(".autocompleteDropdown");
      if (dropdown?.getClientRects().length) return;
      if (key === "ArrowRight" && ctx.input.selectionStart === ctx.input.value.length &&
          ctx.input.selectionEnd === ctx.input.value.length) {
        stop();
        ctx.gear.focus({ preventScroll: true });
      } else if (key === "ArrowLeft" && !ctx.input.value.length) {
        const bubble = currentBubble(ctx);
        if (!bubble) return;
        stop();
        bubble.tabIndex = 0;
        bubble.setAttribute("aria-label", labels[language].close);
        bubble.focus({ preventScroll: true });
      }
      return;
    }
    if (ctx.chat.contains(target) && target.matches(".status.button")) {
      if (key === "ArrowLeft") { stop(); target.blur(); }
      else if (key === " " || key === "Enter") { stop(); target.click(); target.blur(); }
      else if (key === "ArrowRight") { stop(); ctx.input.focus({ preventScroll: true }); }
      return;
    }
    if (target === ctx.gear) {
      if (key === "ArrowLeft" || key === "Escape") { stop(); dismiss(ctx, true); }
      else if (["ArrowRight", "ArrowDown", "ArrowUp", " ", "Enter"].includes(key)) {
        stop();
        ctx.keyboard = true;
        syncOpen(ctx);
        select(ctx, key === "ArrowUp" ? ctx.players : ctx.system);
      }
      return;
    }
    if (!ctx.open || !ctx.contents.contains(target)) return;
    ctx.keyboard = true;
    if (key !== "Tab") event.stopPropagation();
    const controls = [...ctx.views[ctx.view].querySelectorAll("button, input")];
    const numberField = target.matches("[data-number-field]");
    const submenu = [null, ctx.players, ctx.streamOptions, ctx.appearanceOptions].indexOf(target);
    if (key === "ArrowUp" || key === "ArrowDown") {
      event.preventDefault();
      const step = key === "ArrowDown" ? 1 : -1;
      select(ctx, controls[(controls.indexOf(target) + step + controls.length) % controls.length]);
    } else if (key === "Escape" || (key === "ArrowLeft" &&
        (!(target === ctx.search || target === ctx.copyLastInput || numberField) || target.selectionEnd === 0))) {
      event.preventDefault();
      if (ctx.view) showView(ctx, 0, true);
      else dismiss(ctx, true);
    } else if (key === "ArrowRight" && submenu > 0) {
      event.preventDefault();
      showView(ctx, submenu, true);
    } else if (key === "Enter" && numberField) {
      event.preventDefault();
      saveNumberField(target);
    } else if (key === "Enter" && target === ctx.copyLastInput) {
      event.preventDefault();
      ctx.copyLastBtn.click();
    } else if (key === "Enter" || (key === " " && target !== ctx.search && target !== ctx.copyLastInput)) {
      event.preventDefault();
      (target === ctx.search ? ctx.add : target).click();
    }
  }

  let streamIdleHeight = null, streamIdleRefHeight = null;

  function stopEditing(ctx, blurTextarea = true) {
    if (!ctx?.editing) return;
    if (blurTextarea) {
      const focused = document.activeElement;
      if (ctx.form.contains(focused) && focused.matches("textarea")) focused.blur();
    }
    ctx.editing = false;
    ctx.feed.refresh();
    layout(ctx);
  }

  function bind() {
    const body = document.querySelector("#chat .content > .body[data-tt-chat-body]");
    const chat = body?.closest("#chat.tt-chat-viewport");
    const form = chat?.querySelector(".content > form");
    const input = form?.querySelector("textarea:not([data-tt-offline-draft])");
    if (state && (!state.chat.isConnected || input !== state.input)) {
      state.events.abort();
      state.streamRangeObserver?.disconnect();
      state.observer.disconnect();
      state.positions.disconnect();
      state.sizes.disconnect();
      state.feed.destroy();
      clearTimeout(state.hoverTimer);
      clearTimeout(state.leaveTimer);
      clearTimeout(state.resetMotionEnd);
      clearTimeout(state.copyLastTimer);
      cancelAnimationFrame(state.layoutFrame);
      cancelAnimationFrame(state.slideFrame);
      state.dock.remove();
      state.send.remove();
      state.form.classList.remove("tt-chat-compose");
      state = null;
    }
    if (state) {
      if (isOpen(state)) syncRaximgButton(state);
      return;
    }
    if (!input) return;

    const send = button("tt-chat-send");
    send.disabled = input.disabled || input.readOnly;
    form.classList.add("tt-chat-compose");
    form.append(send);

    const dock = make("div", "tt-chat-filter-dock");
    dock.hidden = true;
    const menu = make("section", "tt-chat-filter-menu");
    const gear = button("tt-chat-filter-gear");
    gear.append(make("span", "", "⚙\uFE0E"));
    gear.setAttribute("aria-expanded", "false");
    gear.setAttribute("aria-controls", "tt-chat-filter-panel");
    const clip = make("div", "tt-filter-content-clip");
    const contents = make("div", "tt-filter-contents");
    contents.id = "tt-chat-filter-panel";
    contents.inert = true;
    contents.setAttribute("role", "region");
    contents.setAttribute("aria-labelledby", "tt-chat-filter-title");
    const heading = make("div", "tt-filter-heading");
    heading.id = "tt-chat-filter-title";
    const aperture = make("div", "tt-filter-aperture");
    const track = make("div", "tt-filter-track");
    const views = Array.from({ length: 4 }, () => make("div", "tt-filter-view"));
    const cursors = views.map(view => view.appendChild(make("div", "tt-filter-cursor")));
    const system = button("tt-filter-option");
    const stream = button("tt-filter-option");
    for (const item of [system, stream]) {
      item.setAttribute("role", "switch");
      item.append(make("span"), make("span", "tt-filter-switch"));
    }
    const players = button("tt-filter-option");
    const count = make("span", "tt-filter-count");
    players.append(make("span"), count, make("span", "tt-filter-arrow", "›"));
    const streamOptions = button("tt-filter-option");
    streamOptions.append(make("span"), make("span", "tt-filter-arrow", "›"));
    const appearanceOptions = button("tt-filter-option");
    appearanceOptions.append(make("span"), make("span", "tt-filter-arrow", "›"));
    const resetRange = button("tt-filter-option tt-filter-reset-range");
    const resetIcon = make("span", "tt-filter-reset-range-icon", "↺");
    resetIcon.setAttribute("aria-hidden", "true");
    resetRange.append(make("span"), resetIcon);
    const lightThemeBtn = button("tt-filter-option");
    lightThemeBtn.setAttribute("role", "switch");
    lightThemeBtn.append(make("span"), make("span", "tt-filter-switch"));
    const copyLastRow = make("div", "tt-filter-copy-last");
    const copyLastLabel = make("span");
    const copyLastInput = make("input");
    copyLastInput.type = "text";
    copyLastInput.inputMode = "numeric";
    copyLastInput.maxLength = 3;
    copyLastInput.value = String(savedCopyLastCount);
    const copyLastBtn = button("tt-filter-copy-last-btn");
    copyLastRow.append(copyLastLabel, copyLastInput, copyLastBtn);
    views[0].append(system, stream, lightThemeBtn, copyLastRow, streamOptions, appearanceOptions, players, resetRange);
    const back = button("tt-filter-option tt-filter-back");
    const entry = make("div", "tt-filter-entry");
    const search = make("input");
    search.type = "text";
    search.maxLength = 64;
    search.autocomplete = "off";
    const add = button("tt-filter-add");
    entry.append(search, add);
    const list = make("div", "tt-filter-players");
    const native = make("p", "tt-filter-native");
    views[1].append(back, entry, list, native);
    views[1].inert = true;
    const temporary = button("tt-filter-option tt-filter-temporary-only");
    temporary.setAttribute("role", "switch");
    temporary.append(make("span"), make("span", "tt-filter-switch"));
    const temporaryHint = make("p", "tt-filter-temporary-hint");
    temporaryHint.id = "tt-chat-temporary-description";
    temporary.setAttribute("aria-describedby", temporaryHint.id);
    const hideInputBtn = button("tt-filter-option tt-filter-hide-input");
    hideInputBtn.setAttribute("role", "switch");
    hideInputBtn.append(make("span"), make("span", "tt-filter-switch"));
    const hideInputHint = make("p", "tt-filter-temporary-hint");
    hideInputHint.id = "tt-chat-hide-input-description";
    hideInputBtn.setAttribute("aria-describedby", hideInputHint.id);
    const numberPanels = {};
    for (const [group, index, defaults] of [
      ["streamOptions", 2, TT_STREAM_DEFAULTS], ["appearance", 3, normalizeAppearance()]
    ]) {
      const back = button("tt-filter-option tt-filter-back");
      const reset = button("tt-filter-option tt-filter-stream-defaults");
      const fields = {};
      const page = views[index];
      page.append(back);
      if (group === "streamOptions") page.append(temporary, temporaryHint, hideInputBtn, hideInputHint);
      for (const name of Object.keys(defaults)) {
        const label = make("label", "tt-filter-stream-field");
        const caption = make("span");
        const field = make("input");
        field.type = "text";
        field.inputMode = "numeric";
        field.maxLength = name === "lineSpacing" ? 3 : 2;
        field.dataset.numberGroup = group;
        field.dataset.numberField = name;
        label.append(caption, field);
        page.append(label);
        fields[name] = { caption, field };
      }
      page.append(reset);
      page.inert = true;
      numberPanels[group] = { back, reset, fields, defaults };
    }
    track.append(...views);
    aperture.append(track);
    contents.append(heading, aperture);
    clip.append(contents);
    menu.append(clip, gear);
    dock.append(menu);
    document.body.append(dock);

    const ctx = { body, chat, form, input, send, dock, menu, gear, contents, heading,
      views, cursors, system, stream, lightThemeBtn, copyLastLabel, copyLastInput, copyLastBtn, streamOptions, temporary, temporaryHint, hideInput: hideInputBtn, hideInputHint, appearanceOptions, numberPanels, resetRange,
      players, count, back, search, add, list, native, view: 0, layoutFrame: 0, slideFrame: 0, slideUntil: 0, copyLastTimer: 0,
      open: false, editing: form.contains(document.activeElement) && document.activeElement.matches("textarea"), muted: new Set(), own: new Set(), recent: new Map(),
      events: new AbortController(), rowAnimations: new WeakMap() };
    state = ctx;
    const signal = ctx.events.signal;
    const listen = (node, type, callback, capture = false) => node.addEventListener(type, callback, { signal, capture });

    listen(dock, "pointerenter", event => {
      if (event.pointerType === "touch") return;
      clearTimeout(ctx.leaveTimer);
      clearTimeout(ctx.hoverTimer);
      if (ctx.open) {
        ctx.hover = true;
      } else {
        ctx.hoverTimer = setTimeout(() => {
          ctx.hover = true;
          syncOpen(ctx);
        }, HOVER_DELAY);
      }
    });
    listen(dock, "pointerleave", () => {
      clearTimeout(ctx.hoverTimer);
      ctx.leaveTimer = setTimeout(() => { ctx.hover = false; syncOpen(ctx); }, 90);
    });
    listen(dock, "pointerdown", event => {
      event.stopPropagation();
      // Mouse settings buttons leave the draft focused. The search field can
      // still take focus temporarily without ending the editing session.
      if (event.target.closest("button")) event.preventDefault();
    });
    listen(dock, "mousedown", event => event.stopPropagation());
    listen(dock, "click", event => event.stopPropagation());
    listen(send, "pointerdown", event => event.preventDefault());
    listen(gear, "click", () => {
      clearTimeout(ctx.hoverTimer);
      if (ctx.pinned) dismiss(ctx);
      else {
        ctx.pinned = true;
        gear.setAttribute("aria-pressed", "true");
        syncOpen(ctx);
      }
    });
    listen(send, "click", () => sendDraft(ctx));
    listen(input, "compositionstart", () => { ctx.composing = true; });
    listen(input, "compositionend", () => { ctx.composing = false; });
    listen(system, "click", () => save({ ...preferences, system: !preferences.system }));
    listen(stream, "click", () => save({ ...preferences, stream: !preferences.stream }));
    listen(lightThemeBtn, "click", () => {
      const next = document.documentElement.dataset.ttTheme === "light" ? "dark" : "light";
      document.documentElement.dataset.ttTheme = next;
      chrome.storage.local.set({ uiTheme: next }).catch(() => {});
      lightThemeBtn.setAttribute("aria-checked", String(next === "light"));
    });
    function triggerCopyLast() {
      const parsed = parseInt(copyLastInput.value.trim(), 10);
      const n = Number.isFinite(parsed) ? Math.max(1, Math.min(500, parsed)) : savedCopyLastCount;
      savedCopyLastCount = n;
      copyLastInput.value = String(n);
      chrome.storage.local.set({ copyLastCount: n }).catch(() => {});
      chat.dataset.ttCopyLastCount = String(n);
      chat.dispatchEvent(new Event("tt-chat-copy-last"));
    }
    listen(copyLastBtn, "click", triggerCopyLast);
    listen(copyLastInput, "change", () => {
      const parsed = parseInt(copyLastInput.value.trim(), 10);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 500) {
        savedCopyLastCount = parsed;
        chrome.storage.local.set({ copyLastCount: parsed }).catch(() => {});
      }
      copyLastInput.value = String(savedCopyLastCount);
    });
    listen(chat, "tt-chat-copy-last-done", () => {
      let copied = 0;
      try { copied = JSON.parse(chat.dataset.ttCopyLastResult || "{}").copied || 0; } catch {}
      const t = labels[language];
      copyLastBtn.textContent = copied ? `${t.copied} ${copied}` : "0";
      clearTimeout(ctx.copyLastTimer);
      ctx.copyLastTimer = setTimeout(() => {
        ctx.copyLastTimer = 0;
        copyLastBtn.textContent = labels[language].copyBtn;
      }, 1400);
    });
    listen(chat, "transitionrun", e => {
      if (e.target === chat && (e.propertyName === "left" || e.propertyName === "top")) trackChatSlide(ctx, 240);
    });
    listen(chat, "transitionend", e => {
      if (e.target === chat && (e.propertyName === "left" || e.propertyName === "top")) layout(ctx);
    });
    listen(streamOptions, "click", () => showView(ctx, 2, ctx.keyboard));
    listen(temporary, "click", () => save({ ...preferences, temporaryOnly: !preferences.temporaryOnly }));
    listen(hideInputBtn, "click", () => save({ ...preferences, hideInput: !preferences.hideInput }));
    listen(appearanceOptions, "click", () => showView(ctx, 3, ctx.keyboard));
    listen(resetRange, "click", () => {
      const menuWasOpen = ctx.open;
      ctx.resettingRange = true;
      clearTimeout(ctx.resetMotionEnd);
      // Moving away from the pointer during this operation is not dismissal.
      // Do not turn a hover-opened panel into a permanently pinned one.
      ctx.resetKeepOpen = menuWasOpen;
      ctx.dock.setAttribute("data-tt-reset-motion", "");
      ctx.resetMotionEnd = setTimeout(() => {
        ctx.resettingRange = false;
        ctx.resetKeepOpen = false;
        layout(ctx);
        syncOpen(ctx);
        ctx.dock.removeAttribute("data-tt-reset-motion");
      }, 760);
      streamIdleHeight = null;
      streamIdleRefHeight = null;
      delete chat.dataset.ttStreamRange;
      delete chat.dataset.ttChatStreamRef;
      ctx.feed.setIdleHeight(null, null);
      // Apply both defaults locally even when storage already contains them.
      chat.dispatchEvent(new Event("tt-chat-reset-range"));
      chrome.storage.local.set({ chatPanelSize: { width: 220, height: 200 }, chatStreamIdleHeight: null, chatStreamIdleRefHeight: null }).catch(() => {});
      resetRange.removeAttribute("data-resetting");
      void resetIcon.offsetWidth;
      resetRange.setAttribute("data-resetting", "");
    });
    for (const [group, panel] of Object.entries(numberPanels)) {
      listen(panel.back, "click", () => showView(ctx, 0, ctx.keyboard));
      listen(panel.reset, "click", () => {
        for (const [name, { field }] of Object.entries(panel.fields)) field.value = panel.defaults[name];
        save({ ...preferences, [group]: panel.defaults });
      });
      for (const { field } of Object.values(panel.fields)) listen(field, "change", () => saveNumberField(field));
    }
    listen(players, "click", () => showView(ctx, 1, ctx.keyboard));
    listen(back, "click", () => showView(ctx, 0, ctx.keyboard));
    listen(search, "input", () => renderPlayers(ctx));
    listen(add, "click", () => {
      const player = search.value.trim();
      if (player && !ctx.own.has(canonical(player))) { search.value = ""; changeMute(ctx, player, true); }
      if (ctx.keyboard) select(ctx, search);
    });
    listen(menu, "focusin", event => {
      if (!ctx.pointer) {
        ctx.keyboard = true;
        syncOpen(ctx);
      }
      ctx.active = event.target;
      moveCursor(ctx, ctx.active);
    });
    listen(menu, "focusout", () => queueMicrotask(() => {
      if (menu.contains(document.activeElement)) return;
      ctx.keyboard = false;
      syncOpen(ctx);
    }));
    listen(window, "keydown", event => handleKey(ctx, event), true);
    function openForSelection() {
      if (!preferences.stream || !isOpen(ctx) || ctx.editing) return;
      ctx.editing = true;
      ctx.feed.refresh();
    }
    listen(chat, "tt-chat-enter-selection", openForSelection);
    listen(chat, "tt-chat-check-stream-row", event => {
      const source = ctx.feed.sourceRow(event.target);
      if (source) source.dispatchEvent(new Event("tt-chat-check-original", { bubbles: true }));
      else openForSelection();
    });
    let bubbleDown = null;
    listen(chat, "pointerdown", event => {
      if (event.isTrusted && event.isPrimary && event.button === 0 && event.target.closest(".status.button")) {
        bubbleDown = [event.clientX, event.clientY];
      } else bubbleDown = null;
    }, true);
    listen(chat, "click", event => {
      const start = bubbleDown;
      bubbleDown = null;
      if (!event.isTrusted) return;
      const bubble = event.target.closest(".status.button");
      if (!bubble) return;
      if (preferences.stream && preferences.hideInput && isOpen(ctx) &&
          (!start || Math.hypot(event.clientX - start[0], event.clientY - start[1]) < 4)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        ctx.editing = !ctx.editing;
        ctx.feed.refresh();
        layout(ctx);
        if (ctx.editing) activeInput(ctx)?.focus({ preventScroll: true });
        else if (form.contains(document.activeElement)) document.activeElement.blur();
        return;
      }
      trackChatToggle(ctx);
    }, true);
    const chatInteraction = [
      ".chatMessage", ".tt-copy-icon", ".tt-copy-menu", ".tt-check", ".tt-multi-bar",
      ".tt-chat-filter-dock", ".tt-history-mention-notice", ".tt-lobby-tools", ".tt-lobby-room-shell",
      ".tt-picker-toggle", ".tt-picker-panel", ".tt-draft-preview",
      "#chat",
      "button, a, input, textarea, select, label, summary, [role=button], [role=menu], [contenteditable=true]"
    ].join(",");
    function isBlank(event) {
      if (!(event.target instanceof Element) || event.target.closest(chatInteraction)) return false;
      // The stock empty scrollport is pointer-transparent. A hit on the game
      // surface behind it still belongs to chat if it is inside the list.
      for (const element of [body, form]) {
        const rect = element.getBoundingClientRect();
        if (rect.width && rect.height && event.clientX >= rect.left && event.clientX < rect.right &&
            event.clientY >= rect.top && event.clientY < rect.bottom) return false;
      }
      return !event.target.matches("p, span, pre, h1, h2, h3, h4, h5, h6") ||
        !event.target.textContent.trim();
    }
    let blankDown;
    listen(document, "pointerdown", event => {
      ctx.pointer = true;
      if (event.isTrusted && event.isPrimary) {
        blankDown = event.button === 0 && isBlank(event) ? [event.clientX, event.clientY] : null;
      }
      const handle = event.target.closest(".status, .ui-resizable-handle");
      if (event.isTrusted && event.isPrimary && event.button === 0 && handle?.closest("#chat") === chat) {
        const marker = handle.matches(".status") ? "ttChatPosition" :
          chat.classList.contains("tt-chat-stream-idle") ? "ttChatStreamHeight" : "ttChatSize";
        ctx.layoutDrag = { id: event.pointerId, marker, before: chat.dataset[marker] };
      }
      if (!dock.contains(event.target)) dismiss(ctx, false, !!event.target.closest(".username.foreign[data-player-id], .username[data-tt-whisper-ready]"));
    }, true);
    listen(window, "pointerup", event => {
      const drag = ctx.layoutDrag;
      if (!event.isTrusted || event.pointerId !== drag?.id) return;
      ctx.layoutDrag = null;
      requestAnimationFrame(() => {
        const marker = chat.dataset[drag.marker];
        if (!chat.isConnected || !marker || marker === drag.before) return;
        try {
          const layout = JSON.parse(marker);
          if (drag.marker === "ttChatStreamHeight") {
            if (Number.isInteger(layout) && layout >= 0 && layout <= 32768) {
              const rawRef = Number(chat.dataset.ttChatStreamRef);
              const ref = Number.isInteger(rawRef) && rawRef > 0 && rawRef <= 32768 ? rawRef : null;
              streamIdleHeight = layout;
              streamIdleRefHeight = ref;
              chrome.storage.local.set({ chatStreamIdleHeight: layout, chatStreamIdleRefHeight: ref }).catch(() => {});
            }
          } else if (drag.marker === "ttChatPosition") {
            const { x, y } = layout;
            if ([x, y].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
              chrome.storage.local.set({ chatBubblePosition: { x, y } }).catch(() => {});
            }
          } else {
            const { width, height } = layout;
            if (Number.isFinite(width) && width > 0 && width <= 32768 &&
                Number.isFinite(height) && height > 0 && height <= 32768) {
              chrome.storage.local.set({ chatPanelSize: { width, height } }).catch(() => {});
            }
          }
        } catch (error) {}
      });
    }, true);
    listen(window, "pointercancel", event => {
      if (event.pointerId === ctx.layoutDrag?.id) ctx.layoutDrag = null;
    }, true);
    // The expanded list is a reading session, not a textarea-focus effect.
    // Native copy can temporarily focus its own field; hovering/dragging
    // controls and selecting text must never count as a dismissal.
    listen(document, "click", event => {
      const start = blankDown;
      blankDown = null;
      if (!start || !event.isTrusted || !event.detail || !ctx.editing ||
          !isBlank(event) || Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 7) return;
      stopEditing(ctx);
    }, true);
    // Switching OS focus to another monitor/window leaves document.activeElement on the textarea
    // without dispatching document clicks or keydown, keeping idle streaming paused indefinitely.
    listen(window, "blur", () => stopEditing(ctx));
    listen(document, "visibilitychange", () => { if (document.hidden) stopEditing(ctx); });
    listen(document, "focusin", event => {
      if (!form.contains(event.target) || !event.target.matches("textarea")) return;
      ctx.editing = true;
      ctx.feed.refresh();
      layout(ctx);
    }, true);
    listen(window, "resize", () => layout(ctx));
    if (window.visualViewport) {
      listen(window.visualViewport, "resize", () => layout(ctx));
      listen(window.visualViewport, "scroll", () => layout(ctx));
    }
    const watchDisplayScale = () => {
      if (signal.aborted || typeof matchMedia !== "function") return;
      matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener("change", () => {
        if (signal.aborted) return;
        layout(ctx);
        watchDisplayScale();
      }, { once: true, signal });
    };
    watchDisplayScale();

    ctx.feed = TTChatFeed(chat, body, () => ctx.editing,
      row => shouldHide(record.identity(row), ctx.muted));
    ctx.streamRangeObserver = new MutationObserver(() => {
      const raw = chat.dataset.ttStreamRange;
      if (raw !== undefined) {
        const rawRef = Number(chat.dataset.ttChatStreamRef);
        const ref = Number.isInteger(rawRef) && rawRef > 0 ? rawRef : streamIdleRefHeight;
        ctx.feed.setIdleHeight(Number(raw), ref);
      }
    });
    ctx.streamRangeObserver.observe(chat, { attributes: true, attributeFilter: ["data-tt-stream-range"] });
    ctx.feed.setIdleHeight(streamIdleHeight, streamIdleRefHeight);
    ctx.observer = new MutationObserver(changes => {
      const candidates = new Set();
      for (const change of changes) {
        for (const node of change.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.matches(".chatMessage")) candidates.add(node);
          else if (node.matches(".tt-cached-rows")) node.querySelectorAll(".chatMessage").forEach(row => candidates.add(row));
        }
        const existing = (change.target.nodeType === 1 ? change.target : change.target.parentElement)?.closest(".chatMessage");
        if (existing) candidates.add(existing);
      }
      if (!candidates.size) return;
      observeNames(ctx, candidates);
      applyFilters(ctx, false, candidates);
      if (ctx.open && ctx.view === 1) renderPlayers(ctx);
    });
    ctx.observer.observe(body, { childList: true, subtree: true, characterData: true });
    function layoutStyleKey() {
      const cs = chat.style, fs = form.style;
      return [
        cs.getPropertyValue("--tt-chat-x"), cs.getPropertyValue("--tt-chat-y"),
        cs.getPropertyValue("--tt-chat-panel-x"), cs.getPropertyValue("--tt-chat-form-y"),
        cs.getPropertyValue("--tt-chat-panel-width"), cs.left, cs.top,
        fs.width, fs.height, fs.display
      ].join("|");
    }
    ctx.lastLayoutKey = layoutStyleKey();
    ctx.positions = new MutationObserver(changes => {
      if (!isOpen(ctx) && ctx.editing) {
        ctx.editing = false;
        ctx.feed.refresh();
      }
      saveChatToggle(ctx);
      restoreChatToggle(ctx);
      const classChanged = changes.some(change => change.attributeName !== "style");
      if (classChanged) {
        ctx.lastLayoutKey = layoutStyleKey();
        layout(ctx);
      } else {
        const nextKey = layoutStyleKey();
        if (nextKey !== ctx.lastLayoutKey) {
          ctx.lastLayoutKey = nextKey;
          if (isOpen(ctx) || ctx.dock.classList.contains("tt-dock-active")) scheduleLayout(ctx);
        }
      }
    });
    ctx.positions.observe(chat, { attributes: true, attributeFilter: ["class", "style", "data-tt-chat-layout-ready"] });
    ctx.positions.observe(form, { attributes: true, attributeFilter: ["class", "style"] });
    ctx.sizes = new ResizeObserver(() => { layout(ctx); fit(ctx); });
    [...views, form].forEach(el => ctx.sizes.observe(el));
    observeNames(ctx, rows(body));
    layout(ctx);
    updateState();
    restoreChatToggle(ctx);
  }

  function readSettings(data) {
    language = data.lang === "zh" ? "zh" : "en";
    if (data.uiTheme === "light" || data.uiTheme === "dark") {
      document.documentElement.dataset.ttTheme = data.uiTheme;
    } else if (!document.documentElement.dataset.ttTheme) {
      document.documentElement.dataset.ttTheme = "light";
    }
    const value = data[key];
    preferences = { system: value?.system === true, stream: value?.stream === true, temporaryOnly: value?.temporaryOnly === true,
      hideInput: value?.hideInput === true,
      streamOptions: normalizeChatStreamOptions(value?.streamOptions),
      appearance: normalizeAppearance(value?.appearance),
      players: Array.isArray(value?.players) ? value.players.filter(player => typeof player === "string" && player.trim()).slice(0, 500) : [] };
    bind();
    updateState();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.chatStreamIdleHeight || changes.chatStreamIdleRefHeight)) {
      if (changes.chatStreamIdleHeight) {
        streamIdleHeight = Number.isFinite(changes.chatStreamIdleHeight.newValue) ? changes.chatStreamIdleHeight.newValue : null;
      }
      if (changes.chatStreamIdleRefHeight) {
        const nextRef = changes.chatStreamIdleRefHeight.newValue;
        streamIdleRefHeight = Number.isFinite(nextRef) && nextRef > 0 ? nextRef : null;
      }
      state?.feed.setIdleHeight(streamIdleHeight, streamIdleRefHeight);
    }
    if (area === "local" && changes.uiTheme) {
      const nextTheme = changes.uiTheme.newValue === "dark" ? "dark" : "light";
      document.documentElement.dataset.ttTheme = nextTheme;
      state?.lightThemeBtn?.setAttribute("aria-checked", String(nextTheme === "light"));
    }
    if (area === "local" && changes.copyLastCount) {
      const nextN = Number(changes.copyLastCount.newValue);
      if (Number.isFinite(nextN) && nextN >= 1 && nextN <= 500) {
        savedCopyLastCount = Math.round(nextN);
        if (state?.copyLastInput && document.activeElement !== state.copyLastInput) {
          state.copyLastInput.value = String(savedCopyLastCount);
        }
      }
    }
    if (area === "local" && (changes.lang || changes[key])) chrome.storage.local.get(["lang", key, "uiTheme"]).then(readSettings);
  });
  chrome.storage.local.get(["lang", key, "chatListOpen", "chatStreamIdleHeight", "chatStreamIdleRefHeight", "uiTheme", "copyLastCount"]).then(data => {
    streamIdleHeight = Number.isFinite(data.chatStreamIdleHeight) ? data.chatStreamIdleHeight : null;
    streamIdleRefHeight = Number.isFinite(data.chatStreamIdleRefHeight) && data.chatStreamIdleRefHeight > 0 ? data.chatStreamIdleRefHeight : null;
    state?.feed.setIdleHeight(streamIdleHeight, streamIdleRefHeight);
    savedListOpen = data.chatListOpen;
    if (Number.isFinite(Number(data.copyLastCount)) && Number(data.copyLastCount) >= 1 && Number(data.copyLastCount) <= 500) {
      savedCopyLastCount = Math.round(Number(data.copyLastCount));
    }
    readSettings(data);
    setInterval(bind, 160);
  });
})();

