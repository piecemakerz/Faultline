# Ripple

**One change. See the ripple.**

[![Verify Ripple](https://github.com/piecemakerz/Ripple/actions/workflows/verify.yml/badge.svg)](https://github.com/piecemakerz/Ripple/actions/workflows/verify.yml)
[![Live Preview](https://img.shields.io/badge/Live_Preview-GitHub_Pages-235c61)](https://piecemakerz.github.io/Ripple/)
[![Demo Video](<https://img.shields.io/badge/Demo_Video-YouTube_(1%3A51)-c4302b>)](https://youtu.be/CcgasE5jW00)
[![Devpost](https://img.shields.io/badge/Submitted-Devpost-003E54)](https://devpost.com/software/ripple-hdcfi9)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Try immediately (zero install):** Watch the **[1:51 Narrated Demo Video](https://youtu.be/CcgasE5jW00)**, open the **[Live Read-Only Static Preview](https://piecemakerz.github.io/Ripple/)** (generated directly from native Relate 1.0.1 covering all 4 cases), view the **[Devpost Submission](https://devpost.com/software/ripple-hdcfi9)**, or download portable `.rl` stores and the judge bundle from **[Release `v0.2.0-hackathon`](https://github.com/piecemakerz/Ripple/releases/tag/v0.2.0-hackathon)**.

Ripple is a **local change-impact workbench and Relate MCP context server** for developers, technical leads, and AI coding agents. Built for the [Relate by Neo4j Hackathon](https://relate.devpost.com/) (_Context, Connected_).

When a requirement, specification, or API contract changes, text search finds the sentence—not the downstream decisions, operational tasks, or indirect dependencies that relied on it. Ripple embeds **Relate** (`@relate/relate@1.0.1`, openCypher in-process) to trace confirmed multi-hop dependency paths, preserve exact UTF-16 source evidence, snapshot pre-change impact graphs atomically, record auditable **Keep / Revise / Defer** review decisions, and expose the same graph to AI coding agents over **MCP**—with **zero external database servers and zero AI API keys**.

![Ripple follows an actual API change to its judge-store package](docs/evidence/improvements-2026-11-26/07-final-case-map.jpg)

---

## How it uses Relate

Ripple uses **native embedded Relate (`@relate/relate@1.0.1`)** as its single source of truth—never a mock JSON graph:

- **Storage mode (`Directory` default + bundled `.rl` sample):** Ripple runs its live local workbench on a **persistent Relate directory store** (WAL + Parquet checkpoints stored outside Git at `%LOCALAPPDATA%\Ripple\demo-v1` on Windows or `~/.local/share/Ripple/demo-v1` on macOS/Linux) so single-writer transactions, atomic pre-change snapshots, and immutable `ReviewEvent` audit logs survive process restarts reliably. For zero-install judge inspection and read-only MCP agent sharing, the repository also commits the frozen lead case as a portable single-file `.rl` database at [`examples/ripple-review-contract.rl`](examples/README.md) (and supports exporting any workspace via `npm run export:rl`).

- **Multi-hop openCypher traversal (downstream, upstream & read-only What-If):** Parameterized `MATCH p=(i:Item)-[:DEPENDS_ON*1..8]->(a:Item {id:$id})` follows only human-confirmed dependencies, terminates cycles, deduplicates targets across converging paths, excludes unrelated items with shared owners/keywords, flags paths citing older source versions (`Older source` weakest-link badges), optionally previews unconfirmed `proposed` candidates in read-only **What-If** mode (`?includeProposed=true` — always excluded from Apply), and surfaces live engine telemetry (`elapsedMs`, `parseMs`, `planMs`, `executeMs`, nodes/links traversed) right in the UI.
- **Atomic pre-change snapshots & conflict-safe review ledger:** Applying a change snapshots the pre-change paths and immutable source versions in one explicit Relate transaction alongside per-item `Review` records. Review writes enforce `expectedRevision` and UUID `requestId` idempotency—rejecting stale tabs with a side-by-side comparison while preserving immutable `ReviewEvent` history.
- **Workspace graph analytics (`Graph insights`):** Real Relate Cypher queries compute **Load-Bearing Items (blast-radius ranking)** across the workspace and a **Stale-Source Dependency Radar** that flags confirmed links citing superseded document versions without rewriting immutable quotes.
- **Local Relate MCP server for AI coding agents (`npm run mcp`):** Exposes **7 MCP tools** over stdio JSON-RPC 2.0 (`ripple_workspace_overview`, `ripple_trace_impact`, `ripple_upstream_context`, `ripple_graph_insights`, `ripple_read_evidence`, `ripple_decision_history`, and live-mode `ripple_propose_candidate`) so Claude Code, Cursor, Codex, or Antigravity can check blast radius and recorded review rationales before editing code or specs.
- **Portable single-file `.rl` stores (`examples/ripple-review-contract.rl` & `npm run export:rl`):** Inspect the bundled 135 KB read-only `.rl` database right after `git clone` with `relate query` (no `npm ci` needed), or export any curated case into a verified single-file `.rl` database inspectable with Relate CLI or read-only MCP (`Database.open(path, { readOnly: true })`).

```text
React + Vite UI (EN/KO)  ──┐
                           ├──▶ Local Loopback Express API ──▶ Native Relate 1.0.1
AI Agent (MCP stdio)     ──┤       (Single-writer owner,           (Directory WAL/Parquet
                           │        serialized transactions)        or single-file .rl)
AI Agent / Relate CLI    ──┴──▶ Direct Read-Only Relate (.rl / closed snapshot)
```

---

## 60-Second Quick Start (macOS, Linux & Windows)

Requires **Node.js 22.12+**. Native Relate binaries install automatically via npm (`darwin-arm64`, `darwin-x64`, `linux-arm64`, `linux-x64`, `win32-x64`). No database server, Docker, Python, Rust toolchain, or AI API key required.

```bash
git clone https://github.com/piecemakerz/Ripple.git
cd Ripple
npm ci
npm run dev
```

Open **http://127.0.0.1:4317** in your browser.

1. **Try the built-in interactive example** (real-time → daily supplier API): click **Learn with an example** to see direct (`D1`, `D2`) and indirect (`T1`, `T2`) impacts while `T3` (password reset, same owner) is excluded. Expand **Relate live query** under the map to inspect the exact parameterized openCypher query, live engine timing in milliseconds, and upstream prerequisites.
2. **Switch to real curated cases in one click:** open **Graph insights** in the top bar and click **Load & explore** on:
   - **Ripple review API contract change** (real Ripple codebase change: 6 frozen code excerpts → 4 targets across 4 paths reaching the judge-store package two hops away, excluding `LANGUAGE`).
   - **SemVer 2.0.0 deprecation delay** (external specification: 5 targets across **7 converging paths**, excluding metadata and unconfirmed/rejected controls).
3. **Apply, review, and export:** click **Apply & start review**, choose **Keep / Revise / Defer** with a rationale, reload the browser (state persists in Relate), and export the evidence-complete Markdown **Decision brief**.
4. **Use your own Markdown / ADR documents fast:** open **Documents & relationships**, upload or paste a `.md`/`.txt` document, then either **highlight any passage directly** in the preserved text (1-click exact UTF-16 quote capture) or run **Scan document for drafts (no AI key)** to extract verbatim-quoted items and `proposed` dependency candidates for explicit confirmation.
5. **Switch language anytime:** use **Language → 한국어 / English** in the top bar. UI copy, guidance, and Markdown briefs localize while preserving original source text, UTF-16 offsets, hashes, and written reasons verbatim.

### Direct CLI demo for the lead case

```bash
npm run evaluate:ripple:demo
```

Open the printed URL (default **http://127.0.0.1:4326**) to jump straight into the real Ripple review API contract change with **Rebuild the judge store after the API change** pre-selected. For the supporting SemVer case, run `npm run evaluate:semver:demo` (port **4323**).

---

## Connect AI Coding Agents (Relate MCP)

Ripple includes a zero-dependency local MCP server (`server/mcp.ts`) over stdio JSON-RPC 2.0 (supporting both newline-delimited JSON and `Content-Length` framing).

### Verify MCP + single-file `.rl` in one command

```bash
npm run mcp:smoke
```

This exports a verified single-file `.rl` database for the Ripple API change, launches the MCP server in read-only mode against it, and runs `initialize`, `tools/list`, `ripple_workspace_overview`, `ripple_trace_impact`, and `ripple_graph_insights`.

### Connect Claude Code / Cursor / Codex / Antigravity

**Option A — Live workspace (reads live updates + can propose unconfirmed candidates):**

Start Ripple (`npm run dev` or `npm start`), then register:

```json
{
  "mcpServers": {
    "ripple": {
      "command": "npm",
      "args": ["run", "--silent", "mcp", "--", "--api", "http://127.0.0.1:4317"],
      "cwd": "/path/to/Ripple"
    }
  }
}
```

**Option B — Standalone read-only single-file `.rl` store (no web server or `npm ci` required for CLI):**

Inspect the frozen sample bundled in [`examples/ripple-review-contract.rl`](examples/README.md) directly after `git clone`:

```bash
relate query examples/ripple-review-contract.rl \
  "MATCH p=(i:Item)-[:DEPENDS_ON*1..8]->(a:Item {title: 'Review writes accept status and reason'}) WHERE all(r IN relationships(p) WHERE r.status = 'confirmed') RETURN [n IN nodes(p) | n.title] AS path, length(p) AS hops"
```

Or mount it read-only with MCP (`npm run mcp -- --db examples/ripple-review-contract.rl`), or generate a fresh `.rl` export for any curated case:

```bash
npm run export:rl -- --case ripple-review-contract
```

| MCP Tool                    | Purpose                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `ripple_workspace_overview` | Items, confirmed/proposed counts, open proposals, sources, and Relate storage mode                                  |
| `ripple_trace_impact`       | Downstream `DEPENDS_ON*1..8` impact paths, exact UTF-16 quotes, exclusions, and Cypher telemetry                    |
| `ripple_upstream_context`   | Reverse `DEPENDS_ON*1..8` traversal showing what assumptions/decisions an item relies on                            |
| `ripple_graph_insights`     | Workspace blast-radius ranking and stale-source dependency radar                                                    |
| `ripple_read_evidence`      | Full immutable `SourceVersion`, SHA-256 hash, UTF-16 span, and newer version comparison                             |
| `ripple_decision_history`   | Historical changes, `Keep`/`Revise`/`Defer` rationales, and replaced relationships                                  |
| `ripple_propose_candidate`  | _(Live API mode only)_ Propose a verbatim-quoted dependency candidate (`status: "proposed"` — humans still confirm) |

---

## Storage Mode, Persistence & Judge Inspection

- **Default database location:**
  - Windows: `%LOCALAPPDATA%\Ripple\demo-v1` (outside OneDrive and this repository)
  - macOS / Linux: `~/.local/share/Ripple/demo-v1`
  - Override with `RIPPLE_DB_PATH` (directory path or single-file `.rl` path) and `PORT`.
- **Single-writer guarantee:** One backend process owns writes to a database and checkpoints on graceful shutdown (`SIGINT`/`SIGTERM`). Concurrent readers (including `judge:inspect` and MCP `--db` mode) open closed/copied stores with `{ readOnly: true }`.
- **Production build:**

```bash
npm run build
npm start
```

- **Restart with a clean isolated store:**

```bash
# macOS / Linux
RIPPLE_DB_PATH=/tmp/ripple-fresh.rl PORT=4318 npm start

# Windows PowerShell
$env:RIPPLE_DB_PATH = Join-Path $env:LOCALAPPDATA 'Ripple\fresh.rl'; $env:PORT = '4318'; npm start
```

- **Reproducible judge bundle (source + frozen native store + SHA-256 manifest):**

```bash
npm run judge:prepare:ripple
npm run judge:inspect -- <PRINTED_BUNDLE_DIR>
npm run build
npm run judge:start -- <PRINTED_BUNDLE_DIR>
```

---

## Verification & Quality Gates

```bash
npm run verify      # Prettier, strict TypeScript, pinned skill integrity, Relate preflight, 105 real-DB tests, Vite production build
npm run doctor      # Separate-process write, rollback, checkpoint, and read-only/reopen persistence check
npm run evaluate    # Scores all 3 curated cases + 4-case baseline comparison (Relate vs keyword & same-owner)
npm run mcp:smoke   # Single-file .rl export + read-only MCP stdio end-to-end verification
npm run build:pages # Builds zero-install read-only static GitHub Pages bundle (dist-pages/) from native Relate 1.0.1
npm run reproduce   # Clean-room copy: npm ci + verify + doctor in a fresh temp directory
```

GitHub Actions (`.github/workflows/verify.yml`) runs `npm ci`, `npm run verify`, `npm run doctor`, `npm run evaluate`, and `npm run mcp:smoke` across `ubuntu-latest`, `macos-latest`, and `windows-latest`.

### Quantitative Baseline Comparison (`npm run evaluate`)

Reproducible comparison across all 3 curated cases plus the built-in synthetic inventory sample (comparing Relate confirmed `DEPENDS_ON*1..8` traversal against target-title keyword search and same-owner filtering):

| Case (target)                      |   Relate confirmed (P / R)   | Keyword search baseline (P / R, misses & false positives)                             | Same-owner baseline (P / R, misses & false positives)                |
| ---------------------------------- | :--------------------------: | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `inventory-sample` (`A1`)          |         1.00 / 1.00          | 0.80 / 1.00 (FN: none; FP: `T3`)                                                      | 1.00 / 0.25 (FN: `D2`, `T1`, `T2`; FP: none)                         |
| `async-owner` (`OWNER`)            |         1.00 / 1.00          | 0.50 / 0.25 (FN: `ATOMIC`, `READS`, `ROLLBACK`; FP: `FONTS`)                          | 0.57 / 1.00 (1 shared owner; FP: `FONTS`, `PROPOSED`, `REJECTED`)    |
| `semver-deprecation` (`DEPRECATE`) |         1.00 / 1.00          | 0.50 / 0.60 (FN: `CORE_RESET`, `PATCH_RESET`; FP: `METADATA`, `PROPOSED`, `REJECTED`) | 0.63 / 1.00 (1 shared owner; FP: `METADATA`, `PROPOSED`, `REJECTED`) |
| `ripple-review-contract` (`API`)   |         1.00 / 1.00          | 0.67 / 0.50 (FN: `BUNDLE`, `RECOVERY`; FP: `LANGUAGE`)                                | 0.80 / 1.00 (1 shared owner; FP: `LANGUAGE`)                         |
| **Micro-average (4 cases)**        | **1.00 / 1.00** (0 FN, 0 FP) | **0.63 / 0.59** (7 FN, 6 FP)                                                          | **0.67 / 0.82** (3 FN, 7 FP)                                         |

> **Scope note:** These numbers measure deterministic reachability on Ripple's curated and synthetic fixtures (where the 3 evaluation cases share one maintainer owner and keyword search matches non-stopword target-title terms against candidate titles and bodies). They illustrate why confirmed graph edges catch 2-hop misses (`BUNDLE`, `RECOVERY`, `CORE_RESET`, `PATCH_RESET`) and avoid lexical/owner false positives (`T3`, `LANGUAGE`, `METADATA`), not independent external human user efficiency.

---

## Scope, Limitations & Disclosures

- **Honest boundaries:** Ripple calculates **confirmed dependency reachability** (review candidates), not automated semantic failure prediction. Recording **Keep / Revise / Defer** captures an auditable team decision, not completed implementation.
- **No runtime LLM calls:** The app requires no model API key. The built-in document draft scanner is **deterministic rule-based extraction** that creates reviewable drafts with verified UTF-16 quotes; all imported links remain `proposed` until a human confirms them.
- **Scale & deployment:** Designed for local single-user / small-team loopback workflows (bounded traversal up to 8 hops / 500 paths, with explicit warnings blocking incomplete applies; workspace caps of 50 sources, 100 items, 200 dependency records).
- **Curated cases & validation:** The Ripple API case uses 6 frozen MIT excerpts from this repository; the SemVer 2.0.0 case uses attributed CC BY 3.0 excerpts by Tom Preston-Werner and the SemVer Team ([THIRD_PARTY.md](THIRD_PARTY.md)). Graphs were curated with AI assistance; independent external user studies and time-saving measurements have not yet been conducted.
- **AI & tool-use disclosure:** AI coding assistants (Codex and Antigravity) assisted architecture, implementation, tests, and documentation under the participant's direction. Demo video narration ([YouTube](https://youtu.be/CcgasE5jW00)) was generated with Gemini 3.8 Flash TTS; Ripple itself makes no runtime AI API calls. See [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md), [docs/HACKATHON_SUBMISSION.md](docs/HACKATHON_SUBMISSION.md), and [docs/learning/README.md](docs/learning/README.md).

---

## 한국어 요약 안내

Ripple은 요구사항·전제·API 계약이 바뀌었을 때 **Relate 임베디드 그래프 데이터베이스(`@relate/relate@1.0.1`)**로 확정된 다단계 의존 경로와 원문 인용(UTF-16 오프셋)을 추적하고, **유지(Keep) / 수정(Revise) / 보류(Defer)** 검토 판단과 이력을 기록하며, 같은 그래프를 **로컬 MCP 서버(`npm run mcp`)**로 AI 코딩 에이전트(Claude Code, Cursor, Codex, Antigravity)에 제공하는 로컬 워크벤치입니다.

- **빠른 실행 및 공개 링크:** [1:51 데모 영상](https://youtu.be/CcgasE5jW00) · [무설치 라이브 프리뷰](https://piecemakerz.github.io/Ripple/) · [Devpost 제출 페이지](https://devpost.com/software/ripple-hdcfi9) · 로컬 실행은 `npm ci` 후 `npm run dev`로 **http://127.0.0.1:4317**을 여세요. 상단 **Language → 한국어**로 한국어 UI를 사용할 수 있습니다.
- **그래프 인사이트 및 사례 전환:** 상단 **그래프 인사이트(Graph insights)**에서 Relate 기반 폭발 반경(Load-bearing items) 순위, 구버전 원문 연결 레이더, 큐레이션 사례(Ripple API 변경 · SemVer 2.0.0) 원클릭 불러오기, MCP 에이전트 설정과 단일 파일 `.rl` 내보내기 명령을 바로 사용할 수 있습니다.
- **빠른 내 문서 입력:** **문서 및 관계(Documents & relationships)**에서 문서를 저장한 뒤 원문을 드래그해 **1클릭으로 정확한 근거 인용**을 캡처하거나, **빠른 초안 스캔(AI 키 불필요)**으로 항목·제안 연결 초안을 추출해 검토·확정할 수 있습니다.
- **개발 및 학습 기록:** [신규 세션 인수인계 및 최종 점검](docs/HANDOFF_2026-12-04.md) · [현재 상태](docs/STATUS.md) · [실행 계획](docs/PLAN.md) · [설계 결정](docs/ARCHITECTURE.md) · [해커톤 제출 키트](docs/HACKATHON_SUBMISSION.md) · [판단과 학습 기록](docs/learning/README.md) · [AI 사용 공개](docs/AI_DISCLOSURE.md).
