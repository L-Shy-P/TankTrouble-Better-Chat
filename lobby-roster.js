const TTLobbyRoster = (() => {
  "use strict";

  function members(room) {
    const result = new Map();
    for (const player of room.getPlayerStates()) {
      result.set(String(player.getPlayerId()), player.getQueued() ? "queued" : "playing");
    }
    for (const value of room.getSpectatorIds?.() || []) {
      const id = String(value);
      if (!result.has(id)) result.set(id, "watching");
    }
    return result;
  }

  async function playerDetails(method, value, signal) {
    const reply = await fetch("/ajax/", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal,
      body: JSON.stringify({ jsonrpc: "2.0", method: "tanktrouble." + method, id: 1, params: [value] })
    });
    if (!reply.ok) throw new Error("Player lookup failed");
    const { result, error } = await reply.json();
    if (error || !result) throw new Error("Invalid player lookup response");
    if (!result.result) return null;
    const data = result.data;
    return data?.achievementUnlocks !== undefined ? data.data : data;
  }

  function stockLabel(id, signal) {
    // Fall back to the game's own display element when chat isn't initialized.
    if (!customElements.get("stroked-player-name") || signal?.aborted) return Promise.resolve("");
    return new Promise(resolve => {
      const preview = document.createElement("stroked-player-name");
      preview.dataset.playerId = id;
      preview.setAttribute("aria-hidden", "true");
      preview.style.cssText = "display:none!important";
      const finish = label => {
        clearTimeout(timer);
        observer.disconnect();
        signal?.removeEventListener("abort", cancel);
        preview.remove();
        resolve(label === "Scrapped" ? "" : label);
      };
      const cancel = () => finish("");
      const observer = new MutationObserver(() => {
        const label = preview.querySelector("stroked-text")?.getAttribute("text");
        if (label) finish(label);
      });
      const timer = setTimeout(cancel, 4000);
      observer.observe(preview, { childList: true, subtree: true, attributes: true, attributeFilter: ["text"] });
      signal?.addEventListener("abort", cancel, { once: true });
      document.body.append(preview);
    });
  }

  async function displayName(data, signal) {
    if (!data || data.playerId == null) return "";
    const id = String(data.playerId);
    const original = await TTNativeChatNames.lookupLabel(id) || await stockLabel(id, signal);
    // No approval or verification fields: only decorate the actual stock mask.
    return TTNativeChatNames.withMentionName(original, data.username);
  }

  function create({ zh, signal, onPriority, onAction }) {
    const labels = zh ? {
      playing: "对局中", queued: "排队中", watching: "观战中", empty: "暂无公开房间", room: "房间",
      join: "加入", watch: "观战", hide: "过滤游客", guest: n => n + "名游客", preferred: "有特别关心的玩家",
      loading: "正在加载名字", unknown: "名称不可用", star: "特别关心", unstar: "取消特别关心"
    } : {
      playing: "Playing", queued: "Queued", watching: "Watching", empty: "No public rooms", room: "Room",
      join: "Join", watch: "Watch", hide: "Group guests", guest: n => n + (n === 1 ? " guest" : " guests"), preferred: "Has favorite players",
      loading: "Loading name", unknown: "Name unavailable", star: "Mark as favorite", unstar: "Remove favorite"
    };
    const premiumLabel = zh ? "会员房" : "Premium";
    // Official GameState#getMode and GAME_MODES, with a fallback for a future mode.
    const modeLabels = zh ? ["经典生存", "训练营", "死亡竞赛", "团队生存", "团队死斗", "夺旗"]
      : ["Last Tank Standing", "Boot Camp", "Deathmatch", "Team Classic", "Team Deathmatch", "Capture the Flag"];
    const modeIcons = ["◇", "▰", "✦", "◇", "✦", "⚑"];
    const key = "tt-lobby-roster";
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    const favorites = new Set(Array.isArray(saved?.favorites) ? saved.favorites.filter(id => typeof id === "string").slice(0, 500) : []);
    const profiles = new Map();
    const pending = new Set();
    const cards = new Map();
    const motions = new Map();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const timing = { duration: 260, easing: "cubic-bezier(.18,.78,.23,1)" };
    let loaded = false, rooms = [], open = false, busy = false, frame = 0;
    let hideGuests = saved?.hideGuests === true;
    const element = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text) el.textContent = text;
      return el;
    };
    const button = (className, text) => {
      const el = element("button", className, text);
      el.type = "button";
      return el;
    };
    const viewport = element("div", "tt-lobby-roster-viewport");
    const list = element("div", "tt-lobby-roster");
    const exits = element("div", "tt-lobby-roster-exits");
    exits.setAttribute("aria-hidden", "true");
    exits.inert = true;
    viewport.append(list, exits);
    const ghosts = new Map();
    const filter = button("tt-filter-option tt-lobby-guest-filter");
    filter.setAttribute("role", "switch");
    filter.setAttribute("aria-checked", String(hideGuests));
    filter.append(element("span", "", labels.hide), element("span", "tt-filter-switch"));

    function save() {
      try { localStorage.setItem(key, JSON.stringify({ favorites: [...favorites], hideGuests })); } catch {}
    }

    function isPriority(room) {
      return [...members(room).keys()].some(id => favorites.has(id));
    }

    function order(availableRooms) {
      if (!favorites.size) return availableRooms;
      const prioritized = [], ordinary = [];
      for (const room of availableRooms) (isPriority(room) ? prioritized : ordinary).push(room);
      return prioritized.concat(ordinary);
    }

    function insertAt(parent, el, index) {
      const current = parent.children[index] || null;
      if (current !== el) parent.insertBefore(el, current);
    }

    function setText(el, text) {
      if (el.textContent !== text) el.textContent = text;
    }

    function setCount(el, count) {
      const text = String(count);
      if (el.textContent === text) return;
      const wasVisible = el.isConnected && !!el.textContent;
      setText(el, text);
      if (wasVisible && !reduced.matches) animate(el, [{ opacity: .55 }, { opacity: 1 }]);
    }

    function createCard(id) {
      const card = element("section", "tt-lobby-room");
      card.dataset.roomId = id;
      const heading = element("div", "tt-lobby-room-head");
      const title = element("strong");
      const identity = element("div", "tt-lobby-room-identity");
      const badges = element("span", "tt-lobby-room-badges");
      const premium = element("span", "tt-lobby-room-premium", "♛ " + premiumLabel);
      premium.hidden = true;
      const mode = element("span", "tt-lobby-room-mode");
      mode.hidden = true;
      badges.append(premium, mode);
      identity.append(title, badges);
      heading.append(identity);
      for (const [action, label] of [["join", labels.join], ["watch", labels.watch]]) {
        const control = button("tt-lobby-room-action", label);
        control.disabled = busy;
        control.addEventListener("click", () => onAction(id, action));
        heading.append(control);
      }
      const stats = element("div", "tt-lobby-room-counts");
      const numbers = {};
      for (const role of ["playing", "queued", "watching"]) {
        const badge = element("span");
        numbers[role] = element("b");
        badge.append(numbers[role], " " + labels[role]);
        stats.append(badge);
      }
      const names = element("ul", "tt-lobby-room-names");
      const guestCount = element("li", "tt-lobby-guest-count");
      card.append(heading, stats, names);
      return { card, title, premium, mode, numbers, names, guestCount, rows: new Map() };
    }

    function createRow(userId) {
      const row = element("li", "tt-lobby-room-player");
      const name = element("span", "tt-lobby-player-name");
      const role = element("span", "tt-lobby-player-role");
      const favorite = button("tt-lobby-favorite");
      favorite.disabled = busy;
      favorite.addEventListener("click", () => {
        if (favorites.has(userId)) favorites.delete(userId);
        else if (favorites.size < 500) favorites.add(userId);
        save();
        onPriority();
        list.scrollTop = 0;
      });
      row.append(name, role, favorite);
      return { row, name, role, favorite };
    }

    function renderCard(view, room, index) {
      const occupants = members(room);
      const counts = { playing: 0, queued: 0, watching: 0 };
      for (const role of occupants.values()) counts[role]++;
      const priority = [...occupants.keys()].some(id => favorites.has(id));
      view.card.toggleAttribute("data-priority", priority);
      view.card.title = priority ? labels.preferred : "";
      setText(view.title, labels.room + " " + (index + 1));
      const premium = room.getPremium?.() === true;
      view.premium.hidden = !premium;
      const mode = room.getMode?.();
      view.mode.hidden = !Number.isInteger(mode) || mode < 0;
      if (!view.mode.hidden) {
        const name = modeLabels[mode] || (zh ? "模式 " : "Mode ") + mode;
        setText(view.mode, (modeIcons[mode] || "◇") + " " + name);
        view.mode.title = name;
      }
      setCount(view.numbers.playing, counts.playing + "/" + room.getMaxActivePlayerCount());
      setCount(view.numbers.queued, counts.queued);
      setCount(view.numbers.watching, counts.watching);
      for (const [id, entry] of view.rows) {
        if (occupants.has(id)) continue;
        entry.row.remove();
        view.rows.delete(id);
      }

      const ordered = [...occupants].sort(([a], [b]) => Number(favorites.has(b)) - Number(favorites.has(a)));
      let guests = 0, position = 0;
      for (const [id, role] of ordered) {
        const info = profiles.get(id)?.profile;
        if (hideGuests && info?.guest) { guests++; view.rows.get(id)?.row.remove(); continue; }
        if (!view.rows.has(id)) view.rows.set(id, createRow(id));
        const entry = view.rows.get(id), preferred = favorites.has(id);
        entry.row.toggleAttribute("data-favorite", preferred);
        setText(entry.name, info?.name || (profiles.has(id) ? labels.unknown : labels.loading));
        setText(entry.role, labels[role]);
        entry.favorite.hidden = !preferred && (!info?.name || info.guest);
        setText(entry.favorite, preferred ? "★" : "☆");
        const label = preferred ? labels.unstar : labels.star;
        entry.favorite.title = label;
        entry.favorite.setAttribute("aria-label", label + " " + (info?.name || ""));
        entry.favorite.setAttribute("aria-pressed", String(preferred));
        insertAt(view.names, entry.row, position++);
      }
      if (guests) {
        setText(view.guestCount, labels.guest(guests));
        insertAt(view.names, view.guestCount, position);
      } else view.guestCount.remove();
    }

    const empty = element("p", "tt-lobby-roster-empty", labels.empty);
    const loading = element("p", "tt-lobby-roster-empty tt-lobby-loading", zh ? "正在加载房间…" : "Loading rooms…");
    empty.setAttribute("role", "status");
    loading.setAttribute("role", "status");
    let placeholder = null;
    function animate(card, keyframes, done) {
      motions.get(card)?.cancel();
      const animation = card.animate(keyframes, timing);
      motions.set(card, animation);
      animation.onfinish = () => {
        if (motions.get(card) !== animation) return;
        motions.delete(card);
        done?.();
      };
    }

    function stop(el) {
      motions.get(el)?.cancel();
      motions.delete(el);
    }

    function snapshot(el) {
      return { rect: el.getBoundingClientRect(), top: el.offsetTop, left: el.offsetLeft,
        opacity: Number(getComputedStyle(el).opacity) };
    }

    function removeGhost(key) {
      const ghost = ghosts.get(key);
      if (!ghost) return;
      stop(ghost);
      ghost.remove();
      ghosts.delete(key);
    }

    function leaveCard(key, card, before, container) {
      if (!before || before.rect.bottom <= container.top || before.rect.top >= container.bottom) return;
      removeGhost(key);
      const exit = card.cloneNode(true);
      exit.removeAttribute("data-room-id");
      exit.removeAttribute("role");
      exit.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      exit.classList.add("tt-lobby-room-exit");
      exit.inert = true;
      Object.assign(exit.style, {
        top: before.rect.top - container.top + "px", left: before.rect.left - container.left + "px",
        width: before.rect.width + "px", height: before.rect.height + "px", margin: "0"
      });
      exits.append(exit);
      ghosts.set(key, exit);
      animate(exit, [{ opacity: before.opacity }, { opacity: 0, transform: "translateY(-7px)" }], () => removeGhost(key));
    }

    function render() {
      frame = 0;
      if (!open || signal.aborted) return;
      const focused = list.contains(document.activeElement) ? document.activeElement : null;
      const animateList = !reduced.matches;
      const container = animateList ? viewport.getBoundingClientRect() : null;
      const before = new Map();
      if (animateList) {
        for (const [id, { card }] of cards) before.set(id, snapshot(card));
        if (placeholder) before.set(placeholder, snapshot(placeholder));
      }
      const ids = new Set(rooms.map(room => room.getId()));
      for (const [id, view] of cards) {
        if (ids.has(id)) continue;
        if (animateList) leaveCard(id, view.card, before.get(id), container);
        stop(view.card);
        view.card.remove();
        cards.delete(id);
      }
      const next = !loaded ? loading : rooms.length ? null : empty;
      if (placeholder !== next) {
        if (placeholder) {
          if (animateList) leaveCard(placeholder, placeholder, before.get(placeholder), container);
          stop(placeholder);
          placeholder.remove();
        }
        placeholder = next;
        if (next) list.prepend(next);
      }
      list.setAttribute("aria-busy", String(!loaded));
      rooms.forEach((room, index) => {
        const id = room.getId();
        if (!cards.has(id)) cards.set(id, createCard(id));
        const view = cards.get(id);
        renderCard(view, room, index);
        insertAt(list, view.card, index);
      });
      if (animateList) {
        const items = [...cards].map(([id, view]) => [id, view.card]);
        if (placeholder) items.push([placeholder, placeholder]);
        for (const [key, card] of items) {
          const previous = before.get(key);
          const ghost = ghosts.get(key);
          if (previous && previous.top === card.offsetTop && previous.left === card.offsetLeft && !ghost) continue;
          const visual = previous || (ghost && snapshot(ghost));
          if (ghost) removeGhost(key);
          stop(card);
          const natural = card.getBoundingClientRect();
          const dx = visual ? visual.rect.left - natural.left : 0;
          const dy = visual ? visual.rect.top - natural.top : 7;
          const opacity = visual?.opacity ?? 0;
          if (Math.abs(dx) > .4 || Math.abs(dy) > .4 || opacity < .99) {
            animate(card, [
              { transform: "translate(" + dx + "px," + dy + "px)", opacity },
              { transform: "none", opacity: 1 }
            ]);
          }
        }
      }
      if (focused?.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true });
    }

    function scheduleRender() {
      if (open && !frame && !signal.aborted) frame = requestAnimationFrame(render);
    }

    function fillNames() {
      if (!open || signal.aborted || pending.size >= 4) return;
      const ids = new Set(rooms.flatMap(room => [...members(room).keys()]));
      for (const id of ids) {
        if (pending.size >= 4) break;
        if (pending.has(id) || profiles.get(id)?.until > Date.now()) continue;
        pending.add(id);
        playerDetails("getPlayerDetails", id, AbortSignal.any([signal, AbortSignal.timeout(6500)]))
          .then(async data => {
            const guest = data?.guest === true || data?.guest === 1 || data?.guest === "1";
            const name = await displayName(data, signal);
            profiles.set(id, { profile: data && { guest, name }, until: Date.now() + 180000 });
          })
          .catch(() => { profiles.set(id, { until: Date.now() + 15000 }); })
          .finally(() => { pending.delete(id); scheduleRender(); fillNames(); });
      }
    }

    filter.addEventListener("click", () => {
      hideGuests = !hideGuests;
      filter.setAttribute("aria-checked", String(hideGuests));
      save();
      scheduleRender();
    });
    signal.addEventListener("abort", () => {
      cancelAnimationFrame(frame);
      for (const motion of motions.values()) motion.cancel();
      motions.clear();
    }, { once: true });
    return {
      list: viewport, filter, order,
      update(next, ready = true) { loaded = ready; rooms = next; scheduleRender(); fillNames(); },
      show(value) {
        open = value;
        if (!open) {
          for (const key of [...ghosts.keys()]) removeGhost(key);
          for (const { card } of cards.values()) stop(card);
          if (placeholder) stop(placeholder);
        }
        scheduleRender();
        fillNames();
      },
      setBusy(value) {
        if (value === busy) return;
        busy = value;
        for (const el of list.querySelectorAll("button")) el.disabled = busy;
      }
    };
  }

  return { members, playerDetails, displayName, create };
})();
