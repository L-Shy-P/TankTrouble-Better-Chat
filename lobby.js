// Main-world adapter for the game's Phaser lobby. Its sprites and controls stay native.
(() => {
  "use strict";
  if (window !== window.top) return;
  if (["cdn.tanktrouble.com", "beta.tanktrouble.com"].includes(location.hostname) &&
      localStorage.getItem("tt-mir") === "0") return;

  const compareSource = /^\(?([\w$]+),([\w$]+)\)?=>[\w$]+\._compareGameStates\(\1,\2\)$/;
  const roomReader = /^\(?([\w$]+)\)?=>\1\.getPlayerStates\(\)\.map\(\(?([\w$]+)\)?=>\2\.getPlayerId\(\)\)$/;
  try {
    const savedTheme = localStorage.getItem("tt-theme");
    if (!document.documentElement.dataset.ttTheme) {
      document.documentElement.dataset.ttTheme = savedTheme === "dark" ? "dark" : "light";
    }
  } catch {}
  window.addEventListener("storage", event => {
    if (event.key === "tt-theme") {
      document.documentElement.dataset.ttTheme = event.newValue === "dark" ? "dark" : "light";
    }
  });
  const listChanged = "game list changed";
  const isRoom = room => typeof room?.getId === "function" && typeof room?.getPlayerStates === "function";
  const prepared = new WeakSet();
  const lobbyStates = new WeakMap();
  let active;

  function install() {
    const prototype = window.Phaser?.StateManager?.prototype;
    if (typeof prototype?.add !== "function" || typeof Array.prototype.toSorted !== "function") return false;
    const add = prototype.add;
    prototype.add = function (key, ...args) {
      const state = add.call(this, key, ...args);
      if (key === "Lobby" && state && !prepared.has(state) &&
          ["create", "shutdown", "_refreshGameList", "_joinGame", "_goOnlineUI", "_goOfflineUI", "_onSizeChangeHandler", "_updateGameButtons"]
            .every(method => typeof state[method] === "function") &&
          Function.prototype.toString.call(state._clientEventHandler || Function.prototype)
            .includes("getAvailableGameStates().toSorted")) {
        lobbyStates.set(this, state);
        prepare(state, this, "lobby");
      } else if (key === "Game" && lobbyStates.has(this) && state && !prepared.has(state) &&
          typeof state.create === "function" && typeof state.shutdown === "function") {
        prepare(state, this, "game");
      }
      return state;
    };
    return true;
  }

  function prepare(state, manager, screen) {
    prepared.add(state);
    const create = state.create;
    const shutdown = state.shutdown;
    state.create = function (...args) {
      const result = create.apply(this, args);
      const lobby = lobbyStates.get(manager);
      if (!this.game?.canvas) return result;
      const match = screen === "game" ? this : null;
      if (match && (typeof match.leaveGameGroup?._leaveGame !== "function" ||
          typeof match.leaveGameGroup.wantToLeave !== "boolean")) {
        active?.destroy();
        active = null;
        return result;
      }
      if (active?.lobby !== lobby || active.canvas !== this.game.canvas) {
        active?.destroy();
        active = mount(lobby, this.game.canvas);
      }
      active.enter(screen, match);
      return result;
    };
    state.shutdown = function (...args) {
      if (active?.lobby === lobbyStates.get(manager)) {
        if (["Lobby", "Game"].includes(manager._pendingState)) active.enter("transition");
        else { active.destroy(); active = null; }
      }
      return shutdown.apply(this, args);
    };
    if (screen !== "lobby") return;
    for (const name of ["_goOnlineUI", "_goOfflineUI", "_onSizeChangeHandler", "_updateGameButtons"]) {
      const native = state[name];
      state[name] = function (...args) {
        const result = native.apply(this, args);
        if (active?.lobby === this) active.changed(name);
        return result;
      };
    }
  }

  function mount(lobby, canvas) {
    const zh = localStorage.getItem("tt-lang") === "zh";
    const labels = zh ? {
      prev: "上一间房", next: "下一间房", refresh: "刷新房间", refreshing: "正在刷新", player: "房间列表",
      search: "查找", username: "玩家名", lookup: "正在查找", noAccount: "没有找到这个账号",
      missing: "该玩家未出现在当前服务器的公开房间名单中", error: "暂时无法查询，请重试",
      playing: "对局中", queued: "排队中", watching: "观战中", join: "加入房间", watch: "观战",
      full: "当前无法加入该房间", watchUnavailable: "当前无法观战该房间", leaving: "本回合结束后换房", shortLeaving: "等待换房",
      cancel: "取消换房", sameRoom: "你已在这个房间"
    } : {
      prev: "Previous room", next: "Next room", refresh: "Refresh rooms", refreshing: "Refreshing", player: "Rooms",
      search: "Find", username: "Player name", lookup: "Looking up player", noAccount: "Account not found",
      missing: "Player is not listed in a public room on this server", error: "Player lookup failed. Try again.",
      playing: "Playing", queued: "Queued", watching: "Watching", join: "Join room", watch: "Watch",
      full: "This room is currently unavailable to join", watchUnavailable: "This room is currently unavailable to watch",
      leaving: "Switch after round", shortLeaving: "Switching", cancel: "Cancel switch", sameRoom: "You are already in this room"
    };
    const events = new AbortController();
    const root = document.createElement("div");
    root.className = "tt-lobby-tools";
    root.hidden = true;
    const button = (cls, text, label = text) => {
      const element = document.createElement("button");
      element.className = cls;
      element.type = "button";
      element.textContent = text;
      element.setAttribute("aria-label", label);
      element.title = label;
      return element;
    };
    const prev = button("tt-lobby-arrow", "‹", labels.prev);
    const next = button("tt-lobby-arrow", "›", labels.next);
    const toolbar = document.createElement("div");
    toolbar.className = "tt-lobby-toolbar";
    const shell = document.createElement("div");
    shell.className = "tt-chat-filter-menu tt-lobby-room-shell";
    const refresh = button("tt-lobby-refresh", "", labels.refresh);
    const refreshIcon = document.createElement("span");
    refreshIcon.textContent = "↻";
    refreshIcon.setAttribute("aria-hidden", "true");
    refresh.append(refreshIcon);
    const find = button("tt-chat-filter-gear tt-lobby-find", labels.player);
    const findText = document.createElement("b");
    const arrow = document.createElement("span");
    arrow.className = "tt-lobby-find-arrow";
    arrow.setAttribute("aria-hidden", "true");
    find.replaceChildren(findText, arrow);
    find.setAttribute("aria-expanded", "false");
    const panel = document.createElement("section");
    panel.className = "tt-filter-contents tt-lobby-search";
    panel.inert = true;
    const panelHeader = document.createElement("header");
    panelHeader.className = "tt-lobby-roster-head";
    const searchForm = document.createElement("form");
    searchForm.className = "tt-filter-entry tt-lobby-search-form";
    const input = document.createElement("input");
    input.placeholder = labels.username;
    input.setAttribute("aria-label", labels.username);
    input.autocomplete = "off";
    input.maxLength = 64;
    const submit = button("", labels.search);
    submit.type = "submit";
    const status = document.createElement("div");
    status.className = "tt-lobby-status";
    status.setAttribute("aria-live", "polite");
    const join = button("tt-lobby-join", labels.join);
    const watch = button("tt-lobby-watch", labels.watch);
    join.hidden = true;
    watch.hidden = true;
    const actionStatus = document.createElement("div");
    actionStatus.className = "tt-lobby-action-status";
    actionStatus.setAttribute("aria-live", "polite");
    const actionMessage = document.createElement("span");
    const cancel = button("tt-lobby-cancel", labels.cancel);
    cancel.hidden = true;
    actionStatus.append(actionMessage, cancel);
    const roster = TTLobbyRoster.create({
      zh, signal: events.signal, onAction: requestRoom,
      onPriority() {
        offset = 0;
        rooms = roster.order(nativeRooms);
        roster.update(rooms, available);
        if (screen === "lobby") renderPage();
      }
    });
    const searchActions = document.createElement("div");
    searchActions.className = "tt-lobby-search-actions";
    searchActions.append(join, watch);
    searchForm.append(input, submit, status, searchActions);
    panelHeader.append(roster.filter);
    panel.append(panelHeader, searchForm, actionStatus, roster.list);
    const clip = document.createElement("div");
    clip.className = "tt-filter-content-clip";
    clip.append(panel);
    shell.append(clip, find);
    toolbar.append(shell, refresh);
    root.append(prev, next, toolbar);
    document.body.append(root);

    const sidebar = document.getElementById("tertiaryContent");
    const sidebarDock = document.createElement("div");
    sidebarDock.className = "tt-lobby-tools tt-lobby-sidebar-dock";
    sidebarDock.hidden = true;
    let dockedInSidebar = false;
    const listen = (node, type, fn, options = {}) => node.addEventListener(type, fn, { ...options, signal: events.signal });
    const orderTweens = new Map();
    let nativeRooms = [], rooms = [], slots = [], offset = 0, bounds, available = false, redraw = 0, refreshing = 0, roomListSource;
    let lastPage = -Infinity, lastRefresh = -Infinity, lookup, player, lookupFailed = "", pendingAction;
    let screen = "transition", match, inGameTimer;
    const activeScreen = () => !events.signal.aborted && (screen === "game" || screen === "lobby" && !!lobby.refreshGameListEvent);
    const showControls = () => !events.signal.aborted && (screen === "lobby" || screen === "game");
    const online = () => activeScreen() && available;
    const joining = () => screen === "lobby" && lobby.joiningGame;
    const limit = () => Math.max(0, rooms.length - slots.length);
    const clamp = value => Math.min(Math.max(value, 0), limit());
    const page = () => rooms.slice(offset, offset + slots.length);
    const findRoom = id => {
      for (const room of rooms) {
        const role = TTLobbyRoster.members(room).get(id);
        if (role) return { id: room.getId(), status: labels[role] };
      }
      return null;
    };

    function updateSearch() {
      const match = player && findRoom(player.id);
      status.textContent = lookupFailed || (lookup ? labels.lookup : player ?
        player.name + " · " + (match ? match.status : labels.missing) : "");
      submit.disabled = !!lookup;
      join.hidden = watch.hidden = !match;
      join.disabled = watch.disabled = !!pendingAction || joining();
      searchActions.hidden = !match;
    }

    function controls() {
      const visible = showControls() && !!bounds;
      root.hidden = !visible;
      sidebarDock.hidden = !visible || !dockedInSidebar;
      prev.hidden = next.hidden = screen !== "lobby" || !limit();
      prev.disabled = !offset || joining();
      next.disabled = offset >= limit() || joining();
      const refreshLabel = refreshing ? labels.refreshing : labels.refresh;
      refresh.disabled = !activeScreen() || !!refreshing || joining();
      refresh.title = refreshLabel;
      refresh.setAttribute("aria-label", refreshLabel);
      refresh.setAttribute("aria-busy", String(!!refreshing));
      const leaving = screen === "game" && pendingAction?.fromGame;
      findText.textContent = leaving ? labels.shortLeaving : labels.player;
      find.title = leaving ? labels.leaving : labels.player;
      find.setAttribute("aria-label", find.title);
      cancel.hidden = !leaving;
      actionStatus.hidden = cancel.hidden && !actionMessage.textContent;
      roster.setBusy(!!pendingAction || joining());
      updateSearch();
    }

    function place(element, x, y) {
      element.style.left = x + "px";
      element.style.top = y + "px";
    }

    function layout() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight) { bounds = null; controls(); return; }
      bounds = { top: rect.top, bottom: rect.bottom };
      if (screen === "lobby") {
        slots = (lobby.gameIconPlaceholderGroup?.children || []).filter(slot => slot.visible);
        if (slots.length) {
          const scaleX = rect.width / lobby.game.width, scaleY = rect.height / lobby.game.height;
          const first = slots[0], last = slots.at(-1);
          if (slots.length === 1 && !Number.isFinite(first.x)) first.x = lobby.game.width / 2;
          const inset = x => Math.max(rect.left + 17, Math.min(rect.right - 17, x));
          const centerY = rect.top + first.y * scaleY, halfHeight = first.height * scaleY / 2;
          bounds = { top: centerY - halfHeight, bottom: centerY + halfHeight + 52 };
          place(prev, inset(rect.left + (first.x - first.width / 2) * scaleX - 19), centerY);
          place(next, inset(rect.left + (last.x + last.width / 2) * scaleX + 19), centerY);
        }
      }
      const margin = 8, refreshSpace = 36, minButtonWidth = 72;
      const viewWidth = Math.min(innerWidth, document.documentElement.clientWidth || innerWidth);
      const viewHeight = Math.min(innerHeight, document.documentElement.clientHeight || innerHeight);
      const viewportRight = viewWidth - margin;
      const rail = sidebar?.getBoundingClientRect();
      const hasRightSidebar = !!(rail?.width && rail.height && rail.left >= rect.left + rect.width / 2 &&
        rail.right > rect.right + 48 && rail.top < rect.bottom && rail.bottom > rect.top);
      let rawLeft = rail?.left ?? 0;
      let rawRight = rail?.right ?? 0;
      let railBottom = rail?.top ?? 0;
      if (hasRightSidebar) {
        let childLeft = Infinity, childRight = -Infinity;
        for (const item of sidebar.children) {
          if (item === sidebarDock) continue;
          const box = item.getBoundingClientRect();
          if (box.width && box.height) {
            railBottom = Math.max(railBottom, box.bottom);
            childLeft = Math.min(childLeft, box.left);
            childRight = Math.max(childRight, box.right);
          }
        }
        if (Number.isFinite(childLeft) && childRight - childLeft >= minButtonWidth) {
          rawLeft = childLeft;
          rawRight = childRight;
        }
      }
      const railLayoutWidth = rawRight - rawLeft;
      const dockLeft = (rawLeft >= rect.right - 12 || rawRight - (rect.right + 4) >= minButtonWidth + refreshSpace)
        ? Math.max(margin, rawLeft, rect.right + 4)
        : Math.max(margin, rawLeft);
      const visibleRailRight = Math.min(viewportRight, rawRight);
      const underSidebar = hasRightSidebar &&
        (railLayoutWidth >= minButtonWidth || visibleRailRight - dockLeft >= minButtonWidth + refreshSpace);
      let buttonWidth, right, toolbarTop;
      if (underSidebar && sidebar) {
        // Dock natively inside #tertiaryContent below the last snippet (#ttclLabSnippet)
        // so scrolling is 100% browser-native with zero JS scroll jitter.
        if (sidebarDock.parentElement !== sidebar || sidebar.lastElementChild !== sidebarDock) {
          sidebar.append(sidebarDock);
        }
        if (toolbar.parentElement !== sidebarDock) {
          sidebarDock.append(toolbar);
          toolbar.style.left = "";
          toolbar.style.top = "";
        }
        dockedInSidebar = true;
        sidebarDock.hidden = !showControls();
        const dockBox = sidebarDock.getBoundingClientRect();
        const span = Math.max(minButtonWidth + refreshSpace, Math.round(dockBox.width || railLayoutWidth));
        buttonWidth = Math.max(minButtonWidth, Math.min(220, span - refreshSpace));
        right = dockBox.width ? dockBox.right : visibleRailRight;
        toolbarTop = dockBox.width ? dockBox.top : (railBottom + margin);
        const panelWidth = Math.min(360, Math.max(buttonWidth, right - margin));
        const spaceBelow = Math.max(0, viewHeight - toolbarTop - margin);
        const spaceAbove = Math.max(0, (dockBox.width ? dockBox.bottom : toolbarTop + 34) - margin);
        const openUp = spaceBelow < 360 && spaceAbove > spaceBelow;
        shell.classList.toggle("tt-filter-up", openUp);
        toolbar.hidden = false;
        toolbar.style.setProperty("--tt-room-button-width", buttonWidth + "px");
        toolbar.style.setProperty("--tt-shell-width", panelWidth + "px");
        toolbar.style.setProperty("--tt-shell-room", Math.max(34, openUp ? spaceAbove : spaceBelow) + "px");
      } else {
        dockedInSidebar = false;
        sidebarDock.hidden = true;
        if (toolbar.parentElement !== root) root.append(toolbar);
        const sidebarSafeRight = Math.min(viewportRight, hasRightSidebar ? Math.min(rail.left, rawLeft) - margin : Infinity);
        const minimumRight = margin + refreshSpace + minButtonWidth;
        const safeRight = sidebarSafeRight < minimumRight ? viewportRight : sidebarSafeRight;
        if (safeRight < minimumRight) { bounds = null; controls(); return; }
        const besideAvailable = Math.floor(safeRight - (rect.right + margin) - refreshSpace);
        const beside = besideAvailable >= minButtonWidth;
        buttonWidth = beside
          ? Math.min(148, besideAvailable)
          : Math.min(148, safeRight - refreshSpace - margin);
        right = beside
          ? rect.right + margin + refreshSpace + buttonWidth
          : Math.min(safeRight, Math.max(margin + refreshSpace + buttonWidth, rect.right - margin));
        toolbarTop = screen === "lobby" && slots.length && !beside
          ? Math.max(rect.top + 4, bounds.top - 36)
          : rect.top + (beside ? 48 : 86);
        if (screen === "game" && !beside) {
          const leave = match.leaveGameGroup.leaveGameGroup?.getBounds?.();
          const bottom = (leave?.y + leave?.height) * rect.height / match.game.height;
          if (Number.isFinite(bottom)) toolbarTop = Math.max(toolbarTop, rect.top + bottom + margin);
        }
        const toolbarX = right - buttonWidth;
        const panelWidth = Math.min(360, Math.max(buttonWidth, right - margin));
        const toolbarY = Math.max(margin, Math.min(viewHeight - 36, toolbarTop));
        const spaceBelow = Math.max(0, viewHeight - toolbarY - margin);
        const spaceAbove = Math.max(0, toolbarY + 34 - margin);
        const openUp = spaceBelow < 360 && spaceAbove > spaceBelow;
        shell.classList.toggle("tt-filter-up", openUp);
        toolbar.hidden = false;
        place(toolbar, toolbarX, toolbarY);
        toolbar.style.setProperty("--tt-room-button-width", buttonWidth + "px");
        toolbar.style.setProperty("--tt-shell-width", panelWidth + "px");
        toolbar.style.setProperty("--tt-shell-room", Math.max(34, openUp ? spaceAbove : spaceBelow) + "px");
      }
      offset = clamp(offset);
      controls();
    }

    function moveSprite(sprite, x, animate) {
      const previous = orderTweens.get(sprite);
      previous?.stop();
      orderTweens.delete(sprite);
      if (sprite.x === x) return;
      if (!animate || !Number.isFinite(sprite.x)) { sprite.x = x; return; }
      const motion = lobby.game.add.tween(sprite).to({ x }, 105, Phaser.Easing.Quadratic.Out, true);
      orderTweens.set(sprite, motion);
      motion.onComplete.addOnce(() => { if (orderTweens.get(sprite) === motion) orderTweens.delete(sprite); });
    }

    function afterRender(visible, animate, fromServer) {
      if (!online() || screen !== "lobby") return;
      const canComplete = !pendingAction?.fromGame || fromServer;
      if (canComplete) { clearTimeout(redraw); redraw = 0; }
      const entries = lobby.gameIcons;
      lobby.gameIconPlacementsTaken.fill(false);
      visible.forEach((room, index) => {
        const entry = entries[room.getId()], slot = slots[index];
        if (!entry || !slot) return;
        entry.placement = index;
        lobby.gameIconPlacementsTaken[index] = true;
        const x = Number.isFinite(slot.x) ? slot.x : lobby.game.width / 2;
        for (const sprite of [entry.icon, entry.button]) {
          sprite.visible = true;
          moveSprite(sprite, x, animate);
        }
      });
      if (pendingAction && canComplete) {
        const { id, mode, playerId } = pendingAction;
        pendingAction = null;
        actionMessage.textContent = "";
        const buttons = !playerId || findRoom(playerId)?.id === id ? entries[id]?.button : null;
        if (mode === "watch") {
          if (buttons?.spectateGame?.inputEnabled && typeof lobby._spectateGame === "function" && !lobby.joiningGame) lobby._spectateGame(id);
          else actionMessage.textContent = labels.watchUnavailable;
        } else if (buttons?.joinGame?.isEnabled && buttons.joinGame.isInputEnabled && !lobby.joiningGame) {
          lobby._joinGame(id);
        } else actionMessage.textContent = labels.full;
      }
      controls();
    }

    const originalSort = Array.prototype.toSorted;
    const originalFlatMap = Array.prototype.flatMap;

    function acceptRooms(list, source) {
      available = true;
      nativeRooms = list;
      rooms = roster.order(nativeRooms);
      roster.update(rooms);
      // A server reply replaces the array. Repainting the native strip sorts the same array again.
      if (source !== roomListSource && refreshing) {
        clearTimeout(refreshing);
        refreshing = setTimeout(() => { refreshing = 0; controls(); }, Math.max(0, 240 - (performance.now() - lastRefresh)));
      }
      roomListSource = source;
    }

    function readRooms(callback, thisArg) {
      const result = originalFlatMap.call(this, callback, thisArg);
      if (screen === "game" && Array.isArray(this) && typeof callback === "function" &&
          roomReader.test(Function.prototype.toString.call(callback).replace(/\s+/g, "")) && this.every(isRoom)) {
        try {
          acceptRooms(this.slice(), this);
          controls();
        } catch (error) { console.debug("[TT] Could not read in-game room list:", error.message); }
      }
      return result;
    }

    function reserveSprites(visible) {
      // A direct jump can replace all three cards at once. The native pool only
      // has two spare pairs while outgoing cards are still animating out.
      const icons = lobby.gameIconGroup.children, buttons = lobby.gameButtonGroup.children;
      if (!icons || !buttons) return;
      const entries = lobby.gameIcons;
      const wanted = new Set(visible.map(room => String(room.getId())));
      let needed = [...wanted].filter(id => !Object.hasOwn(entries, id)).length;
      needed -= Math.min(icons.filter(sprite => !sprite.exists).length, buttons.filter(sprite => !sprite.exists).length);
      if (needed <= 0) return;
      for (const [id, entry] of Object.entries(entries)) {
        if (wanted.has(id)) continue;
        for (const sprite of [entry.icon, entry.button]) {
          orderTweens.get(sprite)?.stop();
          orderTweens.delete(sprite);
          sprite.remove();
          sprite.removeTween?.stop();
          sprite.retire();
        }
        lobby.gameIconPlacementsTaken[entry.placement] = false;
        delete entries[id];
        if (--needed <= 0) break;
      }
    }

    function sort(compare) {
      const sorted = originalSort.call(this, compare);
      if (screen !== "lobby" || !lobby.refreshGameListEvent || typeof compare !== "function" || !Array.isArray(this) ||
          !compareSource.test(Function.prototype.toString.call(compare).replace(/\s+/g, "")) || !this.every(isRoom)) return sorted;
      try {
        const fromServer = this !== roomListSource;
        acceptRooms(sorted, this);
        layout();
        if (!slots.length) return sorted;
        if (pendingAction) showRoom(pendingAction.id);
        const visible = page();
        reserveSprites(visible);
        const animate = !!redraw && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        queueMicrotask(() => afterRender(visible, animate, fromServer));
        return visible;
      } catch (error) {
        available = false;
        controls();
        console.debug("[TT] Lobby controls paused:", error.message);
        return sorted;
      }
    }
    // The inline lobby comparator identifies the only sort whose result becomes a page of native tiles.
    Array.prototype.toSorted = sort;
    // Chat receives fresh room snapshots in both states. The in-game observer returns its original result.
    Array.prototype.flatMap = readRooms;

    function waitForRender(timeout) {
      clearTimeout(redraw);
      redraw = setTimeout(() => {
        redraw = 0;
        if (pendingAction) actionMessage.textContent = pendingAction.mode === "watch" ? labels.watchUnavailable : labels.full;
        pendingAction = null;
        controls();
      }, timeout);
    }

    function renderPage() {
      waitForRender(2200);
      lobby._clientEventHandler(lobby, listChanged);
      controls();
    }

    function move(step) {
      const target = clamp(offset + step);
      if (screen !== "lobby" || !online() || target === offset || redraw || joining() || performance.now() - lastPage < 110) return false;
      lastPage = performance.now();
      offset = target;
      renderPage();
      return true;
    }

    listen(prev, "click", () => move(-1));
    listen(next, "click", () => move(1));
    listen(canvas, "wheel", event => {
      if (!bounds || event.ctrlKey || event.clientY < bounds.top || event.clientY > bounds.bottom) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (delta && move(Math.sign(delta))) event.preventDefault();
    }, { passive: false });
    function requestRefresh() {
      if (!activeScreen() || refreshing || joining() || performance.now() - lastRefresh < 300) return;
      lastRefresh = performance.now();
      refreshing = setTimeout(() => { refreshing = 0; controls(); }, 3000);
      lobby._refreshGameList();
      controls();
    }
    listen(refresh, "click", requestRefresh);
    function showSearch(open) {
      if (open) layout();
      find.setAttribute("aria-expanded", String(open));
      panel.inert = !open;
      shell.classList.toggle("tt-filter-visible", open);
      roster.show(open);
      if (open && screen === "game") requestRefresh();
    }
    listen(find, "click", () => showSearch(panel.inert));
    listen(document, "pointerdown", event => { if (!panel.inert && !toolbar.contains(event.target)) showSearch(false); });
    listen(panel, "keydown", event => {
      if (event.key === "Escape") { showSearch(false); find.focus({ preventScroll: true }); }
      event.stopPropagation();
    });
    listen(searchForm, "submit", async event => {
      event.preventDefault();
      const name = input.value.trim();
      if (!name || !activeScreen() || pendingAction) return;
      lookup?.abort();
      const request = new AbortController();
      lookup = request;
      player = null;
      actionMessage.textContent = "";
      lookupFailed = "";
      updateSearch();
      const timeout = setTimeout(() => request.abort(), 6000);
      try {
        const data = await TTLobbyRoster.playerDetails("getPlayerDetailsByUsername", name, request.signal);
        if (lookup !== request) return;
        const visibleName = await TTLobbyRoster.displayName(data, request.signal);
        if (lookup !== request) return;
        if (data?.playerId == null || !visibleName || TTNativeChatNames.isMask(visibleName)) lookupFailed = labels.noAccount;
        else player = { id: String(data.playerId), name: visibleName };
      } catch {
        if (lookup === request) lookupFailed = labels.error;
      } finally {
        clearTimeout(timeout);
        if (lookup === request) { lookup = null; updateSearch(); }
      }
    });
    function showRoom(id) {
      const index = rooms.findIndex(room => room.getId() === id);
      if (index >= 0 && (index < offset || index >= offset + slots.length)) offset = clamp(index);
    }

    function requestRoom(id, mode, playerId) {
      if (!online() || joining() || pendingAction || !rooms.some(room => room.getId() === id)) return;
      actionMessage.textContent = "";
      if (screen === "game") {
        if (String(match.gameController?.getGameState?.()?.getId?.()) === String(id)) {
          actionMessage.textContent = labels.sameRoom;
          controls();
          return;
        }
        const leave = match.leaveGameGroup;
        pendingAction = { id, mode, playerId, fromGame: true, startedLeave: !leave.wantToLeave };
        actionMessage.textContent = labels.leaving;
        if (!leave.wantToLeave) leave._leaveGame();
        controls();
        return;
      }
      const onPage = page().some(room => room.getId() === id);
      const buttons = onPage ? lobby.gameIcons?.[id]?.button : null;
      if (buttons && (!playerId || findRoom(playerId)?.id === id)) {
        if (mode === "watch") {
          if (buttons.spectateGame?.inputEnabled && typeof lobby._spectateGame === "function") lobby._spectateGame(id);
          else { actionMessage.textContent = labels.watchUnavailable; controls(); }
          return;
        }
        if (buttons.joinGame?.isEnabled && buttons.joinGame.isInputEnabled) {
          lobby._joinGame(id);
          return;
        }
        actionMessage.textContent = labels.full;
        controls();
        return;
      }
      pendingAction = { id, mode, playerId };
      showRoom(id);
      renderPage();
    }
    listen(cancel, "click", () => {
      if (screen !== "game" || !pendingAction?.fromGame) return;
      const cancelNativeLeave = pendingAction.startedLeave && match.leaveGameGroup.wantToLeave;
      pendingAction = null;
      actionMessage.textContent = "";
      if (cancelNativeLeave) match.leaveGameGroup._leaveGame();
      controls();
    });
    for (const [control, mode] of [[join, "join"], [watch, "watch"]]) {
      listen(control, "click", () => {
        const match = player && findRoom(player.id);
        if (match) requestRoom(match.id, mode, player.id);
      });
    }
    listen(window, "resize", layout);
    listen(window, "scroll", layout, { passive: true });
    if (window.visualViewport) {
      listen(window.visualViewport, "resize", layout);
      listen(window.visualViewport, "scroll", layout, { passive: true });
    }
    const resize = new ResizeObserver(layout);
    resize.observe(canvas);
    const sidebarChanges = new MutationObserver(changes => {
      let relevant = false;
      for (const change of changes) {
        for (const item of change.removedNodes) {
          if (item.nodeType === 1 && item !== sidebarDock) { resize.unobserve(item); relevant = true; }
        }
        for (const item of change.addedNodes) {
          if (item.nodeType === 1 && item !== sidebarDock) { resize.observe(item); relevant = true; }
        }
      }
      if (relevant) layout();
    });
    if (sidebar) {
      resize.observe(sidebar);
      for (const item of sidebar.children) {
        if (item !== sidebarDock) resize.observe(item);
      }
      sidebarChanges.observe(sidebar, { childList: true });
    }
    return {
      lobby, canvas,
      enter(next, game = null) {
        clearInterval(inGameTimer);
        if (next !== "lobby") {
          for (const motion of orderTweens.values()) motion.stop();
          orderTweens.clear();
        }
        screen = next;
        match = game;
        if (next === "lobby") {
          if (pendingAction?.fromGame) waitForRender(7000);
          lobby._onSizeChangeHandler();
        }
        if (next === "game") {
          inGameTimer = setInterval(() => {
            if (pendingAction?.fromGame && !match.leaveGameGroup.wantToLeave) {
              pendingAction = null;
              actionMessage.textContent = "";
              controls();
            }
            if (!panel.inert && performance.now() - lastRefresh >= 10000) requestRefresh();
          }, 500);
          if (!panel.inert) requestRefresh();
        }
        layout();
      },
      changed(name) {
        if (screen === "game" || screen === "transition") return;
        if (name === "_updateGameButtons") { controls(); return; }
        const previous = slots.length;
        if (name === "_goOfflineUI") {
          clearTimeout(redraw);
          clearTimeout(refreshing);
          redraw = refreshing = 0;
          roomListSource = null;
          available = false;
          nativeRooms = rooms = [];
          roster.update(rooms, false);
          offset = 0;
          pendingAction = null;
          actionMessage.textContent = "";
          player = null;
          lookup?.abort();
          lookup = null;
          lookupFailed = "";
          showSearch(false);
        }
        layout();
        if (name === "_onSizeChangeHandler" && online() && previous !== slots.length && slots.length && !pendingAction?.fromGame) renderPage();
      },
      destroy() {
        events.abort();
        resize.disconnect();
        sidebarChanges.disconnect();
        clearInterval(inGameTimer);
        lookup?.abort();
        lookup = null;
        clearTimeout(redraw);
        clearTimeout(refreshing);
        for (const motion of orderTweens.values()) motion.stop();
        if (Array.prototype.toSorted === sort) Array.prototype.toSorted = originalSort;
        if (Array.prototype.flatMap === readRooms) Array.prototype.flatMap = originalFlatMap;
        sidebarDock.remove();
        root.remove();
      }
    };
  }

  if (!install()) {
    const librariesLoaded = event => {
      if (event.target.tagName === "SCRIPT" && install()) document.removeEventListener("load", librariesLoaded, true);
    };
    document.addEventListener("load", librariesLoaded, true);
  }
})();
