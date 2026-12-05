# TankTrouble Better Chat

A browser extension for [TankTrouble](https://tanktrouble.com/game). Keep a local chat history, change how messages appear during a match, and find players and rooms without leaving the game.

[English](#english) · [简体中文](#简体中文)

## English

### What's new in v4.0.0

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
3. **Updating an unpacked install?** Replace the extension files in the same folder and reload its extension card. Do not replace just `content.js`: v4.0.0 requires several additional files. Refresh TankTrouble after installing or reloading.

Use the **gear beside the in-game chat** for layout and stream options. Use the **browser extension popup** for history management, settings backup, and legacy encoding. Chat history and drafts are stored in the current browser profile, not synced by the extension.

## 简体中文

### v4.0.0 更新内容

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
3. **已有解压版？** 把整套新文件同步到原加载目录，点击扩展卡片的「重新加载」，再刷新 TankTrouble。不要只替换 `content.js`，v4.0.0 需要多个新文件。

**游戏内聊天框旁的齿轮**负责布局和流式显示。**浏览器扩展弹窗**负责历史记录、设置备份与旧式编码。聊天记录和草稿保存在当前浏览器的本地配置中，扩展不会将它们同步到其他设备。

## Links · 相关链接

- [Report an issue · 反馈问题](https://github.com/L-Shy-P/TankTrouble-Better-Chat/issues)
- [Previous documentation in 12 languages · 旧版 12 语言文档](https://github.com/L-Shy-P/TankTrouble-Better-Chat/blob/691f6ff95d4b8c18880f7a9d5832562de1136b59/README.md) (v3.1.0; use the install steps above for v4.0.0)
- [MIT License · MIT 许可证](LICENSE)

The player lookup interaction was inspired by Game Joiner in [TankTrouble Mod Loader](https://github.com/WillyWonkaBar/TankTrouble-Mod-Loader).
