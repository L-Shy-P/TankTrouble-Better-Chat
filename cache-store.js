const safeCachedColor = color => {
  if (typeof color !== "string") return false;
  const trimmed = color.trim();
  return trimmed.length > 0 && trimmed.length < 64 &&
    /^(?:#[\da-f]{3,8}|(?:rgba?|hsla?)\([\d., %deg/+-]+\)|[a-z]{3,24})$/i.test(trimmed) &&
    !/^(?:inherit|initial|unset|revert|revert-layer|currentcolor|transparent)$/i.test(trimmed);
};
"use strict";

const storage = chrome.storage.local;
const liveIndex = "ttc:index";
const trashIndex = "ttc:trash:index";
const livePrefix = "ttc:d:";
const trashPrefix = "ttc:trash:d:";
const paletteKey = site => "ttc:player-colors:" + site;
const playerId = id => typeof id === "string" && /^[a-z0-9_-]{1,128}$/i.test(id);
function collectColors(palette, rows, site) {
  let changed = false;
  for (const row of rows) {
    if ((row.site || "https://tanktrouble.com") !== site) continue;
    for (const name of row.nativeNames || []) {
      if (!playerId(name.id) || !safeCachedColor(name.color)) continue;
      const id = "p:" + name.id;
      const before = palette[id];
      if (before && before.t > row.t) continue;
      const stroke = safeCachedColor(name.stroke) ? name.stroke : "";
      if (before?.color === name.color && before.stroke === stroke && before.t === row.t) continue;
      palette[id] = { color: name.color, stroke, t: row.t };
      changed = true;
    }
  }
  return changed;
}
function capPalette(palette) {
  const keys = Object.keys(palette);
  if (keys.length <= 4096) return palette;
  return Object.fromEntries(Object.entries(palette).sort((a,b)=>b[1].t-a[1].t).slice(0,4096));
}
async function loadPalette(site, data, index) {
  const key = paletteKey(site);
  const loaded = data[key];
  if (loaded?.v === 1) return loaded.colors || {};
  const colors = {};
  // Recover colors recorded before the per-player index existed. Read one
  // day at a time and never touch the trash or rewrite historical shards.
  for (const date of Object.keys(index.days).sort().reverse()) {
    const shard = livePrefix + date;
    collectColors(colors, (await storage.get(shard))[shard]?.msgs || [], site);
    if (Object.keys(colors).length >= 4096) break;
  }
  const bounded = capPalette(colors);
  await storage.set({ [key]: { v: 1, colors: bounded } });
  return bounded;
}
const validDay = /^\d{4}-\d{2}-\d{2}$/;
let queue = Promise.resolve();

function dayOf(t) {
  const date = new Date(t);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")].join("-");
}

function indexOf(data, key) {
  return data[key] || { v: 1, days: {} };
}

function ordered(day) {
  return (day?.msgs || []).map((row, i) => ({
    ...row, order: Number.isInteger(row.order) ? row.order : i
  })).sort((a, b) => a.t - b.t || a.order - b.order);
}

function updateDay(out, index, key, date, rows) {
  const shard = { v: 1, msgs: rows };
  out[key] = shard;
  index.days[date] = { n: rows.length, bytes: new TextEncoder().encode(JSON.stringify(shard)).length };
}

function sanitizeStyledPart(part) {
  if (!part || typeof part !== "object") return null;
  const kind = part.kind === "name" || part.kind === "break" ? part.kind : "text";
  if (kind === "break") return { kind };
  if (typeof part.text !== "string") return null;
  const text = part.text.slice(0, 4096);
  const color = safeCachedColor(part.color) ? part.color.trim() : "";
  const stroke = safeCachedColor(part.stroke) ? part.stroke.trim() : "";
  const id = kind === "name" && playerId(part.id) ? part.id : "";
  return {
    kind, text,
    ...(id ? { id } : {}),
    ...(color ? { color } : {}),
    ...(stroke ? { stroke } : {})
  };
}

function sanitizeStyledList(list, max = 32) {
  if (!Array.isArray(list) || !list.length) return [];
  const out = [];
  for (const item of list.slice(0, max)) {
    const clean = sanitizeStyledPart(item);
    if (clean) out.push(clean);
  }
  return out;
}

// Amend the exact same stored row when official markup arrives in stages.
function mergeIdentity(row, update) {
  const masked = value => !value || /^(?:[×✕✖]\s*){3}(?:\s*[@:,：])?$/u.test(value.trim()) ||
    /^<ERROR>(?:\s*[@:,：])?$/i.test(value.trim());
  const decorate = value => /^×\s+[^\s×]+\s+×/u.test(value);
  const strongest = (before, after) => masked(after) && !masked(before) || decorate(before || "") && !decorate(after || "")
    ? before : after || before;
  const saved = row.nativeNames || [];
  const current = update.nativeNames || [];
  // Keep current sender/recipient order. Preserve previously observed names
  // only on an exact player-ID match within this same message.
  const names = current.length ? current.map(name => {
    const old = name.id ? saved.find(entry => entry.id === name.id) : saved.find(entry => !entry.id && entry.text === name.text);
    return old ? { ...old, ...name, text: strongest(old.text, name.text) } : name;
  }) : saved;
  if (current.length && current[0].id && current[0].id === update.displayId && masked(current[0].text) &&
      !masked(update.sender) && current[0].text !== update.sender) {
    const suffix = current[0].text.match(/(?:\s+@|[:,：])+$/u)?.[0] ?? "";
    names[0] = { ...names[0], text: update.sender + suffix };
  }
  const textColor = safeCachedColor(update.textColor) ? update.textColor : (safeCachedColor(row.textColor) ? row.textColor : "");
  const textStroke = safeCachedColor(update.textStroke) ? update.textStroke : (safeCachedColor(row.textStroke) ? row.textStroke : "");
  const textParts = update.textParts?.length ? update.textParts : row.textParts;
  const parts = update.parts?.length ? update.parts.map((part, idx) => {
    const old = row.parts?.[idx];
    if (part.kind === "name" && old?.kind === "name" && (!part.id || !old.id || part.id === old.id)) {
      return {
        ...old, ...part,
        text: strongest(old.text, part.text),
        ...(safeCachedColor(part.color) ? { color: part.color } : safeCachedColor(old.color) ? { color: old.color } : {}),
        ...(safeCachedColor(part.stroke) ? { stroke: part.stroke } : safeCachedColor(old.stroke) ? { stroke: old.stroke } : {})
      };
    }
    return part;
  }) : row.parts;
  return { ...row, sender: strongest(row.sender, update.sender),
    displayId: update.displayId || row.displayId, nativeNames: names,
    ...(textColor ? { textColor } : {}), ...(textStroke ? { textStroke } : {}),
    ...(textParts?.length ? { textParts } : {}), ...(parts?.length ? { parts } : {}),
    self: row.self || update.self, foreign: row.foreign || update.foreign };
}

async function addRows(site, input) {
  if ((await storage.get("cacheEnabled")).cacheEnabled === false) return;
  const days = new Map();
  for (const row of Array.isArray(input) ? input.slice(0, 200) : []) {
    if (!row || !Number.isSafeInteger(row.t) || row.t < 0 || row.t > Date.now() + 60000 ||
        typeof row.id !== "string" || row.id.length > 80 || typeof row.text !== "string" || !row.text.trim()) continue;
    const date = dayOf(row.t);
    if (!days.has(date)) days.set(date, []);
    const textColor = safeCachedColor(row.textColor) ? row.textColor.trim() : "";
    const textStroke = safeCachedColor(row.textStroke) ? row.textStroke.trim() : "";
    const textParts = sanitizeStyledList(row.textParts, 32);
    const parts = sanitizeStyledList(row.parts, 48);
    days.get(date).push({
      id: row.id, t: row.t, site, text: row.text.slice(0, 4096),
      sender: typeof row.sender === "string" ? row.sender.slice(0, 128) : "",
      displayId: typeof row.displayId === "string" ? row.displayId.slice(0,128) : "",
      nativeNames: Array.isArray(row.nativeNames) ? row.nativeNames.slice(0,16).filter(name =>
        name && (typeof name.id === "string" ? (!name.id || playerId(name.id)) : name.id == null) &&
        typeof name.text === "string" && name.text.length <= 128
      ).map(({ id, text, color, stroke }) => ({
        id: typeof id === "string" ? id : "",
        text,
        ...(safeCachedColor(color) ? { color: color.trim() } : {}),
        ...(safeCachedColor(stroke) ? { stroke: stroke.trim() } : {})
      })) : [],
      ...(textColor ? { textColor } : {}),
      ...(textStroke ? { textStroke } : {}),
      ...(textParts.length ? { textParts } : {}),
      ...(parts.length ? { parts } : {}),
      system: row.system === true, foreign: row.foreign === true, self: row.self === true
    });
  }
  if (!days.size) return;
  const colorKey = paletteKey(site);
  const data = await storage.get([liveIndex, colorKey, ...[...days.keys()].map(date => livePrefix + date)]);
  const index = indexOf(data, liveIndex);
  const out = { [liveIndex]: index };
  const palette = await loadPalette(site, data, index);
  let paletteChanged = false;
  for (const [date, incoming] of days) {
    const key = livePrefix + date;
    const rows = ordered(data[key]);
    const ids = new Map(rows.map((row, index) => [row.id, index]));
    let order = rows.reduce((max, row) => Math.max(max, row.order), -1) + 1;
    for (const row of incoming) {
      const i = ids.get(row.id);
      if (i !== undefined) {
        if (rows[i].site === row.site) rows[i] = mergeIdentity(rows[i], row);
      } else {
        ids.set(row.id, rows.length);
        rows.push({ ...row, order: order++ });
      }
    }
    if (collectColors(palette, incoming, site)) paletteChanged = true;
    rows.sort((a, b) => a.t - b.t || a.order - b.order);
    updateDay(out, index, key, date, rows);
  }
  if (paletteChanged) out[colorKey] = { v: 1, colors: capPalette(palette) };
  await storage.set(out);
}

async function listRows(site, cursor, limit) {
  const data = await storage.get([liveIndex, "cacheEnabled", paletteKey(site)]);
  if (data.cacheEnabled === false) return { rows: [], cursor: null, more: false };
  const index = indexOf(data, liveIndex);
  const size = Math.max(1, Math.min(200, Number(limit) || 50));
  const before = cursor && Number.isSafeInteger(cursor.t) ? cursor.t : Date.now();
  const beforeOrder = cursor && Number.isInteger(cursor.order) ? cursor.order : -1;
  const days = Object.keys(index.days).filter(date => date <= dayOf(before)).sort().reverse();
  const result = [];
  for (const date of days) {
    const key = livePrefix + date;
    const rows = ordered((await storage.get(key))[key]);
    for (let i = rows.length - 1; i >= 0 && result.length <= size; i--) {
      const row = rows[i];
      if ((row.site || "https://tanktrouble.com") !== site) continue;
      if (row.t < before || (row.t === before && row.order < beforeOrder)) result.push(row);
    }
    if (result.length > size) break;
  }
  const colors = await loadPalette(site, data, index);
  const rows = result.slice(0, size).map(row => {
    const names = row.nativeNames?.length ? row.nativeNames :
      playerId(row.displayId) && row.sender ? [{ id: row.displayId, text: row.sender + ":" }] : [];
    const parts = Array.isArray(row.parts) ? row.parts.map(part => {
      if (part?.kind !== "name" || !playerId(part.id)) return part;
      const fallback = colors["p:" + part.id];
      if (safeCachedColor(part.color) || !safeCachedColor(fallback?.color)) return part;
      return { ...part, color: fallback.color, stroke: fallback.stroke, colorFromPlayer: true };
    }) : undefined;
    return { ...row, ...(parts ? { parts } : {}), nativeNames: names.map(name => {
      const fallback = name.id ? colors["p:" + name.id] : null;
      if (safeCachedColor(name.color) || !safeCachedColor(fallback?.color)) return name;
      return { ...name, color: fallback.color, stroke: fallback.stroke, colorFromPlayer: true };
    }) };
  });
  const last = rows.at(-1);
  return { rows, cursor: last ? { t: last.t, order: last.order } : null, more: result.length > size };
}

async function transferDay(date, restore) {
  if (!validDay.test(date)) return;
  const fromIndex = restore ? trashIndex : liveIndex;
  const toIndex = restore ? liveIndex : trashIndex;
  const from = (restore ? trashPrefix : livePrefix) + date;
  const to = (restore ? livePrefix : trashPrefix) + date;
  const data = await storage.get([fromIndex, toIndex, from, to]);
  if (!data[from]) return;
  const index = indexOf(data, fromIndex);
  const target = indexOf(data, toIndex);
  const rows = ordered(data[to]);
  const ids = new Set(rows.map(row => row.id || row.fp + "|" + row.t));
  let order = rows.reduce((max, row) => Math.max(max, row.order), -1) + 1;
  for (const row of ordered(data[from])) {
    const id = row.id || row.fp + "|" + row.t;
    if (ids.has(id)) continue;
    ids.add(id);
    rows.push({ ...row, order: order++ });
  }
  delete index.days[date];
  const out = { [fromIndex]: index, [toIndex]: target };
  updateDay(out, target, to, date, rows.sort((a, b) => a.t - b.t || a.order - b.order));
  await storage.set(out);
  await storage.remove(from);
}

async function cleanOldDays() {
  const data = await storage.get([liveIndex, "cacheKeep"]);
  if (!Number.isInteger(data.cacheKeep) || data.cacheKeep <= 0) return;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - data.cacheKeep);
  for (const date of Object.keys(indexOf(data, liveIndex).days)) {
    if (date < dayOf(+cutoff)) await transferDay(date, false);
  }
}

async function removeTrash(date) {
  const index = indexOf(await storage.get(trashIndex), trashIndex);
  if (date && !validDay.test(date)) return;
  const days = date ? [date] : Object.keys(index.days);
  for (const day of days) delete index.days[day];
  await storage.set({ [trashIndex]: index });
  await storage.remove(days.map(day => trashPrefix + day));
}

async function importHistoryBackup(payload) {
  if (!payload || typeof payload !== "object") throw new Error("Invalid backup");
  const out = {};
  const nextLive = { v: 1, days: {} };
  const nextTrash = { v: 1, days: {} };
  if (payload.live && typeof payload.live === "object") {
    for (const [date, shard] of Object.entries(payload.live)) {
      if (!validDay.test(date) || !Array.isArray(shard?.msgs)) continue;
      const rows = ordered({ msgs: shard.msgs });
      updateDay(out, nextLive, livePrefix + date, date, rows);
    }
  }
  if (payload.trash && typeof payload.trash === "object") {
    for (const [date, shard] of Object.entries(payload.trash)) {
      if (!validDay.test(date) || !Array.isArray(shard?.msgs)) continue;
      const rows = ordered({ msgs: shard.msgs });
      updateDay(out, nextTrash, trashPrefix + date, date, rows);
    }
  }
  const existingKeys = typeof storage.getKeys === "function" ? await storage.getKeys() : Object.keys(await storage.get(null));
  const stale = existingKeys.filter(k =>
    k === liveIndex || k === trashIndex || k.startsWith(livePrefix) || k.startsWith(trashPrefix) ||
    k.startsWith("ttc:player-colors:") || k.startsWith("ttChatDraft:")
  );
  if (stale.length) await storage.remove(stale);
  out[liveIndex] = nextLive;
  out[trashIndex] = nextTrash;
  if (payload.palettes && typeof payload.palettes === "object") {
    for (const [k, v] of Object.entries(payload.palettes)) {
      if (k.startsWith("ttc:player-colors:") && v?.v === 1 && v.colors && typeof v.colors === "object") {
        out[k] = { v: 1, colors: capPalette(v.colors) };
      }
    }
  }
  if (payload.drafts && typeof payload.drafts === "object") {
    for (const [k, v] of Object.entries(payload.drafts)) {
      if (k.startsWith("ttChatDraft:") && typeof v === "string" && v.length <= 65536) out[k] = v;
    }
  }
  await storage.set(out);
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message?.channel !== "tt-history") return;
  const popupUrl = chrome.runtime.getURL("popup.html");
  const popup = sender.url === popupUrl ||
    !!(sender.url && (sender.url.startsWith(popupUrl + "?") || sender.url.startsWith(popupUrl + "#")));
  let site;
  try {
    const url = new URL(sender.url);
    if (/^https?:$/.test(url.protocol) && /^(?:[\w-]+\.)*tanktrouble\.com$/i.test(url.hostname)) site = url.origin;
  } catch (error) { return; }
  const action = message.action;
  if (!(site && ["add", "list"].includes(action)) &&
      !(popup && ["trash", "restore", "purge", "empty", "clear", "clean", "importBackup"].includes(action))) return;

  const job = queue.then(async () => {
    switch (action) {
      case "add": await addRows(site, message.rows); await cleanOldDays(); return;
      case "list": await cleanOldDays(); return listRows(site, message.cursor, message.limit);
      case "trash": return transferDay(message.date, false);
      case "restore": return transferDay(message.date, true);
      case "purge": return removeTrash(message.date);
      case "empty": return removeTrash();
      case "clean": return cleanOldDays();
      case "importBackup": return importHistoryBackup(message.backup);
      case "clear": {
        const index = indexOf(await storage.get(liveIndex), liveIndex);
        for (const date of Object.keys(index.days)) await transferDay(date, false);
        const keys = typeof storage.getKeys === "function" ? await storage.getKeys() : Object.keys(await storage.get(null));
        await storage.remove(keys.filter(key => key.startsWith("ttc:player-colors:")));
      }
    }
  });
  queue = job.catch(() => {});
  job.then(data => reply({ ok: true, data }), error => reply({ ok: false, error: error.message }));
  return true;
});
