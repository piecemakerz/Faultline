# Ripple — 95-Second Narrated Demo Video Script & Shot List

Use this script to record a **continuous, crisp 16:9 (1920×1080) live screen capture with clear English voiceover** (or clean TTS/captions) and upload it publicly to **YouTube or Vimeo** for Devpost.

> **Why replace the earlier silent 110s slide video?**
> The Nov 26 video was silent, had only 8.19s of live interaction, spent 24 seconds on disclaimer text slides, and still ended with `"public source and video publication remain pending"`. Judges watching 50+ demos respond far better to a fast, live, narrated product walk-through that proves **Relate + Connected Context + AI Agent MCP** in the first 60 seconds.

---

## Pre-Recording Prep (2 minutes)

1. Close unrelated tabs/notifications; set browser to `1280×800` or `1440×900` at 100% zoom, English UI.
2. Start Ripple on a fresh store:
   - macOS/Linux: `RIPPLE_DB_PATH=/tmp/ripple-demo.rl npm run dev`
   - Windows PowerShell: `$env:RIPPLE_DB_PATH = Join-Path $env:TEMP 'ripple-demo.rl'; npm run dev`
3. Keep a second terminal ready with `npm run mcp:smoke` queued to run.

---

## Shot-by-Shot Script (Target: ~95 seconds)

### 0:00 – 0:15 · The Problem & Live Map (Hook immediately!)

- **Screen:** Open **http://127.0.0.1:4317** → click **Graph insights** → click **Load & explore** on **Ripple review API contract change** (shows the clean live React Flow map with 4 affected items and 2-hop edge to _Rebuild the judge store after the API change_).
- **Voiceover:**
  > "When an API contract or requirement changes, grep finds the changed line—not the indirect decisions and tasks that quietly depend on it. This is **Ripple**, a local change-impact workbench and MCP context server built on **Relate by Neo4j**."

### 0:15 – 0:35 · Relate OpenCypher Traversal & Exact UTF-16 Proof

- **Screen:** Click **Rebuild the judge store after the API change** (2 hops away) → scroll briefly to show the 2-hop verbatim source quotes → click **Open original source** to show the highlighted UTF-16 span → expand **Relate live query** under the map showing `0.4 ms · 5 nodes · 4 links`, the parameterized `DEPENDS_ON*1..8` Cypher query, and upstream prerequisites.
- **Voiceover:**
  > "Here, tightening our review API reaches the browser UI, an evaluation worker, and two hops away, rebuilding the judge package—while excluding unrelated items like language settings. Every impact comes directly from an embedded Relate openCypher traversal in under a millisecond, backed by immutable source versions and exact UTF-16 quotes."

### 0:35 – 0:52 · Atomic Apply, Conflict-Safe Review & Decision Brief

- **Screen:** Click **Apply & start review** → choose **Defer** for _Rebuild the judge store_, type a concise reason, click **Save & continue** → switch to **Decision brief** → click **Download brief** (show the clean summary counts & Markdown brief).
- **Voiceover:**
  > "Applying the change atomically snapshots the pre-change paths in Relate and opens a per-change review queue. Teams record Keep, Revise, or Defer with a rationale—protected by revision checks against stale tabs—and export an auditable Markdown decision brief."

### 0:52 – 1:08 · Fast Input & Graph Analytics (Blast Radius + Stale-Source Radar)

- **Screen:** Open **Documents & relationships** → show highlighting a sentence in a saved document and clicking **Use highlighted passage**, then click **Scan document for drafts** to show extracted items & proposed candidates → jump briefly to **Graph insights** showing **Load-bearing items (blast radius)** and **Stale-source dependency radar**.
- **Voiceover:**
  > "To keep onboarding fast without requiring any AI API keys, you can highlight text directly to capture exact offsets, or run our deterministic Markdown scanner to propose draft items and links for human confirmation. Graph Insights ranks your highest blast-radius assumptions and flags confirmed links citing older document versions."

### 1:08 – 1:25 · AI Coding Agent Integration via Relate MCP + Portable `.rl`

- **Screen:** Switch to terminal and run `npm run mcp:smoke` (shows ~135 KB single-file `.rl` store exported, read-only Relate MCP server starting, 7 tools listed, `tracedImpacts: 4`, `relateElapsedMs: 0.44`).
- **Voiceover:**
  > "Finally, Ripple exposes the exact same Relate graph to AI coding agents—like Claude Code, Cursor, or Codex—over a local MCP server, either live or directly from a portable 135-kilobyte `.rl` file. Agents check blast radius, upstream assumptions, and past review decisions before editing code."

### 1:25 – 1:35 · Close & Reproducibility

- **Screen:** Show the **Graph insights** MCP config snippet or GitHub repo page (`github.com/piecemakerz/Ripple`).
- **Voiceover:**
  > "Zero database servers, zero paid API keys, verified across macOS, Linux, and Windows with 100 real-Relate tests. Clone Ripple and run `npm ci && npm run dev` to try it yourself."
