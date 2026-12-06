# AGENTS.md — 「像素世界（Pixel World）」DSH 插件开发交接规范

本仓库当前为 **Phase 1 零构建前端原型**（托管于 GitHub Pages），目标在下一阶段改造为可一键安装（`dsh plugin add dsh-pixel-world`）的 **DeepSeek Harness（DSH）Cordis 插件**。

---

## 1. 项目身份与统一命名

| 用途 | 值 |
|---|---|
| 中文名 | **像素世界** |
| 英文名 | **Pixel World** |
| npm 包名 / GitHub 仓库名 / 目录名 | `dsh-pixel-world`（`https://github.com/mark-qtech/dsh-pixel-world`） |
| Cordis 插件 ID（`cordis.patch.yml`） | `pixel-world` |
| HTTP / SSE 路由前缀 | `/pixel-world`（例如 `/pixel-world/events`、`/pixel-world/steer`、`/pixel-world/cancel`、`/pixel-world/theme-gen`） |
| JSON 主题包格式 | `dsh-pixel-world-theme@1`（向下兼容旧版 `dsh-pixel-theme@1`） |
| `postMessage` 事件 | `pixel-world/focus-session`、`pixel-world/steer-session` |

---

## 2. 不可违背的产品与设计约束

1. **1:1 小人映射原则**：
   - 主角小人严格 1:1 对应本机活跃主会话；子代理精灵严格 1:1 对应活跃子代理（不得画装饰性路人小人充数）。
   - 画面中仅允许 1 个随世界切换的常驻吉祥物作为氛围点缀（如橘猫、三花店猫、蓝色史莱姆、太空扫地机、站长猫、灵宠熊猫等）。
2. **完整重构的世界主题（禁止仅改配色）**：
   - 6 套独立手绘 JS 主题（`art.js`、`themes.js`、`theme-train.js`、`theme-xianxia.js`）+ 7 套声明式 JSON 致敬主题（`packs-shows-a.js`、`packs-shows-b.js`）。
   - 每次新增内置手绘世界必须重构全部 8 个房间、通道、人物服装/子代理造型、手持道具、吉祥物、社交动作、负载天气与 8-bit BGM；7 套致敬主题需持续保持纯风格致敬，不得出现受版权保护的角色名或商标。
   - 用户可分享的自定义主题包必须为纯数据声明式 JSON（`dsh-pixel-world-theme@1`，零可执行代码）。
3. **真实状态 vs 模拟开关彻底分离**：
   - 接入真实 DSH 运行时后自动隐藏 `.bar`（`原型演戏开关`）。
   - 检查器与迷你提醒条内保留真实可用的操作：`↗ 跳转`、待审批/待提问/卡死处理、`agent.steer` 插话纠偏、`agent.cancel` 中断。
4. **零构建 / `file://` 兼容（原型侧保留）**：
   - 前端模块继续保持经典 `<script>`（或兼容 iframe / static mount 两种加载方式），避免静态页退化。

---

## 3. 现有前端代码结构（Phase 1）

- [index.html](index.html)：640×360 像素画布、8 房间标签层、气泡防重叠层、4+2 套外壳 CSS 主题、工具栏、聚焦检查器、会话列表、事件流、战报 / 成就 / 重播导出 / 主题工坊弹窗。
- [art.js](art.js)：640×360 像素核心引擎、`PixelArt.registerTheme` 注册机制、粒子/烟花/流星/雷电天气原语 + 主题 1「🌙 深夜工坊」。
- [themes.js](themes.js)：3 套独立手绘世界（「🍜 料理后厨」「🏰 勇者公会」「🚀 星际空间站」）及各自社交/天气/BGM 逻辑。
- [theme-train.js](theme-train.js)：主题 5「🚂 蒸汽魔法列车」（双层车厢 + 窗外滚动风景）。
- [theme-xianxia.js](theme-xianxia.js)：主题 6「🏯 修仙宗门」（山门 → 炼丹 → 渡劫云海）。
- [themekit.js](themekit.js)：声明式 JSON 主题引擎 `dsh-pixel-world-theme@1`（校验清洗、40+ 参数化道具、像素网格精灵、角色生成器、URL `#pack=` 压缩编解码、AI 提示词模板 `promptFor`）。
- [packs-shows-a.js](packs-shows-a.js) / [packs-shows-b.js](packs-shows-b.js)：7 套影视/动画风格致敬主题包。
- [sim.js](sim.js)：状态机、走廊/梯子/升降通道寻路、社交微剧情、负载天气、SSE 客户端（`connectSSE` + `ingest`）、Web Audio 8-bit 音效、干预钩子（`steerSession` / `jumpToSession`）。
- [fun.js](fun.js)：21 枚像素成就系统、负载天气胶囊、8-bit 程序化动态 BGM、90s 环形录像（8fps）+ 纯 JS LZW `.gif` 导出。
- [studio.js](studio.js)：可视化主题工坊 + `.json` 导入导出 + `#pack=` 分享横幅 + AI 提示词导入面板。
- [app.js](app.js)：画布交互命中检测、动态分层气泡、检查器、迷你挂窗阻塞提醒条、战报渲染。

---

## 4. Phase 2 改造指南：接入真实 DeepSeek Harness

可参照同作者已上线插件 `mark-qtech/dsh-inline-link-preview` 的标准 Cordis 打包方式：

### 4.1 包清单与目录约定
- **`package.json`**：
  - `"name": "dsh-pixel-world"`，`"type": "module"`，`"license": "MIT"`
  - `"engines": { "node": ">=22", "dsh": ">=0.2.2-rc.5 <0.2.4-0" }`
  - `"exports": { ".": "./index.js", "./client": "./client.js", "./locale/*.json": "./locale/*.json", "./icon": "./icon.svg" }`
  - `"dsh"`:
    ```json
    {
      "bundle": { "patch": "./cordis.patch.yml" },
      "client": {
        "platform": "web",
        "immediately": true,
        "inject": [
          "@deepseek-ai/dsh-client-ui-slots",
          "@deepseek-ai/dsh-api-session-controller",
          "@deepseek-ai/dsh-client-locale"
        ]
      }
    }
    ```
- **`cordis.patch.yml`**：
  ```yaml
  - insert:
      - id: pixel-world
        name: dsh-pixel-world
  ```
- **`locale/zh.json` & `locale/en.json`**：提供 `meta.title`（`像素世界` / `Pixel World`）与 `meta.description`。
- **`client.js` 构建规则**：使用独立的非 ESM 浏览器构建产物，结尾通过 `window.__ModuleLoader__.load({ id: 'dsh-pixel-world', factory(require) { ... } })` 挂载（禁止出现未处理的 `import` / `export` 语法）。

### 4.2 宿主事件映射（服务端订阅 → `/pixel-world/events` SSE）
已从官方 DSH 运行时包核实可用的事件类型如下（需过滤/脱敏后再下发到前端 `Sim.ingest`）：
- **会话事件（`session/event` -> `event.type`）**：
  - `turn/start`、`turn/end`（`reason.kind`: `'completed' | 'aborted' | 'blocked'`）
  - `user/message`、`assistant/message`
  - `tool/call`、`tool/result`、`todo/write`
  - `request/header`、`request/context`
  - `session/created`、`session/disposed`、`session/end-seed`、`session/flush`
- **Agent 运行时事件**：
  - `agent/created`、`agent/disposed`、`agent/status`（`'idle' | 'running'`）
  - `agent/inbox/spliced`、`agent/inbox/claimed`、`agent/inbox/discarded`
  - `agent/pre-step`、`agent/request`、`agent/request-error`、`agent/turn-stopping`
  - `llm/stream`、`llm/retry`
- **压缩与子代理事件**：
  - `compaction/start`、`compaction/end`、`compaction/summary`
  - `subagent/start`、`subagent/end`

> 若前端 `sim.js` 的 `ingest(ev)` 需要与真实 DSH 事件的精确载荷对齐，以服务端适配器将官方事件归一化为 `{ sid, parent, kind, data, t }`，同时补充初始化全量快照事件，确保浏览器刷新或晚打开面板时立刻画出所有正在运行的会话与子代理。

### 4.3 真实介入与界面联动
- **会话跳转（`↗ 跳转`）**：Web 客户端通过 `@deepseek-ai/dsh-api-session-controller` 切换到目标 `sid` 会话窗口（或从 iframe 内 `postMessage` 桥接至宿主机控制器）。
- **实时纠偏 / 终止 / 续问**：服务端调用 `Agent` 实例真实方法：
  - `agent.steer(message)`（步边界插话纠偏）
  - `agent.cancel(cause, options)`（立即中止本轮）
  - `agent.followup(message)`（追加下一轮任务）
- **主题工坊「✨ AI 一键生成」**：新增 `/pixel-world/theme-gen` 接口，后端复用用户已在 DSH 配置好的模型与 `PixelThemeKit.promptFor(idea)` 生成 JSON，经 `PixelThemeKit.normalize(...)` 校验后再下发给前端预览与保存。

### 4.4 安全与隐私底线（`awesome-dsh-plugin` 审核硬要求）
1. **Owner 鉴权与 CSRF 防护**：服务端插件 `inject = ['webServer', 'connection']`。**每一条 HTTP 与 SSE 路由**（包括静态资源、`GET /pixel-world/events` 以及所有 `POST` 控制接口）都必须先执行 `ctx.connection.admit(req)` 检查：
   - 必须校验 `admission.peer.principal.kind === 'owner'`，拒绝未认证/非 owner 请求；
   - 检查 `req.headers['sec-fetch-site']`（若存在必须为 `'same-origin'`），防止任意网页跨站调用本地接口；
   - 所有状态变更型 `POST` 接口（`/pixel-world/steer`、`/pixel-world/cancel`、`/pixel-world/theme-gen` 等）必须额外校验自定义请求头（如 `x-dsh-pixel-world: 1`）。
2. **事件数据最小化脱敏**：推送到 SSE 的 `data.summary` / `data.target` 仅保留简短可读摘要（截断长度、脱敏密钥/Token/环境变量，不广播文件内容全文或完整提示词）。
3. **无外网依赖**：不得加载外部 CDN 脚本或字体；自绘 UI 与像素引擎完全离线自包含。
