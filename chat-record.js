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

  const safeColor = color => {
    if (typeof color !== "string") return "";
    const trimmed = color.trim();
    if (!trimmed || trimmed.length >= 64) return "";
    return /^(?:#[\da-f]{3,8}|(?:rgba?|hsla?)\([\d., %deg/+-]+\)|[a-z]{3,24})$/i.test(trimmed) &&
      !/^(?:inherit|initial|unset|revert|revert-layer|currentcolor|transparent|none)$/i.test(trimmed) &&
      CSS.supports("color", trimmed) ? trimmed : "";
  };

  function visualNode(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.namespaceURI === "http://www.w3.org/2000/svg" && !/^(?:text|tspan)$/i.test(el.localName)) {
      const child = [...el.querySelectorAll("text, tspan")].find(fillLayer);
      if (child) return child;
    }
    return el;
  }

  function svgSiblingStroke(node, row) {
    if (!row || node.namespaceURI !== "http://www.w3.org/2000/svg") return "";
    const text = node.textContent;
    const strokes = [...row.querySelectorAll('text[fill="none"], [class*="Stroke"]')];
    const match = strokes.find(el => el.textContent === text && (el.getAttribute("stroke") || el.style?.stroke)) ||
      strokes.find(el => el.getAttribute("stroke") || el.style?.stroke);
    if (!match) return "";
    const raw = match.style?.stroke || match.getAttribute("stroke") || "";
    return safeColor(raw) || (match.isConnected ? safeColor(getComputedStyle(match).stroke) : "");
  }

  function extractColors(el, row, allowComputedHtml = false) {
    const node = visualNode(el);
    if (!node) return {};
    const isSvg = node.namespaceURI === "http://www.w3.org/2000/svg";
    let color = safeColor(isSvg ? (node.style?.fill || node.getAttribute("fill") || "") : (node.style?.color || node.getAttribute("color") || ""));
    let stroke = safeColor(node.style?.getPropertyValue("--stroke-colour") || "");
    if (node.isConnected && (isSvg || allowComputedHtml) && (!color || !stroke)) {
      try {
        const cs = getComputedStyle(node);
        if (!color) color = safeColor(isSvg ? cs.fill : cs.color);
        if (!stroke) stroke = safeColor(cs.getPropertyValue("--stroke-colour"));
      } catch {}
    }
    if (!stroke && isSvg) stroke = svgSiblingStroke(node, row);
    return { ...(color ? { color } : {}), ...(stroke ? { stroke } : {}) };
  }

  function nativeNames(row) {
    if (row.hasAttribute("data-tt-cached")) return [];
    const seen = new Set();
    return [...row.querySelectorAll(username)].filter(el => {
      if (!fillLayer(el) || el.parentElement?.closest(username) || seen.has(el)) return false;
      seen.add(el);
      return true;
    }).slice(0, 16).flatMap(el => {
      const id = el.dataset.playerId || el.dataset.ttDisplayId || "";
      const text = el.textContent;
      if (id && !/^[a-z0-9_-]{1,128}$/i.test(id)) return [];
      if (text.length > 128) return [];
      const colors = extractColors(el, row, true);
      return [{ id, text, ...colors }];
    });
  }

  function extractSystemParts(row) {
    const parts = [];
    function pushText(text, colors) {
      if (!text) return;
      const last = parts.at(-1);
      if (last && last.kind === "text" && (last.color || "") === (colors.color || "") &&
          (last.stroke || "") === (colors.stroke || "")) {
        last.text += text;
      } else {
        parts.push({ kind: "text", text, ...colors });
      }
    }
    function walk(node, inherited) {
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          pushText(child.textContent, inherited);
          continue;
        }
        if (child.nodeType !== Node.ELEMENT_NODE || child.matches(".tt-row-highlight, .tt-row-lower")) continue;
        if (child.matches("br")) { parts.push({ kind: "break" }); continue; }
        if (!fillLayer(child)) continue;
        if (child.matches(username)) {
          const id = child.dataset.playerId || child.dataset.ttDisplayId || "";
          const validId = /^[a-z0-9_-]{1,128}$/i.test(id) ? id : "";
          const colors = extractColors(child, row, true);
          parts.push({
            kind: "name",
            text: child.textContent.slice(0, 128),
            ...(validId ? { id: validId } : {}),
            ...colors
          });
          continue;
        }
        const own = extractColors(child, row, child.matches(".systemText, .messageText"));
        const nextInherited = {
          ...(own.color ? { color: own.color } : inherited.color ? { color: inherited.color } : {}),
          ...(own.stroke ? { stroke: own.stroke } : inherited.stroke ? { stroke: inherited.stroke } : {})
        };
        if (child.childNodes.length && child.namespaceURI !== "http://www.w3.org/2000/svg") {
          walk(child, nextInherited);
        } else {
          pushText(child.textContent, nextInherited);
        }
      }
    }
    walk(row, {});
    return parts;
  }

  function fromRow(row, skipColors = false) {
    const info = identity(row);
    const words = [...row.querySelectorAll("text")].filter(el => fillLayer(el) && !el.matches(username) && !el.closest(username));
    let text, textColor = "", textStroke = "", textParts = [], parts = [];
    if (words.length) {
      words.sort((a, b) => (+a.getAttribute("y") - +b.getAttribute("y")) || (+a.getAttribute("x") - +b.getAttribute("x")));
      text = words.reduce((out, word) => {
        const part = word.textContent;
        if (!part) return out;
        const joined = word.hasAttribute("data-tt-join") || eastAsian.test(out.slice(-1)) && eastAsian.test(part[0]);
        return out + (out && !joined ? " " : "") + part;
      }, "");
      if (!skipColors) {
        const firstColors = extractColors(words[0], row, true);
        textColor = firstColors.color || "";
        textStroke = firstColors.stroke || "";
      }
    } else if (info.system) {
      if (skipColors) {
        const body = row.querySelector(".messageText, .systemText");
        text = body ? body.textContent : row.textContent;
      } else {
        parts = extractSystemParts(row);
        const sysEl = [...row.querySelectorAll(systemText)].find(fillLayer);
        if (sysEl) {
          const sysColors = extractColors(sysEl, row, false);
          textColor = sysColors.color || "";
          textStroke = sysColors.stroke || "";
        }
        text = parts.map(part => part.kind === "break" ? " " : part.text).join("");
        if (!text) {
          const body = row.querySelector(".messageText, .systemText");
          text = body ? body.textContent : row.textContent;
        }
      }
    } else {
      const textEls = [...row.querySelectorAll('.messageText, [class*="messageText" i]')].filter(el => fillLayer(el) && !el.parentElement?.closest('.messageText, [class*="messageText" i]'));
      if (textEls.length) {
        text = textEls.map(node => node.textContent).join("");
        if (!skipColors) {
          const styled = textEls.map(node => ({ text: node.textContent, ...extractColors(node, row, false) }));
          const firstStyled = styled.find(item => item.color || item.stroke);
          if (firstStyled) {
            textColor = firstStyled.color || "";
            textStroke = firstStyled.stroke || "";
          }
          const multiStyled = styled.length > 1 && styled.some(item =>
            (item.color || "") !== textColor || (item.stroke || "") !== textStroke);
          if (multiStyled) textParts = styled;
        }
      } else {
        const clone = row.cloneNode(true);
        clone.querySelectorAll(username + ", .tt-row-highlight, .tt-row-lower").forEach(el => el.remove());
        text = clone.textContent;
      }
    }
    const cleanParts = !skipColors && info.system && parts.some(part => part.kind === "name" || part.color || part.stroke || part.kind === "break")
      ? parts.slice(0, 48) : [];
    return {
      ...info,
      nativeNames: skipColors ? [] : nativeNames(row),
      ...(textColor ? { textColor } : {}),
      ...(textStroke ? { textStroke } : {}),
      ...(textParts.length ? { textParts } : {}),
      ...(cleanParts.length ? { parts: cleanParts } : {}),
      text: whitespace(text || "")
    };
  }

  function applyColorAttrs(el, color, stroke, markOriginal = false) {
    if (safeColor(color)) {
      el.style.color = color;
      if (markOriginal) el.setAttribute("data-tt-original-color", "");
    }
    if (safeColor(stroke)) el.style.setProperty("--stroke-colour", stroke);
  }

  function createNameSpan(entry, message) {
    const name = document.createElement("span");
    name.className = "username";
    const label = senderName(entry.text || "");
    const punctuation = (entry.text || "").trim().match(/(?:\s+@|[:,：])+$/u)?.[0] ?? "";
    name.textContent = label + punctuation;
    applyColorAttrs(name, entry.color, entry.stroke, !entry.colorFromPlayer);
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
    return name;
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
    if (message.system && Array.isArray(message.parts) && message.parts.length) {
      for (const part of message.parts) {
        if (part.kind === "break") {
          row.append(document.createElement("br"));
        } else if (part.kind === "name") {
          row.append(createNameSpan(part, message));
        } else if (part.text) {
          const span = document.createElement("span");
          span.className = "systemText";
          span.textContent = part.text;
          applyColorAttrs(span, part.color || message.textColor, part.stroke || message.textStroke);
          row.append(span);
        }
      }
      return row;
    }
    if (message.sender) {
      const names = message.nativeNames?.length ? message.nativeNames : [
        { id: message.displayId, text: senderName(message.sender) + ":" }
      ];
      for (const entry of names) {
        row.append(createNameSpan(entry, message), " ");
      }
    }
    if (!message.system && Array.isArray(message.textParts) && message.textParts.length) {
      for (const part of message.textParts) {
        const text = document.createElement("span");
        text.className = "messageText";
        text.textContent = part.text || "";
        applyColorAttrs(text, part.color || message.textColor, part.stroke || message.textStroke);
        row.append(text);
      }
      return row;
    }
    const text = document.createElement("span");
    text.className = message.system ? "systemText" : "messageText";
    text.textContent = message.text;
    applyColorAttrs(text, message.textColor, message.textStroke);
    row.append(text);
    return row;
  }

  return { username, safeColor, mentionName, senderElement, identity, fromRow, read, create, fingerprint: message => JSON.stringify([message.system, message.displayId || (mentionName(message.sender) || message.sender), message.text]) };
})();
