/* Shared between isolated chat tools and the extension popup. */
globalThis.TTChatRecord = (() => {
  const username = '.username, [class*="messageUsername"]';
  const systemText = '.systemText, .systemMessage, [class*="systemText" i], [class*="messageSystem" i]';
  const whitespace = value => value.replace(/\s+/g, " ").trim();
  const fillLayer = el => el.getAttribute("fill") !== "none" && !el.getAttribute("class")?.includes("Stroke");
  const eastAsian = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]/;

  function senderName(text) {
    return whitespace(text).replace(/(?:\s+@|[:,：])+$/u, "");
  }

  function mentionName(text) {
    const display = senderName(text);
    const name = /^×\s+(.+?)\s+×$/u.exec(display)?.[1] ?? display;
    return /^[^\s@#/:,<>×\p{C}]+$/u.test(name) ? name : "";
  }

  function missingName(text) {
    return /^(?:[×✕✖]\s*){3}$/u.test(senderName(text));
  }

  function senderElement(row) {
    return [...row.querySelectorAll(username)].find(el => fillLayer(el) && !el.parentElement?.closest(username));
  }

  function identity(row) {
    const user = senderElement(row);
    const sender = senderName(user?.textContent || "");
    const system = row.matches(systemText) || !!row.querySelector(systemText);
    const foreign = !system && !!user?.closest(".foreign, [data-tt-foreign]");
    const self = !system && (!!user?.closest(".self, .own, [data-current-user], [data-tt-self]") ||
      !!user?.matches(".username[data-player-id]:not(.foreign)") && !row.classList.contains("reportable"));
    return { sender: system ? "" : sender, displayId: !system && (user?.dataset.playerId || user?.dataset.ttDisplayId) || "", system, foreign, self };
  }

  const safeColor = color => typeof color === "string" && color.length < 40 &&
    /^(?:#[\da-f]{3,8}|rgba?\([\d., %]+\))$/i.test(color) && CSS.supports("color", color) ? color : "";

  function nativeNames(row) {
    if (row.hasAttribute("data-tt-cached")) return [];
    return [...row.querySelectorAll(".username[data-player-id]")].slice(0, 16).flatMap(el => {
      const id = el.dataset.playerId;
      const text = el.textContent;
      const color = safeColor(el.style.color);
      const stroke = safeColor(el.style.getPropertyValue("--stroke-colour").trim());
      return /^[a-z0-9_-]{1,128}$/i.test(id) && text.length <= 128 ? [{
        id, text, ...(color ? { color } : {}), ...(stroke ? { stroke } : {})
      }] : [];
    });
  }

  function fromRow(row) {
    const info = identity(row);
    const words = [...row.querySelectorAll("text")].filter(el => fillLayer(el) && !el.matches(username) && !el.closest(username));
    let text;
    if (words.length) {
      words.sort((a, b) => (+a.getAttribute("y") - +b.getAttribute("y")) || (+a.getAttribute("x") - +b.getAttribute("x")));
      text = words.reduce((out, word) => {
        const part = word.textContent;
        if (!part) return out;
        const joined = word.hasAttribute("data-tt-join") || eastAsian.test(out.slice(-1)) && eastAsian.test(part[0]);
        return out + (out && !joined ? " " : "") + part;
      }, "");
    } else {
      const body = row.querySelector(".messageText, .systemText");
      if (body) {
        text = !info.system && body.matches(".messageText") ?
          [...row.querySelectorAll(".messageText")].map(node => node.textContent).join("") : body.textContent;
      } else {
        const clone = row.cloneNode(true);
        clone.querySelectorAll(username + ", .tt-row-highlight, .tt-row-lower").forEach(el => el.remove());
        text = clone.textContent;
      }
    }
    return { ...info, nativeNames: nativeNames(row), text: whitespace(text || "") };
  }

  function read(record) {
    if (typeof record.text === "string") {
      const sender = senderName(typeof record.sender === "string" ? record.sender : "");
      return sender === record.sender ? record : { ...record, sender };
    }
    // A template is inert. Legacy markup is reduced to text and never attached.
    const template = document.createElement("template");
    template.innerHTML = typeof record.html === "string" ? record.html : "";
    return fromRow(template.content.firstElementChild || document.createElement("div"));
  }

  function create(record) {
    const message = read(record);
    const row = document.createElement("div");
    row.className = "chatMessage";
    row.dataset.ttCached = "1";
    if (message.sender) {
      const names = message.nativeNames?.length ? message.nativeNames : [
        { id: message.displayId, text: senderName(message.sender) + ":" }
      ];
      for (const entry of names) {
        const name = document.createElement("span");
        name.className = "username";
        const label = senderName(entry.text);
        const punctuation = entry.text.trim().match(/(?:\s+@|[:,：])+$/u)?.[0] ?? "";
        name.textContent = label + punctuation;
        if (safeColor(entry.color)) {
          name.style.color = entry.color;
          if (!entry.colorFromPlayer) name.setAttribute("data-tt-original-color", "");
        }
        if (safeColor(entry.stroke)) name.style.setProperty("--stroke-colour", entry.stroke);
        const hasId = /^[a-z0-9_-]{1,128}$/i.test(entry.id || "");
        if (hasId) {
          name.dataset.ttWhisperId = entry.id;
          name.dataset.ttDisplayId = entry.id;
        }
        if (!message.self && missingName(label)) {
          name.setAttribute("data-tt-history-missing-name", "");
          name.setAttribute("role", "button");
          name.tabIndex = 0;
        } else if (!hasId && !message.system && !message.self && !message.nativeNames?.length &&
                   mentionName(entry.text)) {
          // Legacy cache may only have the displayed sender. Never use message body text.
          name.setAttribute("data-tt-history-visible-name", "");
        }
        row.append(name, " ");
      }
    }
    const text = document.createElement("span");
    text.className = message.system ? "systemText" : "messageText";
    text.textContent = message.text;
    row.append(text);
    return row;
  }

  return { username, safeColor, mentionName, senderElement, identity, fromRow, read, create, fingerprint: message => JSON.stringify([message.system, message.displayId || (mentionName(message.sender) || message.sender), message.text]) };
})();
