// Keep live chat on the official click handler. A legacy archived sender may
// have only a visible name; in that case fill the native draft as typing would.
const TTNativeChatNames = (() => {
  "use strict";
  const legacy = ".username[data-tt-history-visible-name]";
  const missing = ".username[data-tt-history-missing-name]";
  const selector = ".username[data-tt-whisper-id], " + legacy;
  const LABELS = {
    en: {
      offlineDraft: "Draft · Can't send yet",
      missingHistoryName: "The username for this cached message is unavailable and cannot be mentioned yet.",
      missingUserId: "Cached user ID is missing; cannot mention."
    },
    zh: {
      offlineDraft: "草稿 · 暂不可发送",
      missingHistoryName: "这条历史记录的用户名不可用，暂时无法提及。",
      missingUserId: "用户 ID 缓存丢失，无法提及。"
    },
    ja: {
      offlineDraft: "下書き · 送信待機中",
      missingHistoryName: "この履歴のユーザー名は利用できないため、今はメンションできません。",
      missingUserId: "ユーザーIDのキャッシュが失われたため、メンションできません。"
    },
    ko: {
      offlineDraft: "임시 저장 · 전송 대기",
      missingHistoryName: "이 기록의 사용자 이름을 사용할 수 없어 지금은 멘션할 수 없습니다.",
      missingUserId: "사용자 ID 캐시가 없어 멘션할 수 없습니다."
    },
    ru: {
      offlineDraft: "Черновик · Ожидание",
      missingHistoryName: "Имя пользователя для этого сообщения из истории недоступно, упомянуть пока нельзя.",
      missingUserId: "Кэш ID пользователя потерян, упоминание невозможно."
    },
    ar: {
      offlineDraft: "مسودة · تعذر الإرسال",
      missingHistoryName: "اسم المستخدم لهذه الرسالة المحفوظة غير متاح ولا يمكن الإشارة إليه حاليًا.",
      missingUserId: "معرّف المستخدم المخزن مفقود، لا يمكن الإشارة إليه."
    },
    fr: {
      offlineDraft: "Brouillon · En attente",
      missingHistoryName: "Le nom d'utilisateur de cet historique est indisponible et ne peut pas être mentionné pour le moment.",
      missingUserId: "ID utilisateur manquant dans le cache, mention impossible."
    },
    es: {
      offlineDraft: "Borrador · Sin envío",
      missingHistoryName: "El nombre de usuario de este historial no está disponible y aún no se puede mencionar.",
      missingUserId: "Falta el ID de usuario en caché; no se puede mencionar."
    },
    de: {
      offlineDraft: "Entwurf · Nicht sendbar",
      missingHistoryName: "Der Benutzername dieses Verlaufseintrags ist nicht verfügbar und kann derzeit nicht erwähnt werden.",
      missingUserId: "Zwischengespeicherte Benutzer-ID fehlt; Erwähnung nicht möglich."
    },
    pt: {
      offlineDraft: "Rascunho · Sem envio",
      missingHistoryName: "O nome d'usuário deste histórico não está disponível e ainda não pode ser mencionado.",
      missingUserId: "ID de usuário ausente no cache; não é possível mencionar."
    },
    vi: {
      offlineDraft: "Bản nháp · Chờ kết nối",
      missingHistoryName: "Tên người dùng của tin nhắn lịch sử này không khả dụng nên tạm thời chưa thể nhắc tới.",
      missingUserId: "Thiếu bộ nhớ đệm ID người dùng, không thể nhắc tới."
    },
    bn: {
      offlineDraft: "খসড়া · পাঠানো যাবে না",
      missingHistoryName: "এই ইতিহাস বার্তার ব্যবহারকারীর নাম উপলব্ধ নয়, তাই এখনই উল্লেখ করা যাবে না।",
      missingUserId: "ক্যাশ করা ব্যবহারকারীর ID নেই, তাই উল্লেখ করা যাবে না।"
    }
  };
  function normalizeLang(next) {
    if (typeof next !== "string") return "en";
    const code = next.trim().toLowerCase();
    if (!code) return "en";
    if (Object.hasOwn(LABELS, code)) return code;
    const base = code.split("-")[0];
    return Object.hasOwn(LABELS, base) ? base : "en";
  }
  let lang = "en";
  try { lang = normalizeLang(localStorage.getItem("tt-lang")); } catch {}
  let notice, noticeTimer, noticeAnchor, noticeObserver, noticeFade;
  let draftState, savedDraft = "", editedDraft = false;
  let sendGraceUntil = 0, wasSending = false, graceTimer = 0;

  function markSendInFlight(ms = 1400) {
    wasSending = true;
    sendGraceUntil = Math.max(sendGraceUntil, Date.now() + ms);
    clearTimeout(graceTimer);
    graceTimer = setTimeout(() => {
      graceTimer = 0;
      schedule(true, false);
    }, ms + 60);
  }

  document.addEventListener("tt-chat-send-submit", () => markSendInFlight(1400));
  document.addEventListener("keydown", event => {
    const el = event.target;
    if (!draftState || el !== draftState.stock) return;
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.repeat) return;
    if (el.disabled || el.readOnly || !el.value.trim()) return;
    if (/l-[a-f0-9]{16}/.test(el.value)) return;
    markSendInFlight(1400);
  }, true);

  function label(key) {
    return (LABELS[lang] || LABELS.en)[key];
  }

  function applyDraftPlaceholder(el) {
    if (!el) return;
    const text = label("offlineDraft");
    if (el.placeholder !== text) el.placeholder = text;
    if (el.getAttribute("aria-label") !== text) el.setAttribute("aria-label", text);
    if (el.dir !== "auto") el.dir = "auto";
    if (draftState?.local === el) {
      draftState.draftWidth = undefined;
      updateDraftLayout(draftState);
    }
  }

  function setLanguage(next) {
    const normalized = normalizeLang(next);
    if (normalized === lang) return;
    lang = normalized;
    applyDraftPlaceholder(draftState?.local);
    if (noticeAnchor && notice && !notice.hidden) {
      notice.textContent = label(noticeAnchor.dataset.ttWhisperId ? "missingHistoryName" : "missingUserId");
      notice.dir = lang === "ar" ? "rtl" : "ltr";
      positionMissingName();
    }
  }

  window.addEventListener("message", event => {
    if (event.source !== window || event.origin !== location.origin ||
        event.data?.source !== "tt-bridge" || !event.data.data) return;
    const data = event.data.data;
    if (data.type === "init") { setLanguage(data.lang); if (data.theme) document.documentElement.dataset.ttTheme = data.theme === "dark" ? "dark" : "light"; }
    else if (data.type === "lang") setLanguage(data.value);
    else if (data.type === "theme") document.documentElement.dataset.ttTheme = data.value === "dark" ? "dark" : "light";
    else if (data.type === "reset") setLanguage("en");
  });
  window.addEventListener("storage", event => {
    if (event.key === "tt-lang") setLanguage(event.newValue);
    else if (event.key === "tt-theme") document.documentElement.dataset.ttTheme = event.newValue === "dark" ? "dark" : "light";
  });

  function rememberDraft(value) {
    if (editedDraft && savedDraft === value) return;
    editedDraft = true;
    savedDraft = value;
    document.dispatchEvent(new CustomEvent("tt-chat-draft-save", { detail: value }));
  }

  function updateDraftLayout(state) {
    const { stock, form } = state;
    if (draftState !== state || !form.isConnected) return;
    // Early in the opening animation the composer can be almost zero-width.
    // Keep one line until it reaches its intended width; don't size against
    // transient wrapping or keep a pixel height calculated during startup.
    const width = parseFloat(getComputedStyle(chat).getPropertyValue("--tt-chat-panel-width"));
    const ready = chat.matches(".tt-chat-viewport:is(.open, .opening)") &&
      form.classList.contains("tt-chat-compose") && Number.isFinite(width) &&
      width > 0 && form.getBoundingClientRect().width >= width - 1;
    form.toggleAttribute("data-tt-draft-width-ready", ready);
    if (ready && state.local && !state.local.hidden) {
      const local = state.local;
      const lineHeight = getComputedStyle(local).lineHeight;
      if (state.draftWidth !== local.offsetWidth || state.lineHeight !== lineHeight ||
          state.layoutValue !== local.value) {
        state.draftWidth = local.offsetWidth;
        state.lineHeight = lineHeight;
        state.layoutValue = local.value;
        local.style.removeProperty("--tt-draft-fit");
        local.style.setProperty("--tt-draft-fit", local.scrollHeight + "px");
      }
    } else {
      state.draftWidth = undefined;
    }
    if (ready && state.resizeNativeDraft && !stock.disabled && !stock.readOnly &&
        siteChat?.chatInput?.[0] === stock) {
      state.resizeNativeDraft = false;
      siteChat._updateInputHeight?.();
    }
  }

  function putDraft(input, value) {
    if (input.value === value) return;
    input.value = value;
    input.setSelectionRange(value.length, value.length);
    if (!input.hasAttribute("data-tt-offline-draft")) {
      if (draftState?.stock === input) draftState.resizeNativeDraft = true;
      if (siteChat?.chatInput?.[0] === input) siteChat._parseChat?.();
      input.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
    if (draftState?.stock === input || draftState?.local === input) updateDraftLayout(draftState);
  }

  document.addEventListener("tt-chat-draft-load", event => {
    if (editedDraft || typeof event.detail !== "string") return;
    savedDraft = event.detail;
    if (!savedDraft || !draftState) return;
    const input = draftState.local && !draftState.local.hidden ? draftState.local : draftState.stock;
    if (!input.value && !input.disabled && !input.readOnly) putDraft(input, savedDraft);
  }, { once: true });

  // Use the same receipt the game uses to clear its composer. A disconnect
  // also clears the native textarea, but must not erase an unsent draft.
  function observeNativeDraft() {
    const receive = siteChat._handleChatSendReceipt;
    const resize = siteChat._updateInputHeight;
    if (typeof receive === "function") siteChat._handleChatSendReceipt = function(receipt) {
      const hadSend = chat?.classList.contains("send") || wasSending;
      const result = receive.apply(this, arguments);
      if (hadSend && siteChat.chat?.[0] === chat &&
          !chat.classList.contains("send") && draftState?.stock.value === "") {
        wasSending = false;
        sendGraceUntil = 0;
        if (draftState.local) draftState.local.value = "";
        rememberDraft("");
      }
      return result;
    };
    if (typeof resize === "function") siteChat._updateInputHeight = function() {
      const result = resize.apply(this, arguments);
      const input = siteChat.chatInput?.[0];
      // The stock mention picker changes .value without an input event.
      if (input && input === draftState?.stock && input.value && !input.disabled && !input.readOnly)
        rememberDraft(input.value);
      return result;
    };
  }
  const nativeInput = "textarea:not([data-tt-offline-draft])";
  const projected = ".tt-cached-rows, .tt-chat-feed";
  const official = ".chatMessage:not([data-tt-cached]) .username.foreign[data-player-id]";
  let chat, observer, pending, targets = new Map(), siteChat, siteUsers, lastCacheBaseKey = "", lastLiveIds = new Set();
  let dirtyDraft = true, dirtyNames = true;
  const fallback = new WeakMap();
  const actionHandlerCache = new WeakMap();
  const resolvedNames = new Map();
  let nameRequests = 0;
  const maskedLabel = /^((?:[×✕✖]\s*){2}[×✕✖])(\s+@|[:,：])?$/u;
  const isMask = text => typeof text === "string" && maskedLabel.test(text.trim());

  async function lookupLabel(id) {
    try {
      const result = await siteChat?._lookUpUsernames?.([id]);
      const label = result && Object.hasOwn(result, id) && result[id];
      return typeof label === "string" && label !== "<ERROR>" ? label : "";
    } catch { return ""; }
  }

  function withMentionName(label, username) {
    const name = typeof username === "string" ? username.trim() : "";
    return isMask(label) && name && name.length <= 128 &&
      !/[\s@#/:,<>×✕✖\p{C}]/u.test(name) ? "× " + name + " ×" : label;
  }

  function decorateStockMask(el) {
    const original = el.textContent.trim();
    const match = maskedLabel.exec(original);
    if (!match || !hasAction(el)) return;
    const id = el.dataset.playerId;
    if (!/^[a-z0-9_-]{1,128}$/i.test(id)) return;
    const known = resolvedNames.get(id);
    if (known?.until > Date.now()) {
      if (known.name) el.textContent = known.name + (match[2] || "");
      return;
    }
    if (known?.pending || nameRequests >= 4 || typeof TTLobbyRoster === "undefined") return;
    resolvedNames.set(id, { pending: true });
    nameRequests++;
    // Same public player-details result used by the game's native addRecipient.
    // Never call the action itself just to read a name or overwrite the draft.
    TTLobbyRoster.playerDetails("getPlayerDetails", id, AbortSignal.timeout(5000))
      .then(data => String(data?.playerId) === id ? withMentionName(match[1], data.username) : "")
      .catch(() => "")
      .then(name => {
        const success = name && !isMask(name);
        resolvedNames.set(id, { name: success ? name : "", until: Date.now() + (success ? 180000 : 30000) });
        nameRequests--;
        if (resolvedNames.size > 256) {
          for (const [key, entry] of resolvedNames) if (!entry.pending) {
            resolvedNames.delete(key);
            break;
          }
        }
        schedule();
      });
  }

  function liveName(el) {
    return el.matches(official) && !!el.closest(".content > .body") &&
      !el.closest(projected) && el.isConnected;
  }

  // Latest official build registers the whisper on the actual username span
  // with jQuery.on("click"). Require a real action, not just a styled class.
  function isWhisperHandler(fn) {
    let hit = actionHandlerCache.get(fn);
    if (hit === undefined) {
      hit = /\baddRecipient\b/.test(Function.prototype.toString.call(fn));
      actionHandlerCache.set(fn, hit);
    }
    return hit;
  }

  function hasAction(el) {
    const click = window.jQuery?._data?.(el, "events")?.click;
    return !!click?.some(event => event.origType === "click" &&
      typeof event.handler === "function" && !event.selector && isWhisperHandler(event.handler));
  }

  function historicalTarget(el) {
    if (!el.closest(".tt-cached-rows") || siteChat?.chat?.[0] !== chat ||
        !/^[a-z0-9_-]{1,128}$/i.test(el.dataset.ttWhisperId || "")) return null;
    const id = el.dataset.ttWhisperId, ids = siteUsers.getAllPlayerIds();
    if (!Array.isArray(ids) || ids.includes(id)) return null;
    const saved = fallback.get(el);
    if (saved?.id === id) return saved.node;
    // Only an original server player ID and the already-rendered label are
    // passed to the site's own factory. Hidden names stay hidden; the
    // original handler alone resolves Draft @ through its normal flow.
    try {
      const node = siteChat._createUsernameElement(id, el.textContent, "", ids)?.[0];
      if (!node?.matches(".username.foreign[data-player-id]") || !hasAction(node)) return null;
      fallback.set(el, { id, node });
      return node;
    } catch { return null; }
  }

  function refreshDraft() {
    const stock = chat?.querySelector(".content > form > " + nativeInput);
    if (!stock) return;
    const form = stock.form;
    const blocked = stock.disabled || stock.readOnly;
    const send = form.querySelector(".tt-chat-send");
    if (send && send.disabled !== blocked) send.disabled = blocked;
    const newStock = draftState?.stock !== stock;
    if (newStock) {
      draftState?.layoutObserver.disconnect();
      const state = draftState = { stock, form, local: null, focused: false, resizeNativeDraft: false };
      state.layoutObserver = new ResizeObserver(() => updateDraftLayout(state));
      state.layoutObserver.observe(form, { box: "border-box" });
    }
    const state = draftState;
    const sendingNow = chat.classList.contains("send");
    if (sendingNow) markSendInFlight(900);
    const inSendGrace = sendingNow || Date.now() < sendGraceUntil;
    if (!blocked && !sendingNow && stock.value === "" && (wasSending || Date.now() < sendGraceUntil)) {
      wasSending = false;
      sendGraceUntil = 0;
      if (state.local) state.local.value = "";
      rememberDraft("");
    }
    const offline = blocked && !inSendGrace;
    form.toggleAttribute("data-tt-offline", offline);
    const compState = !blocked ? "enabled" : offline ? "offline" : "disabled";
    if (chat.dataset.ttComposerState !== compState) chat.dataset.ttComposerState = compState;
    let local = state.local;
    if (offline) {
      if (!local) {
        local = state.local = document.createElement("textarea");
        local.dataset.ttOfflineDraft = "";
        local.rows = 1;
        if (stock.maxLength >= 0) local.maxLength = stock.maxLength;
        applyDraftPlaceholder(local);
        local.spellcheck = stock.spellcheck;
        local.value = savedDraft || stock.value;
        local.addEventListener("focus", () => { state.focused = true; });
        local.addEventListener("blur", () => { if (!local.hidden) state.focused = false; });
        local.addEventListener("keydown", event => {
          if (event.key === "Enter" && !event.isComposing) event.preventDefault();
          if (event.key !== "Tab" && event.key !== "Escape") event.stopPropagation();
        });
        stock.after(local);
      }
      if (local.hidden || !stock.hasAttribute("data-tt-draft-source")) {
        applyDraftPlaceholder(local);
        local.value = savedDraft || stock.value;
        local.hidden = false;
        stock.dataset.ttDraftSource = "";
        local.classList.remove("tt-draft-handoff");
        void local.offsetWidth;
        local.classList.add("tt-draft-handoff");
      }
    } else if (local && !local.hidden) {
      // The original composer remains disabled and untouched while offline.
      // Restore draft only when the website itself enables sending again.
      const transferFocus = document.activeElement === local || state.focused;
      const start = local.selectionStart, end = local.selectionEnd;
      local.hidden = true;
      delete stock.dataset.ttDraftSource;
      state.focused = false;
      if (!blocked) {
        if (savedDraft && !stock.value) {
          putDraft(stock, savedDraft);
          stock.setSelectionRange(start, end);
        }
        local.value = "";
        stock.classList.remove("tt-draft-handoff");
        void stock.offsetWidth;
        stock.classList.add("tt-draft-handoff");
        if (transferFocus && chat.matches(".open, .opening")) stock.focus({ preventScroll: true });
      }
    } else if (!blocked && newStock && !stock.value && savedDraft) {
      putDraft(stock, savedDraft);
    }
    updateDraftLayout(state);
  }

  document.addEventListener("input", event => {
    if (!draftState) return;
    const { stock, local } = draftState;
    if (event.target === local && !local.hidden ||
        event.target === stock && !stock.disabled && !stock.readOnly) {
      rememberDraft(event.target.value);
      if (event.target === local) updateDraftLayout(draftState);
    }
  }, true);

  function composer() {
    if (!chat?.matches(".open, .opening")) return null;
    return chat.querySelector(".content > form textarea:enabled:not([readonly]):not([hidden])");
  }

  function visibleUsername(el) {
    const display = el.textContent.trim().replace(/(?:\s+@|[:,：])+$/u, "").trim();
    const name = /^×\s+(.+?)\s+×$/u.exec(display)?.[1] ?? display;
    return name.length <= 128 && /^[^\s@#/:,<>×\p{C}]+$/u.test(name) ? name : "";
  }

  function insertLegacyRecipient(input, username) {
    const token = "@" + username;
    const existing = input.value.trimStart().match(/^(?:@[^ ]+ *)+/u)?.[0] ?? "";
    if (!existing.split(" ").some(word => word.toLowerCase() === token.toLowerCase())) {
      input.value = token + " " + input.value;
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: token + " " }));
    } else {
      input.focus();
    }
  }

  function hideMissingName() {
    clearTimeout(noticeTimer);
    noticeAnchor = null;
    noticeObserver?.disconnect();
    if (!notice || notice.hidden || notice.dataset.leaving === "1") return;
    notice.dataset.leaving = "1";
    noticeFade = setTimeout(() => {
      notice.hidden = true;
      notice.textContent = "";
      delete notice.dataset.leaving;
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160);
  }

  function positionMissingName() {
    if (!noticeAnchor) return;
    const rect = noticeAnchor.getBoundingClientRect();
    if (!noticeAnchor.isConnected || rect.bottom <= 0 || rect.top >= innerHeight || !rect.width) {
      hideMissingName();
      return;
    }
    const margin = 8;
    const width = notice.offsetWidth, height = notice.offsetHeight;
    const center = rect.left + rect.width / 2;
    const left = Math.max(margin, Math.min(innerWidth - width - margin, center - width / 2));
    const body = noticeAnchor.closest(".content > .body");
    const clip = body && /(auto|scroll|hidden|clip)/.test(getComputedStyle(body).overflowY)
      ? body.getBoundingClientRect() : {top:0, bottom:innerHeight};
    const topEdge = Math.max(0, clip.top), bottomEdge = Math.min(innerHeight, clip.bottom);
    if (rect.bottom <= topEdge || rect.top >= bottomEdge) { hideMissingName(); return; }
    const below = rect.top - topEdge < height + 2 * margin &&
      bottomEdge - rect.bottom > rect.top - topEdge;
    notice.dataset.placement = below ? "below" : "above";
    notice.style.left = left + "px";
    const top = below ? rect.bottom + margin : rect.top - height - margin;
    notice.style.top = top + "px";
    const start = Math.max(0, topEdge - top), end = Math.max(0, top + height - bottomEdge);
    notice.style.clipPath = start || end ? "inset(" + start + "px -12px " + end + "px)" : "none";
    notice.style.setProperty("--tt-notice-arrow", Math.max(10, Math.min(width - 10, center - left)) + "px");
  }

  window.addEventListener("resize", positionMissingName);
  window.addEventListener("scroll", positionMissingName, { capture: true, passive: true });

  function showMissingName(el) {
    if (!el?.matches(missing) || !el.closest(".tt-cached-rows") || el.closest("[inert]")) return;
    if (!notice?.isConnected) {
      notice = document.createElement("div");
      notice.className = "tt-history-mention-notice";
      notice.setAttribute("role", "status");
      document.body.append(notice);
    }
    clearTimeout(noticeTimer);
    clearTimeout(noticeFade);
    delete notice.dataset.leaving;
    noticeObserver?.disconnect();
    const body = el.closest(".content > .body");
    if (body && typeof IntersectionObserver === "function") {
      noticeObserver = new IntersectionObserver(([entry]) => {
        if (noticeAnchor === el && !entry.isIntersecting) hideMissingName();
      }, { root:body });
      noticeObserver.observe(el);
    }
    notice.textContent = label(el.dataset.ttWhisperId ? "missingHistoryName" : "missingUserId");
    notice.dir = lang === "ar" ? "rtl" : "ltr";
    noticeAnchor = el;
    notice.hidden = false;
    positionMissingName();
    if (noticeAnchor) noticeTimer = setTimeout(hideMissingName, 3600);
  }

  function sync(force = false) {
    if (chat) {
      chat.dataset.ttMentionDiagnosticVersion = "N21-1493af68e31e";
      chat.dataset.ttMentionDiagnosticFactory = siteChat?.chat?.[0] === chat && !!siteUsers ? "yes" : "no";
    }
    pending = 0;
    const needDraft = force || dirtyDraft || !draftState;
    const needNames = force || dirtyNames;
    dirtyDraft = false;
    dirtyNames = false;
    if (needDraft) refreshDraft();
    if (!needNames) return;
    const map = new Map();
    const input = composer();
    const enabled = !!input;
    const offline = input?.hasAttribute("data-tt-offline-draft");
    if (chat) for (const el of chat.querySelectorAll(official)) {
      if (!liveName(el)) continue;
      decorateStockMask(el);
      if (enabled && hasAction(el)) map.set(el.dataset.playerId, el);
    }
    targets = map;
    const cachedRoot = chat?.querySelector(".tt-cached-rows");
    const feedRoot = chat?.querySelector(".tt-chat-feed");
    const cachedInert = !!cachedRoot?.closest("[inert]");
    const nextCacheBaseKey = [
      enabled ? 1 : 0, offline ? 1 : 0, cachedInert ? 1 : 0,
      siteChat?.chat?.[0] === chat && !!siteUsers ? 1 : 0,
      cachedRoot ? cachedRoot.childElementCount : -1
    ].join("|");
    const fullCacheSync = nextCacheBaseKey !== lastCacheBaseKey;
    lastCacheBaseKey = nextCacheBaseKey;
    const changedLiveIds = [];
    if (!fullCacheSync) {
      for (const id of map.keys()) if (!lastLiveIds.has(id)) changedLiveIds.push(id);
      for (const id of lastLiveIds) if (!map.has(id)) changedLiveIds.push(id);
    }
    lastLiveIds = new Set(map.keys());
    const updateEl = (el, inCached) => {
      const ready = enabled && !el.closest("[inert]") &&
        (offline ? !!visibleUsername(el) :
          map.has(el.dataset.ttWhisperId) || !!historicalTarget(el) || el.matches(legacy) && !!visibleUsername(el));
      el.toggleAttribute("data-tt-whisper-ready", ready);
      // Apply the exact official username hover rule even when the action
      // can only explain an unresolved historical username.
      const hasNotice = el.matches(missing) && inCached && !el.closest("[inert]");
      el.classList.toggle("foreign", ready || hasNotice);
    };
    if (feedRoot && feedRoot.firstElementChild?.childElementCount) {
      for (const el of feedRoot.querySelectorAll(selector + ", " + missing)) updateEl(el, false);
    }
    if (cachedRoot) {
      if (fullCacheSync || changedLiveIds.length > 6) {
        for (const el of cachedRoot.querySelectorAll(selector + ", " + missing)) updateEl(el, true);
      } else if (changedLiveIds.length) {
        const deltaSel = changedLiveIds.filter(id => /^[a-z0-9_-]{1,128}$/i.test(id))
          .map(id => '.username[data-tt-whisper-id="' + id + '"]').join(", ");
        if (deltaSel) for (const el of cachedRoot.querySelectorAll(deltaSel)) updateEl(el, true);
      }
    }
  }

  function schedule(draft = false, names = true) {
    if (draft) dirtyDraft = true;
    if (names) dirtyNames = true;
    if (!pending) pending = requestAnimationFrame(() => sync(false));
  }

  function bind() {
    const next = document.getElementById("chat");
    if (next === chat) return;
    observer?.disconnect();
    draftState?.layoutObserver.disconnect();
    draftState = null;
    lastCacheBaseKey = "";
    lastLiveIds = new Set();
    dirtyDraft = true;
    dirtyNames = true;
    chat = next;
    if (!chat) return;
    observer = new MutationObserver(mutations => {
      let needDraft = false, needNames = false;
      for (const m of mutations) {
        const t = m.target;
        if (t === chat || t.tagName === "FORM" || t.tagName === "TEXTAREA" || t.closest?.("form")) {
          needDraft = true;
          needNames = true;
          break;
        }
        if (t.nodeType === 1 && t.closest?.(".content > .body, .tt-chat-feed")) needNames = true;
      }
      if (needDraft || needNames) schedule(needDraft, needNames);
    });
    observer.observe(chat, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["class", "disabled", "readonly", "inert"] });
    sync();
  }

  document.addEventListener("click", event => {
    const input = composer();
    if (event.button !== 0 || !chat?.contains(event.target)) return;
    if (input?.hasAttribute("data-tt-offline-draft")) {
      const name = event.target.closest(".username.foreign, " + selector);
      const username = name?.closest(".content > .body, .tt-chat-feed") && !name.closest("[inert]") &&
        !name.closest("[data-tt-self], [data-current-user]") && visibleUsername(name);
      if (username && (name.matches(official) || name.matches("[data-tt-whisper-ready]"))) {
        insertLegacyRecipient(input, username);
        return;
      }
      if (event.target.closest(".status.button")) requestAnimationFrame(() => {
        if (composer() === input && !input.hidden) input.focus({ preventScroll: true });
      });
    }
    const missingName = event.target.closest(missing);
    const name = input && event.target.closest(":is(" + selector + ")[data-tt-whisper-ready]");
    if (!name?.closest(projected) || name.closest("[inert]")) {
      if (missingName) showMissingName(missingName);
      return;
    } // Leave official chat alone.
    const username = name.matches(legacy) && visibleUsername(name);
    if (username) {
      insertLegacyRecipient(input, username);
      return;
    }
    const existing = targets.get(name.dataset.ttWhisperId);
    const target = (existing && liveName(existing) && hasAction(existing) ? existing : null) || historicalTarget(name);
    if (!target) { if (missingName) showMissingName(missingName); sync(true); return; }
    // Carry the genuine click through to the original bound listener.
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window,
      button: event.button, shiftKey: event.shiftKey, ctrlKey: event.ctrlKey, altKey: event.altKey, metaKey: event.metaKey }));
  }, true);
  document.addEventListener("submit", event => {
    if (event.target === draftState?.stock.form &&
        (draftState.stock.disabled || draftState.stock.readOnly)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener("keydown", event => {
    if ((event.key !== "Enter" && event.key !== " ") || !event.target.matches?.(missing) ||
        !event.target.closest(".tt-cached-rows")) return;
    event.preventDefault();
    event.stopPropagation();
    event.target.click();
  }, true);
  // On the official game bundle the username factory and current-user list
  // are closure-scoped, but those constructors are passed to its ordinary
  // listener-registration functions at DOMContentLoaded. Only observe this
  // short bootstrap window and do not make live names depend on the capture.
  document.addEventListener("DOMContentLoaded", () => {
    const original = Array.prototype.push;
    const own = (value, key) => Object.getOwnPropertyDescriptor(value, key)?.value;
    const isFunction = (obj, key) => typeof own(obj, key) === "function";
    let limit;
    function restore() {
      clearTimeout(limit);
      if (Array.prototype.push === observe) Array.prototype.push = original;
    }
    function observe(...items) {
      const length = Reflect.apply(original, this, items);
      if (items.length !== 1 || items[0] === null || typeof items[0] !== "object") return length;
      const ctor = own(items[0], "context"), callback = own(items[0], "callback");
      if (typeof ctor !== "function" || typeof callback !== "function") return length;
      if (!siteUsers && own(ctor, "eventListeners") === this &&
          callback === own(ctor, "_authenticationEventHandler") &&
          isFunction(ctor, "getAllPlayerIds") && isFunction(ctor, "isAnyUser")) siteUsers = ctor;
      if (!siteChat && callback === own(ctor, "_resizeEventHandler") &&
          isFunction(ctor, "_createUsernameElement") && isFunction(ctor, "addRecipient") &&
          ctor.chat?.[0]?.id === "chat" && ctor.chatBody?.[0]?.closest("#chat") === ctor.chat?.[0]) siteChat = ctor;
      if (siteUsers && siteChat) {
        restore();
        observeNativeDraft();
        queueMicrotask(() => { bind(); sync(true); });
      }
      return length;
    }
    Array.prototype.push = observe;
    limit = setTimeout(restore, 2500);
  }, { capture: true, once: true });

  bind();
  setInterval(bind, 500);
  return { lookupLabel, withMentionName, isMask };
})();
