<div align="center">

<img src="./assets/icon.png" width="88" height="88" alt="Pixel World Icon" />

# Pixel World · 像素世界

**Turn every active DeepSeek Harness session and subagent 1:1 into live 16-bit pixel characters working across 8 connected stage rooms.**

**Never miss a tool approval while coding in another window — pin the always-on-top mini controller, press `Y` to approve, `S` to steer mid-run, watch 429 rate-limits trigger pixel thunderstorms, and let your own DS build new worlds with zero extra API keys.**

[简体中文](./README.md) | English

🎮 **[3-Second Live Interactive Demo (Zero Install)](https://mark-qtech.github.io/dsh-pixel-world/?lang=en)** ([👑 Imperial Study](https://mark-qtech.github.io/dsh-pixel-world/?theme=imperial-study&lang=en) · [🕺 Noodle Dance Hotpot](https://mark-qtech.github.io/dsh-pixel-world/?theme=haidilao-kitchen&lang=en) · [🏯 Xianxia Sect](https://mark-qtech.github.io/dsh-pixel-world/?theme=xianxia&lang=en) · [🚂 Steam Magic Train](https://mark-qtech.github.io/dsh-pixel-world/?theme=train&lang=en) · [🍲 Cyber Hotpot](https://mark-qtech.github.io/dsh-pixel-world/?theme=cyber-hotpot&lang=en))

Version: **`0.6.1`** · Compatible with DeepSeek Harness **`>=0.2.2-rc.5 <0.2.4-0`** (DSH Desktop & `dsh web`)

</div>

![Pixel World Live Demo](./assets/demo.gif)

---

## Why Install Pixel World? 3-Second Before & After

| Common Pain Point | Without Pixel World | With Pixel World (`dsh-pixel-world`) |
| --- | --- | --- |
| **Missed Approvals** | Switch to your IDE, forget an agent is waiting for tool permission, lose 30 minutes | **`📌 520×380` Always-on-Top Mini Window** sits in your screen corner — approve/reject directly or hit `Y` / `N` |
| **Multi-Agent Blindness** | 4 repos + 6 subagents all look like spinning dots in a sidebar | **Strict 1:1 pixel sprites with `📁 repo` badges**, glowing flying dispatch/result packets, status tethers & **clickable Subagent Tree** |
| **Runaway Agent Drift** | Watch an agent edit the wrong files and either wait or kill the whole turn | Hit **`S` (`agent.steer`)** right from the mini bar or inspector to course-correct on the very next step |
| **Silent 429s & Context Bloat** | Context hits 90% or loops on 429 retries without you noticing | **`≥80%` redline badge** + live pixel thunderstorms / alchemy furnace blasts (optional Auto-World switches straight into *Code Emergency ICU*) |
| **Dry Terminal Fatigue** | Staring at monochrome log streams all day | **24 handcrafted & declarative worlds** (`🎲 Random` blind-box) + **Zero-Key AI Theme Studio v2** + **Daily Title Poster PNG & 90s GIF** |

![Pixel World v0.6.1 English UI](./assets/preview-en.png)

---

## 10-Second Installation

### Option 1: One-Click in DSH Plugin Market (Recommended)

Open **Plugins → Plugin Market** inside DeepSeek Harness, search **`Pixel World`**, **`desktop pet`**, or **`dsh-pixel-world`**, and click **Install**.

### Option 2: Command Line

```sh
# DSH Desktop (quit DSH Desktop before running, then reopen):
dsh plugin --profile desktop add github:mark-qtech/dsh-pixel-world

# DSH Web (dsh web):
dsh plugin --profile web add github:mark-qtech/dsh-pixel-world

# Or install directly from the prebuilt v0.6.1 release tarball:
dsh plugin --profile desktop add "https://github.com/mark-qtech/dsh-pixel-world/releases/download/v0.6.1/dsh-pixel-world-0.6.1.tgz"
```

---

## Highlight Features

- **24 Fully Rebuilt 16-Bit Worlds (Not Recolors)**: 6 hand-drawn JS worlds (*Midnight Workshop*, *Ramen Kitchen*, *Guild Hall*, *Orbital Station*, *Steam Magic Train*, *Xianxia Sect*) + 7 pure-data style-tribute worlds + 11 bundled offline community worlds (*Imperial Study*, *Noodle Dance Hotpot*, *Cyber Urban Village*, *Cat Cafe*, *Cyber Hotpot*, etc.). Every room, corridor, outfit, subagent sprite, prop, mascot, weather state, and 8-bit Web Audio BGM transforms with the world.
- **Multi-Subagent Tethers, Flying Packets & Lineage Tree**: Color-coded dashed tethers (cyan running / amber waiting / red error / green done), glowing parabolic task packets, and an interactive Subagent Tree in the Inspector.
- **Zero-Key AI Theme Studio v2 & Community Gallery**: Uses the model already configured in your DSH session (`v2` parallax windows, ambient room particles, and pixel decals) to generate or remix worlds live, with incremental cloud gallery sync and a persistent Recycle Bin.
- **External Always-on-Top Window & Opt-In Alerts**: Native Cocoa `WKWebView` on macOS, Win32 TopMost / `pwsh` on Windows, `wmctrl`/`xdotool` on Linux, and Document-PiP on web. Desktop notifications default strictly to **OFF (`🔕`)**.
- **Daily Work Poster PNG, 90s GIF Replay & Mascot Accessories**: Export a `720×544` retro Daily Report PNG poster or 90-second `.gif` replay in one click, and unlock 21 achievements to equip shades, headphones, a crown, scarf, or halo on the resident mascot.
- **Security & Privacy First**: Every HTTP/SSE route enforces `ctx.connection.admit(req)` (`owner` only), `sec-fetch-site: same-origin`, and custom CSRF headers. SSE summaries redact tokens/keys and never broadcast full file contents or prompts. Zero external CDN dependencies.

---

## Companion Plugin by the Same Author

- **[Inline Link Preview · `dsh-inline-link-preview`](https://github.com/mark-qtech/dsh-inline-link-preview)** (**1,800+ downloads**): Automatically turns pasted URLs (GitHub, Lark/Feishu, arXiv, YouTube, Hugging Face, etc.) into clean `Icon + Page Title` chips in DeepSeek Harness with `@` 0ms link recall and **0 extra prompt tokens**.

If Pixel World makes your multi-agent coding sessions faster and more fun, please consider giving this repo a **⭐ Star**!
