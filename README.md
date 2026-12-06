# DSH 像素流水线（原型）

![预览](./assets/preview.png)

用 16-bit 像素风动画实时展示 **DeepSeek Harness（DSH）会话处理流程**。每个会话是一位有专属帽饰的小人，沿着二楼走廊 → 右侧能量电梯（推理 ⇄ 工具循环）→ 一楼走廊 → 左侧木梯（回起点）的环形建筑穿梭；子代理则是带发光天线与父级能量连线的悬浮迷你机器人。

> 当前阶段：**独立 HTML 原型**。默认由具象化研发剧本模拟 DSH 事件；下一步做成 DSH 插件后切到「实时 SSE」即可实时反映本机所有生产会话。

## 看懂每个会话在干什么

- **头顶实时气泡**：画布上每个小人头顶都实时显示编号与正在执行的动作（如 `#1 🔧 改代码 src/callback.ts`、`#3 💻 跑命令 npm run bench`、`#1·子 🔍 读 locale/zh.json`），支持一键切换「全部气泡 / 仅焦点气泡」。
- **工坊分台动画**：在「5 工具调用」蒸汽工坊里，不同工具会走到不同工位并手持不同道具：
  - `bash` → 敲绿屏终端
  - `fs.read` / `fs.glob` → 拿放大镜看蓝图
  - `fs.edit` → 站铁砧前挥锤子冒火花
  - `web.search` / `web.fetch` → 雷达锅发射信号波
  - `subagent` → 开启全息传送门，派出带天线与能量连线的悬浮机器人
- **点击小人聚焦检查**：点击画布上任意小人（或右侧会话列表），顶部聚焦卡片展示它的完整任务、8 阶段进度条、已调用工具统计、Token 消耗与最近行动轨迹，并在画布上画出它的最近路径。
- **互动实验栏**：在模拟模式下可随时对选中会话下发 `🤖 派子代理`、`🗜 触发压缩`（资料馆启动蒸汽液压机）、`⚡ 模拟限流`（反应堆冒烟闪黄）或 `✋ 中断本轮`，另附可选 8-bit 合成音效。

## 运行

直接用浏览器打开 `index.html`（无构建步骤、兼容 `file://`），或：

```sh
npx -y serve .
```

在线预览：https://mark-qtech.github.io/dsh-pixel-pipeline/

## 8 个场景与驱动事件

| # | 阶段 | 场景 | 触发的 DSH 事件 |
|---|---|---|---|
| 1 | 输入 | 收件驿站（窗外星空、邮筒、打字台、飞入信封） | `agent/inbox/spliced` |
| 2 | 提交预处理 | 安检闸门（队列状态灯、激光扫描门、侧边检查屏） | `agent/inbox/claimed`、`turn/start` |
| 3 | 上下文组装 | 资料馆（满墙书架、书本入栈；压缩时液压机下压冒蒸汽） | `agent/pre-step`、`request/header`、`compaction/start` / `compaction/end` |
| 4 | 模型推理 | 思考反应堆（悬浮神经水晶、能量导管、token 光球；重试时冒烟亮警报） | `agent/request`、`llm/stream`、`llm/retry`、带工具调用的 `assistant/message` |
| 5 | 工具调用 | 蒸汽工坊（终端 / 全息传送门 / 铁砧 / 雷达锅分台作业） | `tool/call`、`tool/result`、`subagent/start` / `subagent/end` |
| 6 | 输出渲染 | 活字印刷台（滚筒出纸、浮升对话气泡） | 最终 `assistant/message`（无工具调用） |
| 7 | 收尾持久化 | 金库档案室（磁带转盘、抽屉存档、记忆水晶罐） | `turn/end`、`session/flush` |
| 8 | 等待下一轮 | 星空营地（帐篷、跳动篝火、热咖啡、Zzz 打盹） | `agent/status` = `idle` |

## 实时 SSE 事件信封

切换到「数据源：实时 SSE」（或访问 `?sse=<url>`），每条 `data:` 为一条 JSON：

```json
{
  "sid": "ses_abc",
  "parent": null,
  "kind": "tool/call",
  "data": { "name": "fs.edit", "target": "src/callback.ts", "summary": "fs.edit src/callback.ts" },
  "t": 1765040000000
}
```

- `kind`：DSH 原始事件名；`session/event` 里的会话事件按 `event.type` 展开。
- `parent`：子代理填父会话 ID。
- `data.task` / `data.target` / `data.tokens` / `data.toolCalls` / `data.summary`：用于气泡、工位定位与检查器显示（插件侧仅发送脱敏短摘要）。

## 路线图

- [x] 原型：16-bit 640×360 8 场景建筑、走廊/木梯/能量电梯连通、6 种小人造型与道具、工具分台、头顶实时气泡、聚焦检查器、互动实验与 8-bit 音效
- [ ] DSH 插件：cordis 侧订阅 `session/event`、`agent/*`、`subagent/*`、`compaction/*`，经 SSE 推给面板；在 DSH 内以面板形式打开
