// bridge.js — ISOLATED world, has chrome.storage access
// 桥接脚本：隔离世界，有 chrome.storage 权限，通过 postMessage 与主世界通信
(function () {
  "use strict";

  var initKeys = ["signatureEnabled", "encodeEnabled", "decodeEnabled", "format", "lang",
    "versionEnabled", "mirrorEnabled", "reverseChat", "copyDirLabel", "barAlways", "chatBubblePosition", "chatPanelSize", "uiTheme"];

  function send(msg) {
    window.postMessage({ source: "tt-bridge", data: msg }, "*");
  }

  function applyTheme(value) {
    var theme = value === "light" ? "light" : "dark";
    try { localStorage.setItem("tt-theme", theme); } catch (e) {}
    try { if (document.documentElement) document.documentElement.dataset.ttTheme = theme; } catch (e) {}
    return theme;
  }

  // 同步默认值：防止 content.js 在异步回调前读取不到值
  var _mirWasNull = false;
  try { if (localStorage.getItem("tt-mir") === null) { localStorage.setItem("tt-mir", "1"); _mirWasNull = true; } } catch (e) {}
  try { if (localStorage.getItem("tt-lang") === null) localStorage.setItem("tt-lang", "en"); } catch (e) {}
  try { applyTheme(localStorage.getItem("tt-theme")); } catch (e) {}

  // 初始加载 → 发送给 MAIN world
  function sendInit(d = {}) {
    var mir = d.mirrorEnabled !== undefined ? d.mirrorEnabled : true;
    try { localStorage.setItem("tt-mir", mir ? "1" : "0"); } catch (e) {}
    var lang = d.lang || "en";
    try { localStorage.setItem("tt-lang", lang); } catch (e) {}
    var theme = applyTheme(d.uiTheme);
    // 刷新后清除待处理标记，popup 不再显示刷新提示
    if (location.hostname === "cdn.tanktrouble.com" || location.hostname === "beta.tanktrouble.com") chrome.storage.local.remove("_mirPendingFrom");
    // 首次访问镜像站且实际应关闭 → 刷新一次确保 content.js 读到正确值
    if (_mirWasNull && !mir && (location.hostname === "cdn.tanktrouble.com" || location.hostname === "beta.tanktrouble.com")) {
      location.reload();
      return;
    }
    send({
      type: "init",
      sig: d.signatureEnabled !== undefined ? d.signatureEnabled : true,
      // 编码默认关闭：官网已原生支持多语言聊天
      enc: d.encodeEnabled !== undefined ? d.encodeEnabled : false,
      // 解码默认开启：只负责把 ~XXXX / \uXXXX 显示成可读文字
      dec: d.decodeEnabled !== undefined ? d.decodeEnabled : true,
      fmt: d.format || "v2",
      lang: lang,
      theme: theme,
      ver: d.versionEnabled !== undefined ? d.versionEnabled : true,
      mir: mir,
      rev: d.reverseChat !== undefined ? d.reverseChat : false,
      cdir: d.copyDirLabel !== undefined ? d.copyDirLabel : true,
      barAlways: d.barAlways !== undefined ? d.barAlways : false,
      position: d.chatBubblePosition,
      panelSize: d.chatPanelSize
    });
  }
  chrome.storage.local.get(initKeys, sendInit);

  // 响应 content.js 的主动请求：若首次 init 因时序被错过，这里补发
  // 注意 content.js 在 MAIN world，postMessage 跨世界可见，此监听器能稳定收到
  window.addEventListener("message", function (e) {
    if (e.source !== window || e.origin !== location.origin || e.data?.source !== "tt-content") return;
    var d = e.data.data;
    if (!d) return;
    if (d.type === "request-init") {
      chrome.storage.local.get(initKeys, sendInit);
      return;
    }
    if (d.type === "rev-ack") {
      // content.js 应用完反向开关后回报**实际 DOM 状态**。popup 靠它判断"开关到底生效没有"：
      // 扩展被重载/更新后，页面里这份 bridge 会失联（chrome API 全抛错），此时点开关等于
      // 石沉大海 —— 用户看到的就是"关掉没反应"，控制台只剩一句没头没尾的 lastError。
      try { chrome.storage.local.set({ _revAck: { v: !!d.v, t: Date.now() } }); } catch (e) {}
      return;
    }

  });

  chrome.storage.onChanged.addListener(function (c) {
    if (c.signatureEnabled) send({ type: "sig", value: c.signatureEnabled.newValue });
    if (c.encodeEnabled) send({ type: "enc", value: c.encodeEnabled.newValue });
    if (c.decodeEnabled) send({ type: "dec", value: c.decodeEnabled.newValue });
    if (c.format) send({ type: "fmt", value: c.format.newValue });
    if (c.lang) { var nextLang = c.lang.newValue || "en"; try { localStorage.setItem("tt-lang", nextLang); } catch (e) {} send({ type: "lang", value: nextLang }); }
    if (c.uiTheme) { send({ type: "theme", value: applyTheme(c.uiTheme.newValue) }); }
    if (c.versionEnabled) send({ type: "ver", value: c.versionEnabled.newValue });
    if (c.mirrorEnabled) { try { localStorage.setItem("tt-mir", c.mirrorEnabled.newValue ? "1" : "0"); } catch (e) {} send({ type: "mir", value: c.mirrorEnabled.newValue }); }
    if (c.reverseChat) send({ type: "rev", value: c.reverseChat.newValue });
    if (c.copyDirLabel) send({ type: "cdir", value: c.copyDirLabel.newValue });
    if (c.barAlways) send({ type: "bar", value: c.barAlways.newValue });
    if (c.chatBubblePosition) send({ type: "chat-position", value: c.chatBubblePosition.newValue });
    if (c.chatPanelSize) send({ type: "chat-panel-size", value: c.chatPanelSize.newValue });
    if (c._resetRequest && c._resetRequest.newValue) {
      send({ type: "reset" });
    }
  });
})();
