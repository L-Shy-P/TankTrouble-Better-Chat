// TankTrouble Better Chat — MAIN world (V4.2.0)
(function () {
  "use strict";

  // 镜像网站开关：关闭时跳过所有功能
  if (location.hostname === "cdn.tanktrouble.com" || location.hostname === "beta.tanktrouble.com") {
    var _mirCheck = null;
    try { _mirCheck = localStorage.getItem("tt-mir"); } catch (e) {}
    if (_mirCheck === "0") {
      console.log("[TT] mirror site disabled, skipping all hooks");
      return;
    }
  }

  var VERSION = "4.2.0";
  var V2_VER = " | v" + VERSION;
  var V2_SIG = V2_VER + " [Chat Unblocker]";
  var V1_SIG = " [Chat Unblocker]";

  // ---- 游戏对象访问器（2026-10-09 游戏重写适配·第二版）----
  // 新架构三条实证事实：
  //   ① ChatBox 封在 esbuild IIFE 闭包内，不挂任何全局（window 扫描无泄漏）；
  //   ② 其事件系统是自定义实现（整包 EventTarget 引用数为 0），劫持原生 addEventListener 无效；
  //   ③ 聊天 DOM 结构未变（#chat / .content form textarea / .body / div.chatMessage）。
  // 因此：优先返回真实例（旧版全局 / 若能捕获），否则返回 **DOM 适配器**——
  // 用 DOM 接口模拟扩展依赖的 ChatBox 成员，让既有 UI 逻辑（多选/复制/工具栏）原样复用。
  function getCB() {
    try {
      if (window.__TT_CHATBOX__) return window.__TT_CHATBOX__;
      var TT = window.TankTrouble;
      if (TT && TT.ChatBox) return TT.ChatBox;   // 旧版兼容（游戏若回滚）
      return makeDOMAdapter();
    } catch (e) { return null; }
  }

  var _domAdapter = null;
  function makeDOMAdapter() {
    var chatEl = document.querySelector("#chat");
    if (!chatEl) { _domAdapter = null; return null; }
    if (_domAdapter && _domAdapter.chat && _domAdapter.chat[0] === chatEl) return _domAdapter;  // 高频调用：同元素复用
    var jq = window.jQuery;
    if (!jq) return null;
    var inputEl = chatEl.querySelector(".content form textarea") || chatEl.querySelector("textarea");
    var bodyEl = chatEl.querySelector(".body");
    _domAdapter = {
      __domAdapter: true,
      chat: jq(chatEl),
      chatBody: bodyEl ? jq(bodyEl) : jq(),
      chatInput: inputEl ? jq(inputEl) : jq(),
      messages: [],                  // 消息数据源改为 DOM（渲染/解码已由 SVG 钩子接管）
      recipientPlayerIds: [],
      _updateInputBackground: function () {},
      _refreshChat: function () {    // 由 DOM 层重排替代（切换编码开关时使用）
        try { refreshDecodedMessages(); } catch (e) {}
      }
    };
    return _domAdapter;
  }

  var settings = { sig: true, enc: false, dec: true, fmt: "v2", lang: null, theme: "light", ver: true, mir: true, rev: false, cdir: true, barAlways: false };
  var _gotInit = false;   // 是否收到过 bridge 的 init（bridge 存活判定）
  // 同步读取语言与主题，避免异步 init 消息延迟导致界面闪烁
  try { settings.lang = localStorage.getItem("tt-lang"); } catch (e) {}
  if (!settings.lang) settings.lang = "en";
  function applyUiTheme(value) {
    var next = value === "dark" ? "dark" : "light";
    settings.theme = next;
    try {
      if (document.documentElement) document.documentElement.dataset.ttTheme = next;
    } catch (e) {}
  }
  try { applyUiTheme(localStorage.getItem("tt-theme")); } catch (e) {}
  var _lastToggle = 0;
  var _lastSentText = "";
  var _isSending = false;
  var _sendQueue = [];
  var _sendHooked = false;      // _sendChat 是否已包装（移除游戏条纹 + 队列续发）

  var MSG_NO_RECIPIENTS = {
    en: "User not found",
    zh: "用户不存在",
    ja: "ユーザーが見つかりません",
    ko: "사용자를 찾을 수 없습니다",
    ru: "Пользователь не найден",
    ar: "المستخدم غير موجود",
    fr: "Utilisateur introuvable",
    es: "Usuario no encontrado",
    de: "Benutzer nicht gefunden",
    pt: "Usuário não encontrado",
    vi: "Không tìm thấy người dùng",
    bn: "ব্যবহারকারী পাওয়া যায়নি"
  };

  var MSG_SELF = {
    en: "Why talk to yourself?",
    zh: "你为什么要自言自语？",
    ja: "なぜ独り言を？",
    ko: "왜 혼잣말을 하나요?",
    ru: "Зачем говорить с собой?",
    ar: "لماذا تتحدث مع نفسك؟",
    fr: "Pourquoi te parles-tu à toi-même ?",
    es: "¿Por qué hablas contigo mismo?",
    de: "Warum redest du mit dir selbst?",
    pt: "Por que falar consigo mesmo?",
    vi: "Sao lại tự nói chuyện với chính mình?",
    bn: "নিজের সাথে কেন কথা বলছেন?"
  };

  var DUP_MSG = {
    en: "Repeated message blocked.",
    zh: "已拦截连续重复消息。",
    ja: "連続した重複メッセージをブロックしました。",
    ko: "연속 중복 메시지를 차단했습니다.",
    ru: "Повторное сообщение заблокировано.",
    ar: "تم حظر الرسالة المكررة.",
    fr: "Message répété bloqué.",
    es: "Mensaje repetido bloqueado.",
    de: "Wiederholte Nachricht blockiert.",
    pt: "Mensagem repetida bloqueada.",
    vi: "Đã chặn tin nhắn trùng lặp liên tiếp.",
    bn: "পুনরাবৃত্ত বার্তা ব্লক করা হয়েছে।"
  };

  var V1_LABEL = {
    en: "[V1.2 Format] ",
    zh: "[V1.2格式] ",
    ja: "[V1.2形式] ",
    ko: "[V1.2형식] ",
    ru: "[V1.2 Формат] ",
    ar: "[V1.2 تنسيق] ",
    fr: "[V1.2 Format] ",
    es: "[V1.2 Formato] ",
    de: "[V1.2 Format] ",
    pt: "[V1.2 Formato] ",
    vi: "[Định dạng V1.2] ",
    bn: "[V1.2 ফরম্যাট] "
  };

  var MIXED_LABEL = {
    en: "[Mixed Format] ",
    zh: "[混合编码格式] ",
    ja: "[混合形式] ",
    ko: "[혼합 형식] ",
    ru: "[Смешанный Формат] ",
    ar: "[تنسيق مختلط] ",
    fr: "[Format Mixte] ",
    es: "[Formato Mixto] ",
    de: "[Gemischtes Format] ",
    pt: "[Formato Misto] ",
    vi: "[Định dạng hỗn hợp] ",
    bn: "[মিশ্র ফরম্যাট] "
  };

  // ---- bridge 通信 ----
  // 向 bridge 主动请求一次 init，防止首次 init 因时序问题被错过（新用户关键修复）
  function requestInit() {
    try { window.postMessage({ source: "tt-content", data: { type: "request-init" } }, "*"); } catch (e) {}
  }
  window.addEventListener("message", function (e) {
    if (e.source !== window || e.origin !== location.origin || e.data?.source !== "tt-bridge" || !e.data.data) return;
    var d = e.data.data;
    if (d.type === "init") {
      applySavedChatPosition(d.position, true);
      applySavedChatSize(d.panelSize, true);
    }
    if (d.type === "chat-position") applySavedChatPosition(d.value, false);
    if (d.type === "chat-panel-size") applySavedChatSize(d.value, false);
    if (d.type === "init")  { _gotInit = true; settings.sig = d.sig; settings.enc = d.enc; settings.dec = d.dec !== false; settings.fmt = d.fmt || "v2"; settings.lang = d.lang; if (d.theme) applyUiTheme(d.theme); settings.ver = d.ver !== false; settings.mir = d.mir !== false; settings.rev = !!d.rev; settings.cdir = d.cdir !== false; settings.barAlways = !!d.barAlways; console.log("[TT] init sig=" + settings.sig + " enc=" + settings.enc + " dec=" + settings.dec + " fmt=" + settings.fmt + " lang=" + settings.lang + " theme=" + settings.theme + " ver=" + settings.ver + " mir=" + settings.mir + " rev=" + settings.rev + " cdir=" + settings.cdir + " bar=" + settings.barAlways); applyReverseMode(settings.rev); updateStatusBar(); }
    if (d.type === "init" && _chatLayout) _chatLayout.chat.setAttribute("data-tt-chat-layout-ready", "");
    if (d.type === "sig")   { settings.sig = d.value; console.log("[TT] sig→" + settings.sig); }
    if (d.type === "enc")   { settings.enc = d.value; console.log("[TT] enc→" + settings.enc); toggleMessages(); }
    if (d.type === "dec")   { settings.dec = d.value !== false; console.log("[TT] dec→" + settings.dec); toggleMessages(); }
    if (d.type === "fmt")   { settings.fmt = d.value; console.log("[TT] fmt→" + settings.fmt); }
    if (d.type === "lang")  { settings.lang = d.value; console.log("[TT] lang→" + settings.lang); toggleMessages(); updateCopyLabels(); }
    if (d.type === "theme") { applyUiTheme(d.value); try { localStorage.setItem("tt-theme", settings.theme); } catch (e) {} console.log("[TT] theme→" + settings.theme); }
    if (d.type === "ver")   { settings.ver = d.value; console.log("[TT] ver→" + settings.ver); toggleMessages(); }
    if (d.type === "mir")   { settings.mir = d.value; console.log("[TT] mir→" + settings.mir); try { localStorage.setItem("tt-mir", d.value ? "1" : "0"); } catch (e) {} }
    if (d.type === "rev")   { settings.rev = !!d.value; console.log("[TT] rev→" + settings.rev); applyReverseMode(settings.rev); }
    if (d.type === "cdir")  { settings.cdir = d.value !== false; console.log("[TT] cdir→" + settings.cdir); }
    if (d.type === "bar")   { settings.barAlways = !!d.value; console.log("[TT] barAlways→" + settings.barAlways); updateStatusBar(); }
    if (d.type === "reset") { doReset(); }
  });
  // 脚本启动即请求 init（bridge 在 document_start 已注册监听，可立即响应）
  requestInit();
  // 兜底：延迟再请求一次，覆盖 document_start → document_idle 之间的所有时序
  setTimeout(requestInit, 300);
  // bridge 存活判定：收到过一次 init 才算活着。
  // 扩展被重载/更新（开发者反复点 Reload）之后，页面里这份 bridge.js 会变成失去扩展上下文
  // 的孤儿：它的 chrome.storage 调用全部抛错、onChanged 再也不触发 → popup 里任何开关点了
  // 都"没反应"，重开面板又像是自己变回去（因为页面侧的设置一直停在旧值）。
  // 这种情况只能刷新页面，所以在这里把话说明白，别让人以为是开关坏了。
  setTimeout(function () {
    if (_gotInit) return;
    console.warn("[TT] bridge 无响应：扩展可能刚被重载/更新 → 请刷新游戏页面（F5）后再操作开关。");
  }, 1800);

  // ---- 切换消息显示（编码开关 → 从 _raw 实时解析后重绘） ----
  function toggleMessages() {
    var now = Date.now();
    if (now - _lastToggle < 400) return;
    _lastToggle = now;
    try {
      var CB = getCB();
      if (!CB || !CB.messages) return;
      for (var i = 0; i < CB.messages.length; i++) {
        var msg = CB.messages[i];
        if (msg._raw) {
          if (settings.dec) {
            var decoded = null, isOld = false, isMixed = false;
            if (isV2(msg._raw) && isV1(msg._raw)) {
              decoded = stripSig(decodeV1(decodeV2(msg._raw)));
              isMixed = true;
            } else if (isV2(msg._raw)) {
              decoded = stripSig(decodeV2(msg._raw));
            } else if (isV1(msg._raw)) {
              decoded = stripSig(decodeV1(msg._raw));
              isOld = true;
            }
            if (decoded) {
              var lang = settings.lang || "en";
              var label = "";
              if (isMixed) {
                label = (MIXED_LABEL[lang] || MIXED_LABEL["en"]) + " ";
              } else if (isOld) {
                label = (V1_LABEL[lang] || V1_LABEL["en"]) + " ";
              }
              msg.message = label + decoded;
            }
          } else {
            msg.message = msg._raw;
          }
        }
      }
      CB._refreshChat(true);
      // 消息DOM全部重绘：旧行全部失效（异步重建时 pruneChecked 的断开检测不可靠），
      // 强制清空勾选/预览/常驻圆圈/工具栏数量，避免"勾选消失但数量不变"及后续点击状态紊乱
      hideAll();
      clearAllChecks();
      // 若鼠标仍停在消息区域：直接用新DOM行恢复按钮显示
      var curRow = getRowAtPoint(_lastMouseX, _lastMouseY, 52);
      if (curRow) showIcon(curRow);
      console.log("[TT] messages toggled, enc=" + settings.enc);
    } catch (e) { console.warn("[TT] toggle err:", e); }
  }

  function doReset() {
    try {
      var CB = getCB();
      if (CB && CB.chat && CB.chatInput) {
        CB.chat.removeClass("send user global");
        if (CB._updateInputBackground) CB._updateInputBackground(true);
        CB.chatInput.prop("disabled", false);
        var txt = CB.chatInput.val();
        if (txt) { CB.chatInput[0].select(); document.execCommand("copy"); }
        CB.chatInput.val("").outerHeight(16);
        console.log("[TT] reset done");
      }
    } catch (e) {}
  }

  // ---- 编码/解码 ----
  function hasNonAscii(s) {
    if (!s) return false;
    for (var i = 0; i < s.length; i++) { if (s.charCodeAt(i) > 127) return true; }
    return false;
  }

  function encodeV2(s) {
    var r = "";
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c > 127) r += "~" + ("000" + c.toString(16)).slice(-4);
      else if (s.charAt(i) === "\\") r += "\\\\";
      else r += s.charAt(i);
    }
    return r;
  }
  function decodeV2(s) {
    if (!s) return s;
    return s.replace(/~([0-9a-fA-F]{4})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); });
  }

  function encodeV1(s) {
    var r = "";
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c > 127) r += "\\u" + ("000" + c.toString(16)).slice(-4);
      else if (s.charAt(i) === "\\") r += "\\\\";
      else r += s.charAt(i);
    }
    return r;
  }
  function decodeV1(s) {
    if (!s) return s;
    return s.replace(/\\u([0-9a-fA-F]{4})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); });
  }

  function isV2(s) { return s && /~[0-9a-fA-F]{4}/.test(s); }
  function isV1(s) { return s && /\\u[0-9a-fA-F]{4}/.test(s); }

  // ---- 渲染层解码入口（2026-10-09 游戏大改适配）----
  // 新版游戏用 SVG 渲染消息（SVG.js 原型方法 text(x,y,value,settings)），early-hook.js
  // 已劫持该方法，在文本进入"渲染与宽度测量之前"调用本函数——因此布局（逐词测量换行）
  // 与最终显示内容天然一致。本函数只做纯文本编解码，不依赖任何游戏对象。
  window.__TT_DECODE__ = function (text) {
    if (!text || typeof text !== "string") return text;
    // 解码开关独立于编码：只负责把 ~XXXX / \uXXXX 显示成可读文字
    if (!settings.dec) return text;
    try {
      if (isV2(text) && isV1(text)) return stripSig(decodeV1(decodeV2(text)));
      if (isV2(text)) return stripSig(decodeV2(text));
      if (isV1(text)) return stripSig(decodeV1(text));
    } catch (e) {}
    return text;
  };

  function stripSig(s) {
    if (!s) return s;
    var p2 = s.lastIndexOf(V2_SIG);
    if (p2 >= 0) {
      var base = s.substring(0, p2);
      return settings.ver ? base + V2_VER : base;
    }
    var pv = s.lastIndexOf(V2_VER);
    if (pv >= 0) {
      var base = s.substring(0, pv);
      return settings.ver ? base + V2_VER : base;
    }
    var p1 = s.lastIndexOf(V1_SIG);
    if (p1 >= 0) return s.substring(0, p1);
    if (s.indexOf("[Chat Unblocker V") === 0) {
      var end = s.indexOf("] ");
      if (end > 0) return s.substring(end + 2);
    }
    return s;
  }

  // ---- @私聊异步查找 ----
  function resolveRecipients(CB, usernames, callback) {
    var count = 0, total = usernames.length;
    var notFound = [];
    for (var i = 0; i < usernames.length; i++) {
      Backend.getInstance().getPlayerDetailsByUsername(
        function (result) {
          if (typeof result === "object") {
            if (!Users.isAnyUser(result.getPlayerId())) {
              if (CB.recipientPlayerIds.indexOf(result.getPlayerId()) === -1) {
                CB.recipientPlayerIds.push(result.getPlayerId());
              }
            }
          } else {
            notFound.push(result);
          }
        },
        function () {},
        function () {
          count++;
          if (count === total) callback(CB.recipientPlayerIds.length > 0, notFound);
        },
        usernames[i],
        Caches.getPlayerDetailsByUsernameCache()
      );
    }
  }

  // ---- 全局CSS：选中样式修复 + 文本换行修复 + 复制按钮样式 ----
  var style = document.createElement("style");
  style.textContent = [
    ":root, :root[data-tt-theme='dark'] { --tt-c-sel-bg:#1c72c9; --tt-c-sel-fg:#fff; --tt-c-accent:#3a96ec; --tt-c-accent-border:#155aa1; --tt-c-accent-glow:rgba(58,150,236,0.30); --tt-c-hl-bg:rgba(58,150,236,0.20); --tt-c-hl-prev:rgba(58,150,236,0.10); --tt-c-surf:#1e232b; --tt-c-surf-hover:#303744; --tt-c-btn-bg:linear-gradient(180deg,#3a4250 0%,#2a303b 100%); --tt-c-btn-hover:linear-gradient(180deg,#454f60 0%,#323946 100%); --tt-c-btn-pri:linear-gradient(180deg,#3a96ec 0%,#1c72c9 100%); --tt-c-btn-pri-hover:linear-gradient(180deg,#4ba3f5 0%,#2380dc 100%); --tt-c-btn-pri-fg:#ffffff; --tt-c-border:#4e586a; --tt-c-text:#edf1f7; --tt-c-muted:#a6b0c0; --tt-c-tip-bg:#1e232b; --tt-c-tip-fg:#edf1f7; --tt-c-tip-border:#434c5c; --tt-c-menu-shadow:0 12px 28px rgba(0,0,0,0.52); }",
    ":root[data-tt-theme='light'] { --tt-c-sel-bg:#1c72c9; --tt-c-sel-fg:#fff; --tt-c-accent:#1c72c9; --tt-c-accent-border:#155aa1; --tt-c-accent-glow:rgba(28,114,201,0.24); --tt-c-hl-bg:rgba(28,114,201,0.15); --tt-c-hl-prev:rgba(28,114,201,0.08); --tt-c-surf:#ffffff; --tt-c-surf-hover:#e4eaf3; --tt-c-btn-bg:linear-gradient(180deg,#ffffff 0%,#e1e5eb 100%); --tt-c-btn-hover:linear-gradient(180deg,#ffffff 0%,#d7dde6 100%); --tt-c-btn-pri:linear-gradient(180deg,#3a96ec 0%,#1c72c9 100%); --tt-c-btn-pri-hover:linear-gradient(180deg,#4ba3f5 0%,#2380dc 100%); --tt-c-btn-pri-fg:#ffffff; --tt-c-border:#b5bec9; --tt-c-text:#222830; --tt-c-muted:#5a6470; --tt-c-tip-bg:#222830; --tt-c-tip-fg:#ffffff; --tt-c-tip-border:#434c5c; --tt-c-menu-shadow:0 10px 24px rgba(0,0,0,0.20); }",
    "[data-tt-chat-body] { overflow-x: hidden !important; overflow-wrap: break-word !important; }",
    "#chat .chatMessage { user-select: text !important; -webkit-user-select: text !important; overflow-wrap: break-word !important; word-break: break-word !important; white-space: normal !important; max-width: 100% !important; }",
    "#chat .messageContent, #chat .messageText, #chat .systemText, #chat text, #chat tspan { user-select: text !important; -webkit-user-select: text !important; }",
    "#chat .username, #chat .chatMessage a, #chat text[class*='messageUsername'] { -webkit-user-select: none !important; user-select: none !important; }",
    "[data-tt-chat-body] a { cursor: pointer !important; }",
    "#chat .chatMessage::selection, #chat .messageText::selection, #chat .systemText::selection, #chat text::selection, #chat tspan::selection { background: var(--tt-c-sel-bg) !important; color: var(--tt-c-sel-fg) !important; text-shadow: none !important; -webkit-text-stroke: 0px !important; -webkit-text-fill-color: var(--tt-c-sel-fg) !important; }",
    ".tt-copy-icon { position:fixed;z-index:2147483001;opacity:0;pointer-events:none;width:24px;height:24px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:13px;line-height:1;border-radius:6px;cursor:pointer;user-select:none;-webkit-user-select:none;background:var(--tt-c-btn-bg);color:var(--tt-c-text);border:1px solid var(--tt-c-border);box-shadow:0 2px 6px rgba(0,0,0,0.20);transition: left 0.2s cubic-bezier(0.1,0.9,0.2,1.0), top 0.2s cubic-bezier(0.1,0.9,0.2,1.0), opacity 0.25s cubic-bezier(0.16,1,0.3,1), transform 0.16s ease, background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease; }",
    ".tt-copy-icon::before { content:'';position:absolute;left:-8px;top:0;bottom:0;width:8px; }",
    ".tt-copy-icon:hover { background:var(--tt-c-btn-hover) !important; border-color:var(--tt-c-accent-border) !important; box-shadow:0 3px 10px var(--tt-c-accent-glow) !important; }",
    ".tt-copy-menu { position:fixed;z-index:2147483003;opacity:0;pointer-events:none;user-select:none;-webkit-user-select:none;border-radius:8px;background:var(--tt-c-surf);border:1px solid var(--tt-c-border);box-shadow:var(--tt-c-menu-shadow);padding:4px;min-width:144px;font-size:12px;color:var(--tt-c-text);font-family:system-ui,-apple-system,'Segoe UI',sans-serif;transition: left 0.2s cubic-bezier(0.1,0.9,0.2,1.0), top 0.2s cubic-bezier(0.1,0.9,0.2,1.0), opacity 0.18s ease; }",
    ".tt-copy-item { padding:6px 10px;border-radius:5px;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:6px;transition:background 0.12s, color 0.12s; }",
    ".tt-copy-item:hover { background:var(--tt-c-surf-hover); }",
    // 多选小圆圈：统一使用主题强调色
    ".tt-check { position:fixed;z-index:2147483001;width:14px;height:14px;border-radius:50%;border:1.5px solid var(--tt-c-border);background:var(--tt-c-surf);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:9px;color:#fff;opacity:0;pointer-events:none;box-sizing:border-box;transform:scale(0.5);transition:opacity 0.25s cubic-bezier(0.16,1,0.3,1),background 0.2s ease,border-color 0.2s ease,transform 0.3s cubic-bezier(0.34,1.56,0.64,1),box-shadow 0.2s ease,left 0.2s cubic-bezier(0.1,0.9,0.2,1.0),top 0.2s cubic-bezier(0.1,0.9,0.2,1.0); }",
    ".tt-check.show { opacity:1; pointer-events:auto; transform:scale(1); }",
    ".tt-check:hover { border-color:var(--tt-c-accent);transform:scale(1.25);box-shadow:0 0 8px var(--tt-c-accent-glow); }",
    ".tt-check.preview { background:var(--tt-c-accent);border-color:var(--tt-c-accent-border);box-shadow:0 0 8px var(--tt-c-accent-glow); }",
    ".tt-check.checked { background:var(--tt-c-accent);border-color:var(--tt-c-accent-border);box-shadow:0 0 8px var(--tt-c-accent-glow);color:#fff; }",
    ".tt-check.persist { opacity:1;pointer-events:auto;transform:scale(1);transition:opacity 0.25s cubic-bezier(0.16,1,0.3,1),background 0.2s ease,border-color 0.2s ease,transform 0.3s cubic-bezier(0.34,1.56,0.64,1),box-shadow 0.2s ease,left 0s,top 0s; }",
    ".tt-check.persist.anim { animation:tt-pop 0.35s cubic-bezier(0.34,1.56,0.64,1); }",
    "@keyframes tt-pop { 0% { transform:scale(0.3); opacity:0; } 60% { transform:scale(1.25); } 100% { transform:scale(1); opacity:1; } }",
    ".tt-fade { opacity:0 !important; pointer-events:none !important; transition:opacity 0.3s ease !important; }",
    ".tt-row-checked { position:relative; isolation:isolate; box-shadow:-2px 0 0 var(--tt-c-accent); transition:box-shadow 0.3s ease; }",
    ".tt-row-preview { position:relative; isolation:isolate; }",
    ".tt-row-highlight { position:absolute;top:0;bottom:0;right:0;left:0;background:var(--tt-c-hl-bg);pointer-events:none;z-index:-1;transition:left 0.3s cubic-bezier(0.16,1,0.3,1),opacity 0.3s ease,background 0.3s ease; }",
    ".tt-row-highlight.hl-preview { background:var(--tt-c-hl-prev); }",
    ".tt-row-lower { position:absolute;left:0;bottom:0;background:var(--tt-c-hl-bg);pointer-events:none;z-index:-1;opacity:0;transition:width 0.3s cubic-bezier(0.16,1,0.3,1),opacity 0.3s ease,background 0.3s ease; }",
    ".tt-multi-bar { position:fixed;z-index:2147483000;opacity:0;pointer-events:none;background:transparent;border-radius:8px;display:flex;flex-direction:column-reverse;align-items:flex-start;gap:4px;padding:6px 10px 6px;box-shadow:0 0 0 0 rgba(56,189,248,0),0 0 14px rgba(56,189,248,0),0 0 36px rgba(56,189,248,0);transition:opacity 0.25s ease,box-shadow 0.25s ease,left 0.32s cubic-bezier(0.22,1,0.36,1),top 0.32s cubic-bezier(0.22,1,0.36,1); }",
    ".tt-multi-bar.show { opacity:1;pointer-events:auto; }",
    ".tt-multi-bar.tt-flash-ok { box-shadow:0 0 0 2px var(--tt-c-accent),0 0 16px var(--tt-c-accent-glow),0 0 36px var(--tt-c-accent-glow); }",
    ".tt-multi-bar.tt-flash-err { box-shadow:0 0 0 2px rgba(239,68,68,0.9),0 0 14px rgba(239,68,68,0.6),0 0 36px rgba(239,68,68,0.35); }",
    ".tt-multi-bar .tt-mcount { padding:3px 4px 0;font-weight:700;font-size:12px;white-space:nowrap;user-select:none;-webkit-user-select:none;color:#1e293b;text-shadow:0 1px 3px rgba(0,0,0,0.45),0 0 6px rgba(0,0,0,0.25);-webkit-text-stroke:1.5px #fff;paint-order:stroke fill;transition:opacity 0.25s ease,transform 0.25s ease; }",
    ".tt-multi-bar .tt-mcount b { color:var(--tt-c-accent);font-weight:800;text-shadow:0 2px 5px rgba(0,0,0,0.75);-webkit-text-stroke:1.5px #fff;paint-order:stroke fill; }",
    ".tt-multi-bar .tt-mcount.tt-fade { opacity:0;transform:translateY(-4px); }",
    ".tt-multi-bar .tt-mbtnrow { display:flex;align-items:center;gap:4px; }",
    ".tt-multi-bar .tt-mbtn { width:26px;height:26px;padding:0;border-radius:6px;cursor:pointer;user-select:none;-webkit-user-select:none;display:flex;align-items:center;justify-content:center;font-size:13px;color:var(--tt-c-text);background:var(--tt-c-btn-bg);border:1px solid var(--tt-c-border);box-shadow:0 2px 7px rgba(0,0,0,0.26);transition:background 0.14s ease,transform 0.12s ease,box-shadow 0.14s ease,color 0.14s ease,border-color 0.14s ease; }",
    ".tt-multi-bar .tt-mbtn:hover { background:var(--tt-c-btn-hover);border-color:var(--tt-c-accent-border);transform:translateY(-0.5px);box-shadow:0 3px 10px rgba(0,0,0,0.34); }",
    ".tt-multi-bar .tt-mbtn:active { transform:translateY(0.5px) scale(0.96); }",
    ".tt-multi-bar .tt-mbtn-copy { color:var(--tt-c-accent); }",
    ".tt-multi-bar .tt-mbtn-export { color:var(--tt-c-accent);margin-right:8px; }",
    ".tt-multi-bar .tt-mbtn-name, .tt-multi-bar .tt-mbtn-batch { color:var(--tt-c-muted); }",
    ".tt-multi-bar .tt-mbtn-name.on, .tt-multi-bar .tt-mbtn-batch.on { color:var(--tt-c-btn-pri-fg);background:var(--tt-c-btn-pri);border-color:var(--tt-c-accent-border); }",
    ".tt-multi-bar .tt-mbtn-name.on:hover, .tt-multi-bar .tt-mbtn-batch.on:hover { background:var(--tt-c-btn-pri-hover); }",
    ".tt-multi-bar .tt-mbtn-clear { color:#f87171;border-color:rgba(248,113,113,0.38);margin-left:8px; }",
    ".tt-multi-bar.tt-empty .tt-mbtn-copy, .tt-multi-bar.tt-empty .tt-mbtn-copyrev, .tt-multi-bar.tt-empty .tt-mbtn-export, .tt-multi-bar.tt-empty .tt-mbtn-clear { opacity:0.48;pointer-events:none; }",
    ".tt-multi-bar .tt-mlast-wrap { display:inline-flex;align-items:center;gap:3px;margin-left:6px;padding-left:6px;border-left:1px solid var(--tt-c-border); }",
    ".tt-multi-bar .tt-mlast-inp { width:34px;height:26px;box-sizing:border-box;border-radius:6px;border:1px solid var(--tt-c-border);background:var(--tt-c-surf);color:var(--tt-c-text);font:600 11px/1 system-ui,sans-serif;text-align:center;outline:none;padding:0 3px; }",
    ".tt-multi-bar .tt-mlast-inp:focus { border-color:var(--tt-c-accent-border); }",
    ".tt-multi-bar.tt-empty .tt-mlast-btn { opacity:1;pointer-events:auto; }",
    ".tt-mtip { position:fixed;z-index:2147483002;left:0;top:0;transform:translate(0px,0px) translate(-50%,-100%);padding:4px 8px;border-radius:6px;background:var(--tt-c-tip-bg);border:1px solid var(--tt-c-tip-border);color:var(--tt-c-tip-fg);font-size:11px;font-weight:600;line-height:1.2;white-space:nowrap;pointer-events:none;opacity:0;box-shadow:0 4px 14px rgba(0,0,0,0.35);transition:opacity 0.18s ease,transform 0.18s ease,width 0.2s cubic-bezier(0.16,1,0.3,1),height 0.2s cubic-bezier(0.16,1,0.3,1); }",
    ".tt-mtip.show { opacity:1; }",
    ".tt-mtip .tt-mtip-txt { position:absolute;left:8px;top:4px;opacity:0;transition:opacity 0.16s ease; }",
    ".tt-mtip .tt-mtip-txt.on { opacity:1; }",
    ".chat.send input, .chat.send textarea { background-image:none !important; }",
    "@keyframes tt-rotate { to { transform: rotate(360deg); } }",
    "@keyframes tt-spin-dash { 0% { stroke-dasharray:0.1, 44; stroke-dashoffset:0; } 50% { stroke-dasharray:35, 44; stroke-dashoffset:-30; } 100% { stroke-dasharray:35, 44; stroke-dashoffset:-44; } }",
    ".tt-spin-svg { display:block; animation: tt-rotate 0.9s linear infinite; }",
    ".tt-spin-circle { stroke-dasharray:0.1, 44; animation: tt-spin-dash 0.9s ease-in-out infinite; }"
  ].join("\n");
  document.head.appendChild(style);

  // ---- 图标触发式复制菜单（悬停消息→图标→展开下拉菜单） ----
  var _iconEl = null;
  var _menuEl = null;
  var _currentRow = null;
  var _menuItems = [];
  var _chatContainerMarked = false;
  var _firstShow = true;
  var _lastMouseX = 0;
  var _lastMouseY = 0;
  var _lastMouseTime = 0;
  var _hoverCheckTimer = null;  // 鼠标输入合并防抖定时器（所有事件只调度状态机）
  var _hoverTarget = null;      // 状态机推导的目标行（null=隐藏）
  var _resizeTimer = null;
  var _resizing = false;

  // ---- 多选复制状态 ----
  var _checkEl = null;          // 小圆圈元素（hover/待选）
  var _checkedSet = [];         // 已勾选的消息行数组（保持顺序）
  var _checkedEls = [];         // 已勾选消息的常驻圆圈 {row, el}
  var _lastCheckedRow = null;   // 上次勾选的消息行（批量选择起点）
  var _batchMode = true;        // 批量选择模式（默认开启）
  var _previewRows = [];        // 当前hover预览的消息行数组
  var _statusBarEl = null;      // 多选工具栏元素（固定在输入栏上方）
  var _tipEl = null;            // 按钮悬浮黑色解释气泡元素
  var _tipTimer = null;         // 气泡消失延迟定时器（按钮之间切换时避免闪烁）
  var TIP_HOST_SEL = ".tt-mbtn, .tt-copy-icon";  // 描述气泡宿主：工具栏按钮 + 消息行复制按钮
  var TIP_SHOW_DELAY = 500;     // 首次显示延迟（对齐原生 title 的系统悬停节奏：hover ~500ms 后出现）
  var TIP_NEAR_PX = 10;         // "缝隙保持"判定半径：宿主矩形外扩 10px（按钮间 gap 4px、图标↔圆圈 gap 4px 均覆盖）
  var _tipShowTimer = null;     // 延迟显示挂起定时器（未显示态 hover 宿主时启动，移开/换宿主重置）
  var _tipKeepTimer = null;     // 已显示态"缝隙保鲜"轮询（150ms：坐标离开所有宿主外扩矩形才隐藏）
  var _statusOverride = null;   // 导出动画期间 count 文案的覆盖（避免被 updateStatusBar 覆盖回去）
  var _statusAnim = 0;          // 状态栏淡入淡出动画进行中计数（>0 时 updateStatusBar 不抢显隐）
  var _statusAnimToken = 0;     // 动画令牌：防止旧淡出动画覆盖新动画
  var _flashTimer = 0;          // 绿框/红框闪烁动画定时器（连续闪烁时重置，避免旧定时器提前摘框）
  var _previewActive = false;   // 是否正在预览
  var _withNames = true;        // 复制时是否包含发消息者名字（默认包含）
  var _checkRow = null;         // 圆圈当前关联的消息行（切换动画用）
  var _checkToken = 0;          // 切换动画令牌，避免旧定时器覆盖新位置
  var _dragMoving = false;      // 正在拖动消息栏（位置连续变化）
  var _dragRAF = null;          // 拖动中的 rAF 跟随手势（每帧高频定位常驻圆圈/工具栏）
  var _lastChatPosKey = null;   // 上次chat容器位置（拖动检测）
  var _chatVisibleLast = false; // 上次轮询时聊天栏可见性（关闭/打开边沿检测）
  var _savedHoverRow = null;    // 关闭消息栏前最后hover的消息行（重新打开时恢复）

  var COPY_LABELS = {
    en: { icon: "\uD83D\uDCCB", copyText: "Copy text", copyName: "Copy name", copyFull: "Copy all", copied: "✓", title: "Copy message",
          checkTitle: "Select message", copySelText: "Copy selected messages", selected: "Selected: {0}", clear: "Clear", batchOn: "Batch: ON", batchOff: "Batch: OFF", nameToggle: "Include sender names: ON", exportText: "Export as TXT", exported: "Exported {0} msgs · {1} chars", copyRevText: "Copy in reverse order", dirTop: "Read top to bottom", dirBottom: "Read bottom to top" },
    zh: { icon: "\uD83D\uDCCB", copyText: "复制内容", copyName: "复制名字", copyFull: "复制整条", copied: "✓", title: "复制消息内容",
          checkTitle: "勾选消息", copySelText: "复制选中消息", selected: "已选 {0} 条", clear: "清除", batchOn: "批量: 开", batchOff: "批量: 关", nameToggle: "包含发消息者名字：开", exportText: "导出选中为 TXT 文件", exported: "已导出 {0} 条 · {1} 字符", copyRevText: "逆序复制", dirTop: "从上往下读", dirBottom: "从下往上读" },
    ja: { icon: "\uD83D\uDCCB", copyText: "本文コピー", copyName: "名前コピー", copyFull: "全てコピー", copied: "✓", title: "メッセージをコピー",
          checkTitle: "メッセージ選択", copySelText: "選択中をコピー", selected: "選択中: {0}件", clear: "クリア", batchOn: "一括: オン", batchOff: "一括: オフ", nameToggle: "送信者名を含む: オン", exportText: "選択をTXTとして書き出す", exported: "{0}件・{1}文字を書き出し", copyRevText: "逆順にコピー", dirTop: "上から下へ読む", dirBottom: "下から上へ読む" },
    ko: { icon: "\uD83D\uDCCB", copyText: "내용 복사", copyName: "이름 복사", copyFull: "전체 복사", copied: "✓", title: "메시지 복사",
          checkTitle: "메시지 선택", copySelText: "선택 복사", selected: "선택됨: {0}개", clear: "삭제", batchOn: "일괄: 켜짐", batchOff: "일괄: 꺼짐", nameToggle: "보낸 사람 이름 포함: 켜짐", exportText: "선택 항목을 TXT로 내보내기", exported: "{0}개 · {1}자 내보냄", copyRevText: "역순으로 복사", dirTop: "위에서 아래로 읽기", dirBottom: "아래에서 위로 읽기" },
    ru: { icon: "\uD83D\uDCCB", copyText: "Копия текста", copyName: "Копия имени", copyFull: "Копия всего", copied: "✓", title: "Копировать сообщение",
          checkTitle: "Выбрать сообщение", copySelText: "Копировать выбранные", selected: "Выбрано: {0}", clear: "Очистить", batchOn: "Пакет: ВКЛ", batchOff: "Пакет: ВЫКЛ", nameToggle: "Включать имена: ВКЛ", exportText: "Экспорт в TXT", exported: "Экспорт: {0} сообщ. · {1} символов", copyRevText: "Копировать в обратном порядке", dirTop: "Читать сверху вниз", dirBottom: "Читать снизу вверх" },
    ar: { icon: "\uD83D\uDCCB", copyText: "نسخ النص", copyName: "نسخ الاسم", copyFull: "نسخ الكل", copied: "✓", title: "نسخ الرسالة",
          checkTitle: "تحديد الرسالة", copySelText: "نسخ المحدد", selected: "محدد: {0}", clear: "مسح", batchOn: "دفعة: تشغيل", batchOff: "دفعة: إيقاف", nameToggle: "تضمين الأسماء: تشغيل", exportText: "تصدير كـ TXT", exported: "تم التصدير: {0} رسالة · {1} حرف", copyRevText: "نسخ بالترتيب العكسي", dirTop: "اقرأ من الأعلى إلى الأسفل", dirBottom: "اقرأ من الأسفل إلى الأعلى" },
    fr: { icon: "\uD83D\uDCCB", copyText: "Copier texte", copyName: "Copier nom", copyFull: "Tout copier", copied: "✓", title: "Copier le message",
          checkTitle: "Sélectionner le message", copySelText: "Copier la sélection", selected: "Sélectionné: {0}", clear: "Effacer", batchOn: "Lot: ON", batchOff: "Lot: OFF", nameToggle: "Inclure les noms: ON", exportText: "Exporter en TXT", exported: "{0} messages · {1} caractères exportés", copyRevText: "Copier dans l'ordre inverse", dirTop: "Lire de haut en bas", dirBottom: "Lire de bas en haut" },
    es: { icon: "\uD83D\uDCCB", copyText: "Copiar texto", copyName: "Copiar nombre", copyFull: "Copiar todo", copied: "✓", title: "Copiar mensaje",
          checkTitle: "Seleccionar mensaje", copySelText: "Copiar selección", selected: "Seleccionado: {0}", clear: "Limpiar", batchOn: "Lote: ON", batchOff: "Lote: OFF", nameToggle: "Incluir nombres: ON", exportText: "Exportar como TXT", exported: "Exportados: {0} mensajes · {1} caracteres", copyRevText: "Copiar en orden inverso", dirTop: "Leer de arriba a abajo", dirBottom: "Leer de abajo a arriba" },
    de: { icon: "\uD83D\uDCCB", copyText: "Text kopieren", copyName: "Name kopieren", copyFull: "Alles kopieren", copied: "✓", title: "Nachricht kopieren",
          checkTitle: "Nachricht auswählen", copySelText: "Auswahl kopieren", selected: "Ausgewählt: {0}", clear: "Löschen", batchOn: "Stapel: AN", batchOff: "Stapel: AUS", nameToggle: "Namen einschließen: AN", exportText: "Als TXT exportieren", exported: "{0} Nachrichten · {1} Zeichen exportiert", copyRevText: "In umgekehrter Reihenfolge kopieren", dirTop: "Von oben nach unten lesen", dirBottom: "Von unten nach oben lesen" },
    pt: { icon: "\uD83D\uDCCB", copyText: "Copiar texto", copyName: "Copiar nome", copyFull: "Copiar tudo", copied: "✓", title: "Copiar mensagem",
          checkTitle: "Selecionar mensagem", copySelText: "Copiar seleção", selected: "Selecionado: {0}", clear: "Limpar", batchOn: "Lote: LIG", batchOff: "Lote: DES", nameToggle: "Incluir nomes: LIG", exportText: "Exportar como TXT", exported: "Exportado: {0} mensagens · {1} caracteres", copyRevText: "Copiar em ordem inversa", dirTop: "Ler de cima para baixo", dirBottom: "Ler de baixo para cima" },
    vi: { icon: "\uD83D\uDCCB", copyText: "Sao chép văn bản", copyName: "Sao chép tên", copyFull: "Sao chép tất cả", copied: "✓", title: "Sao chép tin nhắn",
          checkTitle: "Chọn tin nhắn", copySelText: "Sao chép tin đã chọn", selected: "Đã chọn: {0}", clear: "Xóa", batchOn: "Hàng loạt: BẬT", batchOff: "Hàng loạt: TẮT", nameToggle: "Kèm tên người gửi: BẬT", exportText: "Xuất thành TXT", exported: "Đã xuất {0} tin · {1} ký tự", copyRevText: "Sao chép theo thứ tự ngược", dirTop: "Đọc từ trên xuống", dirBottom: "Đọc từ dưới lên" },
    bn: { icon: "\uD83D\uDCCB", copyText: "টেক্সট কপি করুন", copyName: "নাম কপি করুন", copyFull: "সব কপি করুন", copied: "✓", title: "বার্তা কপি করুন",
          checkTitle: "বার্তা নির্বাচন করুন", copySelText: "নির্বাচিত বার্তা কপি করুন", selected: "নির্বাচিত: {0}", clear: "মুছুন", batchOn: "ব্যাচ: চালু", batchOff: "ব্যাচ: বন্ধ", nameToggle: "প্রেরকের নাম অন্তর্ভুক্ত: চালু", exportText: "TXT হিসেবে রপ্তানি করুন", exported: "{0} বার্তা · {1} অক্ষর রপ্তানি হয়েছে", copyRevText: "উল্টো ক্রমে কপি করুন", dirTop: "উপর থেকে নিচে পড়ুন", dirBottom: "নিচ থেকে উপরে পড়ুন" }
  };

  function _L(key) {
    var lang = settings.lang || "en";
    var map = COPY_LABELS[lang] || COPY_LABELS["en"];
    return map[key];
  }

  function updateCopyLabels() {
    if (_iconEl) { _iconEl.textContent = _L("icon"); _iconEl.setAttribute("data-tip", _L("title")); }
    if (_checkEl) _checkEl.title = _L("checkTitle");
    // 已勾选消息的常驻圆圈标题同步换语言
    for (var i = 0; i < _checkedEls.length; i++) {
      if (_checkedEls[i].el) _checkedEls[i].el.title = _L("checkTitle");
    }
    // 工具栏有勾选时按新语言重建
    if (_statusBarEl && _checkedSet.length > 0) updateStatusBar();
    // 菜单当前打开 → 按新语言重建
    if (_menuEl && _menuEl.style.opacity !== "0" && _currentRow) showMenu();
  }

  // chat 容器尺寸变化 → 手柄/气泡重新贴边（正向拖动调整大小、反向拖动、游戏自身重排都会触发）。
  // 必须独立于 ensureChatMarked 的"首次标记"分支：hook() 会先给元素打标记，
  // 之后 ensureChatMarked 一律走早退分支，旧写法导致 observer 永远没绑定（拖动后手柄错位）。
  var _chatMetricsObs = null;
  var _chatMetricsEl = null;
  function bindChatResizeObserver(el) {
    if (!window.ResizeObserver || !el || _chatMetricsEl === el) return;
    try { if (_chatMetricsObs) _chatMetricsObs.disconnect(); } catch (e) {}
    _chatMetricsEl = el;
    _chatMetricsObs = new ResizeObserver(function () {
      clearTimeout(_resizeTimer);
      if (!_resizing && _iconEl && _iconEl.style.opacity === "1") {
        _resizing = true;
        if (_menuEl) { _menuEl.style.opacity = "0"; _menuEl.style.pointerEvents = "none"; }
        if (_iconEl) _iconEl.style.opacity = "0.6";
      }
      if (_currentRow) showIcon(_currentRow);
      // 尺寸变化：手柄/滚动条由游戏自己的 ResizeObserver 重算，这里只需让工具栏重新贴边
      try { if (_statusBarEl) positionMultiBar(); } catch (e2) {}
      _resizeTimer = setTimeout(function () {
        _resizing = false;
        if (_iconEl && _iconEl.style.opacity !== "0") _iconEl.style.opacity = "1";
        if (_currentRow) showIcon(_currentRow);
      }, 180);
    });
    _chatMetricsObs.observe(el);
  }

  function ensureChatMarked() {
    // 已标记的chat仍在DOM → 直接成功（避免chat容器被游戏重建后失效）
    var cur = document.querySelector("[data-tt-chat-body]");
    var nativeBody = document.querySelector("#chat .content > .body");
    if (cur && nativeBody && cur !== nativeBody) {
      cur.removeAttribute("data-tt-chat-body");
      cur = null;
    }
    if (cur && cur.isConnected) {
      bindChatResizeObserver(cur);   // 尺寸变化 → 手柄/气泡重新贴边（早退分支也必须绑定）
      bindChatObserver();       // 反向顺序 / 本地缓存行的 DOM 监听（懒绑定）
      bindChatLayout(cur);
      return true;
    }
    _chatContainerMarked = false;
    try {
      var CB = nativeBody ? null : getCB();
      var el = nativeBody || (CB && CB.chatBody && CB.chatBody[0]);
      if (el) {
        el.setAttribute("data-tt-chat-body", "1");
        _chatContainerMarked = true;
        console.log("[TT] marked chat body:", el.tagName, el.className || "(no class)");

        bindChatResizeObserver(el);

        bindChatObserver();     // 新 chat 容器：绑定顺序/缓存监听并立即恢复本地缓存行
        bindChatLayout(el);

        return true;
      }
    } catch (e) {}
    return false;
  }

  // 清理已失效（被翻译/重绘/重建移除）的勾选消息行
  function pruneChecked() {
    var dead = [];
    for (var i = 0; i < _checkedSet.length; i++) {
      if (!_checkedSet[i] || !_checkedSet[i].isConnected) dead.push(_checkedSet[i]);
    }
    if (dead.length === 0) return;
    for (var d = 0; d < dead.length; d++) {
      var idx = _checkedSet.indexOf(dead[d]);
      if (idx !== -1) _checkedSet.splice(idx, 1);
      removeCheckedEl(dead[d]);
    }
    if (_checkedSet.length === 0) {
      _lastCheckedRow = null;
    } else if (_lastCheckedRow && !_lastCheckedRow.isConnected) {
      // 批量起点失效：回退到最后一个有效勾选行，避免批量操作拿到死引用
      _lastCheckedRow = _checkedSet[_checkedSet.length - 1];
    }
    updateStatusBar();   // 只要有失效行被清理，就同步工具栏数量
  }

  function getChat() { return document.querySelector("[data-tt-chat-body]"); }

  // The game prepends new messages and removes its oldest row at the DOM tail.
  // Flex order changes the presentation while keeping that native ordering intact.
  var _revBoundChat = null;
  var _revObs = null;
  var _revObsEvents = null;
  var _revRowResizeObs = null;
  var _revWatchedRows = [];
  var _revOrderMap = new WeakMap();
  var _revFollowBottom = true;
  var _revLastScrollTop = 0;
  var _revRebuildGuardUntil = 0;
  var _revStickUntil = 0;
  var _revStickRaf = 0;
  var _revStickChat = null;

  function getChatRows(body) {
    var chat = body || getChat();
    return chat ? Array.from(chat.querySelectorAll(
      ":scope > .chatMessage, :scope > .tt-cached-rows > .chatMessage"
    )) : [];
  }

  function setRowOrder(el, val) {
    var s = String(val);
    if (el.style.order !== s) el.style.order = s;
  }

  function setChatRowOrder(rows, body) {
    var target = body || getChat();
    for (var i = 0; i < rows.length; i++) {
      setRowOrder(rows[i], rows.length - i);
    }
    if (target) _revOrderMap.set(target, { hi: rows.length, lo: 1 });
  }

  // O(1) incremental order assignment for new live messages (prepended) and newly
  // appended cached history chunks so existing rows never mutate style or re-layout.
  // Uses standard non-inherited `style.order` instead of a CSS custom property so
  // `#chat` scroll-fade variable updates never clone StyleInheritedVariables across rows.
  function assignIncrementalOrder(chat, rows, live, added) {
    var ord = _revOrderMap.get(chat);
    if (!ord) {
      setChatRowOrder(rows, chat);
      return;
    }
    if (added.length) {
      var allAtHead = added.length <= live.length;
      for (var a = 0; allAtHead && a < added.length; a++) {
        if (live[a] !== added[a]) allAtHead = false;
      }
      if (!allAtHead) {
        setChatRowOrder(rows, chat);
        return;
      }
      for (var i = added.length - 1; i >= 0; i--) {
        setRowOrder(added[i], ++ord.hi);
      }
    }
    var cachedBox = chat.querySelector(":scope > .tt-cached-rows");
    if (cachedBox && cachedBox.children.length) {
      var kids = cachedBox.children;
      var start = kids.length;
      while (start > 0 && !kids[start - 1].style.order) start--;
      for (var c = start; c < kids.length; c++) {
        setRowOrder(kids[c], --ord.lo);
      }
    }
  }

  function setChatMessageDirection(body, on) {
    var rows = getChatRows(body);
    if (on) {
      setChatRowOrder(rows, body);
      _revFollowBottom = true;
    } else {
      stopStickChatBottom();
      _revOrderMap.delete(body);
      for (var i = 0; i < rows.length; i++) rows[i].style.order = "";
    }
    if (body.clientHeight) {
      var target = on ? Math.max(0, body.scrollHeight - body.clientHeight) : 0;
      body.scrollTop = target;
      _revLastScrollTop = target;
    }
  }

  function chatAtBottom(chat, threshold) {
    return chat.scrollHeight - chat.scrollTop - chat.clientHeight < (threshold == null ? 60 : threshold);
  }

  function snapChatBottom(chat) {
    var target = chat || getChat();
    if (!target || !target.clientHeight) return false;
    var max = Math.max(0, target.scrollHeight - target.clientHeight);
    if (max - target.scrollTop > 0.5) {
      target.scrollTop = max;
      _revLastScrollTop = max;
      return true;
    }
    _revLastScrollTop = target.scrollTop;
    return false;
  }

  function scrollChatBottom() {
    var chat = getChat();
    if (!chat) return;
    if (chat.clientHeight) snapChatBottom(chat);
    else chat.scrollTop = chat.scrollHeight;
  }

  // Follow the latest row through open/layout transitions without redundant writes.
  function stickChatBottom(ms) {
    var chat = getChat();
    if (!chat || !_reverseMode) return;
    if (_revStickChat !== chat) {
      stopStickChatBottom();
      _revStickChat = chat;
    }
    _revStickUntil = Math.max(_revStickUntil, performance.now() + ms);
    if (_revStickRaf) return;
    function tick(now) {
      _revStickRaf = 0;
      if (!_reverseMode || !_revFollowBottom || !chat.isConnected || getChat() !== chat || now >= _revStickUntil) return;
      if (chat.clientHeight >= 8 && !chat.hasAttribute("data-tt-range-anchoring") &&
          !chat.closest("#chat.tt-chat-stream-transient")) {
        snapChatBottom(chat);
      }
      _revStickRaf = requestAnimationFrame(tick);
    }
    _revStickRaf = requestAnimationFrame(tick);
  }

  function stopStickChatBottom() {
    cancelAnimationFrame(_revStickRaf);
    _revStickRaf = 0;
    _revStickUntil = 0;
    _revStickChat = null;
  }

  // Keep line wrapping stable while the game expands a new row from zero width.
  function pinEnterWidth(row) {
    row.classList.add("tt-msg-pin");
    setTimeout(function () {
      row.classList.remove("tt-msg-pin");
      if (_reverseMode && _revFollowBottom && _chatLayout && _chatLayout.scrollbarSoon) {
        _chatLayout.scrollbarSoon();
      }
    }, 500);
  }

  // Keep the requested bubble position across native layout writes and chat remounts.
  // The input and list are laid out separately inside the visible viewport.
  var _reverseMode = false;
  var _chatLayout = null;
  var _savedChatPosition = null;
  var _savedChatSize = null;
  var CHAT_LIST_GAP = 10;
  var CHAT_ACTIONS_WIDTH = 34;

  function getChatRoot() { return document.getElementById("chat"); }

  function isChatOpen(chat) {
    return chat.classList.contains("open") || chat.classList.contains("opening");
  }

  function setChatStyle(el, name, value) {
    if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
  }

  function setChatPixels(el, name, value) {
    setChatStyle(el, name, value + "px");
  }

  function clampChatValue(value, min, max) {
    return Math.max(min, Math.min(value, Math.max(min, max)));
  }

  function applySavedChatPosition(position, initial) {
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y) ||
        position.x < 0 || position.x > 1 || position.y < 0 || position.y > 1) return;
    var state = _chatLayout;
    if (state && (state.gesture || (initial && state.userMoved))) return;
    _savedChatPosition = { x: position.x, y: position.y };
    if (state && state.chat.isConnected) {
      state.position = _savedChatPosition;
      renderChatLayout(state);
    }
  }

  function setChatPanelSize(state, size) {
    state.panelSize = size;
    state.body.dispatchEvent(new Event("tt-chat-range-will-change"));
    setChatPixels(state.body, "width", size.width);
    setChatPixels(state.body, "height", size.height);
  }

  function applySavedChatSize(size, initial) {
    if (!size || !Number.isFinite(size.width) || !Number.isFinite(size.height) ||
        size.width <= 0 || size.width > 32768 || size.height <= 0 || size.height > 32768) return;
    var state = _chatLayout;
    if (state && (state.gesture || (initial && state.userResized))) return;
    _savedChatSize = { width: size.width, height: size.height };
    if (state && state.chat.isConnected) {
      setChatPanelSize(state, _savedChatSize);
      renderChatLayout(state);
    }
  }

  function getChatViewport() {
    var view = window.visualViewport;
    var left = view ? view.offsetLeft : 0, top = view ? view.offsetTop : 0;
    var width = view ? view.width : document.documentElement.clientWidth;
    var height = view ? view.height : document.documentElement.clientHeight;
    return { left: left, top: top, right: left + width, bottom: top + height, width: width, height: height };
  }

  function getChatBubbleBounds(state, root) {
    var bounds = { left: 0, right: 0, top: 0, bottom: 0 };
    var found = false;
    state.bubbles.forEach(function (bubble) {
      var rect = bubble.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      found = true;
      bounds.left = Math.min(bounds.left, rect.left - root.left);
      bounds.right = Math.max(bounds.right, rect.right - root.left);
      bounds.top = Math.min(bounds.top, rect.top - root.top);
      bounds.bottom = Math.max(bounds.bottom, rect.bottom - root.top);
    });
    if (found) state.lastBubble = bounds;
    else if (state.lastBubble) return state.lastBubble;
    return bounds;
  }

  function getChatPreferredSize(body) {
    // Typed OM returns the specified size before max-width / max-height clamp it.
    // Rendered dimensions also include the current Stream range and viewport clamp.
    return { width: parseFloat(body.style.width) || 220, height: parseFloat(body.style.height) || 200 };
  }

  function syncChatScrollbar(state) {
    var body = state.body, chat = state.chat, track = chat.querySelector(":scope > .scrollbar");
    if (!track) return;
    var revealing = chat.hasAttribute("data-tt-chat-reveal");
    var layoutHeight = body.clientHeight, height = layoutHeight;
    if (revealing) {
      var reveal = parseFloat(getComputedStyle(chat).getPropertyValue("--tt-chat-range-track"));
      if (Number.isFinite(reveal)) height = Math.min(layoutHeight, Math.round(reveal));
    }
    var topInset = state.above ? layoutHeight - height : 0;
    var sh = body.scrollHeight, st = body.scrollTop;
    var max = sh - height;
    var visible = isChatOpen(chat) && height >= 8 && max > 0 &&
      !chat.classList.contains("tt-chat-stream-transient");
    var phase = visible ? "visible" : "hidden";
    if (track.dataset.ttManagedScrollbar !== phase) track.dataset.ttManagedScrollbar = phase;
    if (!visible) return;
    var thumb = track.querySelector(".thumb");
    var length = Math.round(Math.min(height - 2, Math.max(12, 20 + 30 * height / sh)) * 2) / 2;
    var thumbY = Math.round(((height - length) * clampChatValue((st + topInset) / max, 0, 1)) * 2) / 2;
    var trackX = body.offsetLeft - 12, trackY = body.offsetTop + topInset;
    setChatPixels(track, "--tt-track-x", trackX);
    setChatPixels(track, "--tt-track-y", trackY);
    setChatPixels(track, "--tt-track-height", height);
    if (revealing) {
      setChatPixels(track, "--tt-track-total", sh);
      setChatPixels(track, "--tt-track-scroll", st);
    }
    if (thumb) {
      setChatPixels(thumb, "--tt-thumb-height", length);
      setChatPixels(thumb, "--tt-thumb-y", thumbY);
    }
  }

  function syncChatChrome(state) {
    if (!state.body.offsetHeight) return;
    // The native scrollbar uses the body's offset from #chat.
    state.body.dispatchEvent(new Event("scroll"));
    if (_statusBarEl) positionMultiBar();
  }

  function revealChatList(state) {
    state.reveals.forEach(function (animation) { animation.cancel(); });
    state.reveals = [];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var start = state.above ? "inset(100% 0 0)" : "inset(0 0 100%)";
    var parts = [state.body];
    state.reveals = parts.filter(function (part) { return part && part.offsetHeight; }).map(function (part) {
      return part.animate([{ clipPath: start }, { clipPath: "inset(0)" }],
        { duration: 160, easing: "ease-out" });
    });
  }

  function computeEffectiveIdleHeight(expandedLimit, preferredHeight, configuredHeight, refHeight) {
    if (!Number.isFinite(configuredHeight)) return null;
    if (configuredHeight <= 0 || expandedLimit <= 0) return 0;
    var base = Number.isFinite(refHeight) && refHeight > 0 ? refHeight : preferredHeight;
    if (base > 0 && expandedLimit < base) {
      var scaled = Math.round(configuredHeight * expandedLimit / base);
      if (configuredHeight < base && expandedLimit >= 2) {
        return Math.min(expandedLimit - 1, Math.max(1, scaled));
      }
      return Math.min(expandedLimit, Math.max(1, scaled));
    }
    return Math.min(expandedLimit, Math.round(configuredHeight));
  }

  function syncEffectiveIdleHeight(state, expandedLimit, preferredHeight) {
    var chat = state.chat;
    if (chat.hasAttribute("data-tt-range-drag")) {
      chat.style.removeProperty("--tt-stream-effective-height");
      return;
    }
    var rawConfig = chat.dataset.ttStreamConfigHeight;
    if (rawConfig === undefined) {
      chat.style.removeProperty("--tt-stream-effective-height");
      return;
    }
    var configured = Number(rawConfig);
    var rawRef = chat.dataset.ttStreamRefHeight;
    var ref = rawRef !== undefined ? Number(rawRef) : NaN;
    var effective = computeEffectiveIdleHeight(expandedLimit, preferredHeight, configured, ref);
    if (effective === null) chat.style.removeProperty("--tt-stream-effective-height");
    else setChatPixels(chat, "--tt-stream-effective-height", effective);
  }

  function renderChatLayout(state, dragAnchor) {
    var chat = state.chat, body = state.body;
    if (!chat.isConnected) return;
    var view = getChatViewport();
    var preferred = getChatPreferredSize(body);
    var gap = CHAT_LIST_GAP;
    var maxWidth = Math.max(1, view.width - 55 - CHAT_ACTIONS_WIDTH);
    setChatPixels(chat, "--tt-chat-view-width", view.width);
    setChatPixels(chat, "--tt-chat-view-height", view.height);
    setChatPixels(chat, "--tt-chat-width-limit", maxWidth);

    var root = chat.getBoundingClientRect();
    var bubble = getChatBubbleBounds(state, root);
    var left = view.left - bubble.left, top = view.top - bubble.top;
    var travelX = Math.max(0, view.right - bubble.right - left);
    var travelY = Math.max(0, view.bottom - bubble.bottom - top);
    var position = state.position;
    var target = dragAnchor || (position ? { x: left + travelX * position.x, y: top + travelY * position.y } : state.anchor);
    var x = clampChatValue(target.x, left, left + travelX);
    var y = clampChatValue(target.y, top, top + travelY);
    if (dragAnchor) {
      state.anchor = { x: x, y: y };
      state.position = {
        x: travelX ? (x - left) / travelX : position?.x || 0,
        y: travelY ? (y - top) / travelY : position?.y || 0
      };
      state.userMoved = true;
    }
    var open = isChatOpen(chat);
    var width = Math.min(preferred.width, maxWidth);
    var panelWidth = width + 22;
    setChatPixels(chat, "--chat-body-width", width);
    setChatPixels(chat, "--tt-chat-list-width", width);
    setChatPixels(chat, "--tt-chat-panel-width", panelWidth);
    var formHeight = state.form.offsetHeight;
    var visibleInput = state.form.querySelector("textarea[data-tt-offline-draft]:not([hidden]), textarea:not([data-tt-draft-source]):not([data-tt-offline-draft])");
    var oneLine = Math.max(18, parseFloat(getComputedStyle(state.form).minHeight) || 0,
      visibleInput ? parseFloat(getComputedStyle(visibleInput).minHeight) || 0 : 0);
    var baseFormY = clampChatValue(y, view.top, view.bottom - formHeight);
    var availAboveEst = Math.max(0, baseFormY - gap - view.top - 2);
    var availBelowEst = Math.max(0, view.bottom - (baseFormY + formHeight + gap) - 2);
    var minListSpace = Math.min(preferred.height, 96);
    var above = _reverseMode;
    if (!above && availBelowEst < minListSpace && availAboveEst > availBelowEst) above = true;
    else if (above && availAboveEst < minListSpace && availBelowEst > availAboveEst) above = false;
    var formY = clampChatValue(above ? y - Math.max(0, formHeight - oneLine) : y, view.top, view.bottom - formHeight);
    // Reverse composition is anchored at its bottom, normal at its top.
    var listVisible = body.offsetHeight > 0;
    var edge = above ? formY - gap : formY + formHeight + gap;
    edge = clampChatValue(edge, view.top + 2, view.bottom - 2);
    var available = above ? edge - view.top - 2 : view.bottom - edge - 2;
    var height = Math.max(0, Math.min(preferred.height, available));
    var formWidth = state.form.offsetWidth;
    var hasRaximg = document.documentElement.hasAttribute("data-raximg-active") || !!document.querySelector(".tt-picker-toggle");
    var minOpenLeft = hasRaximg ? view.left + 32 : view.left;
    var footprint = open ? Math.max(panelWidth, formWidth) + CHAT_ACTIONS_WIDTH :
      listVisible ? Math.max(panelWidth, formWidth) : formWidth;
    // Shift the entire #chat root when open so bubble, input, body and whistle stay aligned.
    var renderX = open ? clampChatValue(x, minOpenLeft, view.right - footprint) : x;
    var panelOffset = 0;
    var listY = above ? edge - height : edge;
    var listOffset = listY - y;
    setChatPixels(chat, "--tt-chat-x", renderX);
    setChatPixels(chat, "--tt-chat-y", y);

    var hideComposer = chat.classList.contains("tt-chat-stream-hide-input");
    var feedAbove = hideComposer ? formY : formY - gap;
    var feedBelow = hideComposer ? formY : formY + formHeight + gap;
    setChatPixels(chat, "--tt-chat-height-limit", height);
    setChatPixels(chat, "--tt-chat-available-height", Math.max(0, available));
    syncEffectiveIdleHeight(state, height, preferred.height);
    setChatPixels(chat, "--tt-chat-panel-x", panelOffset);
    setChatPixels(chat, "--tt-chat-form-y", formY - y);
    setChatPixels(chat, "--tt-chat-list-y", listOffset);
    setChatPixels(chat, "--tt-chat-handle-y", above ? listOffset : listOffset + height);
    setChatPixels(chat, "--tt-chat-edge-y", edge - y);
    setChatPixels(chat, "--tt-chat-feed-above", clampChatValue(feedAbove, view.top + 2, view.bottom - 2) - y);
    setChatPixels(chat, "--tt-chat-feed-below", clampChatValue(feedBelow, view.top + 2, view.bottom - 2) - y);
    setChatStyle(chat, "--tt-chat-side-offset", above ? "1" : "0");
    setChatStyle(chat, "--tt-chat-side-sign", above ? "-1" : "1");
    chat.classList.toggle("tt-chat-range-tiny", body.clientHeight < 24);
    chat.classList.toggle("tt-chat-above", above);

    var changedSide = state.above !== undefined && above !== state.above;
    state.above = above;
    if (open && listVisible && changedSide) revealChatList(state);
    var chromeKey = [open, renderX, panelOffset, listOffset, width, height, listVisible].join("/");
    if (chromeKey !== state.chromeKey) {
      state.chromeKey = chromeKey;
      syncChatChrome(state);
    }
  }

  function stopChatGesture(state) {
    if (!state.gesture) return;
    state.gesture.abort();
    state.gesture = null;
    state.chat.removeAttribute("data-tt-range-drag");
    state.chat.removeAttribute("data-tt-dragging");
  }

  function startChatGesture(state, event) {
    if (!event.isPrimary) return;
    state.skipBubbleClick = false;
    if (event.button !== 0) return;
    var handle = event.target.closest(".ui-resizable-handle");
    var status = event.target.closest(".status");
    if (!handle && !status) return;

    var chat = state.chat, body = state.body;
    if (handle && !isChatOpen(chat)) return;
    var idleHandle = handle && chat.classList.contains("tt-chat-stream-idle");

    event.preventDefault();
    stopChatGesture(state);

    var gesture = new AbortController();
    state.gesture = gesture;
    var options = { capture: true, signal: gesture.signal };
    var anchor = chat.getBoundingClientRect();
    var startX = event.clientX, startY = event.clientY;
    var preferred = getChatPreferredSize(body);
    var limit = parseFloat(chat.style.getPropertyValue("--tt-chat-available-height")) || 0;
    if (idleHandle) limit = Math.min(limit, parseFloat(chat.style.getPropertyValue("--tt-chat-height-limit")) || 0);
    var startWidth = body.offsetWidth, startHeight = idleHandle
      ? Math.min(limit, parseFloat(getComputedStyle(chat).getPropertyValue("--tt-chat-range-track")) || 0)
      : Math.min(preferred.height, limit);
    var idleHeight = startHeight;
    var above = state.above;
    var moved = false;

    function move(e) {
      if (event.pointerId !== e.pointerId) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      if (!moved) {
        (handle || status).setPointerCapture(e.pointerId);
        if (handle) {
          body.dispatchEvent(new Event("tt-chat-range-will-change"));
          chat.setAttribute("data-tt-range-drag", "");
          if (idleHandle) chat.style.removeProperty("--tt-stream-effective-height");
        } else {
          chat.setAttribute("data-tt-dragging", "");
        }
      }
      moved = true;

      if (idleHandle) {
        idleHeight = Math.round(clampChatValue(startHeight + (above ? -dy : dy), 0, limit));
        setChatPixels(chat, "--tt-stream-configured-height", idleHeight);
        chat.dataset.ttStreamRange = String(idleHeight);
        chat.classList.toggle("tt-chat-stream-transient", idleHeight === 0);
      } else if (handle) {
        var maxWidth = parseFloat(getComputedStyle(body).maxWidth);
        setChatPanelSize(state, {
          width: clampChatValue(startWidth + dx, Math.min(180, maxWidth), maxWidth),
          height: clampChatValue(startHeight + (above ? -dy : dy), Math.min(100, limit), Math.max(1, limit))
        });
        state.userResized = true;
        renderChatLayout(state);
      } else {
        state.skipBubbleClick = true;
        renderChatLayout(state, { x: anchor.left + dx, y: anchor.top + dy });
      }
    }

    function finish(e) {
      if (e.pointerId !== event.pointerId) return;
      stopChatGesture(state);
      if (moved && e.type === "pointerup") {
        // The isolated script reads this after a real pointer gesture ends.
        if (idleHandle) {
          var refLimit = Math.max(1, Math.round(limit));
          chat.dataset.ttChatStreamRef = String(refLimit);
          chat.dataset.ttStreamRefHeight = String(refLimit);
          chat.dataset.ttStreamConfigHeight = String(idleHeight);
          chat.dataset.ttChatStreamHeight = JSON.stringify(idleHeight);
        } else if (handle) chat.dataset.ttChatSize = JSON.stringify(state.panelSize);
        else chat.dataset.ttChatPosition = JSON.stringify(state.position);
      }
      if (handle && moved) renderChatLayout(state);
    }

    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", finish, options);
    window.addEventListener("pointercancel", finish, options);
    (handle || status).addEventListener("lostpointercapture", finish, options);
    window.addEventListener("blur", function () { stopChatGesture(state); }, options);
  }

  function setChatLayoutDirection(state, on) {
    stopChatGesture(state);
    state.chat.classList.toggle("tt-reverse-layout", on);

    // Reserve room above the untouched native starting position for saved reverse mode.
    if (on && !state.position && !state.userMoved && !state.reversePlaced && !isChatOpen(state.chat) && state.anchor.y === 20) {
      state.anchor.y = getChatViewport().top + getChatPreferredSize(state.body).height + CHAT_LIST_GAP;
    }
    if (on) state.reversePlaced = true;

    renderChatLayout(state);
    setChatMessageDirection(state.body, on);
    if (on && isChatOpen(state.chat) && !state.body.offsetHeight) stickChatBottom(600);
    updateCheckedPositions();
    scheduleHoverCheck();
  }

  function bindChatLayout(body) {
    if (_chatLayout && _chatLayout.body === body) return;
    var chat = body.closest("#chat");
    var form = body.parentElement.querySelector(":scope > form");
    if (!chat || !form || !body.matches(".content > .body")) return;

    var previous = _chatLayout;
    if (previous) {
      stopChatGesture(previous);
      previous.restoreScrollFade?.();
      previous.events.abort();
      previous.classes.disconnect();
      previous.sizes.disconnect();
      previous.scrollChanges?.disconnect();
      cancelAnimationFrame(previous.scrollFrame);
      previous.statusStyles.disconnect();
      previous.parentChanges.disconnect();
    }

    var initial = chat.getBoundingClientRect();
    var state = {
      chat: chat, body: body, form: form, events: new AbortController(), reveals: [],
      fadeTop: "0px", fadeBottom: "0px",
      anchor: previous ? previous.anchor : { x: initial.left, y: initial.top },
      position: previous?.position || _savedChatPosition,
      reversePlaced: previous && previous.reversePlaced,
      userMoved: previous && previous.userMoved,
      userResized: previous && previous.userResized
    };
    _chatLayout = state;
    // Intercept TankTrouble's scroll-fade custom property writes on #chat so they
    // are clamped to the 0..40px fade range and applied directly to .body and any
    // visible whistle icons (which match @property inherits:false without forcing
    // style recalculation across hundreds of .chatMessage rows).
    (function hookScrollFade() {
      var chatStyle = chat.style;
      var origSetProp = chatStyle.setProperty.bind(chatStyle);
      var whistles = chat.getElementsByClassName("whistle");
      var reported = chat.getElementsByClassName("reportedWhistle");
      function applyFadeTarget(prop, val) {
        if (body.style.getPropertyValue(prop) !== val) body.style.setProperty(prop, val);
        for (var i = 0; i < whistles.length; i++) {
          if (whistles[i].style.getPropertyValue(prop) !== val) whistles[i].style.setProperty(prop, val);
          var wImg = whistles[i].firstElementChild;
          if (wImg && wImg.style.getPropertyValue(prop) !== val) wImg.style.setProperty(prop, val);
        }
        for (var j = 0; j < reported.length; j++) {
          if (reported[j].style.getPropertyValue(prop) !== val) reported[j].style.setProperty(prop, val);
          var img = reported[j].firstElementChild;
          if (img && img.style.getPropertyValue(prop) !== val) img.style.setProperty(prop, val);
        }
      }
      function syncFadeVal(prop, raw, priority) {
        var n = parseFloat(raw);
        var val = raw;
        if (Number.isFinite(n)) {
          if (prop === "--chat-scroll-bottom" && _reverseMode && _revFollowBottom &&
              !body.hasAttribute("data-tt-range-anchoring") && body.clientHeight >= 8) {
            n = 0;
          }
          val = (n <= 0.5 ? 0 : Math.min(40, Math.round(n))) + "px";
        }
        var cur = prop === "--chat-scroll-top" ? state.fadeTop : state.fadeBottom;
        if (cur === val && body.style.getPropertyValue(prop) === val) return;
        if (prop === "--chat-scroll-top") state.fadeTop = val;
        else state.fadeBottom = val;
        if (chatStyle.getPropertyValue(prop) !== val) origSetProp(prop, val, priority);
        applyFadeTarget(prop, val);
      }
      state.syncWhistleFade = function () {
        applyFadeTarget("--chat-scroll-top", state.fadeTop);
        applyFadeTarget("--chat-scroll-bottom", state.fadeBottom);
      };
      var initTop = chatStyle.getPropertyValue("--chat-scroll-top") || "0px";
      var initBot = chatStyle.getPropertyValue("--chat-scroll-bottom") || "0px";
      syncFadeVal("--chat-scroll-top", initTop);
      syncFadeVal("--chat-scroll-bottom", initBot);
      chatStyle.setProperty = function (prop, val, priority) {
        if (prop === "--chat-scroll-top" || prop === "--chat-scroll-bottom") {
          syncFadeVal(prop, val, priority);
          return;
        }
        return origSetProp(prop, val, priority);
      };
      state.restoreScrollFade = function () {
        if (chatStyle.setProperty !== origSetProp) delete chatStyle.setProperty;
      };
    })();
    var size = previous?.panelSize || _savedChatSize;
    if (size) setChatPanelSize(state, size);
    var signal = state.events.signal;
    var options = { capture: true, signal: signal };
    var open = isChatOpen(chat);
    function render() {
      renderChatLayout(state);
      if (reading) {
        syncReading();
      } else if (_reverseMode && _revFollowBottom && isChatOpen(chat) &&
          !body.hasAttribute("data-tt-range-anchoring") &&
          !body.hasAttribute("data-tt-history-adjust") &&
          !chat.classList.contains("tt-chat-stream-transient") &&
          body.clientHeight >= 8) {
        snapChatBottom(body);
      }
      syncChatScrollbar(state);
    }
    function scrollbarSoon() {
      if (state.scrollFrame || readingFrame || revealFrame) return;
      state.scrollFrame = requestAnimationFrame(function () {
        state.scrollFrame = 0;
        if (signal.aborted) return;
        if (_reverseMode && _revFollowBottom && isChatOpen(chat) && !reading &&
            !body.hasAttribute("data-tt-range-anchoring") &&
            !body.hasAttribute("data-tt-history-adjust") &&
            !chat.classList.contains("tt-chat-stream-transient") &&
            body.clientHeight >= 8) {
          snapChatBottom(body);
        }
        syncChatScrollbar(state);
      });
    }
    state.scrollbarSoon = scrollbarSoon;
    state.scrollChanges = new MutationObserver(scrollbarSoon);
    state.scrollChanges.observe(body, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["data-tt-filtered", "style", "class"] });
    body.addEventListener("scroll", scrollbarSoon, { signal, passive: true });
    body.addEventListener("tt-chat-check-original", function (event) {
      var row = event.target;
      if (row.parentElement !== body || !row.matches(".chatMessage")) return;
      pruneChecked();
      if (!isChecked(row)) toggleCheck(row);
      setTimeout(function () {
        if (!row.isConnected || !isChecked(row) || chat.classList.contains("tt-chat-stream-idle") || !body.clientHeight) return;
        var bounds = body.getBoundingClientRect(), visible = row.getBoundingClientRect();
        if (visible.top < bounds.top) body.scrollTop += visible.top - bounds.top;
        else if (visible.bottom > bounds.bottom) body.scrollTop += visible.bottom - bounds.bottom;
        updateCheckedPositions();
      }, 260);
    }, { signal });

    state.sizes = new ResizeObserver(render);
    state.sizes.observe(body);
    state.sizes.observe(form);
    state.statusStyles = new MutationObserver(render);
    function bindBubbles() {
      if (state.bubbles) state.bubbles.forEach(function (bubble) { state.sizes.unobserve(bubble); });
      state.statusStyles.disconnect();
      state.bubbles = Array.from(chat.querySelectorAll(".status"));
      state.bubbles.forEach(function (bubble) {
        state.sizes.observe(bubble);
        state.statusStyles.observe(bubble, { attributes: true, attributeFilter: ["style", "class"] });
      });
    }
    bindBubbles();

    state.classes = new MutationObserver(function (changes) {
      if (changes.some(function (change) { return change.type === "childList"; })) {
        bindBubbles();
        state.syncWhistleFade?.();
      }
      var nowOpen = isChatOpen(chat);
      if (nowOpen !== open) {
        open = nowOpen;
        stopChatGesture(state);
        state.reveals.forEach(function (animation) { animation.cancel(); });
        state.reveals = [];
        if (_reverseMode && open) {
          _revFollowBottom = true;
          _revRebuildGuardUntil = performance.now() + 450;
          scrollChatBottom();
          stickChatBottom(600);
        } else if (!open) {
          stopStickChatBottom();
          finishReveal();
          stopReading();
        }
      }
      render();
    });
    state.classes.observe(chat, { childList: true, attributes: true, attributeFilter: ["class", "data-tt-stream-config-height", "data-tt-stream-ref-height"] });

    // Native round/layout transitions may rebuild the chat as well as writing its inline offsets.
    // Restore the anchor as soon as a replacement appears under the same parent.
    state.parentChanges = new MutationObserver(function () {
      if (!chat.isConnected) ensureChatMarked();
    });
    state.parentChanges.observe(chat.parentElement, { childList: true });

    // Preserve the physical reading position through the animated viewport resize.
    // In reversed layout the bottom edge is beside the composer, so retaining raw
    // scrollTop would show older rows as the window shrinks. Preserve distance
    // from that edge instead, including when the scrollport reaches zero height.
    var reading = null, readingFrame = 0, readingUntil = 0, revealTimer, revealFrame = 0;
    function followRevealScrollbar() {
      revealFrame = 0;
      if (!readingFrame) syncChatScrollbar(state);
      if (chat.hasAttribute("data-tt-chat-reveal")) revealFrame = requestAnimationFrame(followRevealScrollbar);
    }
    function finishReveal() {
      clearTimeout(revealTimer);
      cancelAnimationFrame(revealFrame);
      revealFrame = 0;
      if (!chat.hasAttribute("data-tt-chat-reveal")) return;
      var shouldStick = reading && reading.pinBottom && _reverseMode && isChatOpen(chat);
      chat.removeAttribute("data-tt-chat-reveal");
      chat.style.removeProperty("--tt-chat-fixed-range");
      if (reading) syncReading();
      syncChatScrollbar(state);
      if (shouldStick && performance.now() >= readingUntil) {
        stopReading();
        _revFollowBottom = true;
        snapChatBottom(body);
        scrollbarSoon();
      }
    }
    body.addEventListener("tt-chat-range-reveal", function (event) {
      if (!isChatOpen(chat) || chat.hasAttribute("data-tt-range-drag") ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var info = event.detail;
      var expanded = parseFloat(chat.style.getPropertyValue("--tt-chat-height-limit")) || 0;
      var preferredHeight = getChatPreferredSize(body).height;
      var scaledIdle = computeEffectiveIdleHeight(expanded, preferredHeight, info.height, info.refHeight);
      var target = info.temporary ? 0 : info.idle ? (scaledIdle ?? expanded / 2) : expanded;
      var current = parseFloat(getComputedStyle(chat).getPropertyValue("--tt-chat-range-track")) || 0;
      if (Math.abs(current - target) < 1) {
        if (chat.hasAttribute("data-tt-chat-reveal")) finishReveal();
        return;
      }
      clearTimeout(revealTimer);
      // Lay out and anchor all rows once at the larger height. Only the
      // clip then moves, so text never tracks fractional scroll offsets.
      setChatPixels(chat, "--tt-chat-fixed-range", Math.round(Math.max(target, current, body.clientHeight)));
      chat.setAttribute("data-tt-chat-reveal", "");
      if (reading) syncReading();
      if (!revealFrame && !readingFrame) revealFrame = requestAnimationFrame(followRevealScrollbar);
      revealTimer = setTimeout(finishReveal, 250);
    }, { signal });
    signal.addEventListener("abort", finishReveal, { once: true });
    function stopReading() {
      cancelAnimationFrame(readingFrame);
      readingFrame = 0;
      reading = null;
      body.removeAttribute("data-tt-range-anchoring");
    }
    function syncReading() {
      var max = Math.max(0, body.scrollHeight - body.clientHeight);
      var target = reading.fromBottom ? max - reading.offset : reading.offset;
      if (Math.abs(body.scrollTop - target) > .5) body.scrollTop = target;
    }
    function keepReading(now) {
      readingFrame = 0;
      if (!reading || !body.isConnected) { stopReading(); return; }
      syncReading();
      if (chat.hasAttribute("data-tt-chat-reveal")) syncChatScrollbar(state);
      if (now < readingUntil || chat.hasAttribute("data-tt-chat-reveal") || chat.hasAttribute("data-tt-range-drag")) {
        readingFrame = requestAnimationFrame(keepReading);
      } else {
        var shouldStick = reading.pinBottom && _reverseMode && isChatOpen(chat);
        stopReading();
        if (shouldStick) {
          _revFollowBottom = true;
          snapChatBottom(body);
          scrollbarSoon();
        }
      }
    }
    body.addEventListener("tt-chat-range-will-change", function () {
      if (!isChatOpen(chat)) return;
      var distance = Math.max(0, body.scrollHeight - body.clientHeight - body.scrollTop);
      var fromBottom = state.above;
      var wasSticking = !!_revStickRaf || (fromBottom && (_revFollowBottom || distance < 60));
      if (!reading || reading.fromBottom !== fromBottom) {
        reading = { fromBottom: fromBottom, offset: fromBottom ? (wasSticking ? 0 : distance) : body.scrollTop, pinBottom: fromBottom && wasSticking };
      } else if (wasSticking) {
        reading.offset = 0;
        reading.pinBottom = true;
      }
      stopStickChatBottom();
      readingUntil = performance.now() + 280;
      body.setAttribute("data-tt-range-anchoring", "");
      if (!readingFrame) readingFrame = requestAnimationFrame(keepReading);
    }, { signal: signal });
    body.addEventListener("tt-chat-anchor-bottom", function () {
      if (!reading || !reading.fromBottom) return;
      reading.offset = 0;
      reading.pinBottom = true;
      _revFollowBottom = true;
      readingUntil = Math.max(readingUntil, performance.now() + 420);
      syncReading();
    }, { signal: signal });
    for (const type of ["wheel", "touchstart"]) body.addEventListener(type, stopReading, { passive: true, signal: signal });
    signal.addEventListener("abort", stopReading, { once: true });
    chat.addEventListener("pointerdown", function (event) {
      if (event.target.closest(".scrollbar")) {
        stopReading();
        stopStickChatBottom();
        _revFollowBottom = false;
      }
      startChatGesture(state, event);
    }, options);
    chat.addEventListener("click", function (event) {
      if (!state.skipBubbleClick || !event.detail || !event.target.closest(".status")) return;
      state.skipBubbleClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, options);
    chat.addEventListener("tt-chat-reset-range", function () {
      stopChatGesture(state);
      applySavedChatSize({ width: 220, height: 200 }, false);
    }, { signal: signal });
    chat.addEventListener("tt-chat-copy-last", function () {
      var n = parseInt(chat.dataset.ttCopyLastCount, 10) || _copyLastN;
      var res = copyLastMessages(n);
      chat.dataset.ttCopyLastResult = JSON.stringify(res);
      chat.dispatchEvent(new Event("tt-chat-copy-last-done"));
    }, { signal: signal });
    body.addEventListener("mouseover", function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest(".chatMessage.reportable") : null;
      if (!row) return;
      state.syncWhistleFade?.();
      requestAnimationFrame(function () {
        var whistle = chat.querySelector(":scope > .whistle");
        if (!whistle || !whistle.offsetHeight || !row.isConnected) return;
        var wRect = whistle.getBoundingClientRect();
        var rRect = row.getBoundingClientRect();
        var cRect = chat.getBoundingClientRect();
        if (Math.abs(wRect.top - rRect.top) > 14) {
          whistle.style.top = Math.round(rRect.top - cRect.top + (rRect.height - wRect.height) / 2) + "px";
        }
      });
    }, { signal: signal, passive: true });
    window.addEventListener("resize", render, { signal: signal });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", render, { signal: signal });
      window.visualViewport.addEventListener("scroll", render, { signal: signal });
    }
    function watchDisplayScale() {
      if (signal.aborted || typeof window.matchMedia !== "function") return;
      window.matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)").addEventListener("change", function () {
        if (signal.aborted) return;
        render();
        watchDisplayScale();
      }, { once: true, signal: signal });
    }
    watchDisplayScale();

    chat.classList.add("tt-chat-viewport");
    if (_reverseMode) {
      setChatLayoutDirection(state, true);
      ackReverse(true);
    } else {
      render();
    }
    if (_gotInit) chat.setAttribute("data-tt-chat-layout-ready", "");
  }

  function applyReverseMode(on) {
    if (_reverseMode !== on) {
      _reverseMode = on;
      if (_chatLayout && _chatLayout.chat.isConnected) setChatLayoutDirection(_chatLayout, on);
    }
    ackReverse(on);
  }

  function ackReverse(want) {
    var root = getChatRoot();
    var applied = !!(root && root.classList.contains("tt-reverse-layout"));
    window.postMessage({ source: "tt-content", data: { type: "rev-ack", v: applied, want: want } }, "*");
  }

  function bindChatObserver() {
    var chat = getChat();
    if (!chat || _revBoundChat === chat) return;
    if (_revObs) {
      _revObs.disconnect();
      _revObsEvents.abort();
    }
    if (_revRowResizeObs) {
      _revRowResizeObs.disconnect();
      _revRowResizeObs = null;
      _revWatchedRows = [];
    }
    _revBoundChat = chat;
    _revObsEvents = new AbortController();
    var signal = _revObsEvents.signal;

    if (window.ResizeObserver) {
      _revRowResizeObs = new ResizeObserver(function () {
        if (_reverseMode && _revFollowBottom && _chatLayout && _chatLayout.body === chat && _chatLayout.scrollbarSoon) {
          _chatLayout.scrollbarSoon();
        }
      });
    }
    function watchRecentRow(row) {
      if (!_revRowResizeObs || !row || !row.isConnected) return;
      if (_revWatchedRows.indexOf(row) !== -1) return;
      _revRowResizeObs.observe(row);
      _revWatchedRows.push(row);
      while (_revWatchedRows.length > 4) {
        var old = _revWatchedRows.shift();
        try { _revRowResizeObs.unobserve(old); } catch (e) {}
      }
    }

    var initialRows = getChatRows(chat);
    var previousRows = new Set(initialRows);
    _revFollowBottom = !chat.clientHeight || chatAtBottom(chat);
    _revLastScrollTop = chat.scrollTop;
    _revObs = new MutationObserver(function (changes) {
      if (!chat.isConnected || !changes.some(function (change) {
        return change.target === chat || (change.target.parentElement === chat && change.target.classList.contains("tt-cached-rows"));
      })) return;
      var rows = getChatRows(chat);
      var live = rows.filter(function (row) { return !row.hasAttribute("data-tt-cached"); });
      var added = live.filter(function (row) { return !previousRows.has(row); });
      var rebuilt = added.length > 0 && added.length === live.length;
      previousRows = new Set(rows);

      if (_reverseMode) {
        var followLatest = _revFollowBottom || (chat.clientHeight >= 8 && chatAtBottom(chat));
        if (rebuilt) {
          _revRebuildGuardUntil = performance.now() + 200;
          setChatRowOrder(rows, chat);
        } else {
          assignIncrementalOrder(chat, rows, live, added);
        }
        if (rebuilt || (followLatest && added.length)) {
          _revFollowBottom = true;
          if (chat.hasAttribute("data-tt-range-anchoring")) {
            chat.dispatchEvent(new Event("tt-chat-anchor-bottom"));
          } else if (_chatLayout && _chatLayout.body === chat && _chatLayout.scrollbarSoon) {
            _chatLayout.scrollbarSoon();
          } else if (chat.clientHeight >= 8 && !chat.closest("#chat.tt-chat-stream-transient")) {
            snapChatBottom(chat);
          }
        } else if (_revFollowBottom && _chatLayout && _chatLayout.body === chat && _chatLayout.scrollbarSoon) {
          _chatLayout.scrollbarSoon();
        }
        if (!rebuilt) {
          for (var i = 0; i < added.length; i++) {
            pinEnterWidth(added[i]);
            watchRecentRow(added[i]);
          }
        }
      }
    });
    _revObs.observe(chat, { childList: true, subtree: true });
    chat.addEventListener("scroll", function () {
      if (!chat.clientHeight || chat.hasAttribute("data-tt-range-anchoring") ||
          chat.hasAttribute("data-tt-history-adjust") || chat.closest("#chat.tt-chat-stream-transient")) return;
      var max = Math.max(0, chat.scrollHeight - chat.clientHeight);
      var cur = chat.scrollTop;
      var gap = max - cur;
      if (gap <= 2) {
        _revFollowBottom = true;
      } else if (cur < _revLastScrollTop - 2) {
        if (performance.now() >= _revRebuildGuardUntil) _revFollowBottom = false;
      } else if (cur > _revLastScrollTop + 2 && gap < 28) {
        _revFollowBottom = true;
      }
      _revLastScrollTop = cur;
    }, { passive: true, signal: signal });
    chat.addEventListener("wheel", function (e) {
      stopStickChatBottom();
      if (e.deltaY < 0) _revFollowBottom = false;
      else if (e.deltaY > 0 && chat.clientHeight >= 8 && chatAtBottom(chat, 32)) _revFollowBottom = true;
    }, { passive: true, signal: signal });
    chat.addEventListener("touchstart", stopStickChatBottom, { passive: true, signal: signal });
    chat.addEventListener("keydown", function (e) {
      if (e.key === "PageUp" || e.key === "Home" || e.key === "ArrowUp") {
        stopStickChatBottom();
        _revFollowBottom = false;
      } else if (e.key === "End") {
        _revFollowBottom = true;
      }
    }, { passive: true, signal: signal });
    chat.addEventListener("tt-chat-filter-change", function () {
      updateStatusBar();
      if (_checkedEls.length > 0 || (_iconEl && _iconEl.style.opacity !== "0") || isPointNearChat(_lastMouseX, _lastMouseY, 60)) {
        updateCheckedPositions();
      }
    }, { signal: signal });
  }

  function getOrCreateIcon() {
      if (_iconEl) return _iconEl;
      _iconEl = document.createElement("div");
      _iconEl.className = "tt-copy-icon";
      _iconEl.textContent = _L("icon");
      _iconEl.setAttribute("data-tip", _L("title"));   // 弃原生 title：描述走与工具栏同款气泡（动画/样式/延迟统一）
      _iconEl.addEventListener("mouseenter", function () { showMenu(); });
      _iconEl.addEventListener("click", function (ev) { ev.stopPropagation(); copyRowText(); });
      document.body.appendChild(_iconEl);
      return _iconEl;
    }

  // ---- 多选：小圆圈 ----
  function getOrCreateCheck() {
    if (_checkEl) return _checkEl;
    _checkEl = document.createElement("div");
    _checkEl.className = "tt-check";
    _checkEl.title = _L("checkTitle");
    _checkEl.addEventListener("mouseenter", function () {
      // 即时显示按钮（预览的触发/清除统一由状态机 applyHover 按坐标管理，保证背景与圆圈实时一一对应）
      if (_currentRow) showIcon(_currentRow);
    });
    _checkEl.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (!_currentRow) return;
      pruneChecked();
      if (_batchMode && _lastCheckedRow && _lastCheckedRow !== _currentRow) {
        confirmBatchCheck(_currentRow);
      } else {
        toggleCheck(_currentRow);
      }
    });
    document.body.appendChild(_checkEl);
    return _checkEl;
  }

  function isChecked(row) { return _checkedSet.indexOf(row) !== -1; }

  function getAllMessageRows() {
    var chat = getChat();
    if (!chat) return [];
    if (chat.closest("#chat.tt-chat-stream-transient")) {
      var stream = Array.from(chat.closest("#chat").querySelectorAll(".tt-chat-feed-stack > .tt-chat-feed-line"));
      return _reverseMode ? stream.reverse() : stream;
    }
    var rows = getChatRows(chat);
    if (!rows.length) return Array.from(chat.children);
    rows = rows.filter(function (row) { return !row.hasAttribute("data-tt-filtered"); });
    return _reverseMode ? rows.reverse() : rows;
  }

  function getRowsBetween(from, to) {
    var rows = getAllMessageRows();
    var i1 = rows.indexOf(from), i2 = rows.indexOf(to);
    if (i1 === -1 || i2 === -1) return [];
    var lo = Math.min(i1, i2), hi = Math.max(i1, i2);
    return rows.slice(lo, hi + 1);
  }

  // ---- 滚动可视区判断（消息列表过长时游戏产生滚动条+边缘淡出，附属浮层需随消息一起淡出） ----
  // 找到消息列表的滚动容器（overflow-y auto/scroll 且实际可滚动）；无则 null
  function getScrollContainer(row) {
    if (row) return row.closest(".tt-chat-feed-stack, [data-tt-chat-body]");
    var el = getChat();
    var stream = el?.closest("#chat.tt-chat-stream-transient");
    if (stream) return stream.querySelector(".tt-chat-feed-stack");
    if (!el) return null;
    for (var i = 0; i < 5 && el && el !== document.body; i++) {
      var cs = getComputedStyle(el);
      if ((cs.overflowY === "auto" || cs.overflowY === "scroll") && el.scrollHeight > el.clientHeight) return el;
      el = el.parentElement;
    }
    return null;
  }

  // 行在滚动容器可视区内的可见比例（0~1）；无滚动容器视为全可见
  function rowVisibleRatio(row) {
    if (row.hasAttribute("data-tt-filtered") || getComputedStyle(row).visibility === "hidden") return 0;
    var rr = row.getBoundingClientRect();
    if (rr.width <= 0 || rr.height <= 0) return 0;
    var top = rr.top, bottom = rr.bottom;
    // 滚动容器裁剪（消息列表滚动：行滚出列表可视区）
    var sc = getScrollContainer(row);
    if (sc) {
      var cr = sc.getBoundingClientRect();
      top = Math.max(top, cr.top);
      bottom = Math.min(bottom, cr.bottom);
    }
    // 视口裁剪（消息栏被拖出屏幕：行滚出视口）
    top = Math.max(top, 0);
    bottom = Math.min(bottom, window.innerHeight);
    if (bottom <= top) return 0;
    return Math.min(1, (bottom - top) / rr.height);
  }

  // 行是否在滚动容器可视区内（部分可见即视为可见）
  function rowInScrollView(row) {
    return rowVisibleRatio(row) > 0;
  }

  // 探测官网自定义滚动条（滚动条位于消息列表左侧，非原生滚动条，是游戏自绘的窄高条元素）：
  // 在聊天容器与其父级子树内找"窄(≤20px)且高(≥30%容器高)且贴左缘"的元素，取其左右边缘。
  // 结果缓存：容器 rect 变化立即重算；滚动条自身增删/移位（chat rect 不变）由 800ms 过期兜底自愈；
  // 重算间隔 ≥150ms 限频（拖动中每帧调用也不会高频扫描）。探测不到返回 null
  var _sbZone = { chat: null, key: "", left: 0, right: 0, t: 0 };
  function getLeftScrollbarZone() {
    var chat = getChat();
    if (!chat) return null;
    var cr = chat.getBoundingClientRect();
    var key = Math.round(cr.left) + "," + Math.round(cr.top) + "," + Math.round(cr.width) + "," + Math.round(cr.height);
    var now = Date.now();
    if (_sbZone.chat === chat && _sbZone.key === key && now - _sbZone.t < 800) return _sbZone.right > 0 ? _sbZone : null;
    if (_sbZone.chat === chat && now - _sbZone.t < 150) return _sbZone.right > 0 ? _sbZone : null;   // 扫描限频
    var actual = chat.closest("#chat")?.querySelector(":scope > .scrollbar");
    if (actual && getComputedStyle(actual).visibility !== "hidden" && actual.offsetHeight) {
      var track = actual.getBoundingClientRect();
      return { left: track.left - 1, right: track.right + 1 };
    }
    var left = 0, right = 0;
    var roots = [chat, chat.parentElement];
    for (var r = 0; r < roots.length; r++) {
      var root = roots[r];
      if (!root || root === document.body || root === document.documentElement) continue;
      var els = root.querySelectorAll("*");
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el === chat) continue;
        var cls = " " + (typeof el.className === "string" ? el.className : "") + " ";
        if (cls.indexOf(" tt-") !== -1) continue;   // 跳过扩展自己的浮层/高亮层
        var rr = el.getBoundingClientRect();
        if (rr.width <= 0 || rr.height <= 0) continue;
        if (rr.width > 20) continue;                      // 窄条（滚动条粗细量级）
        if (rr.height < cr.height * 0.3) continue;        // 高条（接近列表高度，排除行内小元素）
        if (rr.right > cr.left + 60) continue;            // 贴左缘区域
        if (rr.right > right) { right = rr.right; left = rr.left; }
      }
    }
    if (right > 0 && right !== _sbZone.right) console.log("[TT] left scrollbar zone =", Math.round(left), "-", Math.round(right));
    _sbZone = { chat: chat, key: key, left: left, right: right, t: now };
    return right > 0 ? _sbZone : null;
  }

  // 统一圆圈定位：hover圆圈与常驻圆圈使用同一逻辑（以勾选后位置为准）；整体紧贴消息消除空隙
  function computeCheckPos(row) {
    var rect = row.getBoundingClientRect();
    var top = rect.top + rect.height / 2 - 12;
    // 位置完全跟随行的屏幕位置，不 clamp 到窗口边缘：
    // 行被拖出屏幕时圆圈随行一起移出视口，由 clip-path 边缘裁剪负责消失，
    // 避免多行同时出界时圆圈全部挤到屏幕边缘重叠
    var checkW = 14, iconW = 24, gap = 4;
    // 圆圈左置：右缘距消息左缘约一个圆圈宽（20px），给左侧滚动条留出充足空间不遮挡
    var checkLeft = Math.max(4, rect.left - checkW - 20);
    // 滚动条避让（官网自定义滚动条在消息左侧）：仅当自然位整组（图标左缘~圆圈右缘，留 3px 余量）
    // 与滚动条**实际重叠**时才推右（iconLeft ≥ 滚动条右缘+3）——整组已在滚动条左侧留白
    // （20px 间距的偏好位）或右侧时不干预；空间不足时圆圈右移（与用户名避让同一策略）
    var sb = getLeftScrollbarZone();
    var sbFloor = 0;
    if (sb) {
      var groupLeft = checkLeft - iconW - gap;
      var groupRight = checkLeft + checkW;
      if (groupRight + 3 > sb.left && groupLeft < sb.right + 3) {
        sbFloor = sb.right + 3 + iconW + gap;
      }
    }
    if (sbFloor > 0 && checkLeft < sbFloor) checkLeft = sbFloor;
    // 避让用户名（兼容 HTML .username 与新版 SVG [class$="-messageUsername"]）：圆圈+复制按钮整体范围不与名字重叠
    var users = queryUsers(row);
    var checkRect = { left: checkLeft - iconW - gap, top: top, right: checkLeft + checkW, bottom: top + 24 };
    for (var i = 0; i < users.length; i++) {
      var uRect = users[i].getBoundingClientRect();
      if (rectsOverlap(checkRect, uRect)) {
        checkLeft = uRect.right + gap;
        checkRect = { left: checkLeft - iconW - gap, top: top, right: checkLeft + checkW, bottom: top + 24 };
        break;
      }
    }
    var maxRight = rect.right - checkW - 2;
    // 右界收敛仅在不低于滚动条避让下限时生效（避让优先级更高）
    if (checkLeft > maxRight && checkLeft > sbFloor) checkLeft = Math.max(maxRight, sbFloor, 4);
    if (checkLeft < 4) checkLeft = 4;
    var iconLeft = checkLeft - iconW - gap;
    if (iconLeft < 4) iconLeft = 4;
    return { checkLeft: checkLeft, iconLeft: iconLeft, top: top };
  }

  // 浮层按可见区域（滚动容器 ∩ 视口）边缘硬裁剪：与普通消息滚出列表时被直接挡住的行为一致
  // （替代旧的 opacity 随可见比例渐变淡出）；完全出界时整体裁空（clip 区域不响应点击）
  function applyEdgeClip(el, row) {
    var er = el.getBoundingClientRect();
    if (er.width <= 0 || er.height <= 0) return;
    var t = 0, b = window.innerHeight;
    var sc = getScrollContainer(row);
    if (sc && (getComputedStyle(sc).visibility === "hidden" || !sc.clientHeight)) {
      el.style.clipPath = "inset(100% 0 0)";
      return;
    }
    if (sc) {
      var cr = sc.getBoundingClientRect();
      t = Math.max(t, cr.top);
      b = Math.min(b, cr.bottom);
    }
    var ct = Math.max(0, t - er.top);
    var cb = Math.max(0, er.bottom - b);
    el.style.clipPath = (ct + cb > 0) ? ("inset(" + ct + "px 0px " + cb + "px 0px)") : "";
  }

  // 已选消息的常驻圆圈
  function positionCheckedEl(row, el) {
    // 消息行已被移除（游戏重渲染）：圆圈淡出，避免瞬移到左上角
    if (!row || !row.isConnected) { el.classList.add("tt-fade"); return; }
    // 位置始终跟随行（即使不可见也定位到正确位置）；可见性用 clip-path 按列表/视口边缘
    // 硬裁剪（滚出列表像普通消息一样被直接挡住，不再 opacity 渐变淡出），恢复后自动回来，跟随永不中断
    el.classList.remove("tt-fade");
    var p = computeCheckPos(row);
    el.style.left = p.checkLeft + "px";
    el.style.top = (p.top + 5) + "px";
    applyEdgeClip(el, row);
  }

  function createCheckedEl(row) {
    var el = document.createElement("div");
    el.className = "tt-check checked persist anim";
    el.textContent = "✓";
    el.title = _L("checkTitle");
    el.addEventListener("mouseenter", function () {
      if (_currentRow !== row) showIcon(row);
    });
    el.addEventListener("click", function (ev) {
      ev.stopPropagation();
      toggleCheck(row);
    });
    document.body.appendChild(el);
    positionCheckedEl(row, el);
    return el;
  }

  function removeCheckedEl(row) {
    for (var i = 0; i < _checkedEls.length; i++) {
      if (_checkedEls[i].row === row) {
        if (_checkedEls[i]._fol) removeFollower(_checkedEls[i]._fol);
        _checkedEls[i].el.remove();
        _checkedEls.splice(i, 1);
        return;
      }
    }
  }

  function chatVisible() {
    var chat = getChat();
    if (!chat) return false;
    if (chat.closest("#chat.tt-chat-stream-transient")) {
      return !!chat.closest("#chat.open, #chat.opening") && getAllMessageRows().length > 0;
    }
    if (chat.closest("#chat.tt-reverse-layout:not(.open)")) return false;
    if (chat.getClientRects().length > 0) return true;
    // 兜底：chat 自身无 rect（如滚动容器塌陷/高度为0），但存在可见消息行 → 视为聊天打开，避免误判导致圆圈不显示
    var rows = getAllMessageRows();
    for (var i = 0; i < rows.length; i++) {
      var c = rows[i];
      if (!c || c.nodeType !== 1 || c === chat) continue;
      var r = c.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return true;
    }
    return false;
  }

  function updateCheckedPositions() {
    var vis = chatVisible();
    if (!vis) {
      // 消息栏关闭：常驻圆圈+工具栏淡出（hover状态由 applyHover 统一隐藏并保存恢复行），不清除勾选
      _chatVisibleLast = false;
      for (var i = 0; i < _checkedEls.length; i++) _checkedEls[i].el.classList.add("tt-fade");
      if (_statusBarEl && _statusBarEl.classList.contains("show")) _statusBarEl.classList.add("tt-fade");
      applyHover();
      return;
    }
    for (var i = 0; i < _checkedEls.length; i++) {
      var c = _checkedEls[i];
      if (!_dragMoving) c.el.classList.remove("tt-fade");
      positionCheckedEl(c.row, c.el);
    }
    if (_statusBarEl) {
      if (!_dragMoving) _statusBarEl.classList.remove("tt-fade");
      if (_statusBarEl.classList.contains("show")) positionMultiBar();
    }
    if (_dragMoving) {
      // 拖动中：hover淡出，位置跟随由常驻逻辑处理；拖动结束由 endDrag 恢复
      if (_iconEl && _iconEl.style.opacity !== "0" && !_iconEl.classList.contains("tt-fade")) _iconEl.classList.add("tt-fade");
      if (_checkEl && _checkEl.classList.contains("show")) _checkEl.classList.add("tt-fade");
      return;
    }
    if (_iconEl) _iconEl.classList.remove("tt-fade");
    if (_checkEl) _checkEl.classList.remove("tt-fade");
    // hover 状态机：显示/隐藏/位置/关闭恢复统一推导
    applyHover();
  }

  // 拖动结束：清空拖动前残留的hover状态，恢复常驻元素定位；
  // 随后 applyHover 按鼠标坐标决定是否恢复按钮显示（拖动结束一般鼠标在标题栏，保持隐藏）
  function endDrag() {
    _dragMoving = false;
    hideAll();
    updateCheckedPositions();
  }

  // ============ 物理跟随系统 ============
  // 拖动消息栏时，所有 fixed 定位的扩展浮层（常驻圆圈/工具栏/错误气泡）用弹簧物理追赶目标，
  // 替代直接瞬移：猛烈拖动时平滑滑行、停止后惯性收尾；质量越大惯性越大、越平滑
  var _followers = [];   // [{el, mass, stiff, damp, cx, cy, vx, vy, getTarget}]
  var _barFollower = null;
  var _scrollBound = null;    // 已绑定 scroll 同步的消息列表滚动容器
  var _chatScrollRAF = false; // 滚动同步的 rAF 合并标志（每帧最多一次定位）

  // 滚动容器滚动：仅在存在可见浮层或鼠标靠近聊天区时调度同步，避免游戏中每次新消息滚底触发全量重排
  function onChatScroll() {
    if (_chatScrollRAF) return;
    if (_checkedEls.length === 0 &&
        (!_iconEl || _iconEl.style.opacity === "0") &&
        (!_checkEl || !_checkEl.classList.contains("show")) &&
        (!_menuEl || _menuEl.style.opacity === "0") &&
        !isPointNearChat(_lastMouseX, _lastMouseY, 60)) {
      return;
    }
    _chatScrollRAF = true;
    requestAnimationFrame(function () {
      _chatScrollRAF = false;
      updateCheckedPositions();
    });
  }

  function addFollower(f) { _followers.push(f); }
  function removeFollower(f) {
    var i = _followers.indexOf(f);
    if (i !== -1) _followers.splice(i, 1);
  }

  // 弹簧物理一步积分；返回是否已收敛到目标
  function stepFollower(f) {
    if (!f.el || !f.el.isConnected) { removeFollower(f); return true; }
    var t = f.getTarget ? f.getTarget() : null;
    if (!t) {
      // 目标暂时失效（行刚被移除，等待 removeCheckedEl 清理）：不定位也不移除跟随，防止 rAF 卡死
      return true;
    }
    f.vx = (f.vx + (t.x - f.cx) * f.stiff / f.mass) * f.damp;
    f.vy = (f.vy + (t.y - f.cy) * f.stiff / f.mass) * f.damp;
    f.cx += f.vx;
    f.cy += f.vy;
    f.el.style.left = Math.round(f.cx) + "px";
    f.el.style.top = Math.round(f.cy) + "px";
    return Math.abs(t.x - f.cx) < 0.5 && Math.abs(t.y - f.cy) < 0.5 &&
           Math.abs(f.vx) < 0.5 && Math.abs(f.vy) < 0.5;
  }

  function stepFollowers() {
    var settled = true;
    for (var i = 0; i < _followers.length; i++) {
      if (!stepFollower(_followers[i])) settled = false;
    }
    return settled;
  }

  // 拖动开始时注册/同步所有需物理跟随的浮层（圆圈小质量轻快跟手，工具栏大质量有惯性）
  function syncFollowers() {
    for (var i = 0; i < _checkedEls.length; i++) {
      var c = _checkedEls[i];
      // follower 不存在或已被移出数组（极端情况下被清理）：重建并重新注册，避免圆圈残留原地
      if (!c._fol || _followers.indexOf(c._fol) === -1) {
        // IIFE 捕获本次迭代的行与元素：避免 var 闭包陷阱（所有 getTarget 共享同一个 row 变量，
        // 会全部跟随最后一行导致拖动时圆圈重合）
        (function (row, el) {
          c._fol = {
            el: el,
            // 小元素弹簧：响应速度仍约 2.3 倍于工具栏（跟手、惯性小），
            // damp 收紧到 0.70 压过冲到 ~10%（旧 0.09/0.86 会过冲 57%、来回震荡多轮=太弹）
            mass: 0.5, stiff: 0.055, damp: 0.70,
            cx: 0, cy: 0, vx: 0, vy: 0,
            getTarget: function () {
              // 仅行真正被移除时才失效；行滚出可视区/拖出屏幕时**仍返回坐标**（跟随不断流），
              // 可见性由 clip-path 边缘裁剪独立控制（按元素实际渲染位置计算）——
              // 返回 null 会触发跟随移除导致圆圈残留
              if (!row || !row.isConnected) return null;
              applyEdgeClip(el, row);
              var p = computeCheckPos(row);
              return { x: p.checkLeft, y: p.top + 5 };
            }
          };
          addFollower(c._fol);
        })(c.row, c.el);
      }
    }
    if (_statusBarEl && !_barFollower) {
      _barFollower = {
        el: _statusBarEl,
        mass: 1.5, stiff: 0.07, damp: 0.82,
        cx: 0, cy: 0, vx: 0, vy: 0,
        getTarget: computeBarPos
      };
      addFollower(_barFollower);
    }
    // 同步初始位置与速度，避免从旧位置跳变
    for (var i = 0; i < _followers.length; i++) {
      var f = _followers[i];
      f.cx = parseFloat(f.el.style.left) || 0;
      f.cy = parseFloat(f.el.style.top) || 0;
      f.vx = 0; f.vy = 0;
    }
  }

  // 拖动跟随手势：rAF 每帧做弹簧物理积分，拖动中平滑追赶、停止后惯性滑行收尾
  function startDragRAF() {
    if (_dragRAF) return;
    updateCheckedPositions();   // 立即进入拖动分支（hover 淡出）
    syncFollowers();            // 注册/同步物理跟随浮层
    var lastKey = _lastChatPosKey;
    var idle = 0;
    function frame() {
      var chat = getChat();
      if (!chat) { cleanupDrag(); return; }
      var rr = chat.getBoundingClientRect();
      var key = (rr.width > 0 && rr.height > 0) ? Math.round(rr.left) + "," + Math.round(rr.top) : "";
      if (!key) { cleanupDrag(); return; }
      if (key !== lastKey) { idle = 0; lastKey = key; }
      else { idle++; }
      var settled = stepFollowers();   // 每帧物理积分（拖动中追赶，停止后滑行收尾）
      if (idle >= 20 && settled) {
        _lastChatPosKey = key;
        cleanupDrag();
        return;
      }
      _dragRAF = requestAnimationFrame(frame);
    }
    _dragRAF = requestAnimationFrame(frame);
  }

  function stopDragRAF() {
    if (_dragRAF) { cancelAnimationFrame(_dragRAF); _dragRAF = null; }
  }

  // 拖动彻底结束：物理已收敛，收尾清理
  function cleanupDrag() {
    _dragMoving = false;
    stopDragRAF();
    endDrag();
  }

  // 滚动/窗口变化时更新常驻圆圈与工具栏位置（轻量轮询）
  window.addEventListener("resize", updateCheckedPositions);
  setInterval(function () {
    // 绑定消息列表滚动容器的 scroll 同步（懒绑定：滚动容器出现后一次性绑定，断开后重新绑定）
    if (_scrollBound && !_scrollBound.isConnected) _scrollBound = null;
    if (!_scrollBound) {
      var sc = getScrollContainer();
      if (sc) {
        sc.addEventListener("scroll", onChatScroll, { passive: true });
        _scrollBound = sc;
      }
    }
    // 兜底：chat 容器被游戏重建后立即重新标记，避免 getChat()=null 导致圆圈/复制按钮永不显示
    ensureChatMarked();
    // 拖动检测：chat 位置变化 → 启动 rAF 高频跟随手势；结束检测在 rAF 帧内完成
    var chat = getChat();
    if (chat) {
      var rr = chat.getBoundingClientRect();
      var key = (rr.width > 0 && rr.height > 0) ? Math.round(rr.left) + "," + Math.round(rr.top) : "";
      if (!key) {
        // 聊天不可见：结束拖动
        if (_dragMoving) { _dragMoving = false; stopDragRAF(); _lastChatPosKey = null; endDrag(); }
      } else {
        if (_lastChatPosKey !== null && key !== _lastChatPosKey && !_dragMoving) {
          _dragMoving = true;
          startDragRAF();
        }
        _lastChatPosKey = key;
      }
    }
    // 非拖动：低频更新常驻位置 + hover 状态机
    if (!_dragMoving) {
      if (_checkedEls.length > 0 ||
          (_checkEl && _checkEl.classList.contains("show")) ||
          (_iconEl && _iconEl.style.opacity !== "0")) {
        updateCheckedPositions();
        // 滚动/移动后刷新 hover：已滚出可视区的行不再显示普通圆圈/复制按钮
        scheduleHoverCheck();
      } else if (_statusBarEl && _statusBarEl.classList.contains("show")) {
        var visNow = chatVisible();
        if (visNow !== _chatVisibleLast) updateCheckedPositions();
        else if (visNow) positionMultiBar();
      }
    }
  }, 100);

  function toggleCheck(row) {
    if (row.classList.contains("tt-chat-feed-line")) {
      row.dispatchEvent(new Event("tt-chat-check-stream-row", { bubbles: true }));
      return;
    }
    var idx = _checkedSet.indexOf(row);
    if (idx === -1) {
      _checkedSet.push(row);
      row.closest("#chat")?.dispatchEvent(new Event("tt-chat-enter-selection"));
      _lastCheckedRow = row;
      row.classList.add("tt-row-checked");
      // 立即移出待选预览集合：否则轮询 clearPreview 会无差别移除该行高亮层，
      // 把已转为勾选样式的绿色背景误删（直到下次 applyNameExclude 才重建，造成闪烁）
      var pIdx = _previewRows.indexOf(row);
      if (pIdx !== -1) {
        row.classList.remove("tt-row-preview");
        _previewRows.splice(pIdx, 1);
      }
      _checkedEls.push({ row: row, el: createCheckedEl(row) });
      // 勾选瞬间hover圆圈隐藏+常驻圆圈出现会触发鼠标目标切换：确保图标保持可见（状态机随后统一接管）
      if (_iconEl && _iconEl.style.opacity === "0") { _iconEl.style.pointerEvents = "auto"; _iconEl.style.opacity = "1"; }
    } else {
      _checkedSet.splice(idx, 1);
      row.classList.remove("tt-row-checked");
      // 高亮层不瞬删：批量模式保留复用（下方转预览样式，背景色渐变不闪）；
      // 单选模式无预览态接管 → 淡出移除
      if (!_batchMode) fadeRemoveHighlight(row);
      removeCheckedEl(row);
      if (_lastCheckedRow === row) _lastCheckedRow = _checkedSet.length > 0 ? _checkedSet[_checkedSet.length - 1] : null;
      // 取消勾选：标记待选预览状态（圆圈过渡 + 行淡绿背景），仅批量模式需要；
      // 单选模式由状态机忽略，不残留，避免重开消息栏后预览样式错乱
      if (_batchMode) {
        _previewActive = true;
        if (_previewRows.indexOf(row) === -1) {
          row.classList.add("tt-row-preview");
          _previewRows.push(row);
        }
      }
      // 正在与圆圈交互：确保按钮保持显示（状态机随后统一接管）
      showIcon(row);
    }
    applyNameExclude();
    updateCheckDisplay();
    updateStatusBar();
  }

  function showPreview(targetRow) {
    var rows;
    if (_lastCheckedRow && _lastCheckedRow !== targetRow) {
      rows = getRowsBetween(_lastCheckedRow, targetRow);
    } else {
      rows = [targetRow]; // 无起点（或起点即目标）：预览当前消息本身
    }
    // 目标集合（跳过起点与已勾选行——已选行保持勾选样式，不参与待选预览）
    var keep = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r === _lastCheckedRow) continue;
      if (!isChecked(r)) keep.push(r);
    }
    // 差量更新：只动变化的行。范围连续变化（悬停逐行移动）时，共有行的高亮层保留不重建，
    // 避免整段背景反复"消失→淡入"闪烁；新增行淡入、移除行即时清除
    var changed = keep.length !== _previewRows.length;
    if (!changed) {
      for (var i = 0; i < keep.length; i++) {
        if (keep[i] !== _previewRows[i]) { changed = true; break; }
      }
    }
    for (var i = 0; i < _previewRows.length; i++) {
      var old = _previewRows[i];
      if (keep.indexOf(old) === -1) {
        old.classList.remove("tt-row-preview");
        fadeRemoveHighlight(old);
      }
    }
    for (var i = 0; i < keep.length; i++) {
      if (_previewRows.indexOf(keep[i]) === -1) keep[i].classList.add("tt-row-preview");
    }
    _previewRows = keep;
    _previewActive = true;
    if (changed) {
      applyNameExclude(); // 统一创建淡绿高亮层（名字区域联动；共有层复用不重放淡入）
      updateCheckDisplay();
    }
  }

  function clearPreview() {
    for (var i = 0; i < _previewRows.length; i++) {
      _previewRows[i].classList.remove("tt-row-preview");
      fadeRemoveHighlight(_previewRows[i]);
    }
    _previewRows = [];
    _previewActive = false;
    updateCheckDisplay();
  }

  function confirmBatchCheck(targetRow) {
    clearPreview();
    if (!_lastCheckedRow || !targetRow) { toggleCheck(targetRow); return; }
    var rows = getRowsBetween(_lastCheckedRow, targetRow);
    if (!rows.length) { toggleCheck(targetRow); return; }
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!isChecked(r)) {
        _checkedSet.push(r);
        r.classList.add("tt-row-checked");
        _checkedEls.push({ row: r, el: createCheckedEl(r) });
      }
    }
    _lastCheckedRow = targetRow;
    targetRow.closest("#chat")?.dispatchEvent(new Event("tt-chat-enter-selection"));
    applyNameExclude();
    updateCheckDisplay();
    updateStatusBar();
  }

  function clearAllChecks() {
    for (var i = 0; i < _checkedEls.length; i++) _checkedEls[i].el.remove();
    _checkedEls = [];
    for (var i = 0; i < _checkedSet.length; i++) {
      fadeRemoveHighlight(_checkedSet[i]);
      _checkedSet[i].classList.remove("tt-row-checked");
    }
    _checkedSet = [];
    _lastCheckedRow = null;
    clearPreview();
    updateCheckDisplay();
    updateStatusBar();
  }

  // 高亮层淡出移除：不再瞬删（背景会突然消失），透明度过渡 0.3s 后再移除节点；
  // 淡出途中行被重新选中/预览时由 attachRowHighlight 取消移除并复位
  function fadeRemoveHighlight(row) {
    var hl = row.querySelector(".tt-row-highlight");
    if (!hl) return;
    hl.style.opacity = "0";
    var lower = row.querySelector(".tt-row-lower");
    if (lower) lower.style.opacity = "0";
    clearTimeout(hl._rmTimer);
    hl._rmTimer = setTimeout(function () {
      if (hl.style.opacity === "0") hl.remove();
      var lo = row.querySelector(".tt-row-lower");
      if (lo && lo.style.opacity === "0") lo.remove();
    }, 320);
  }

  // 创建/复用行的绿色高亮层（preview=true 用淡绿）；新建带淡入，复用同步样式：
  // 取消 pending 淡出移除、切换 hl-preview（背景色走 transition 渐变，不瞬变）、复位透明度
  function attachRowHighlight(row, preview) {
    var hl = row.querySelector(".tt-row-highlight");
    if (!hl) {
      hl = document.createElement("div");
      hl.className = "tt-row-highlight" + (preview ? " hl-preview" : "");
      hl.style.opacity = "0";
      row.appendChild(hl);
      void hl.offsetWidth;
    }
    clearTimeout(hl._rmTimer);
    hl.classList.toggle("hl-preview", !!preview);
    hl.style.opacity = "1";
    return hl;
  }

  // 名字开关联动：关闭时绿色高亮层从名字右边缘开始铺（名字+冒号区域保持原本背景，像没选中一样）；
  // 开启时高亮层铺满整行。勾选行与待选行统一处理。复制逻辑同样以 _withNames 为准。
  function applyNameExclude() {
    var rows = _checkedSet.concat(_previewRows);
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (!row || !row.isConnected) continue;
      var isChk = row.classList.contains("tt-row-checked");
      var isPrev = !isChk && row.classList.contains("tt-row-preview");
      if (!isChk && !isPrev) continue; // 圆圈预览等无行背景状态：跳过
      // 记录"本轮之前主块是否已在"：区分"首次勾选入场"（主块/补块一起淡入）与
      // "行已在显示中切开关"（补块只展开宽度，与主块 left 同步滑动）
      var wasHighlighted = !!row.querySelector(".tt-row-highlight");
      // attachRowHighlight 内部统一同步 hl-preview（preview↔checked 背景色渐变，不瞬变）
      var hl = attachRowHighlight(row, isPrev);
      // 老版本的 left 偏移方案（绿色高亮从名字右边缘开始铺，名字区域露出原本背景）：
      // 不用 clip-path 挖洞——那会牵动整块形状、破坏布局观感，且过渡动画也接不上。
      // 清掉可能残留的挖洞样式，回到纯 left 控制。
      if (hl.style.clipPath) { hl.style.clipPath = ""; hl.style.webkitClipPath = ""; }
      var lower = row.querySelector(".tt-row-lower");
      if (_withNames) {
        hl.style.left = "0px";
        // 补块只收宽度、不改透明度：宽度与主块 left 同值同过渡曲线 →
        // 切换开关时两片绿共用一条滑动的分界线，视觉始终是一整块
        if (lower) lower.style.width = "0px";
      } else {
        var end = 0;
        // 新版适配：用户名选择器兼容 SVG（[class$="-messageUsername"]），
        // 且多人消息会有多个名字元素 → 取最后一个，使 left 越过全部名字区域
        var senders = queryUsers(row);
        var sender = senders.length ? senders[senders.length - 1] : null;
        var rowRect = row.getBoundingClientRect();
        var firstBottom = 0;   // 名字行底缘（相对 row），换行补块的分界线
        if (sender) {
          var uRect = sender.getBoundingClientRect();
          end = uRect.right - rowRect.left;
          firstBottom = uRect.bottom - rowRect.top;
          // 名字后紧跟的冒号文本节点 → 一并纳入排除区（露出的背景保持原本状态）
          var sib = sender.nextSibling;
          if (sib && sib.nodeType === 3 && /^[\s]*[:：]/.test(sib.textContent)) {
            var r2 = document.createRange();
            r2.setStart(sib, 0);
            r2.setEnd(sib, sib.length);
            var rr = r2.getBoundingClientRect();
            end = rr.right - rowRect.left;
            firstBottom = Math.max(firstBottom, rr.bottom - rowRect.top);
          }
        }
        // 主块 left 与补块 width 共用同一边界值：过渡同步、分界线合一（不会出现两片绿）
        var w = Math.max(0, Math.ceil(end)) + "px";
        hl.style.left = w;
        // 换行补块：名字行以下（第二行起）从行首重新铺绿——left 偏移只能作用于第一行，
        // 否则整块矩形会把后续行开头按名字宽度一起切掉（截掉换行文字前半部分）。
        // 判定"名字行以下真的还有文字行"——不能拿 row 高度当依据：单行消息的 row 往往比
        // 文字底缘高出几像素行距余量，会把"名字下方的空白"误判成第二行、多出一条绿。
        // 改为扫描行内 <text>：名字行以下存在 top 更大的文字，才算真的换行了。
        var hasLower = false;
        if (sender) {
          var nameTop = uRect.top - rowRect.top;
          var texts = row.querySelectorAll("text");
          for (var ti = 0; ti < texts.length; ti++) {
            var trc = texts[ti].getBoundingClientRect();
            if (!trc.width && !trc.height) continue;
            if (trc.top - rowRect.top > nameTop + 5) { hasLower = true; break; }
          }
        }
        if (hasLower) {
          if (!lower) {
            lower = document.createElement("div");
            lower.className = "tt-row-lower";
            row.appendChild(lower);
            // 行已在显示中切开关（wasHighlighted）：补块不淡入、只展开宽度与主块 left 同步滑动，
            // 否则首次切换会出现"一片在动、一片在淡入"的割裂；首次勾选入场才跟主块一起淡入。
            lower.style.opacity = wasHighlighted ? "1" : "0";
            lower.style.width = "0px";
            void lower.offsetWidth;   // 强制 reflow：让 0 成为宽度/透明度的过渡起点
          }
          lower.style.top = Math.max(0, Math.round(firstBottom)) + "px";
          lower.style.width = w;      // 与主块 left 同值 → 分界线锁定、无缝拼接
          lower.style.background = isPrev ? "var(--tt-c-hl-prev)" : "var(--tt-c-hl-bg)";
          lower.style.opacity = "1";
        } else if (lower) {
          lower.style.width = "0px";
        }
      }
    }
  }

  // 集中式圆圈状态机：唯一的状态计算+应用入口，杜绝class散落叠加冲突
  // state: hidden | idle | preview | checked
  function applyCheckState(state) {
    var el = _checkEl;
    if (!el) return;
    // 幂等应用：仅当状态变化才触碰class（避免打断进行中的过渡动画）
    if (state === "hidden") {
      if (el.classList.contains("show")) el.classList.remove("show");
    } else {
      if (!el.classList.contains("show")) el.classList.add("show");
    }
    if (state === "preview" && !el.classList.contains("preview")) el.classList.add("preview");
    else if (state !== "preview" && el.classList.contains("preview")) el.classList.remove("preview");
    if (state === "checked" && !el.classList.contains("checked")) el.classList.add("checked");
    else if (state !== "checked" && el.classList.contains("checked")) el.classList.remove("checked");
    el.textContent = state === "checked" ? "✓" : "";
  }

  function computeCheckState() {
    if (!_currentRow) return "hidden";
    if (isChecked(_currentRow)) return "hidden"; // 已选由常驻圆圈显示
    // 待选（中心绿）只在批量模式生效：批量待选=中心绿+边缘发光绿；
    // 单选模式待选=idle+hover（仅边缘发光绿，无中心绿），用作两种模式的视觉区分。
    // 另：关闭「包含发送者名字」时不显示中心绿（仅边缘绿）——与高亮层排除名字区域的语义一致。
    if (_withNames && _batchMode && _previewActive && _previewRows.indexOf(_currentRow) !== -1) return "preview";
    return "idle";
  }

  function updateCheckDisplay() {
    applyCheckState(computeCheckState());
  }

  function showCheck(row, checkLeft, iconTop) {
    var check = getOrCreateCheck();
    check.title = _L("checkTitle");
    var top = iconTop + 5;
    var token = ++_checkToken;
    // 落位前禁用 left/top 过渡（淡入前精确到位，不做位移动画）；随后恢复走类样式
    var place = function () {
      var saved = check.style.transition;
      check.style.transition = "left 0s, top 0s";
      check.style.left = checkLeft + "px";
      check.style.top = top + "px";
      void check.offsetWidth;
      check.style.transition = saved;
    };
    if (_checkRow && _checkRow !== row) {
      // 切换到新消息：圆圈先在旧位置独立淡出，再到新位置淡入（不做位移动画）
      check.classList.remove("show");
      setTimeout(function () {
        if (token !== _checkToken) return; // 已有更新的切换
        place();
        updateCheckDisplay();
      }, 140);
    } else {
      // 首次显示/恢复：先渲染一帧隐藏态，再淡入（保证从无到有也有动画）
      place();
      check.classList.remove("show");
      setTimeout(function () {
        if (token !== _checkToken) return;
        updateCheckDisplay();
      }, 30);
    }
    _checkRow = row;
  }

  // ---- 多选工具栏（固定在输入栏上方） ----
  function getOrCreateStatusBar() {
    if (_statusBarEl) return _statusBarEl;
    _statusBarEl = document.createElement("div");
    _statusBarEl.className = "tt-multi-bar";
    // 首次定位不要 left/top 过渡（否则会从 (0,0) 滑进来）；下一帧恢复 CSS 默认
    _statusBarEl.style.transition = "opacity 0.25s ease, box-shadow 0.25s ease";
    document.body.appendChild(_statusBarEl);
    requestAnimationFrame(function () {
      if (_statusBarEl) _statusBarEl.style.transition = "";
    });
    return _statusBarEl;
  }

  function getChatInputEl() {
    // 优先直查 DOM：游戏把 ChatBox 封在闭包内，getCB() 常退回 DOM 适配器，
    // 而适配器依赖 window.jQuery（新版游戏不再挂全局）→ chatInput 为空，
    // 工具栏会退到 (8,8) 压住聊天框左上角（用户实测：按钮跑到屏幕左上/被文字盖住）
    var el = document.querySelector("#chat .content form textarea") || document.querySelector("#chat textarea");
    if (el) return el;
    try {
      var CB = getCB();
      if (CB && CB.chatInput && CB.chatInput[0]) return CB.chatInput[0];
    } catch (e) {}
    return null;
  }

  // 计算工具栏目标位置（供 positionMultiBar 与物理跟随共用）
  function computeBarPos() {
    var bar = getOrCreateStatusBar();
    var input = getChatInputEl();
    var left = 8, top = 8;
    if (input) {
      var r = input.getBoundingClientRect();
      // -10 抵消 .tt-multi-bar 的 padding-left：让内容（计数文字）与输入框/消息文本左缘对齐，
      // 绿框（box-shadow 画在 padding 外缘）自然落在文本左侧留出呼吸感
      left = r.left - 10;
      if (_chatLayout && _chatLayout.above) {
        // 列表位于输入框上方，工具栏优先贴输入框下边。
        top = r.bottom + 6;
        if (top + bar.offsetHeight > window.innerHeight - 4) top = r.top - bar.offsetHeight - 6;
      } else {
        // 列表位于输入框下方，工具栏优先贴输入框上边。
        top = r.top - bar.offsetHeight - 6;
        if (top < 4) top = r.bottom + 6;
      }
    }
    var barW = bar.offsetWidth || 160;
    if (left + barW > window.innerWidth - 4) left = window.innerWidth - barW - 4;
    if (left < 4) left = 4;
    return { x: left, y: top };
  }

  function positionMultiBar() {
    var p = computeBarPos();
    var bar = getOrCreateStatusBar();
    bar.style.left = p.x + "px";
    bar.style.top = p.y + "px";
  }

  function updateStatusBar() {
    var bar = getOrCreateStatusBar();
    var n = getSelectedRows().length;
    var hideBarIdle = !!(document.getElementById("chat")?.classList.contains("tt-chat-stream-hide-input"));
    // 常驻工具栏：0 条勾选时也显示（按钮置灰），否则保持"有勾选才出现"
    if (n === 0 && (!settings.barAlways || hideBarIdle)) { bar.classList.remove("show"); return; }
    bar.classList.toggle("tt-empty", n === 0);
    var selText = _statusOverride
      ? _statusOverride
      : escapeHTML((_L("selected") || "Selected: {0}")).replace("{0}", "<b>" + n + "</b>");
    bar.innerHTML =
      '<span class="tt-mcount">' + selText + '</span>' +
      '<div class="tt-mbtnrow">' +
      '<span class="tt-mbtn tt-mbtn-copy" data-act="copy" data-tip="' + escapeHTML(_L("copySelText")) + '">\uD83D\uDCC4</span>' +
      '<span class="tt-mbtn tt-mbtn-copyrev" data-act="copyrev" data-tip="' + escapeHTML(_L("copyRevText")) + '">\u21F5</span>' +
      '<span class="tt-mbtn tt-mbtn-export" data-act="export" data-tip="' + escapeHTML(_L("exportText")) + '">\u2B07</span>' +
      '<span class="tt-mbtn tt-mbtn-name ' + (_withNames ? "on" : "") + '" data-act="name" data-tip="' + escapeHTML(_L("nameToggle")) + '">\uD83D\uDC64</span>' +
      '<span class="tt-mbtn tt-mbtn-batch ' + (_batchMode ? "on" : "") + '" data-act="batch" data-tip="' + escapeHTML(_batchMode ? _L("batchOn") : _L("batchOff")) + '">\u2611</span>' +
      '<span class="tt-mbtn tt-mbtn-clear" data-act="clear" data-tip="' + escapeHTML(_L("clear")) + '">\u2715</span>' +
      '<span class="tt-mlast-wrap">' +
      '<input class="tt-mlast-inp" type="number" min="1" max="500" value="' + _copyLastN + '" aria-label="Copy last N messages">' +
      '<span class="tt-mbtn tt-mlast-btn" data-act="copylast" data-tip="Copy last ' + _copyLastN + ' messages">\u29C9</span>' +
      '</span>' +
      '</div>';
    positionMultiBar();
    // 导出反馈淡入淡出期间不抢显隐，由动画流程控制（避免被其它刷新瞬变打断）
    if (_statusOverride) return;
    bar.classList.add("show");
  }

  // 工具栏事件委托
  document.addEventListener("click", function (e) {
    if (!_statusBarEl || !_statusBarEl.contains(e.target)) return;
    var btn = e.target.closest(".tt-mbtn");
    if (!btn) return;
    var act = btn.getAttribute("data-act");
    if (act === "copy") copySelected();
    else if (act === "copyrev") copySelected(true);
    else if (act === "name") { _withNames = !_withNames; updateStatusBar(); applyNameExclude(); }
    else if (act === "batch") {
      _batchMode = !_batchMode;
      if (_batchMode) getChat()?.closest("#chat")?.dispatchEvent(new Event("tt-chat-enter-selection"));
      clearPreview(); updateStatusBar(); scheduleHoverCheck();
    }
    else if (act === "clear") clearAllChecks();
    else if (act === "export") exportSelected();
    else if (act === "copylast") {
      var inp = _statusBarEl.querySelector(".tt-mlast-inp");
      copyLastMessages(inp ? inp.value : _copyLastN);
    }
  }, true);
  document.addEventListener("input", function (e) {
    if (!_statusBarEl || !e.target || !e.target.classList || !e.target.classList.contains("tt-mlast-inp")) return;
    var parsed = parseInt(e.target.value, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 500) {
      _copyLastN = parsed;
      try { localStorage.setItem("tt-copy-last-n", String(parsed)); } catch (err) {}
      var btn = _statusBarEl.querySelector(".tt-mlast-btn");
      if (btn) btn.setAttribute("data-tip", "Copy last " + parsed + " messages");
    }
  }, true);
  document.addEventListener("keydown", function (e) {
    if (!_statusBarEl || !e.target || !e.target.classList || !e.target.classList.contains("tt-mlast-inp")) return;
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      copyLastMessages(e.target.value);
    }
  }, true);

  // ---- 按钮悬浮黑色解释气泡（出现/消失/文本切换全动画） ----
  // 定位模型：.tt-mtip 永远 fixed 在 (0,0)，真实位置由 inline transform 里的
  // translate(xpx,ypx) 偏移驱动 —— transform 在 transition 列表里（合成层），
  // 跨按钮切换时位置丝滑滑行而非瞬跳。文本包在 .tt-mtip-txt 里做淡入淡出；
  // 换字时先锁旧宽高 → 换字 → 用独立测量元素测新文本自然宽 → 过渡到新尺寸（长宽丝滑）。
  var _tipAnimToken = 0; // 动画令牌：防止切换太快旧动画抢占新位置
  var _tipMeter = null;  // 独立隐藏测量元素：测文本自然宽（不参与气泡 transition，不受父容器宽度约束）
  // content-box 补偿：.tt-mtip 的 style.width/height 是 content-box（不含 padding）。
  // 锁定旧尺寸时若把 offsetWidth（border-box，含 padding）直接写进 style.width，
  // 每次切换会把 padding 重复计入内容宽 → 快速来回时逐次 +16px/+8px 级联膨胀。
  // 所以锁定/释放一律用「offsetWidth - padding 补偿」的纯内容尺寸。
  var _tipPadX = 16;     // 气泡左右 padding 合计（8px*2）
  var _tipPadY = 8;      // 气泡上下 padding 合计（4px*2）
  // 单行文本高度恒定：无论什么文案，高度都等于同一行高 + padding，锁定后不再跟随切换变化
  var _tipFixedH = null;  // 首次显示时锁定的固定高度（content-box 内容高），后续切换沿用不重复测量
  var _tipCurText = null; // 当前真正显示在气泡里的文本。切换时锁定宽度用它做精确测量，
                          // 绝不读 tip.offsetWidth——元素渲染值可能正被上一次过渡污染成中间值，
                          // 拿中间值做锁定起点会让宽度反复被拉向"中间值-16"，来回越快漂移越明显（积累观感）
  var _tipSpans = null;   // 双文字 span [显示位, 备用位]：交叉淡入淡出（新文字立即淡入、旧文字
                          // 同时淡出 → 重叠衔接、无真空期；快速来回时文字即时出现）
  var _tipActive = 0;     // 当前"显示位"span 的索引（另一个是备用位，下轮放新文字淡入）
  function tipTextSize(text) {
    if (!_tipMeter) {
      _tipMeter = document.createElement("span");
      // 与 .tt-mtip 视觉参数完全一致（字体/行高/padding），空measure被 body 托管，零干扰
      _tipMeter.style.cssText = "position:fixed;visibility:hidden;left:-99999px;top:0;pointer-events:none;white-space:nowrap;padding:4px 8px;font-size:11px;font-weight:600;line-height:1.2;";
      document.body.appendChild(_tipMeter);
    }
    _tipMeter.textContent = text;
    return { w: _tipMeter.offsetWidth - _tipPadX, h: _tipMeter.offsetHeight - _tipPadY };
  }
  function ensureTipEl() {
    if (_tipEl) {
      // 确保双 span 结构（旧版本升级兼容：单 span → 补一个备用 span）
      if (!_tipSpans) {
        var olds = _tipEl.querySelectorAll(".tt-mtip-txt");
        if (olds.length >= 2) {
          _tipSpans = [olds[0], olds[1]];
        } else {
          var extra = document.createElement("span");
          extra.className = "tt-mtip-txt";
          extra.style.opacity = "0";
          _tipEl.appendChild(extra);
          _tipSpans = [olds[0], extra];
        }
        _tipActive = 0;
        // 旧版用 left/top 定位：升级后清掉残留 inline 值，改由 transform 偏移驱动
        _tipEl.style.left = ""; _tipEl.style.top = "";
      }
      return _tipEl;
    }
    _tipEl = document.createElement("div");
    _tipEl.className = "tt-mtip";
    var s1 = document.createElement("span");
    s1.className = "tt-mtip-txt";
    var s2 = document.createElement("span");
    s2.className = "tt-mtip-txt";
    _tipEl.appendChild(s1);
    _tipEl.appendChild(s2);
    document.body.appendChild(_tipEl);
    _tipSpans = [s1, s2];
    _tipActive = 0;
    return _tipEl;
  }
  function showTip(btn) {
    if (_tipTimer) { clearTimeout(_tipTimer); _tipTimer = null; }
    var tip = ensureTipEl();
    var newText = btn.getAttribute("data-tip") || "";
    var r = btn.getBoundingClientRect();
    var x = r.left + r.width / 2;   // 气泡水平中心对准按钮中心
    var y = r.top - 8;              // 气泡底部锚在按钮上缘上方 8px
    // 复制按钮场景：菜单展开时垂直居中图标、气泡也在图标上方 → 矩形必然重叠，
    // 被层级更高的菜单(z-index 99999>99998)盖住——气泡改锚菜单上缘上方 8px，永不重叠
    if (btn.classList.contains("tt-copy-icon") && _menuEl && _menuEl.style.opacity === "1") {
      var mTop = parseFloat(_menuEl.style.top);
      if (!isNaN(mTop)) y = Math.max(4, mTop - 8);
    }
    var targetTransform = "translate(" + x + "px," + y + "px) translate(-50%,-100%)";
    if (!tip.classList.contains("show")) {
      // 首次显示：瞬移到位（禁过渡，防从(0,0)滑入）→ 测尺寸锁定 → 淡入
      var firstSize = tipTextSize(newText);
      _tipFixedH = firstSize.h;           // 锁定单行内容高，后续切换高度不变
      _tipCurText = newText;
      // 新文本放"显示位"span（加 .on 显示），备用位清空隐藏（去 .on）
      var cur = _tipSpans[_tipActive];
      var spare = _tipSpans[1 - _tipActive];
      cur.textContent = newText;
      cur.classList.add("on");
      spare.textContent = "";
      spare.classList.remove("on");
      tip.style.transition = "none";
      tip.style.transform = targetTransform;
      tip.style.width = firstSize.w + "px";
      tip.style.height = firstSize.h + "px";
      void tip.offsetWidth;         // 强制 reflow 提交位置后再恢复过渡（否则淡入也失效）
      tip.style.transition = "";
      tip.classList.add("show");
      return;
    }
    // 已显示：交叉淡入淡出 + 宽度无缝过渡（无真空期：新文字立即淡入，与旧文字淡出重叠）
    var token = ++_tipAnimToken;
    var oldSpan = _tipSpans[_tipActive];     // 旧文字（去 .on 淡出）
    var newSpan = _tipSpans[1 - _tipActive]; // 备用位（加 .on 放新文字淡入）
    // 宽度起点 = 旧文本的精确测量宽（确定性值，与元素渲染状态无关，绝无积累）
    var oldWc = tipTextSize(_tipCurText).w;
    tip.style.transform = targetTransform;   // 位置丝滑滑行
    tip.style.width = oldWc + "px";
    tip.style.height = _tipFixedH + "px";    // 高度恒定
    // 交叉淡化：新文字立即加 .on 淡入、旧文字同时去 .on 淡出（纯类驱动——
    // 透明度此消彼长守恒，无真空、无叠印；快速来回时文字即时出现）
    newSpan.textContent = newText;
    newSpan.classList.add("on");             // 新文字淡入
    oldSpan.classList.remove("on");          // 旧文字淡出
    _tipActive = 1 - _tipActive;
    _tipCurText = newText;           // 下次切换的锁定宽依据
    void tip.offsetWidth;            // 锁宽度过渡起点
    tip.style.width = tipTextSize(newText).w + "px";  // 宽度过渡到新文本精确宽
    // 淡出完成后旧 span 转备用（去 .on 已生效 + 清空文本），token 防快速切换时误清新文字
    setTimeout(function () {
      if (_tipAnimToken !== token) return;
      oldSpan.classList.remove("on");
      oldSpan.textContent = "";    // 清空备用位：防残留文本与下轮文字叠印
    }, 180);
  }
  function hideTip() {
    if (_tipTimer) clearTimeout(_tipTimer);
    stopTipKeep();
    _tipTimer = setTimeout(function () {
      if (_tipEl) _tipEl.classList.remove("show");
    }, 60);
  }

  // ---- 描述气泡事件模型（延迟显示 + 缝隙保持） ----
  // 未显示：hover 宿主 500ms 后才显示（对齐原生 title 节奏）；缝隙/其它区域取消挂起（不主动显示）
  // 已显示：宿主间切换即时交叉淡化（丝滑衔接）；缝隙不隐藏（坐标判定 + 轮询保鲜统一兜底）
  function nearTipHost(x, y, el, pad) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }
  // 统一保持区判定：工具栏容器矩形（整个工具栏=按钮区域：按钮+缝隙+计数行+padding）
  // ∪ 各宿主外扩 TIP_NEAR_PX（复制图标±10px，顺带覆盖图标↔圆圈 gap）。
  // 鼠标在内 → 气泡保持；离开全部保持区 → 隐藏。事件通道无论走哪条路径最终都落到这里判定
  function nearAnyTipZone(x, y) {
    var bar = document.querySelector(".tt-multi-bar");
    if (nearTipHost(x, y, bar, 0)) return true;
    var hosts = document.querySelectorAll(TIP_HOST_SEL);
    for (var i = 0; i < hosts.length; i++) {
      if (nearTipHost(x, y, hosts[i], TIP_NEAR_PX)) return true;
    }
    return false;
  }
  // 保鲜轮询：每 150ms 用鼠标坐标重判保持区——保持区内保持，离开则隐藏。
  // 是"缝隙→远处"路径（两条事件的非宿主分支都拿不到宿主上下文）的统一兜底
  function startTipKeep() {
    if (_tipKeepTimer) return;
    _tipKeepTimer = setInterval(tipKeepCheck, 150);
  }
  function stopTipKeep() {
    if (_tipKeepTimer) { clearInterval(_tipKeepTimer); _tipKeepTimer = null; }
  }
  function tipKeepCheck() {
    if (!_tipEl || !_tipEl.classList.contains("show")) { stopTipKeep(); return; }
    if (nearAnyTipZone(_lastMouseX, _lastMouseY)) return;
    stopTipKeep();
    hideTip();
  }
  document.addEventListener("mouseover", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest(TIP_HOST_SEL) : null;
    if (!btn) {
      // 不在宿主上（缝隙/消息行/页面任意处）：取消挂起的延迟显示——缝隙不会主动显示
      if (_tipShowTimer) { clearTimeout(_tipShowTimer); _tipShowTimer = null; }
      // 已显示的气泡按坐标即时判定：保持区内（缝隙/工具栏）→ 轮询接管保持；
      // 远处 → 立即隐藏（修复"移到很远都不消失"：非宿主区域必须由这里收口）
      if (_tipEl && _tipEl.classList.contains("show")) {
        if (nearAnyTipZone(e.clientX, e.clientY)) startTipKeep();
        else hideTip();
      }
      return;
    }
    if (_tipEl && _tipEl.classList.contains("show")) { stopTipKeep(); showTip(btn); return; }
    // 未显示：挂起延迟；挂起期间换宿主/经缝隙往返都会重置计时
    if (_tipShowTimer) clearTimeout(_tipShowTimer);
    _tipShowTimer = setTimeout(function () {
      _tipShowTimer = null;
      if (!btn.isConnected) return;   // 挂起期间按钮被工具栏重建：不显示（防死节点定位到 (0,0)）
      showTip(btn);
    }, TIP_SHOW_DELAY);
  });
  document.addEventListener("mouseout", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest(TIP_HOST_SEL) : null;
    var to = e.relatedTarget;
    if (!btn) {
      // 离开的不是宿主（工具栏缝隙/计数行/padding 等）：已显示的气泡交给轮询按坐标判定
      //（覆盖"缝隙→远处"路径——否则没有任何分支负责隐藏，气泡卡死不消失）
      if (_tipEl && _tipEl.classList.contains("show")) startTipKeep();
      return;
    }
    if (to && btn.contains(to)) return;
    // DOM 快路径：去向仍在工具栏内（按钮间缝隙/计数行）或落在任一宿主上 → 保持显示。
    // 同时启动保鲜轮询：后续若从缝隙直接移出工具栏，由轮询收口隐藏（快路径本身不隐藏）
    if (to && to.closest && to.closest(TIP_HOST_SEL + ", .tt-multi-bar")) {
      if (_tipEl && _tipEl.classList.contains("show")) startTipKeep();
      return;
    }
    // 坐标兜底：已显示且鼠标仍在源宿主外扩 10px 内（穿 gap 瞬间）→ 保持 + 启动保鲜轮询
    if (_tipEl && _tipEl.classList.contains("show") && nearTipHost(e.clientX, e.clientY, btn, TIP_NEAR_PX)) {
      startTipKeep();
      return;
    }
    // 未显示挂起中移开 → 取消挂起；真离开 → 延迟隐藏
    if (_tipShowTimer) { clearTimeout(_tipShowTimer); _tipShowTimer = null; }
    hideTip();
  });

  // ---- 复制安全通道 ----
  // 问题：batch 复制拼接可达上百 KB～MB 级，navigator.clipboard.writeText 存在容量上限
  // （Chromium 约 4MB，特定条件下更小 payload 也会静默截断）；且旧实现无 .catch，
  // 异步失败完全静默——用户看到"复制变短"却毫无提示。
  // 方案：小文本走 writeText（补 .catch 降级）；超长文本直接走 textarea+execCommand
  // 同步通道（无容量配额）；两条通道都失败则 onFail 明确反馈，绝不假装成功。
  var COPY_CAP = 1000000; // 字符阈值：超过直接改道 execCommand（防止静默截断）
  function copySafe(txt, onOk, onFail) {
    function byExec() {
      var ok = false;
      var ta = null;
      try {
        ta = document.createElement("textarea");
        ta.value = txt;
        ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;";
        ta.setAttribute("readonly", "");
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, txt.length);
        ok = document.execCommand("copy");
      } catch (e) { ok = false; }
      finally {
        if (ta) { document.body.removeChild(ta); }
      }
      if (ok) { if (onOk) onOk(); }
      else { if (onFail) onFail(); }
    }
    if (!txt) return;
    if (txt.length > COPY_CAP) { byExec(); return; }
    try {
      navigator.clipboard.writeText(txt).then(function () { if (onOk) onOk(); }, byExec);
    } catch (ex) { byExec(); }
  }

  // ---- 新版（2026-10-09）DOM 兼容工具 ----
  // 新架构把消息文本改为 SVG 渲染，且同一文本渲染两遍：描边层（fill="none" + stroke）
  // 与填充层。直接读 textContent 会得到双份文本（如 "名字:名字:内容内容"）。
  // 用户名也从 HTML 的 .username 变为 [class="{playerId}-messageUsername"]。
  var USER_SEL = '.username, [class*="messageUsername"]';
  // 取用户名元素（填充层）：用「包含」匹配 class 以免属性格式差异（尾随空格等）导致漏检，
  // 再显式排除描边层（class 含 Stroke / fill="none"），避免把描边节点也当成用户名。
  function queryUsers(root) {
    var out = [];
    try {
      var all = root.querySelectorAll(USER_SEL);
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        var cls = (el.getAttribute && el.getAttribute("class")) || "";
        if (cls.indexOf("Stroke") !== -1) continue;
        if (el.getAttribute && el.getAttribute("fill") === "none") continue;
        out.push(el);
      }
    } catch (e) {}
    return out;
  }
  // 剔除 SVG 描边层，消除文本重复
  function stripStrokeLayers(root) {
    var nodes = root.querySelectorAll('text[fill="none"], [class*="Stroke"]');
    for (var i = nodes.length - 1; i >= 0; i--) {
      if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }
  }

  // 从（已去描边层的）消息节点提取纯文本。
  // 新版游戏把**每个词**渲染成独立 <text>，靠 x/y 坐标定位——空格与换行都不在文本里，
  // 因此直接读 textContent 会把词粘死（"messagemewith2accagain"）。
  // 折行/换行处的分隔判据（2026-10-12 修复"复制出多余换行 + 换行处编码截断"）：
  //   · 游戏 split(" ") 后中文编码串整串=一个词，超长时从字符中间硬切（bundle: word.slice(se)）。
  //   · 硬切点落在组内 → 解码钩子留半截 ~XX 记为欠账、给续片打 data-tt-join 标记 → 直拼（无分隔）。
  //   · 硬切点落在组边界（~XXXX|~XXXX）→ 两半各自完整、无标记，但与"英文词边界换行"在坐标上同构，
  //     无法用坐标区分；改用**边界字符书写系统**判：两侧皆 CJK → 原文必无分隔 → 直拼；
  //     否则可能是英文词间空格 → 补空格。复制的是已解码文本，此判据对中文主场景精确。
  //     （注：判据只含 CJK 是刻意的——俄/孟加拉/阿拉伯等语言词间**有**空格，词边界折行必须补空格；
  //     泰语等无空格文字落在组边界时可能多补一个空格，属已知可接受边角。）
  //   · 绝不输出 \n：游戏消息不含真实换行（发送者没打过的分隔符不应被复制出来）。
  // 非 SVG 结构（旧版 HTML 渲染）自动退回 textContent。
  var CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/;
  function svgTextOf(root) {
    var nodes = root.querySelectorAll("text");
    if (!nodes.length) return (root.textContent || "").trim();
    var items = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var cls = (el.getAttribute && el.getAttribute("class")) || "";
      if (cls.indexOf("Stroke") !== -1) continue;
      if (el.getAttribute && el.getAttribute("fill") === "none") continue;
      var t = el.textContent;
      if (!t) continue;                                  // 跳过空占位 <text>
      var x = parseFloat(el.getAttribute("x"));
      var y = parseFloat(el.getAttribute("y"));
      var w = 0;
      try { w = el.getComputedTextLength ? el.getComputedTextLength() : 0; } catch (e) { w = 0; }
      items.push({ x: isNaN(x) ? 0 : x, y: isNaN(y) ? 0 : y, w: w, text: t,
                   join: !!(el.getAttribute && el.getAttribute("data-tt-join") === "1") });
    }
    if (!items.length) return (root.textContent || "").trim();
    items.sort(function (a, b) { return (a.y - b.y) || (a.x - b.x); });
    var s = "", prev = null;
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      if (prev) {
        var wrap = Math.abs(it.y - prev.y) > 1;          // 是否换到下一行
        if (!it.join) {                                  // 非硬切续片才考虑插分隔
          if (wrap) {
            // 换行处：CJK↔CJK 视为原文无分隔（编码串折行）直拼；否则英文词边界补空格。绝不 \n。
            var prevLast = prev.text.charAt(prev.text.length - 1);
            var curFirst = it.text.charAt(0);
            if (!(CJK_RE.test(prevLast) && CJK_RE.test(curFirst))) s += " ";
          } else if (it.x - (prev.x + prev.w) > 1.5) {
            s += " ";                                    // 同 Y 间距 > 阈值 → 原文此处有空格
          }
        }
      }
      s += it.text;
      prev = it;
    }
    return s.trim();
  }

  // Read selected rows in the same order as the visible conversation.
  function getSelectedRows() {
    var rows = getAllMessageRows();
    var highlighted = rows.filter(function (row) {
      return row.classList.contains("tt-row-checked");
    });
    return highlighted.length ? highlighted : rows.filter(isChecked);
  }

  // 拼接选中消息文本（复制/导出共用）：_withNames=true 含发消息者名字；false 只保留正文。
  // reverse=true 时按当前聊天记录顺序逆序拼接（工具栏 ⇅ 按钮 / 导出不受影响）。
  // settings.cdir 开启时，在最上方加一行阅读方向标识（从下往上 / 从上往下）。
  var _copyLastN = 10;
  try {
    var savedN = parseInt(localStorage.getItem("tt-copy-last-n"), 10);
    if (Number.isFinite(savedN) && savedN >= 1 && savedN <= 500) _copyLastN = savedN;
  } catch (e) {}

  function buildRowsText(rows, reverse) {
    if (!rows || !rows.length) return "";
    var list = reverse ? rows.slice().reverse() : rows;
    var parts = [];
    for (var i = 0; i < list.length; i++) {
      var row = list[i];
      var clone = row.cloneNode(true);
      stripStrokeLayers(clone);
      if (!_withNames) {
        var senders = queryUsers(clone);
        for (var si = 0; si < senders.length; si++) {
          if (senders[si].parentNode) senders[si].parentNode.removeChild(senders[si]);
        }
      }
      var line = svgTextOf(clone);
      if (!_withNames) line = line.replace(/^[\s:：]+/, "");   // 清掉名字残留的前导冒号
      if (line) parts.push(line);
    }
    var body = parts.join("\n");
    if (settings.cdir && body) {
      body = _L(reverse ? "dirBottom" : "dirTop") + "\n" + body;
    }
    return body;
  }

  function buildSelectedText(reverse) {
    return buildRowsText(getSelectedRows(), reverse);
  }

  function copyLastMessages(count) {
    var n = Math.max(1, Math.min(500, parseInt(count, 10) || _copyLastN || 10));
    _copyLastN = n;
    try { localStorage.setItem("tt-copy-last-n", String(n)); } catch (e) {}
    var all = getAllMessageRows();
    if (!all.length) return { ok: false, copied: 0, requested: n };
    var target = _reverseMode ? all.slice(-n) : all.slice(0, n);
    var txt = buildRowsText(target, false);
    if (!txt) return { ok: false, copied: 0, requested: n };
    copySafe(txt, function () { flashStatusBar(false); }, function () { flashStatusBar(true); });
    return { ok: true, copied: target.length, requested: n };
  }

  // 复制选中消息（reverse=true：逆着当前聊天记录顺序）
  function copySelected(reverse) {
    if (getSelectedRows().length === 0) return;
    var txt = buildSelectedText(!!reverse);
    if (!txt) return;
    copySafe(txt, function () { flashStatusBar(false); }, function () { flashStatusBar(true); });
  }

  // 导出选中为 TXT 文件：走 Blob 下载，完全绕开剪贴板容量限制，聊天记录绝不截断
  function exportSelected() {
    var sel = getSelectedRows();
    if (sel.length === 0) return;
    var txt = buildSelectedText(false);
    var n = sel.length;
    if (!txt) return;
    function p2(x) { return (x < 10 ? "0" : "") + x; }
    // 下载与 UI 反馈解耦：即使下载环节异常，也不会跳过导出信息/动画（保证可自查条数）
    var dlErr = null;
    try {
      var d = new Date();
      var name = "chat-export-" + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) +
                 "-" + p2(d.getHours()) + p2(d.getMinutes()) + ".txt";
      var blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 100);
    } catch (e) {
      dlErr = e;
    }
    flashStatusBar(!!dlErr);
    // 状态栏临时显示导出条数与字符数，用"覆盖文案 + 统一渲染"避免被 updateStatusBar 重建打断
    var msg = escapeHTML((_L("exported") || "Exported {0} msgs · {1} chars"))
      .replace("{0}", "<b>" + n + "</b>").replace("{1}", "<b>" + txt.length + "</b>");
    var token = ++_statusAnimToken;
    _statusOverride = msg;
    fadeStatusBarTo(function () {
      if (token !== _statusAnimToken) return;
      updateStatusBar(); // 此处 _statusOverride 生效，渲染导出信息
    });
    // 2400ms 后淡出→恢复原文案→淡入，让状态栏回到"已选 n 条"
    setTimeout(function () {
      if (token !== _statusAnimToken) return;
      var bar = getOrCreateStatusBar();
      if (!bar || !bar.parentNode) return;
      fadeStatusBarTo(function () {
        if (token !== _statusAnimToken) return;
        _statusOverride = null;
        updateStatusBar();
      });
    }, 2400);
  }

  // 工具栏整体淡出再淡入：先淡出（opacity→0）→ 在暗场执行 cb（换文案）→ 淡入（opacity→1）
  function fadeStatusBarTo(cb) {
    var bar = getOrCreateStatusBar();
    if (!bar || !bar.parentNode) { if (cb) cb(); return; }
    bar.classList.remove("show");
    bar.classList.add("tt-fade");
    setTimeout(function () {
      if (!bar || !bar.parentNode) return;
      if (cb) cb(); // 此时仍是暗场，先把文案换成导出信息
      bar.classList.remove("tt-fade");
      bar.classList.add("show");
      positionMultiBar();
    }, 180);
  }

  function flashStatusBar(err) {
    if (!_statusBarEl) return;
    // 通过 class 切换触发 box-shadow 过渡：绿框/红框平滑淡入，停留后平滑淡出
    // （相比直接改 inline style：过渡由 CSS 接管，出现/消失都有动画，且 box-shadow
    //  绝对定位层不占布局，边框出现时工具栏不再有 1px 位移抖动）
    _statusBarEl.classList.remove("tt-flash-ok", "tt-flash-err");
    _statusBarEl.classList.add(err ? "tt-flash-err" : "tt-flash-ok");
    clearTimeout(_flashTimer);
    _flashTimer = setTimeout(function () {
      if (!_statusBarEl) return;
      _statusBarEl.classList.remove("tt-flash-ok", "tt-flash-err");
    }, 500);
  }

    function getOrCreateMenu() {
      if (_menuEl) return _menuEl;
      _menuEl = document.createElement("div");
      _menuEl.className = "tt-copy-menu";
      document.body.appendChild(_menuEl);
      return _menuEl;
    }

  function showMenu() {
     var menu = getOrCreateMenu();
     if (!_currentRow) return;
     menu.innerHTML = "";
     _menuItems = [];

     var item = document.createElement("div");
     item.className = "tt-copy-item";
     item.innerHTML = '<span style="font-size:14px;">\uD83D\uDCC4</span><span>' + _L("copyText") + '</span>';
     item.addEventListener("click", function (ev) { copyItem(ev, "text", _currentRow); });
     menu.appendChild(item);
     _menuItems.push({ el: item, type: "text" });

     var fullItem = document.createElement("div");
     fullItem.className = "tt-copy-item";
     fullItem.innerHTML = '<span style="font-size:14px;">\uD83D\uDCDD</span><span>' + _L("copyFull") + '</span>';
     fullItem.addEventListener("click", function (ev) { copyItem(ev, "full", _currentRow); });
     menu.appendChild(fullItem);
     _menuItems.push({ el: fullItem, type: "full" });

     var users = queryUsers(_currentRow);
     for (var i = 0; i < users.length; i++) {
       (function (userEl) {
         // 用户名元素的文本自带游戏追加的分隔符（"," / ":" / " @"）→ 必须剥掉尾部符号，
         // 否则"复制名字"会带出多余字符（如 "L_Shy_P @"、"ThanKhoaiLangdzz,"）
         var name = (userEl.textContent || "").replace(/[\s@,，:：]+$/, "").trim();
         if (!name) return;
         var uItem = document.createElement("div");
         uItem.className = "tt-copy-item";
         uItem.innerHTML = '<span style="font-size:14px;">\uD83D\uDC64</span><span>' + _L("copyName") + ' <b>' + escapeHTML(name) + '</b></span>';
         uItem.addEventListener("click", function (ev) { copyItem(ev, "name", userEl, name); });
         menu.appendChild(uItem);
         _menuItems.push({ el: uItem, type: "name", name: name });
       })(users[i]);
     }

     var iconRect = _iconEl.getBoundingClientRect();
     var menuW = menu.offsetWidth || 140;
     var menuH = menu.offsetHeight || 40;

     var left = iconRect.left - menuW - 4;
     var top = iconRect.top + 12 - menuH / 2;
     if (left + menuW > iconRect.left) {
       top = iconRect.bottom + 4;
       left = iconRect.left + 12 - menuW / 2;
       if (left < 4) left = 4;
       if (top + menuH > window.innerHeight - 4) top = iconRect.top - menuH - 4;
     }
     if (top < 4) top = 4;
     if (top + menuH > window.innerHeight - 4) top = window.innerHeight - menuH - 4;

     menu.style.transition = "none";
     menu.style.left = left + "px";
     menu.style.top = top + "px";
     menu.offsetHeight;
     menu.style.transition = "";
     menu.style.pointerEvents = "auto";
     menu.style.opacity = "1";
   }

  function hideAll() {
    // 聊天栏正被关闭（chat已不可见）：保存关闭前的hover行，供重新打开消息栏时按原状态恢复
    if (_currentRow && !chatVisible()) _savedHoverRow = _currentRow;
    hideHover();
    // 工具栏在有勾选时保持常驻，只在无勾选时由 updateStatusBar 隐藏
    var hideBarIdle = !!(document.getElementById("chat")?.classList.contains("tt-chat-stream-hide-input"));
    if (_statusBarEl && _checkedSet.length === 0 && (!settings.barAlways || hideBarIdle)) { _statusBarEl.classList.remove("show"); }
  }

  function closeMenu() {
    if (_menuEl) { _menuEl.style.opacity = "0"; _menuEl.style.pointerEvents = "none"; }
  }

  function escapeHTML(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function isIconOrMenu(el) {
    if (!el) return false;
    if (el === _iconEl || el === _menuEl || el === _checkEl || el === _statusBarEl) return true;
    if ((_iconEl && _iconEl.contains(el)) || (_menuEl && _menuEl.contains(el)) ||
        (_checkEl && _checkEl.contains(el)) || (_statusBarEl && _statusBarEl.contains(el))) return true;
    // 常驻圆圈（已选消息）
    for (var i = 0; i < _checkedEls.length; i++) {
      if (el === _checkedEls[i].el) return true;
    }
    return false;
  }

  // O(1) 粗包围盒判定：鼠标远离聊天区时直接跳过 elementFromPoint 与全量行遍历
  function isPointNearChat(x, y, padLeft) {
    padLeft = padLeft == null ? 60 : padLeft;
    var chat = getChat();
    if (!chat) return false;
    var transient = chat.closest("#chat.tt-chat-stream-transient");
    var box = transient ? transient.querySelector(".tt-chat-feed-stack") : chat;
    if (!box) return false;
    var cr = box.getBoundingClientRect();
    if (cr.width <= 0 || cr.height <= 0) return false;
    return x >= cr.left - padLeft && x <= cr.right + 16 && y >= cr.top - 16 && y <= cr.bottom + 16;
  }

  // 消息区域命中：鼠标坐标是否落在某消息行的范围内（向左扩展 padLeft 覆盖按钮组虚拟区域）
  function getRowAtPoint(x, y, padLeft) {
    padLeft = padLeft || 0;
    if (!isPointNearChat(x, y, padLeft)) return null;
    var rows = getAllMessageRows();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var rect = r.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (x >= rect.left - padLeft && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        // 行被滚动容器裁剪（已滚出可视区，消息不可见）：不命中，
        // 避免普通状态圆圈/复制按钮显示在消息区外面
        if (!rowInScrollView(r)) continue;
        return r;
      }
    }
    return null;
  }

  // 坐标是否落在浮层（图标/圆圈/工具栏/菜单）及其周围扩展区域内——虚拟大范围判定，消除缝隙导致的误消失；
  // pad 12：图标与圆圈之间的空隙、以及按钮组周围的晃动都保持命中，鼠标放空隙上按钮不消失
  function inFloatZone(x, y, pad) {
    pad = pad || 12;
    var els = [_iconEl, _checkEl, _menuEl, _statusBarEl];
    for (var i = 0; i < _checkedEls.length; i++) els.push(_checkedEls[i].el);
    for (var j = 0; j < els.length; j++) {
      var el = els[j];
      if (!el) continue;
      // 已淡出（不可见）的浮层不再阻挡 hover 隐藏，避免按钮残留在消息滚出的区域
      if (el.classList && el.classList.contains("tt-fade")) continue;
      var r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return true;
    }
    return false;
  }

  function rectsOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  // ============ Hover 状态机（唯一判定入口） ============
  // 所有鼠标输入（mousemove 等）只更新坐标并调度本状态机；100ms 轮询也调用它。
  // 显示/隐藏/位置/菜单全部由这里统一推导，杜绝散落逻辑与补丁。

  // 鼠标输入合并：快速移动中稍延迟（防快速扫过消息误显示），停稳后立即判定
  function scheduleHoverCheck() {
    clearTimeout(_hoverCheckTimer);
    var fast = (Date.now() - _lastMouseTime) < 80;
    _hoverCheckTimer = setTimeout(applyHover, fast ? 70 : 10);
  }

  // 单一状态推导：根据鼠标坐标 + 环境（可见性/拖动/浮层）决定 hover 按钮的目标状态
  function applyHover() {
    var chat = getChat();
    if (!chat) return;
    var vis = chatVisible();
    if (!vis) {
      // 消息栏关闭：保存关闭前hover行（供重开恢复），隐藏hover，不清除勾选
      _chatVisibleLast = false;
      if (_currentRow) _savedHoverRow = _currentRow;
      hideHover();
      return;
    }
    var wasHidden = !_chatVisibleLast;
    _chatVisibleLast = true;
    if (wasHidden) {
      // 关闭期间游戏可能重建消息DOM：清理失效勾选与残留预览，避免数量/样式脱节
      pruneChecked();
      clearPreview();
      // 按关闭前状态恢复hover
      if (_savedHoverRow) {
        var sr = _savedHoverRow;
        _savedHoverRow = null;
        if (sr.isConnected && chat.contains(sr)) { showIcon(sr); return; }
      }
    }
    if (_dragMoving) return;   // 拖动中：hover由轮询统一淡出

    // 坐标推导目标状态
    var x = _lastMouseX, y = _lastMouseY;
    var hasActiveHover = !!(_currentRow || _previewActive ||
      (_iconEl && _iconEl.style.opacity !== "0") ||
      (_checkEl && _checkEl.classList.contains("show")) ||
      (_menuEl && _menuEl.style.opacity !== "0"));
    if (!hasActiveHover && !isPointNearChat(x, y, 60) && !inFloatZone(x, y)) return;
    var hit = null;
    try { hit = document.elementFromPoint(x, y); } catch (ex) {}
    var direct = hit?.closest(".chatMessage");
    var toolRow = isIconOrMenu(hit) ? (_checkedEls.find(entry => entry.el === hit)?.row || _currentRow) : null;
    var row = toolRow && rowInScrollView(toolRow) ? toolRow :
      direct && rowInScrollView(direct) ? direct : getRowAtPoint(x, y, 52);
    if (!row && hit) {
      for (var i = 0; i < _checkedEls.length; i++) {
        if (hit === _checkedEls[i].el) { row = _checkedEls[i].row; break; }
      }
    }
    var onFloat = inFloatZone(x, y) || (hit && isIconOrMenu(hit));
    // 菜单开着：鼠标在浮层则保持；否则关闭菜单后按坐标继续判定
    if (_menuEl && _menuEl.style.opacity !== "0") {
      if (onFloat) return;
      closeMenu();
      onFloat = false;
    }
    // 批量预览：鼠标悬停在 hover 圆圈上且该行未勾选 → 预览整段待选范围（上次勾选 → 当前行，
    // 所有行淡绿背景），当前行圆圈进入待选态（整绿）；移开圆圈/悬停已勾选行 → 清除。
    // 悬停消息行本身不触发（只是显示图标+圆圈）；批量关闭不进入此分支（单选待选仅边缘绿）
    if (_batchMode) {
      var onCheckEl = !!(_checkEl && hit === _checkEl);
      if (onCheckEl && row && !isChecked(row)) {
        showPreview(row);
      } else if (_previewActive) {
        clearPreview();
      }
    }
    if (row) {
      showIcon(row);
    } else if (!onFloat) {
      hideHover();
    }
  }

  // 显示某行的复制按钮+圆圈（幂等：同行已显示只更新位置）
  function showIcon(row) {
    if (!row) return;
    if (_dragMoving) return;   // 拖动中：hover按钮由轮询统一淡出
    // 清理拖动/关闭残留的淡出标记，确保图标可正常显示
    if (_iconEl) _iconEl.classList.remove("tt-fade");
    if (_hoverTarget === row && _iconEl && _iconEl.style.opacity !== "0") {
      positionHover(row);
      return;
    }
    var icon = getOrCreateIcon();
    icon.setAttribute("data-tip", _L("title"));
    var p = computeCheckPos(row);
    // 可见切换行：CSS left/top 过渡丝滑滑到新位置（ease-out 起步即快，单调无回摆）；
    // 隐藏恢复：禁用过渡瞬移落位，避免从旧位置"飞"过来
    if (icon.style.opacity !== "0") {
      icon.style.left = p.iconLeft + "px";
      icon.style.top = p.top + "px";
    } else {
      var savedTrans = icon.style.transition;
      icon.style.transition = "left 0s, top 0s";
      icon.style.left = p.iconLeft + "px";
      icon.style.top = p.top + "px";
      void icon.offsetWidth;
      icon.style.transition = savedTrans;
    }
    icon.style.pointerEvents = "auto";
    if (_firstShow && !_resizing) { icon.offsetHeight; }
    icon.style.opacity = _resizing ? "0.6" : "1";
    if (_firstShow) _firstShow = false;
    _hoverTarget = row;
    _currentRow = row;
    // 显示小圆圈（与常驻圆圈同一位置）
    showCheck(row, p.checkLeft, p.top);
  }

  // 位置跟随（同行滚动等目标微移）：直接设 left/top，CSS 过渡自动平滑追赶。
  // 禁止在此禁用过渡瞬移——滚动时"行切换滑动/同行跟随瞬移"两种模式交替正是
  // 当初一抖一抖的根源；统一走过渡后连续重定目标=平滑追踪，全程连续
  function positionHover(row) {
    var p = computeCheckPos(row);
    if (_iconEl) {
      _iconEl.style.left = p.iconLeft + "px";
      _iconEl.style.top = p.top + "px";
    }
    if (_checkEl && _checkEl.classList.contains("show")) {
      _checkEl.style.left = p.checkLeft + "px";
      _checkEl.style.top = (p.top + 5) + "px";
    }
  }

  // 隐藏hover状态（图标/圆圈/菜单），不清除勾选与常驻圆圈
  function hideHover() {
    if (_iconEl) { _iconEl.style.opacity = "0"; _iconEl.style.pointerEvents = "none"; }
    if (_menuEl) { _menuEl.style.opacity = "0"; _menuEl.style.pointerEvents = "none"; }
    _hoverTarget = null;
    _currentRow = null;
    _checkRow = null;
    _checkToken++;
    clearPreview();
    if (_checkEl) { _checkEl.classList.remove("show", "preview", "checked"); }
    _menuItems = [];
    _firstShow = true;
  }

  function copyRowText() {
    var row = _currentRow;
    if (!row) return;
    var clone = row.cloneNode(true);
    stripStrokeLayers(clone);
    var users = queryUsers(clone);
    for (var i = 0; i < users.length; i++) { if (users[i].parentNode) users[i].parentNode.removeChild(users[i]); }
    var txt = svgTextOf(clone).replace(/^[\s:：]+/, "");
    if (!txt) return;
    copySafe(txt, function () { flashIcon(false); }, function () { flashIcon(true); });
  }

  function flashIcon(err) {
    if (!_iconEl) return;
    _iconEl.style.transform = "scale(0.85)";
    _iconEl.style.background = err ? "rgba(255,85,85,0.3)" : "rgba(76,175,80,0.25)";
    _iconEl.style.borderColor = err ? "#e5484d" : "#4caf50";
    setTimeout(function () {
      if (!_iconEl) return;
      _iconEl.style.transform = "";
      _iconEl.style.background = "";
      _iconEl.style.borderColor = "";
    }, 200);
  }

  function copyItem(ev, type, row, name) {
    ev.stopPropagation();
    ev.preventDefault();
    var txt;
    if (type === "text") {
      var clone = row.cloneNode(true);
      stripStrokeLayers(clone);
      var users = queryUsers(clone);
      for (var i = 0; i < users.length; i++) { if (users[i].parentNode) users[i].parentNode.removeChild(users[i]); }
      txt = svgTextOf(clone).replace(/^[\s:：]+/, "");
    } else if (type === "full") {
      var cloneFull = row.cloneNode(true);
      stripStrokeLayers(cloneFull);
      txt = svgTextOf(cloneFull);
    } else {
      txt = (name || "").replace(/[\s@,，:：]+$/, "").trim();
    }
    if (!txt) return;
    copySafe(txt, function () { flashItem(ev.target, false); }, function () { flashItem(ev.target, true); });
  }

  function flashItem(el, err) {
    if (!el) return;
    var item = el.closest && el.closest(".tt-copy-item");
    if (!item) item = el;
    var origBG = item.style.background;
    item.style.background = err ? "rgba(255,85,85,0.25)" : "rgba(76,175,80,0.2)";
    setTimeout(function () { item.style.background = origBG; }, 600);
  }

  // ============ 统一鼠标输入 ============
  // 所有鼠标事件只更新坐标并调度状态机（高频合并防抖），
  // 显示/隐藏/位置/菜单判定全部由 applyHover 统一负责，不再有散落的决策逻辑
  document.addEventListener("mousemove", function (e) {
    _lastMouseX = e.clientX;
    _lastMouseY = e.clientY;
    _lastMouseTime = Date.now();
    if (_dragMoving) return;   // 拖动中：hover由轮询统一接管
    scheduleHoverCheck();
  }, true);

  console.log("[TT] icon-triggered copy menu ready");

  // ================= 新版（DOM 适配器）发送层 =================
  // 游戏 sendChat() 首行检查 `this.chatInput.prop("disabled")`，其 _parseChat() 直接读
  // `this.chatInput.val().trim()` —— 只要在"游戏自己的 keydown 处理器之前"改写输入框内容，
  // 游戏就会按编码后的文本发送。
  // 坑（2026-10-10 修复"中文发不出去"）：监听器不能绑在输入框自身上——目标元素上的监听器
  // 与游戏处理器同处 target 阶段、**按注册顺序**触发，而游戏必然先注册（#chat 的 append 与
  // keydown 绑定在同一同步块完成，扩展只能在之后的 task 才感知到 #chat）→ 游戏先读到未编码的
  // 中文 → 被服务器拒收（现象：英文能发、中文发不出去）。改绑 document 的**捕获阶段**：
  // 捕获阶段一定早于 target 阶段，与注册顺序无关；用 e.target + #chat 动态判定，聊天框重建也不失效。
  // 坑（2026-10-10 二修"中文时好时坏发不出去"）：挂载**不得**以"此刻输入框已存在"为前提——
  // 监听器是 document 委托式（按事件目标判定），与输入框创建时机无关；旧实现却用 `CB.chatInput[0]`
  // 作门槛，一旦首次探测聊天容器时输入框尚未由游戏创建，监听器便不挂载，而 hook() 仍返回 true
  // 让轮询停止、tt-chatbox-ready 事件又无人派发（死代码）→ 挂载失败即**永久失败**，只能刷新页面。
  // （英文此前"正常"只是因为它不需要编码、由游戏自己发送，与挂载是否成功无关。）
  var _domSenderInstalled = false;
  var _lastDomSendAt = 0;
  var _lastDomSendRaw = "";
  function installDomSender() {
    if (_domSenderInstalled) return;
    _domSenderInstalled = true;
    try { console.log("[TT] DOM sender armed (document-capture keydown)"); } catch (e) {}
    document.addEventListener("keydown", function (e) {
      var el = e.target;
      if (!el || (el.tagName !== "TEXTAREA" && el.tagName !== "INPUT") || !el.closest || !el.closest("#chat")) return;
      if (e.key !== "Enter" || e.shiftKey) return;
      if (e.isComposing) return;
      var chatRoot = el.closest("#chat");
      if (e.repeat || el.disabled || el.readOnly || (chatRoot && chatRoot.classList.contains("send"))) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      var raw = el.value;
      var trimmed = raw ? raw.trim() : "";
      if (!trimmed) return;
      if (/l-[a-f0-9]{16}/.test(raw)) return;
      var now = Date.now();
      if (now - _lastDomSendAt < 450 && trimmed === _lastDomSendRaw) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      _lastDomSendAt = now;
      _lastDomSendRaw = trimmed;
      document.dispatchEvent(new Event("tt-chat-send-submit"));
      var out = buildOutgoingText(raw);
      if (out && out !== raw) {
        el.value = out;
        try { console.log("[TT] sender: encoded " + raw.length + "→" + out.length + " chars: " + out.slice(0, 60)); } catch (err) {}
        var cleanup = function () {
          if (el.value === out && (el.disabled || (chatRoot && chatRoot.classList.contains("send")))) {
            el.value = "";
            try { if (window.jQuery) window.jQuery(el).outerHeight(16); } catch (err) {}
          }
        };
        if (typeof queueMicrotask === "function") queueMicrotask(cleanup);
        else setTimeout(cleanup, 0);
        setTimeout(cleanup, 250);
        setTimeout(cleanup, 800);
      }
    }, true);
  }

  // 组装待发送文本：保护游戏自身的前缀语法（# 全局 / @ 提及 / /r 私聊），只编码正文——
  // 前缀要被游戏的 _parseChat 解析出收件人与全局标志，被编码会破坏识别。
  function buildOutgoingText(raw) {
    var s = String(raw).replace(/^\s+/, "");
    if (/^\/[iu](?:\s|$)/.test(s)) return raw;
    var prefix = "";
    if (s.charAt(0) === "#") {
      prefix = "#"; s = s.slice(1);
    } else {
      var m;
      while ((m = s.match(/^@\S+\s+/))) { prefix += m[0]; s = s.slice(m[0].length); }
      if (s.slice(0, 2) === "/r") {
        var rest = s.slice(2).replace(/^\s+/, "");
        var sp = rest.indexOf(" ");
        if (sp > 0) { prefix += "/r " + rest.slice(0, sp) + " "; s = rest.slice(sp + 1); }
      }
    }
    if (!s) return raw;
    if (settings.enc && hasNonAscii(s)) {
      var enc = settings.fmt === "v1" ? encodeV1(s) : encodeV2(s);
      return prefix + enc + V2_VER + (settings.sig ? " [Chat Unblocker]" : "");
    }
    return prefix + s;
  }

  // 切换编码开关/语言时刷新已渲染的消息（供 DOM 适配器的 _refreshChat 调用）。
  // 无论游戏当前用 SVG 还是 HTML 渲染，主动触发游戏自身的 _refreshChat() 都会让它
  // 按当前状态重建全部消息行（反向顺序与缓存行由本扩展的 observer 随后补回）。
  function refreshDecodedMessages() {
    // 首选：走 resize 手柄的 resizable 回调——游戏源码里该回调正是 `this._refreshChat(!0)`
    try {
      var jq = window.jQuery;
      if (jq) {
        var candidates = document.querySelectorAll("#chat .body .ui-resizable-handle, #chat .body");
        for (var i = 0; i < candidates.length; i++) {
          var inst = jq.data(candidates[i], "ui-resizable");
          if (inst && inst.options && typeof inst.options.stop === "function") {
            inst.options.stop();
            console.log("[TT] messages refreshed via resizable stop callback");
            return;
          }
        }
      }
    } catch (e) {}
    // 兜底：模拟点击聊天图标（关闭 → 重开）——游戏的 open() 内部会 setTimeout(_refreshChat, 300)
    try {
      var icon = document.querySelector("#chat img.status.button");
      if (icon) {
        icon.click();
        setTimeout(function () { if (icon.isConnected) icon.click(); }, 320);
        console.log("[TT] messages refreshed via chat open/close cycle");
      }
    } catch (e) {}
  }

  function hook() {
    var CB = getCB();
    if (!CB) return false;
    console.log("[TT] hooked V" + VERSION);

    // ---- 标记聊天框DOM（优先使用chatBody，fallback到chat） ----
    var chatEl = (CB.chatBody && CB.chatBody[0]) || document.querySelector("#chat .content > .body");
    if (chatEl) {
      chatEl.setAttribute("data-tt-chat-body", "1");
      console.log("[TT] marked chat body:", chatEl.tagName, chatEl.className || "(no class)");
    }

    // ================= 新版游戏（2026-10-09 闭包化）分支 =================
    // ChatBox 不可得 → 职责拆到两层：
    //   · 接收/解码：early-hook.js 劫持 SVG.js 的 text()（渲染与测量同一路径），
    //     调用 window.__TT_DECODE__ —— 布局与显示内容天然一致；
    //   · 发送/编码：本分支在输入框 keydown 捕获阶段改写 value ——
    //     游戏 sendChat() → _parseChat() 直接读 chatInput.val()，因此拿到的就是编码文本。
    if (CB.__domAdapter) {
      installDomSender();
      ensureChatMarked();
      console.log("[TT] DOM-mode hooks ready (send intercept + SVG decode)");
      return true;
    }
    // ================= 以下为旧版（全局 ChatBox）逻辑，保持兼容 =================

    // ---- 发送 ----
    var origSendChat = CB.sendChat;

    // 阻止浏览器在 textarea 中插入换行：按 Enter 发送时输入框会被清空，
    // 若 keydown 未阻止默认行为，浏览器会在已清空的输入框光标处插入 \n（残留一个空行）
    if (CB.chatInput && CB.chatInput[0]) {
      CB.chatInput.on("keydown", function (e) {
        if (e.which === 13 && !e.shiftKey) e.preventDefault();
      });
    }

    // 通用聊天气泡（错误/拦截提示）：fixed 定位在输入框右侧，注册物理跟随，2秒后自动消失
    function showChatBubble(msg, bgColor, textColor) {
      $(".tt-err-bubble").remove();
      var input = getChatInputEl();
      if (!input) return;
      var r = input.getBoundingClientRect();
      var arrow = $("<span>").css({
        position:"absolute",left:"-6px",top:"50%",transform:"translateY(-50%)",
        width:"0",height:"0",borderTop:"5px solid transparent",
        borderBottom:"5px solid transparent",borderRight:"6px solid " + bgColor
      });
      var bubble = $("<span class='tt-err-bubble'>").text(msg).css({
        position:"fixed",zIndex:"2147483002",left:(r.right+8)+"px",top:(r.top+r.height/2)+"px",
        transform:"translateY(-50%)",color:textColor || "#fff",background:bgColor,
        padding:"4px 10px",borderRadius:"4px",fontSize:"12px",fontWeight:"bold",
        whiteSpace:"nowrap",boxShadow:"0 2px 6px rgba(0,0,0,.3)"
      });
      bubble.append(arrow).hide(); $("body").append(bubble);
      // 物理跟随：输入框右侧，拖动消息栏时平滑滑行（中等质量）
      var fol = {
        el: bubble[0],
        mass: 0.8, stiff: 0.08, damp: 0.84,
        cx: parseFloat(bubble[0].style.left) || 0,
        cy: parseFloat(bubble[0].style.top) || 0,
        vx: 0, vy: 0,
        getTarget: function () {
          var inp = getChatInputEl();
          if (!inp) return null;
          var r2 = inp.getBoundingClientRect();
          return { x: r2.right + 8, y: r2.top + r2.height / 2 };
        }
      };
      bubble[0]._fol = fol;
      addFollower(fol);
      // 淡入淡出改用纯 CSS transition：jQuery 的 fadeIn/fadeOut 在此游戏页面静默失效（opacity 停在 0），
      // CSS 过渡不受影响且行为一致
      bubble.css({ display: "block", opacity: "0", transition: "opacity 0.15s ease" });
      void bubble[0].offsetWidth;   // 强制 reflow：让 opacity 0 成为过渡起点
      bubble.css({ opacity: "1" });
      setTimeout(function () {
        bubble.css({ transition: "opacity 0.3s ease", opacity: "0" });
        setTimeout(function () {
          removeFollower(fol);
          bubble.remove();
        }, 300);
      }, 2000);
    }

    // 发送中指示器：SVG 圆圈从一点逐渐画出（头部转动、尾巴拖出、变长到常态），定位在输入区右侧
    function showSendingIndicator() {
      // 移除旧指示器前先注销其物理跟随
      $(".tt-sending-indicator").each(function () { if (this._fol) removeFollower(this._fol); });
      $(".tt-sending-indicator").remove();
      var indicator = $("<span class='tt-sending-indicator'>").css({
        position:"fixed",zIndex:"2147483002",left:"-9999px",top:"-9999px",
        width:"18px",height:"18px",display:"block",cursor:"pointer",opacity:"0"
      }).html(
        '<svg class="tt-spin-svg" width="18" height="18" viewBox="0 0 18 18">' +
        '<circle class="tt-spin-circle" cx="9" cy="9" r="7" fill="none" stroke="#2d8f4f" stroke-width="2" stroke-linecap="round" transform="rotate(-90 9 9)"/></svg>'
      );
      $("body").append(indicator);
      indicator.on("mouseenter", showQueueBubble);
      indicator.on("mouseleave", hideQueueBubble);
      // 物理跟随：输入区右侧垂直居中（与常驻圆圈同款小元素弹簧：快跟手、低过冲）
      var fol = {
        el: indicator[0],
        mass: 0.5, stiff: 0.055, damp: 0.70,
        cx: 0, cy: 0, vx: 0, vy: 0,
        getTarget: function () {
          var inp = getChatInputEl();
          if (!inp) return null;
          var r = inp.getBoundingClientRect();
          return { x: Math.max(4, r.right + 10), y: Math.min(window.innerHeight - 40, r.top + r.height / 2 - 9) };
        }
      };
      indicator[0]._fol = fol;
      addFollower(fol);
      // 先定位再淡入：位置正确后才显示，避免短暂停留在屏幕外不可见
      var t = fol.getTarget();
      if (t) {
        indicator.css({ left: t.x + "px", top: t.y + "px" });
        fol.cx = t.x; fol.cy = t.y;
      } else {
        // 兜底定位：找不到输入框时放到聊天面板右上角，绝不让转圈停留在屏幕外不可见
        var chat = getChat();
        if (chat) {
          var cr = chat.getBoundingClientRect();
          t = { x: Math.max(4, cr.right - 28), y: Math.max(4, cr.top + 10) };
          indicator.css({ left: t.x + "px", top: t.y + "px" });
          fol.cx = t.x; fol.cy = t.y;
        }
      }
      // CSS transition 淡入（jQuery fadeIn 在此游戏页面静默失效，opacity 会停在 0）
      indicator.css({ transition: "opacity 0.12s ease" });
      void indicator[0].offsetWidth;   // 强制 reflow：让 opacity 0 成为过渡起点
      indicator.css({ opacity: "1" });
    }

    function hideSendingIndicator() {
      hideQueueBubble();
      $(".tt-sending-indicator").each(function () { if (this._fol) removeFollower(this._fol); });
      // CSS transition 淡出后移除（jQuery fadeOut 静默失效）
      var ind = $(".tt-sending-indicator");
      if (!ind.length) return;
      ind.css({ transition: "opacity 0.2s ease" });
      void document.body.offsetHeight;
      ind.css({ opacity: "0" });
      setTimeout(function () { ind.remove(); }, 200);
    }

    // 队列气泡：hover 转圈时显示"当前发送 + 待发队列"，快速淡入淡出
    function showQueueBubble() {
      hideQueueBubble();
      var items = [];
      if (_lastSentText) items.push("▸ " + _lastSentText);
      for (var i = 0; i < _sendQueue.length; i++) items.push((i + 1) + ". " + _sendQueue[i]);
      if (items.length === 0) return;
      var q = $("<div class='tt-queue-bubble'>").css({
        position:"fixed",zIndex:"2147483002",background:"rgba(0,0,0,0.78)",color:"#fff",
        padding:"6px 10px",borderRadius:"4px",fontSize:"11px",maxWidth:"260px",
        boxShadow:"0 2px 8px rgba(0,0,0,0.35)",wordBreak:"break-all",opacity:"0"
      }).html(items.join("<br>"));
      var ind = $(".tt-sending-indicator");
      if (ind.length) {
        var r = ind[0].getBoundingClientRect();
        q.css({ left: Math.max(4, r.left - 8) + "px", top: (r.bottom + 6) + "px" });
        var qr = q[0].getBoundingClientRect();
        if (qr.right > window.innerWidth - 4) q.css({ left: (window.innerWidth - qr.width - 8) + "px" });
        if (qr.bottom > window.innerHeight - 4) q.css({ top: (r.top - qr.height - 6) + "px" });
      }
      $("body").append(q);
      // CSS transition 淡入（jQuery animate 静默失效）
      q.css({ transition: "opacity 0.12s ease" });
      void q[0].offsetWidth;
      q.css({ opacity: "1" });
    }
    function hideQueueBubble() {
      var q = $(".tt-queue-bubble");
      if (!q.length) return;
      q.css({ transition: "opacity 0.12s ease" });
      void document.body.offsetHeight;
      q.css({ opacity: "0" });
      setTimeout(function () { q.remove(); }, 120);
    }

    CB.sendChat = function () {
      var val = this.chatInput.val();
      if (!val) return origSendChat.apply(this, arguments);
      if (/^\s*\/[iu](?:\s|$)/.test(val)) return origSendChat.apply(this, arguments);
      var parsed = this._parseChat();
      // 不在此清空：等消息成功入队后再清空（拦截/私聊失败时保留用户输入）

      if (this.recipientUsernames.length > 0) {
        var self = this;
        var hasNon = hasNonAscii(parsed);
        var text;
        if (hasNon && settings.enc) {
          text = settings.fmt === "v1" ? encodeV1(parsed) : encodeV2(parsed);
        } else {
          text = parsed;
        }
        if (hasNon && settings.enc) {
          text += V2_VER;
          if (settings.sig) text += " [Chat Unblocker]";
        }
        var usernames = this.recipientUsernames.slice();
        resolveRecipients(CB, usernames, function (ok, notFound) {
          if (ok) {
            // 私聊消息也入队发送（统一队列/条纹移除/重复拦截）
            enqueueText(text);
          } else {
            var lang = settings.lang || "en";
            var isSelf = (notFound && notFound.length === 0);
            var msg = isSelf
              ? (MSG_SELF[lang] || MSG_SELF["en"])
              : (MSG_NO_RECIPIENTS[lang] || MSG_NO_RECIPIENTS["en"]);
            showChatBubble(msg, isSelf ? "#f0c040" : "#e53935", isSelf ? "#333" : "#fff");
          }
        });
        return;
      }

      if (!parsed) return origSendChat.apply(this, arguments);

      var textToSend;
      if (settings.enc && hasNonAscii(parsed)) {
        textToSend = settings.fmt === "v1" ? encodeV1(parsed) : encodeV2(parsed);
        textToSend += V2_VER;
        if (settings.sig) textToSend += " [Chat Unblocker]";
      } else {
        textToSend = parsed;
      }
      enqueueText(textToSend);
    };

    // 入队发送：拦截相邻重复，发送中可继续入队，队列顺序发送
    function enqueueText(text) {
      // 相邻重复拦截：仅拦截"正在进入队列"时与正在发送/待发末尾相同；
      // 消息发出去后即从队列移除，不再拦截；拦截时保留用户输入
      if ((_sendQueue.length > 0 && _sendQueue[_sendQueue.length - 1] === text) ||
          (_isSending && text === _lastSentText)) {
        var lang = settings.lang || "en";
        showChatBubble(DUP_MSG[lang] || DUP_MSG["en"], "#f0c040", "#333");
        return;
      }
      _sendQueue.push(text);
      // 按下回车即清空输入栏（原版行为）：不锁光标，恢复游戏原生退出方式
      // （点击空白/点击消息按钮/Esc/空输入按回车）
      if (CB.chatInput) {
        CB.chatInput.val("");
        // 还原输入框高度（同游戏原版 doReset：val("").outerHeight(16)）：
        // 游戏靠 input 事件自动增高输入框，val("") 不触发 input，不还原会残留多行高度，
        // 发送后看起来像输入框里有个换行
        try { CB.chatInput.outerHeight(16); } catch (e) {}
        // 兜底：若 keydown 默认行为已在清空后的输入框插入 \n，事件循环下一轮清掉
        setTimeout(function () {
          try {
            if (CB.chatInput && CB.chatInput.val() === "\n") CB.chatInput.val("");
          } catch (e) {}
        }, 0);
      }
      if (!_isSending) startSend();
    }

    // 从队列取一条发送；发送完成后 500ms 继续下一条（游戏 _sendChat 异步完成）
    function startSend() {
      if (_sendQueue.length === 0) {
        _isSending = false;
        _lastSentText = "";   // 队列清空：消息已发出，不再拦截重发相同内容
        hideSendingIndicator();
        return;
      }
      var text = _sendQueue.shift();
      _lastSentText = text;
      _isSending = true;
      showSendingIndicator();
      if (!_sendHooked) {
        _sendHooked = true;
        var self = CB;
        var origSend = self._sendChat;
        self._sendChat = function (t) {
          origSend.call(self, t);
          // 代码层面移除游戏发送中条纹（而非 CSS 隐藏）
          if (self.chat) self.chat.removeClass("send");
          // 消息成功发出：恢复输入框可用（不抢焦点，光标随游戏原生命理消失，恢复原生退出方式）
          if (self.chatInput) self.chatInput.prop("disabled", false);
          setTimeout(function () { startSend(); }, 500);
        };
      }
      try {
        CB._sendChat(text);
      } catch (e) {
        // 发送异常：重置状态并隐藏转圈，避免队列/指示器永久卡死
        console.warn("[TT] _sendChat error:", e);
        _isSending = false;
        _lastSentText = "";
        hideSendingIndicator();
      }
    }

    // ---- 接收 ----
    function storeRaw(raw) {
      try {
        var msgs = CB.messages;
        if (!msgs || msgs.length === 0) return;
        var lastMsg = msgs[msgs.length - 1];
        if (!lastMsg._raw) {
          lastMsg._raw = raw;
        }
      } catch (e) {}
    }

    function decodeMessage(m) {
      if (typeof m !== "string") return { decoded: null, isOld: false, isMixed: false };
      var hasV2 = isV2(m);
      var hasV1 = isV1(m);
      var decoded = null;
      var isOld = false;
      var isMixed = false;

      if (hasV2 && hasV1) {
        decoded = stripSig(decodeV1(decodeV2(m)));
        isMixed = true;
      } else if (hasV2) {
        decoded = stripSig(decodeV2(m));
      } else if (hasV1) {
        decoded = stripSig(decodeV1(m));
        isOld = true;
      }

      return { decoded: decoded, isOld: isOld, isMixed: isMixed };
    }

    function mkDec(orig, idx, label) {
      return function () {
        var m = arguments[idx];
        var raw = m;
        var result = decodeMessage(m);
        var decoded = result.decoded;
        var isOldFormat = result.isOld;
        var isMixed = result.isMixed;

        if (settings.dec && decoded) {
          var lang = settings.lang || "en";
          var label = "";
          if (isMixed) {
            label = (MIXED_LABEL[lang] || MIXED_LABEL["en"]) + " ";
          } else if (isOldFormat) {
            label = (V1_LABEL[lang] || V1_LABEL["en"]) + " ";
          }
          arguments[idx] = label + decoded;
        }
        var prevLen = CB.messages.length;
        var result = orig.apply(this, arguments);
        if (decoded) {
          if (prevLen < CB.messages.length) {
            storeRaw(raw);
          } else {
            // 消息可能被异步添加（首条消息/动画/批量场景），延迟重试确保 _raw 落位
            setTimeout(function () { storeRaw(raw); }, 50);
          }
        }
        return result;
      };
    }
    CB.addChatMessage       = mkDec(CB.addChatMessage,       1, "pub");
    CB.addGlobalChatMessage = mkDec(CB.addGlobalChatMessage, 1, "glo");
    CB.addUserChatMessage   = mkDec(CB.addUserChatMessage,   2, "prv");

    var origSys = CB.addSystemMessage;
    CB.addSystemMessage = function (p, m, u) {
      var raw = m;
      var result = decodeMessage(m);
      var decoded = result.decoded;
      var isOldFormat = result.isOld;
      var isMixed = result.isMixed;

      if (settings.dec && decoded) {
        var lang = settings.lang || "en";
        var label = "";
        if (isMixed) {
          label = (MIXED_LABEL[lang] || MIXED_LABEL["en"]) + " ";
        } else if (isOldFormat) {
          label = (V1_LABEL[lang] || V1_LABEL["en"]) + " ";
        }
        m = label + decoded;
      }
      var prevLen = CB.messages.length;
      var result = origSys.call(this, p, m, u);
      if (decoded) {
        if (prevLen < CB.messages.length) {
          storeRaw(raw);
        } else {
          // 与 mkDec 同步：异步添加时延迟重试
          setTimeout(function () { storeRaw(raw); }, 50);
        }
      }
      return result;
    };

    // ---- 复制按钮已在模块顶层初始化，此处确保标记 ----
    ensureChatMarked();
    console.log("[TT] copy menu ready (hook stage)");

    return true;
  }

  // 2026-10-09 游戏重写后：ChatBox 不再挂全局，hook 只能靠轮询等待聊天容器出现——
  // 出现时机不定（页面加载即建 / 连接服务器才建 / 挂机很久后才进局），可能远晚于页面加载。
  // 重试通道有且只有这一个轮询：hook 成功即停（此刻发送监听必已挂载，见 installDomSender），
  // 未成功则 5s 低频永久轮询、不设上限——旧版约 20 分钟后停掉，晚出现的聊天框将再也等不到
  // hook（历史唤醒事件 tt-chatbox-ready 无人派发，已删除，不再假装有"双保险"）。
  function tryHook() { return hook(); }

  var n = 0, _hookFailNoted = false;
  (function go() {
    n++;
    if (tryHook()) return;
    if (n < 150)       setTimeout(go, 200);    // 前 30 秒：高频
    else {
      // 进入长期低频：仅提示一次（聊天容器确实存在却始终 hook 失败时才记录，便于现场诊断）
      if (!_hookFailNoted && document.querySelector("#chat")) {
        _hookFailNoted = true;
        console.log("[TT] chat container present but hook never succeeded (still retrying)");
      }
      setTimeout(go, 5000);                    // 5 秒低频，长期等待（挂机后进局 / 极晚创建）
    }
  })();
})();
