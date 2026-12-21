# TankTrouble Better Chat

A browser extension for [TankTrouble](https://tanktrouble.com/game). Keep a local chat history, change how messages appear during a match, and find players and rooms without leaving the game.

[English](#english) · [简体中文](#简体中文)

## English

### What's new in v4.1.1

- **Multi-Display Streaming & Auto-Sizing**: Fixes streaming messages stalling or list height freezing across multi-monitor focus switches (`window` blur / tab hide) and mixed-DPI / height-constrained monitor moves (`chatStreamIdleRefHeight` proportional scaling and viewport flip sync).
- **In-Game Frame Rate & Auto-Scroll**: Eliminates per-frame style recalculation cascades on new messages (`@property` non-inherited fade & `style.order`), and restores reliable auto-scroll tracking.
- **Browser Zoom & Narrow Lobby Layout**: Keeps the `Rooms` toolbar outside the game canvas under high zoom clipping, narrow sidebars, and vertical scrollbars.
- **Popup Typography & Repo Links**: Softens popup title/label contrast and weight, and updates all repository/update URLs to `TankTrouble-Better-Chat`.

#### v4.1.0 highlights

- **Unified UI Themes (Dark Tech & Light Clean)**: Switch between **Dark Tech** and **Light Clean** in the extension popup; both the popup and all in-page buttons, lobby panels, chat settings, composer, multi-select toolbar, and copy menus update in sync.
- **Idle Messages-Only Mode & Smoother Composer**: Added **Hide input box when idle** under Stream display settings; unified composer height/baseline and cross-fade transition between offline draft placeholders (localized in 12 languages) and live `Message` input.
- **Full Data Backup & Color Preservation**: Added one-click **Full Export / Full Import** (settings + chat history + drafts), symmetric single-line backup controls, and full preservation of custom text/username/system/SVG colors.
- **Lobby & Scroll Fixes**: Keeps the `Rooms` toolbar aligned under the right sidebar without overlapping the in-game canvas, speeds up animations and visible-page joining, and eliminates fast send + auto-collapse scroll drift and frame drops.

#### v4.0.0 baseline highlights

This comparison uses [v3.1.0, the previous public build](https://github.com/L-Shy-P/TankTrouble-Better-Chat/tree/691f6ff95d4b8c18880f7a9d5832562de1136b59), as its baseline.

| Area | v3.1.0 | v4.0.0 |
| --- | --- | --- |
| Multilingual chat | **Chat Unblock** was centered on sending and decoding legacy-encoded messages. | Renamed **Better Chat**. Ordinary chat uses the game's native multilingual input by default. Legacy sending is opt-in; decoding can be controlled separately. |
| Chat history and drafts | Multi-select, copying, and text export worked on the messages currently available in chat. | Local chat history can be restored after reloading the page. Browse and search it by date, export a day's messages or the whole cache, and manage retention and trash. Unsent text is saved as a draft; you can type before connecting, but sending still requires a connection. |
| Chat layout and streaming | Used the game's original message order and chat layout. | Choose normal or reversed order, move the chat bubble, resize the message area, and adjust font size and line spacing. Stream mode can keep a compact history visible or show only new messages temporarily. In temporary mode you can set display times and the maximum number of messages. |
| Chat controls | Already had multi-select, batch copy, and batch export. | Adds reverse-order copying, an optional reading-direction label, and a toolbar that can stay visible. The in-game gear lets you hide system messages or mute players locally. When their nickname is available, unverified players are shown as **× Name ×** rather than **×××**; click a name to insert a mention. |
| Lobby | Kept the standard room browser. | Adds a **Rooms and players** panel with room modes, premium-room indicators, and player lists for matches, queues, and spectators. Find a player's room and queue a join or spectate switch for the end of your current online round. |
| Settings | Language and legacy encoding settings were available in the extension popup. | Adds a settings backup you can export or import. The settings backup does not include chat history; use the history export for messages. |

### Install or update

1. [Download the current source ZIP](https://github.com/L-Shy-P/TankTrouble-Better-Chat/archive/refs/heads/master.zip) and extract it.
2. In Chrome, open `chrome://extensions`; in Edge, open `edge://extensions`. Enable **Developer mode**, select **Load unpacked**, and choose the folder containing `manifest.json`.
3. **Updating an unpacked install?** Replace the extension files in the same folder and reload its extension card. Do not rename the unpacked folder or remove the extension card before exporting a full backup — Chrome/Edge binds local extension storage to the folder path when no fixed key is set, so renaming/re-loading creates a new ID and cannot read old history or settings. Do not replace just `content.js`: v4.0.0 requires several additional files. Refresh TankTrouble after installing or reloading.

Use the **gear beside the in-game chat** for layout and stream options. Use the **browser extension popup** for history management, settings backup, and legacy encoding. Chat history and drafts are stored in the current browser profile, not synced by the extension.

## 简体中文

### v4.1.1 更新内容

- **多显示器流式显示与自动伸缩**：修复多显示器切窗失焦后编辑态卡死导致流式失效的问题，并按屏幕可用高度比例适配不同缩放/分辨率显示器切换时的流式收起高度与浮出方向。
- **对局帧率与自动滚动**：优化新消息到达时的样式与滚动性能，消除短暂掉帧并修复消息列表偶尔不自动滚动的问题。
- **浏览器缩放与房间按钮定位**：修复高缩放裁剪侧栏、窄侧栏及存在纵向滚动条时 `Rooms / 房间列表` 按钮被挤入地图画布或截断文字的问题。
- **扩展面板视觉与仓库链接**：柔和弹窗标题文字对比度与字重，并将所有仓库与更新检测链接同步为 `TankTrouble-Better-Chat`。

#### v4.1.0 更新内容

- **双风格统一视觉（深色科技 / 浅色简洁）**：扩展弹窗支持一键切换**深色科技**与**浅色简洁**两种主题，扩展弹窗与游戏内房间按钮、聊天设置、输入区、多选工具栏及复制浮窗视觉完全统一。
- **纯消息模式与输入过渡优化**：流式设置新增**空闲时隐藏输入框**；统一离线草稿（12 语言本地化）与官方 `Message` 输入框高度、基线与淡入过渡，消除高度跳动；优化备份页排版与按钮配色。
- **完整数据备份与消息色彩保留**：备份页新增**导出完整备份 / 导入完整备份**（含设置、全部历史记录与草稿），并完整保留全局/私聊/系统/SVG 消息与用户名颜色及描边。
- **房间面板与性能修复**：对局中 `Rooms` 按钮稳定停靠在右侧栏下方不遮挡游戏画布，加快展开与加房响应；修复快速发消息后自动收起引起的滚动定位偏差与帧率波动。

#### v4.0.0 基础更新对照

以下对比以 [GitHub 上一版公开构建 v3.1.0](https://github.com/L-Shy-P/TankTrouble-Better-Chat/tree/691f6ff95d4b8c18880f7a9d5832562de1136b59) 为基准。

| 功能 | v3.1.0 | v4.0.0 |
| --- | --- | --- |
| 多语言聊天 | **Chat Unblock** 主要靠旧式编码收发多语言消息。 | 更名为 **Better Chat**。日常聊天默认使用官网原生多语言输入；旧式发送编码仅在需要时开启，接收解码可以单独设置。 |
| 聊天记录与草稿 | 已支持多选、复制和导出当时可用的消息。 | 新增本地聊天记录，刷新后可恢复；可以按日期浏览、搜索、导出当天或全部缓存，并管理保留期限和回收站。未发送的文字会保存为草稿；没连上服务器也能先打字，但不能发送。 |
| 布局与流式显示 | 使用官网原有的消息顺序和聊天布局。 | 支持正向、反向显示，可移动聊天气泡、拖动调整消息区、修改字号和行高。流式可以保留一块可调的常显消息区，也可以只临时显示新消息，按设定的时长和条数显示。 |
| 聊天操作 | 已有多选、批量复制和批量导出。 | 新增反向复制、可选阅读方向提示、工具栏常驻，以及隐藏系统消息和本地屏蔽玩家。未验证昵称在原名可用时显示为 **× 名字 ×**，而不是一律显示 **×××**；可点击昵称提及。 |
| 大厅房间 | 使用官网房间列表。 | 新增「房间与玩家」面板，可以看游戏模式、金色会员房标识，以及对局、排队和观战名单。可以找玩家所在的房间；联机对局中可以预约在本回合结束后加入或观战另一间房。 |
| 设置备份 | 可在扩展弹窗中设置界面语言和旧式编码。 | 支持导出和导入扩展设置。设置备份不含聊天记录，需要保存消息时请使用聊天记录导出。 |

### 安装与更新

1. [下载当前源码 ZIP](https://github.com/L-Shy-P/TankTrouble-Better-Chat/archive/refs/heads/master.zip)，解压到本地。
2. Chrome 打开 `chrome://extensions`，Edge 打开 `edge://extensions`。开启「开发人员模式」，点击「加载解压缩的扩展」，选择包含 `manifest.json` 的文件夹。
3. **已有解压版？** 把整套新文件同步到原加载目录，点击扩展卡片的「重新加载」，再刷新 TankTrouble。不要在未导出完整备份前更改扩展文件夹名称或移除旧扩展卡片再重新导入——未固定密钥的解压扩展由文件夹路径生成扩展 ID，改名或删卡重装会生成新 ID 导致本地聊天记录与设置无法读取。不要只替换 `content.js`，v4.0.0 需要多个新文件。

**游戏内聊天框旁的齿轮**负责布局和流式显示。**浏览器扩展弹窗**负责历史记录、设置备份与旧式编码。聊天记录和草稿保存在当前浏览器的本地配置中，扩展不会将它们同步到其他设备。

## Links · 相关链接

- [Report an issue · 反馈问题](https://github.com/L-Shy-P/TankTrouble-Better-Chat/issues)
- [Previous documentation in 12 languages · 旧版 12 语言文档](https://github.com/L-Shy-P/TankTrouble-Better-Chat/blob/691f6ff95d4b8c18880f7a9d5832562de1136b59/README.md) (v3.1.0; use the install steps above for v4.0.0)
- [MIT License · MIT 许可证](LICENSE)

The player lookup interaction was inspired by Game Joiner in [TankTrouble Mod Loader](https://github.com/WillyWonkaBar/TankTrouble-Mod-Loader).
