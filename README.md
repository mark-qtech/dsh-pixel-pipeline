# DSH 像素流水线（原型）

用像素风动画实时展示 **DeepSeek Harness（DSH）会话处理流程**。每个会话是一个小人，沿着 8 个场景组成的环形路线走；子代理会以带天线的小号小人出现在「工具调用」工坊里，干完活后回营地消失。

![预览](./assets/preview.png)

> 当前阶段：**独立 HTML 原型**。默认用模拟事件驱动；事件格式与 DSH 真实事件一致，下一步做成 DSH 插件后切到「实时 SSE」即可展示生产会话。

## 运行

直接用浏览器打开 `index.html`，或：

```sh
npx -y serve .   # 然后访问输出的地址
```

控制栏：暂停 / 速度（0.5–4×）/ 新增会话 / 中断选中会话（演示 `turn/end` aborted）/ 切换数据源。

## 8 个场景与驱动事件

| # | 阶段 | 场景 | 触发的 DSH 事件 |
|---|---|---|---|
| 1 | 输入 | 收件台（信封飞入邮筒） | `agent/inbox/spliced` |
| 2 | 提交预处理 | 安检闸门（扫描光束） | `agent/inbox/claimed`、`turn/start` |
| 3 | 上下文组装 | 资料馆（取书；压缩时压板下压） | `agent/pre-step`、`request/header`、`compaction/start` / `compaction/end` |
| 4 | 模型推理 | 思考熔炉（晶体发光、token 上升；重试时闪黄） | `agent/request`、`llm/stream`、`llm/retry`、带工具调用的 `assistant/message` |
| 5 | 工具调用 | 工坊（打铁、齿轮） | `tool/call`、`tool/result`、`subagent/start` / `subagent/end` |
| 6 | 输出渲染 | 印刷台（出纸、对话气泡） | 最终 `assistant/message`（无工具调用） |
| 7 | 收尾持久化 | 档案库（抽屉存档） | `turn/end`、`session/flush` |
| 8 | 等待下一轮 | 营地（篝火、打呼） | `agent/status` = `idle` |

4 ⇄ 5 上下相邻，「推理 ↔ 工具」的多步循环会在画面上来回跑。`turn/end` 的 reason 非 `completed`、`agent/request-error` 时，小人头顶出现红色「!」。

## 事件信封（SSE 协议）

实时模式下，页面通过 `EventSource` 订阅一个地址（默认 `/dsh-pixel/events`，也可用 `?sse=<url>` 指定），每条 `data:` 是一个 JSON：

```json
{ "sid": "ses_abc", "parent": null, "kind": "tool/call", "data": { "name": "bash", "summary": "bash" }, "t": 1765040000000 }
```

- `kind`：DSH 原始事件名；`session/event` 里的会话事件按其 `event.type`（如 `turn/start`、`tool/call`、`assistant/message`、`turn/end`）展开。
- `parent`：子代理会话填父会话 id。
- `data.toolCalls`：`assistant/message` 中工具调用的数量，用来区分「继续推理」和「最终回复」。
- `data.summary`：可选，事件流面板里显示的一行说明（插件应只放脱敏后的短摘要）。

## 路线图

- [x] 原型：8 个场景、环形串联、多会话 + 子代理、模拟事件、SSE 接口
- [ ] DSH 插件：cordis 侧订阅 `session/event`、`agent/*`、`subagent/*`、`compaction/*`，经 SSE 推给面板；在 DSH 内以面板形式打开
