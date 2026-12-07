# 像素世界（Pixel World）

![像素世界实录](./assets/demo.gif)

用 16-bit 像素风动画实时展示 **DeepSeek Harness（DSH）会话与子代理运行状态**。每个活跃主会话 1:1 对应 1 位像素小人，每个活跃子代理 1:1 对应 1 个同色小助手，沿着 8 阶段连通建筑实时跑动，并支持置顶小窗实时审批、`agent.steer` 插话纠偏与直接让你的 DS 生成新世界。

> **Live 16-bit pixel-art world visualizer & controller for DeepSeek Harness (DSH)**: 1:1 active session & subagent mapping across 8 connected stage rooms, 13 built-in worlds + 8 bundled community themes, User-DS AI Theme Studio (zero extra API keys), external always-on-top window, live steer/cancel/approval controls, load weather, 8-bit BGM & GIF replay.
>
> - 🎮 **在线 3 秒试玩（免安装）**：https://mark-qtech.github.io/dsh-pixel-world/
> - 🐱 **直达社区猫咖**：https://mark-qtech.github.io/dsh-pixel-world/?theme=cat-cafe · 🍲 **赛博火锅夜市**：https://mark-qtech.github.io/dsh-pixel-world/?theme=cyber-hotpot
> - 🔗 支持 `?theme=<编号>`、`?remix=<编号>`、`?sse=<事件流地址>` 与 `#pack=<分享包>`

## 21 套开箱即玩的像素世界（6 手绘 + 7 影视致敬 + 8 社区精选）

不是换皮肤调色——切换世界后，**8 个房间建筑、通道、人物服装、子代理造型、手持道具、吉祥物、彩蛋互动、社交动作、负载天气与 8-bit BGM 全部随世界重构**。

### 6 套独立手绘世界

| 主题 | 特色场景 | 吉祥物 & 彩蛋 | 社交动作 & 负载天气 |
|---|---|---|---|
| **🌙 深夜工坊** (`workshop`) | 收件驿站 → 思考反应堆 → 蒸汽工坊 → 星空营地 | 🐱 橘猫、篝火添柴、橡皮鸭、许愿流星 | 击掌 / 吐槽 429 · 夜雨 → 雷暴 → 彩虹 |
| **🍜 料理后厨** (`kitchen`) | 点菜窗口 → 高压锅浓缩 → 猛火炒锅灶 → 茶歇后院 | 🐱 三花店猫、招财猫金币雨、红灯笼、热茶壶 | 走廊递酱油 / 碰茶杯 · 食客排长队 → 爆单飞票 |
| **🏰 勇者公会** (`fantasy`) | 悬赏布告栏 → 金色炼成阵 → 炼金占星阵 → 酒馆橡树庭 | 💧 蓝色史莱姆、龙巢宝箱、蓝色魔火、双月星尘 | 碰麦酒杯 · 紫色魔雾 → 血月巨龙 Boss 战 → 彩虹 |
| **🚀 星际空间站** (`space`) | 深空通讯桥 → 量子奇点压缩 → 曲率反应堆 → 零重力观星舱 | 🤖 太空扫地机、舷窗召 UFO、零重力咖啡 | 零重力击掌波纹 · 黄色戒备 → 红色警报流星雨 → 极光 |
| **🚂 蒸汽魔法列车** (`train`) | 8 节双层车厢，窗外夜色山林实时飞驰，底部铁轨滚轮 | 🐱 戴大檐帽站长猫、拉蒸汽汽笛、加煤、夜行快车 | 碰拳 / 递热茶 · 疾驰雨雾 → 雷暴隧道闪烁 → 彩虹 |
| **🏯 修仙宗门** (`xianxia`) | 山门接引殿 → 藏经阁炼丹压缩 → 九转丹房（429 炸炉）→ 云海打坐崖 | 🐼 灵宠胖熊猫、敲宗门铜钟、丹炉出丹、御剑掠空 | 抱拳行礼「道友请留步」· 灵雾 → 紫雷天劫 → 祥云彩虹 |

![蒸汽魔法列车](./assets/world-train.png)
![修仙宗门](./assets/world-xianxia.png)

### 7 套影视 / 动画风格致敬世界（纯数据 JSON 主题包，可在工坊二创）

> 均为纯风格致敬，不使用任何受版权保护的角色名与商标。

| 主题 | 风格致敬 | 特色亮点 |
|---|---|---|
| **❄️ 剪纸雪山小镇** (`snowtown`) | 剪纸冬日雪山小镇风 | 剪纸大圆头绒球帽小人、校车站牌、缆车通道、雪人吉祥物、暴风雪天气 |
| **⚛️ 极客合租公寓** (`geekapt`) | 极客室友喜剧公寓风 | 4A 走廊 X 封条「故障中」电梯、公式白板、客厅专座沙发、天台望远镜、薛定谔小猫 |
| **🧪 沙漠房车实验室** (`desertlab`) | 沙漠房车化学实验风 | 黄色防护服 + 平顶礼帽 + 防毒面具、冒烟沙漠房车、蓝晶核心、`99.1%!` 出货台、沙尘暴 |
| **🍩 黄色小镇核电站** (`yellowtown`) | 卡通黄色小镇与核电风 | 明亮卡通大眼小人、`0天事故` 安全牌、7G 绿光反应堆、粉色沙发客厅、糖霜甜甜圈吉祥物 |
| **🌀 车库传送门实验室** (`portallab`) | 疯狂科幻车库与传送门风 | 绿光旋转传送门、外星标本缸、跨维度广播台、蓝果冻帮手、停机坪飞碟、发光小酸瓜 |
| **☕ 街角橙沙发咖啡馆** (`coffeelounge`) | 90 年代都市公寓与咖啡馆风 | 紫墙猫眼黄相框、巨型橙沙发、手冲拉花台、夕阳露台吉他、小鸭小鸡吉祥物、爵士 BGM |
| **🏮 七侠古镇客栈** (`wulininn`) | 古装江湖喜剧客栈风 | 大堂算盘账台、后院大灶、说书茶台、月夜瓦檐屋顶谈心、信鸽子代理、肥白猫 |

### 8 套社区精选世界（内置离线可读，点广场一键试玩 / AI 二创）

| 主题 | 编号 | 特色 |
|---|---|---|
| **🏢 深夜大厂工位** | `#midnight-office` | 冰美式茶水间、白板评审、429 红灯机房与楼顶天台吹风 |
| **🧋 爆单奶茶店** | `#boba-shop` | 手打柠檬茶、煮珍珠大锅、外卖架与露天卡座 |
| **🐱 街角治愈猫咖** | `#cat-cafe` | 猫爬架、呼噜意式机、猫爪拉花台与阳光玻璃花房 |
| **🍲 赛博重庆火锅夜市** | `#cyber-hotpot` | 暴雨夜轻轨穿楼、九宫格红汤核、霓虹义体摊与江边天台 |
| **♨️ 雪山温泉旅馆** | `#snow-onsen` | 暖炉木屋玄关、地热沸泉核、榻榻米茶房与飘雪露天风吕 |
| **🏥 代码急诊室 ICU** | `#code-icu` | P0 告警分诊台、心电水位监护、429 除颤抢救核与热修手术室 |
| **🕹️ 90年代霓虹街机厅** | `#arcade-90s` | 换币前台、Boss 对战核、联机主板桌与门口冰橘子汽水摊 |
| **🍵 竹林烟雨茶馆** | `#bamboo-teahouse` | 青石山门、压茶饼机、炭炉煮茗核与听雨竹林亭 |

## 核心功能

- **1:1 真实状态映射与实时介入**：同步活跃主会话与正在运行的子代理；支持识别等审批、等提问、超时卡死（沙漏计时）、死循环预警与上下文水位；检查器支持 **`↗ 跳转`**（聚焦目标会话）、**`agent.steer`** 插话纠偏、**`agent.followup`** 续问、**`agent.cancel`** 紧急中断，以及直接在画布内批准/拒绝审批和回答提问。
- **📌 外部独立置顶窗口（迷你 / 完整双视图）**：点击顶栏 **`📌 置顶`** 在 DeepSeek 窗口之外打开始终置顶独立窗（macOS 原生 Cocoa `WKWebView` `NSFloatingWindowLevel`、Windows Edge/Chrome `--app` + Win32 `HWND_TOPMOST`、Chrome/Edge `dsh web` 使用 Document Picture-in-Picture），并可在 **`520×350` 迷你窗**与 **`980×640` 完整工作台**间一键切换。
- **🎨 极简 AI 像素主题工坊（直接交给你的 DS 生成 · 零手动配置 · 零额外 Key）**：
  - 分屏两页（「**🎨 AI 造世界**」与「**🌐 社区广场**」），顶部卡片点击即可直接编辑主题名与简介；点 **`🎲 换个灵感`** 一键随机生成名字、简介与创意描述。
  - 在 DSH 中点 **`✨ 让 DS 造新世界`** / **`🔧 让 DS 接着改`** 直接派发给用户自己的 DS 会话（左侧可看自己的 DS 小人跑完流程），回复后服务端自动校验脱敏并通过 SSE 热更新画布；同时支持 **`🎨 换配色`**、**`💬 换台词`**、**`🐾 换角色/吉祥物`** 与 **`⏪ 撤销`**。
  - 离线网页版同样免填 Key：支持 **`📋 复制造新世界提示词`**、**`🔧 复制修改提示词`** 与粘贴完整 JSON / `pixelWorldPatch` 局部补丁 / `#pack=...` 链接，导入后保留原文并可一键清空。
- **🌐 零运维社区广场 & 12 位唯一分享编号**：
  - 每个新建/二创/AI 生成的主题自动分配 **12 位 Crockford Base32 时间有序唯一编号**（剔除易混淆 `i/l/o/u`，免手填、不撞车），可直接用于 `?theme=<编号>` 分享与广场搜索。
  - 点击 **`📤 投稿`** 自动把标题、编号、简介、标签与可点击在线试玩的 `#pack=...` 主题包全部预填进 GitHub Issue 表单（超长主题自动降级复制剪贴板），提交后由 GitHub Actions 自动校验并回复试玩链接。
- **小人社交、21 枚成就、负载天气、8-bit BGM、今日战报与 GIF 导出**：
  - 相遇击掌/吐槽 429/子代理敬礼；21 枚真实事件成就徽章；随负载自动切换晴朗 → 忙碌 → 风暴 → 彩虹/极光；Web Audio 8-bit 专属 BGM（默认关闭）。
  - 内置 90 秒环形录像（8 fps），支持 1×–8× 回放并一键导出带 **`dsh-pixel-world · #编号`** 水印的 `.gif`；今日战报支持一键复制晒图战报。

## 作为 DSH 插件安装使用

DSH 的 `dsh plugin` 命令需要显式指定 `--profile`（放在 `add` / `remove` 之前）：

```sh
# DSH Desktop 桌面端（先退出桌面端再执行，装完重新打开）：
dsh plugin --profile desktop add github:mark-qtech/dsh-pixel-world

# DSH Web 端（dsh web）：
dsh plugin --profile web add github:mark-qtech/dsh-pixel-world
```

也可以直接安装指定 Release 包或本地源码目录：

```sh
dsh plugin --profile desktop add https://github.com/mark-qtech/dsh-pixel-world/releases/download/v0.3.2/dsh-pixel-world-0.3.2.tgz
# 或本地源码：
dsh plugin --profile desktop add ./dsh-pixel-world
```

安装并启动 DSH Desktop 或 `dsh web` 后，左侧边栏会出现 **「像素世界」** 面板入口（自动隐藏原型演戏条并接入真实 DSH SSE 运行时）。

- **安全与隐私**：所有 HTTP 与 SSE 路由均强制执行 `ctx.connection.admit(req)` owner 鉴权、`sec-fetch-site: same-origin` 检查与自定义头 CSRF 防护；SSE 摘要自动脱敏密钥与令牌，不广播文件全文或完整提示词；零外网 CDN 依赖，插件内默认离线运行。

## 本地原型预览与开发测试

无需安装 DSH 也可直接用浏览器打开 `index.html`（零构建、兼容 `file://`），或：

```sh
npx -y serve .
```

插件开发构建与测试：

```sh
npm install
npm run build
npm test
npm pack --dry-run
```

## 实时 SSE 事件信封

切换到「数据源：实时 SSE」（或访问 `?sse=/pixel-world/events` / `?live=1`），每条 `data:` 为一条归一化脱敏 JSON：

```json
{
  "sid": "ses_abc",
  "parent": null,
  "kind": "tool/call",
  "data": { "name": "fs.edit", "target": "src/callback.ts", "summary": "fs.edit src/callback.ts" },
  "t": 1765040000000
}
```

