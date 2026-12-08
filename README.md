<div align="center">

<img src="./assets/icon.png" width="88" height="88" alt="像素世界 Pixel World 图标" />

# 像素世界 · Pixel World

**把你在 DeepSeek Harness 里跑的会话和子代理，1:1 变成桌面置顶 16-bit 像素世界里实时打工的小人（真·能干活的极客桌面宠物 / 桌宠）。**

**切走写代码再也不怕漏看审批干等半小时——桌角小窗盯盘、`Y` 键「准奏」秒放行、`S` 键插话纠偏、429 炸炉暴雨预警，还能让你的 DS 零 Key 一句话造新世界！**

简体中文 | [English](./README.en.md)

🎮 **[免安装 3 秒在线试玩](https://mark-qtech.github.io/dsh-pixel-world/)**（爆款直达：[👑 御书房批折子](https://mark-qtech.github.io/dsh-pixel-world/?theme=imperial-study) · [🕺 海底捞甩面局](https://mark-qtech.github.io/dsh-pixel-world/?theme=haidilao-kitchen) · [🛵 赛博城中村](https://mark-qtech.github.io/dsh-pixel-world/?theme=cyber-village) · [🏯 修仙宗门](https://mark-qtech.github.io/dsh-pixel-world/?theme=xianxia) · [🍲 赛博火锅](https://mark-qtech.github.io/dsh-pixel-world/?theme=cyber-hotpot)）

当前版本：**`0.6.1`** · 兼容 DeepSeek Harness **`>=0.2.2-rc.5 <0.2.4-0`**（支持 DSH 桌面端 / `dsh web`）

</div>

![像素世界实机动画](./assets/demo.gif)

---

## 为什么装了就舍不得关？3 秒看懂对比

同时开三四个仓库让 Agent 跑任务时，最烦的就是 **「切出去干活忘了点权限审批」**、**「一堆子代理不知道谁卡住了」**、**「眼看 Agent 改错方向刹不住车」**。

| 高频痛点 | 没装之前（干瞪眼黑框） | 装上「像素世界」之后 |
| --- | --- | --- |
| **切出窗口漏审批** | 切去 IDE 或浏览器忙别的，Agent 卡在权限确认傻等半小时才发现 | **`📌 520×380` 独立置顶迷你窗**挂在屏幕角落，小人举牌求助，**小窗内直接点「批准 / 拒绝」或按 `Y`（准奏）/ `N` 秒放行** |
| **多会话子代理盲盒** | 左边会话列表一排转圈，分不清哪个仓库在思考、哪个子代理在跑单测 | **1:1 像素小人顶着 `📁 仓库名` 在 8 间工位房跑动**，派子代理直接飞发光包裹 + 状态连线 + **可点击协作树** |
| **Agent 跑偏刹不住** | 看着它往错的文件里狂改，只能干等跑完或硬掐重来 | 小窗或面板内 **按 `S` 直接插话纠偏（`agent.steer`）**，下一步边界平滑拐弯，不浪费前面跑出的上下文 |
| **429 限流 / 爆上下文** | 上下文悄悄飙满、连续撞 429 退避重试却毫无体感 | **`≥80%` 水位红线高亮** + 画面天降紫雷天劫 / 暴雨 / 丹炉炸炉（还能自动切进「代码急诊室 ICU」场景） |
| **对着日志流太枯燥** | 每天十几个小时盯着冷冰冰的终端滚字 | **24 套重构级 16-bit 世界**（点 `🎲 随机` 秒盲盒切景）+ **零 Key 让 DS 一句话造新世界** + **带赛博称号的打工日报海报** |

![像素世界 v0.6.1 实时多代理协作与检查器](./assets/preview.png)

---

## 10 秒快速安装

### 方式一：插件市场一键安装（最省心）

打开 DeepSeek Harness **「插件 → 插件市场」**，直接搜索 **`像素世界`**、**`桌宠`** 或 **`dsh-pixel-world`**，点击 **安装** 即可在左侧边栏打开！

### 方式二：命令行一键安装

```sh
# DSH Desktop 桌面端（先退出桌面端再执行，装完重新打开）：
dsh plugin --profile desktop add github:mark-qtech/dsh-pixel-world

# DSH Web 端（dsh web）：
dsh plugin --profile web add github:mark-qtech/dsh-pixel-world

# 或直接指定最新 v0.6.1 预构建离线包（国内网络更稳）：
dsh plugin --profile desktop add "https://github.com/mark-qtech/dsh-pixel-world/releases/download/v0.6.1/dsh-pixel-world-0.6.1.tgz"
```

---

## 六大核心亮点

<table>
<tr>
<td width="50%" valign="top">
<b>👑 1. 御书房批折子 / 海底捞甩面 / 修仙渡劫等 24 套世界</b><br>
切换世界（或点 <b><code>🎲 随机</code></b> 盲盒）后，<b>8 个房间建筑、通道、穿搭、子代理造型、吉祥物、走廊社交、负载天气与 8-bit BGM 全部重绘</b>——在「御书房」里 Agent 求审批=大臣递奏折，按 <code>Y</code> 就是「准奏」，派子代理=八百里加急飞骑！<br><br>
<img src="./assets/world-imperial.png" alt="御书房批折子实时多代理画面" />
</td>
<td width="50%" valign="top">
<b>🏯 2. 多子代理飞包连线 + 置顶迷你盯盘控台</b><br>
主会话派发/回收子代理实时飞出抛物线发光任务包，右侧<b>子代理协作树</b>一键定位任意分支；点顶栏 <b><code>📌 置顶</code></b> 即可在 DSH 窗口外唤起原生置顶小窗（macOS / Windows / Linux / Web PiP 全支持）。<br><br>
<img src="./assets/world-xianxia.png" alt="修仙宗门与子代理协作树" />
</td>
</tr>
<tr>
<td width="50%" valign="top">
<b>✨ 3. 零 Key 让你的 DS 一句话造新世界 + 社区广场</b><br>
不用额外填任何 API Key！点 <b><code>🎨 主题工坊</code></b> 输入脑洞（如「暴雨夜赛博拉面摊，吉祥物换成柴犬」），直接调度你自己的 DS 生成带视差窗景与氛围粒子的新世界；内置社区广场支持一键试玩、AI 二创与云端增量更新。<br><br>
<img src="./assets/show-portallab.png" alt="AI 主题工坊与社区广场" />
</td>
<td width="50%" valign="top">
<b>🖼 4. 带「今日赛博称号」的像素打工日报海报 & GIF 回放</b><br>
下班前点 <b><code>📊 战报 → 导出打工日报 PNG</code></b>，自动根据当日战绩授予<b>「👑 九五至尊·朱批大总管」「⚡ 扛过天劫·渡劫期赛博包工头」</b>等专属称号海报；还能导出 90 秒 <code>.gif</code> 实录、解锁 21 枚成就给吉祥物戴皇冠/墨镜/光环！<br><br>
<img src="./assets/daily-poster.png" alt="今日像素打工日报 PNG 海报" />
</td>
</tr>
</table>

### 5. `🎭 智能自动切景` + `🔕 零打扰按需通知` + `⌨️ 极客快捷键`
- **智能自动切景（默认关闭，绝不抢手动选择）**：开启后可按白班 / 深夜自动切换氛围世界，遇到连续 `429` 限流或卡死自动切入「🏥 代码急诊室 ICU」抢修，恢复平稳 20 秒后自动切回。
- **按需桌面通知（默认关闭 `🔕`）**：只有你主动点亮通知后，才会在待审批、待回答提问、卡死或跑完时推送系统通知。
- **单手键盘流**：`Y` 批准放行 · `N` 拒绝/中断 · `S` 聚焦插话纠偏 · `[` / `]` 快速切换活跃会话。

### 6. `🌐 中英双语无缝切换`
- 顶栏一键 **`🌐 EN / 中文`**（默认自动跟随 DSH 宿主语言），8 大工位房间、13 套内置世界建筑名、检查器、21 枚成就、打工日报海报与 AI 造世界提示词全量双语化。

---

## 24 套开箱即玩世界一览（点击名称可直接在线试玩）

<details open>
<summary><b>🎨 6 套独立手绘世界（点击展开 / 收起）</b></summary>

| 世界 | 8 间连通场景动线 | 专属吉祥物 & 互动彩蛋 | 走廊社交 & 负载天气 |
| --- | --- | --- | --- |
| **[🌙 深夜工坊](https://mark-qtech.github.io/dsh-pixel-world/?theme=workshop)** | 收件驿站 → 思考反应堆 → 蒸汽工坊 → 星空营地 | 🐱 橘猫、篝火添柴、橡皮鸭、许愿流星 | 击掌 / 吐槽 429 · 夜雨 → 雷暴 → 彩虹 |
| **[🍜 料理后厨](https://mark-qtech.github.io/dsh-pixel-world/?theme=kitchen)** | 点菜窗口 → 高压锅浓缩 → 猛火炒锅灶 → 茶歇后院 | 🐱 三花店猫、招财猫金币雨、红灯笼、热茶壶 | 走廊递酱油 / 碰茶杯 · 食客排长队 → 爆单飞票 |
| **[🏰 勇者公会](https://mark-qtech.github.io/dsh-pixel-world/?theme=fantasy)** | 悬赏布告栏 → 金色炼成阵 → 炼金占星阵 → 酒馆橡树庭 | 💧 蓝色史莱姆、龙巢宝箱、蓝色魔火、双月星尘 | 碰麦酒杯 · 紫色魔雾 → 血月巨龙 Boss 战 → 彩虹 |
| **[🚀 星际空间站](https://mark-qtech.github.io/dsh-pixel-world/?theme=space)** | 深空通讯桥 → 量子奇点压缩 → 曲率反应堆 → 零重力观星舱 | 🤖 太空扫地机、舷窗召 UFO、零重力咖啡 | 零重力击掌波纹 · 黄色戒备 → 红色警报流星雨 → 极光 |
| **[🚂 蒸汽魔法列车](https://mark-qtech.github.io/dsh-pixel-world/?theme=train)** | 8 节双层车厢，窗外夜色山林实时飞驰，底部铁轨滚轮 | 🐱 大檐帽站长猫、拉蒸汽汽笛、加煤、夜行快车 | 碰拳 / 递热茶 · 疾驰雨雾 → 雷暴隧道闪烁 → 彩虹 |
| **[🏯 修仙宗门](https://mark-qtech.github.io/dsh-pixel-world/?theme=xianxia)** | 山门接引殿 → 藏经阁炼丹浓缩 → 九转丹房（429 炸炉）→ 云海打坐崖 | 🐼 灵宠胖熊猫、敲宗门铜钟、丹炉出丹、御剑掠空 | 抱拳「道友请留步」· 灵雾 → 紫雷天劫 → 祥云彩虹 |

</details>

<details open>
<summary><b>🎬 7 套影视 / 动画风格致敬世界 + 🌐 11 套社区爆款世界（点击展开全部 18 套）</b></summary>

> 均为纯数据声明式 JSON 主题包（`dsh-pixel-world-theme@1`），零版权角色名与商标，可在主题工坊一键二创：

- **[❄️ 剪纸雪山小镇](https://mark-qtech.github.io/dsh-pixel-world/?theme=snowtown)** · **[⚛️ 极客合租公寓](https://mark-qtech.github.io/dsh-pixel-world/?theme=geekapt)** · **[🧪 沙漠房车实验室](https://mark-qtech.github.io/dsh-pixel-world/?theme=desertlab)** · **[🍩 黄色小镇核电站](https://mark-qtech.github.io/dsh-pixel-world/?theme=yellowtown)** · **[🌀 车库传送门实验室](https://mark-qtech.github.io/dsh-pixel-world/?theme=portallab)** · **[☕ 街角橙沙发咖啡馆](https://mark-qtech.github.io/dsh-pixel-world/?theme=coffeelounge)** · **[🏮 七侠古镇客栈](https://mark-qtech.github.io/dsh-pixel-world/?theme=wulininn)**

**内置离线社区精选 11 套（打开顶栏 `🌐 广场` 或 `🎲 随机` 即可秒切，点 `🔄 更新广场` 拉取云端新投稿）**：
- 🔥 **新上爆梗三连**：**[👑 御书房批折子](https://mark-qtech.github.io/dsh-pixel-world/?theme=imperial-study)**（按 `Y` 准奏 / 按 `S` 发回重议 / 八百里加急子代理） · **[🕺 深夜海底捞甩面局](https://mark-qtech.github.io/dsh-pixel-world/?theme=haidilao-kitchen)**（丝滑扯面 + 全员举灯牌跟所有 Bug 说拜拜） · **[🛵 赛博城中村修车铺](https://mark-qtech.github.io/dsh-pixel-world/?theme=cyber-village)**（握手楼霓虹飞线 + 天台塑料红凳烧烤）
- **[🏢 深夜大厂工位](https://mark-qtech.github.io/dsh-pixel-world/?theme=midnight-office)** · **[🧋 爆单奶茶店](https://mark-qtech.github.io/dsh-pixel-world/?theme=boba-shop)** · **[🐱 街角治愈猫咖](https://mark-qtech.github.io/dsh-pixel-world/?theme=cat-cafe)** · **[🍲 赛博重庆火锅夜市](https://mark-qtech.github.io/dsh-pixel-world/?theme=cyber-hotpot)**
- **[♨️ 雪山温泉旅馆](https://mark-qtech.github.io/dsh-pixel-world/?theme=snow-onsen)** · **[🏥 代码急诊室 ICU](https://mark-qtech.github.io/dsh-pixel-world/?theme=code-icu)** · **[🕹️ 90年代霓虹街机厅](https://mark-qtech.github.io/dsh-pixel-world/?theme=arcade-90s)** · **[🍵 竹林烟雨茶馆](https://mark-qtech.github.io/dsh-pixel-world/?theme=bamboo-teahouse)**

</details>

---

## 安全、性能与隐私底线

- **严格本机 Owner 鉴权**：所有 HTTP / SSE 路由强制校验 `ctx.connection.admit(req)`（仅限 `owner`）、`sec-fetch-site: same-origin` 与自定义头 CSRF 守卫，任意外部网页均无法跨站窥探或调用。
- **最小化脱敏不泄密**：SSE 仅推送工具名、短摘要与仓库目录名（自动擦除 Token / Key / 环境变量，**绝不广播代码全文或完整 Prompt**）。
- **轻量零外网依赖**：自绘 640×360 离屏缓存像素引擎 + Web Audio 合成音效，无任何外部 CDN 字体或脚本；切到后台自动降频省电。

<details>
<summary><b>🛠️ 本地免安装原型体验 & 开发者构建调试（点击展开）</b></summary>

无需安装 DSH 也可直接双击打开 `index.html`（零构建、兼容 `file://`），或本地静态起服：

```sh
npx -y serve .
```

插件开发与回归测试：

```sh
npm install
npm run build
npm test
```

</details>

---

## 🤝 同作者 DSH 效率搭档推荐

- **[行内链接预览 · `dsh-inline-link-preview`](https://github.com/mark-qtech/dsh-inline-link-preview)**（已获 **1,800+ 下载**）：把 DeepSeek Harness 里粘贴的飞书、GitHub、公众号、B站、arXiv 等冗长网址瞬间变成「平台图标 + 标题」芯片，敲 `@` `0ms` 复用最近链接，保留干净原 URL **不烧 1 个额外 Token**。
  > **黄金组合**：前台用「行内链接预览」清爽喂资料，后台把「像素世界」置顶在桌角替你盯多代理进度与审批！

如果这个小世界给你的日常 Vibe Coding 带来了一点乐趣或省下了切窗口傻等的时间，欢迎点亮右上角 **⭐ Star** 支持一下，也欢迎在插件内置「社区广场」一键投稿你造出的像素新世界！
