# Faultline

**One change. Trace every faultline — with source proof, human review decisions, and live Relate Cypher.**

_(Formerly submitted under the early working name Ripple; renamed to **Faultline** to stand out clearly from unrelated code-graph submissions while keeping repository URLs, internal schema compatibility, and verification history intact.)_

[![Verify Faultline](https://github.com/piecemakerz/Faultline/actions/workflows/verify.yml/badge.svg)](https://github.com/piecemakerz/Faultline/actions/workflows/verify.yml)
[![Live WASM Workbench](https://img.shields.io/badge/Live_Workbench-Relate_WASM_1.6.0-235c61)](https://piecemakerz.github.io/Faultline/)
[![Demo Video](<https://img.shields.io/badge/Demo_Video-YouTube_(1%3A57)-c4302b>)](https://youtu.be/s-_SV8etbrU)
[![Devpost](https://img.shields.io/badge/Submitted-Devpost-003E54)](https://devpost.com/software/ripple-hdcfi9)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Try immediately in your browser (zero install, real Relate WASM):** Open the **[Live Relate WASM 1.6.0 Workbench](https://piecemakerz.github.io/Faultline/)**—runs real `@relate/relate-wasm@1.6.0` inside a dedicated browser Web Worker across **80 CNCF OpenTelemetry Specification docs (14 SIG teams)** plus 4 additional cases, supporting interactive **Apply & start review**, **Keep / Revise / Defer** persistence, **What-If** unconfirmed path previews, **Quick draft scan**, and a **Live Read-Only Cypher Console**. Or inspect two bundled `.rl` stores in 3 seconds with `relate query`, view the **[Devpost Submission](https://devpost.com/software/ripple-hdcfi9)**, and read **[MCP vs Flat Search Comparison](docs/MCP_COMPARISON.md)**.

**Faultline** is a **local-first, evidence-backed change-impact workbench, conflict-safe human decision ledger, and Relate MCP context server** built for the [Relate by Neo4j Hackathon](https://relate.devpost.com/) (_Context, Connected_).

Unlike code-only call-graph tools or read-only RAG demos, Faultline closes the full **human + AI agent change-governance loop**:

1. **Trace multi-hop consequences across teams & specifications** using embedded **Relate** (`@relate/relate@1.0.1` native Node + `@relate/relate-wasm@1.6.0` live browser engine), anchored to immutable `SourceVersion` documents and exact UTF-16 character spans.
2. **Record conflict-safe human review decisions (`Keep / Revise / Defer`)** atomically against pre-change impact snapshots, protected by `expectedRevision` checks, UUID idempotency, multi-tab conflict comparison, and immutable `ReviewEvent` history.
3. **Share both blast radius and human review rationales with AI coding agents over MCP** (`npm run mcp`)—with **zero external database servers and zero paid AI API keys**.

![Faultline follows multi-hop changes to downstream tasks and decisions](docs/evidence/improvements-2026-11-26/07-final-case-map.jpg)

---

## How it uses Relate

Faultline runs **real embedded Relate** everywhere—never a mock JSON graph:

- **Dual real Relate runtime (Native `1.0.1` Directory/Single-file + Browser `@relate/relate-wasm@1.6.0`):**
  - **Local workbench (`Directory` default):** Runs in-process inside a single-writer Node.js/Express server on persistent Relate WAL + Parquet checkpoints (`%LOCALAPPDATA%\Ripple\demo-v1` on Windows or `~/.local/share/Ripple/demo-v1` on macOS/Linux).
  - **Zero-install browser workbench (`@relate/relate-wasm@1.6.0`):** Runs the exact same `RippleStoreCore`, `Ingestion`, `History`, `Changes`, and `Insights` logic inside a Dedicated Web Worker over real `RelateDb`, with explicit `begin()` / `commit()` / `rollback()` transactions, statement timeouts, and engine-enforced `{ readOnly: true }` Cypher console execution (`ADR-0816`).
  - **Two bundled frozen `.rl` stores in Git:** [`examples/otel-spec-corpus.rl`](examples/README.md) (80 real CNCF OpenTelemetry specs, 14 SIG teams, 18 impacts across 6 SIGs up to 5 hops) and [`examples/ripple-review-contract.rl`](examples/README.md) (real review API change, 2-hop judge-store impact + saved `defer`) for instant `relate query` and read-only MCP inspection.
- **Fast inline-filtered multi-hop openCypher traversal (downstream, upstream & What-If):**
  - Confirmed traversal uses parameterized `MATCH p=(i:Item)-[:DEPENDS_ON*1..8 {status:'confirmed'}]->(a:Item {id:$id})`—terminating cycles, deduplicating converging paths, excluding unrelated items, and completing 80-doc OpenTelemetry 5-hop traversal in **~11 ms**.
  - Read-only **What-If** mode (`?includeProposed=true`) overlays dashed unconfirmed `proposed` candidates while keeping default `impact()` and `applyChange()` strictly confirmed-only.
  - **Path weakest-link staleness badges** (`Older source`) highlight confirmed links citing superseded document versions without rewriting immutable quotes.
  - **Live Read-Only Cypher Console:** Built directly into `Relate live query` so judges can run preset or custom openCypher queries against the live engine (and verify write refusal in 1 click).
- **Atomic pre-change snapshots & conflict-safe review ledger:** Applying a change atomically snapshots pre-change paths and source versions alongside per-item `Review` records in one explicit Relate transaction. Review updates enforce `expectedRevision` + UUID `requestId` idempotency with side-by-side multi-tab conflict comparison and immutable `ReviewEvent` logs.
- **Bulk Markdown/Spec folder importer (`npm run import:folder`):** Deterministic rule-based scanner (`shared/corpus-importer.ts`) ingests entire folders of Markdown specs/ADRs with verified UTF-16 offsets, saving all extracted cross-document links strictly as `proposed` for explicit human confirmation.
- **Local Relate MCP server (`npm run mcp`):** Exposes **7 tools** over stdio JSON-RPC 2.0 so Claude Code, Cursor, Codex, or Antigravity can query blast radius, upstream assumptions, exact UTF-16 evidence, and prior human `Keep`/`Revise`/`Defer` rationales before editing.

```text
Live Browser (GitHub Pages) ──▶ Dedicated Web Worker ──▶ @relate/relate-wasm@1.6.0 (Live Cypher + Transactions)
Local UI (EN/KO)            ──┐
                              ├──▶ Loopback Express API ──▶ Native @relate/relate@1.0.1 (Directory WAL/Parquet or .rl)
AI Agent (MCP stdio)        ──┤       (Single-writer owner, serialized transactions)
AI Agent / Relate CLI       ──┴──▶ Direct Read-Only Relate (examples/otel-spec-corpus.rl & ripple-review-contract.rl)
```

---

## 3-Second Inspection & 60-Second Quick Start

### 1. Click the Live Browser Relate WASM Workbench (0 install)

Open **[https://piecemakerz.github.io/Faultline/](https://piecemakerz.github.io/Faultline/)**:

- Boots real `@relate/relate-wasm@1.6.0` in a Web Worker across **5 switchable cases**—opening directly on the **80-doc CNCF OpenTelemetry Specification corpus** (`18 impacted specs · 37 paths · 5 hops · 6 SIGs`).
- Toggle **What-If: include unconfirmed** (expands to 35 impacted specs with dashed candidate paths), expand **Relate live query** to execute custom read-only Cypher (or click **Test write guard** to watch Relate WASM refuse a `CREATE`), click **Apply & start review**, save **Keep / Revise / Defer** rationales, or switch to **Documents & relationships** to scan your own Markdown.

### 2. Inspect Bundled `.rl` Databases Directly with `relate` CLI (No `npm ci`)

```bash
git clone https://github.com/piecemakerz/Faultline.git
cd Faultline
relate query examples/otel-spec-corpus.rl \
  "MATCH p=(dep:Item)-[:DEPENDS_ON*1..8 {status: 'confirmed'}]->(target:Item {title: 'OpenTelemetry Common Configuration Specification'})
   WHERE dep.id <> target.id AND all(n IN nodes(p) WHERE single(m IN nodes(p) WHERE m.id = n.id))
   RETURN dep.title AS spec, dep.owner AS sig, min(length(p)) AS hops
   ORDER BY hops, sig, spec"
```

### 3. Run Locally with Native Relate & MCP (macOS, Linux, Windows · Node 22.12+)

```bash
npm ci
npm run dev
```

Open **http://127.0.0.1:4317**. Switch language anytime with **Language → 한국어 / English**.

### 4. Bulk-Import Your Own Markdown / ADR / Spec Folder (Zero AI Keys)

```bash
# Dry-run summary on any local Markdown folder
npm run import:folder -- ./path/to/docs/adrs --dry-run

# Import into a fresh single-file .rl store (all extracted links saved as 'proposed' for review)
npm run import:folder -- ./path/to/docs/adrs --db /tmp/my-adrs.rl
```

---

## Connect AI Coding Agents (Relate MCP)

```bash
npm run mcp:smoke    # Exports verified .rl + exercises all 7 MCP tools over stdio
npm run mcp:compare  # Reproducible MCP vs flat keyword search comparison on bundled .rl stores
```

See **[docs/MCP_COMPARISON.md](docs/MCP_COMPARISON.md)** for full live stdio JSON-RPC 2.0 outputs comparing Faultline MCP against flat keyword search on both `examples/ripple-review-contract.rl` and `examples/otel-spec-corpus.rl`.

```json
{
  "mcpServers": {
    "faultline": {
      "command": "npm",
      "args": ["run", "--silent", "mcp", "--", "--api", "http://127.0.0.1:4317"],
      "cwd": "/path/to/Faultline"
    }
  }
}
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

## Quantitative Baseline & MCP Comparison (`npm run evaluate`)

Reproducible comparison across **5 cases**—including the **80-document CNCF OpenTelemetry Specification corpus (14 distinct SIG owners)** plus 3 curated fixtures and the built-in inventory example:

| Case (target)                                                     |            Relate confirmed (P / R)            | Keyword search baseline (P / R)                                                    | Same-owner baseline (P / R)               |
| ----------------------------------------------------------------- | :--------------------------------------------: | ---------------------------------------------------------------------------------- | ----------------------------------------- |
| `inventory-sample` (`A1`, 3 owners)                               |                **1.00 / 1.00**                 | 0.80 / 1.00 (0 FN, 1 FP: `T3`)                                                     | 1.00 / 0.25 (3 FN, 0 FP)                  |
| `async-owner` (`OWNER`, 1 owner)                                  |                **1.00 / 1.00**                 | 0.50 / 0.25 (3 FN, 1 FP)                                                           | 0.57 / 1.00 (0 FN, 3 FP)                  |
| `semver-deprecation` (`DEPRECATE`, 1 owner)                       |                **1.00 / 1.00**                 | 0.50 / 0.60 (2 FN, 3 FP)                                                           | 0.63 / 1.00 (0 FN, 3 FP)                  |
| `ripple-review-contract` (`API`, 1 owner)                         |                **1.00 / 1.00**                 | 0.67 / 0.50 (2 FN, 1 FP)                                                           | 0.80 / 1.00 (0 FN, 1 FP)                  |
| **`otel-spec-corpus` (`CONFIGURATION_COMMON`, 80 docs, 14 SIGs)** | **1.00 / 1.00** _(18 targets, 5 hops, 6 SIGs)_ | **0.21 / 0.56** _(8 FN incl. Logs/Metrics/Resource/Trace exporters & SDKs; 38 FP)_ | **0.60 / 0.17** _(15 cross-SIG FN; 2 FP)_ |
| **Micro-average (5 cases, 35 targets)**                           |    **1.00 / 1.00** _(F1 1.00 · 0 FN, 0 FP)_    | **0.31 / 0.57** _(F1 0.40 · 15 FN, 44 FP)_                                         | **0.65 / 0.49** _(F1 0.56 · 18 FN, 9 FP)_ |

> **Honest scope note:** These numbers measure deterministic graph reachability over real public specifications (OpenTelemetry Apache-2.0, SemVer CC BY 3.0) and project fixtures—not independent human user studies or measured real-team time savings.

---

## Verification & Quality Gates

```bash
npm run verify      # Prettier, strict TypeScript, pinned skills, Relate preflight, 111 real-DB + WASM tests, Vite build
npm run doctor      # Separate-process write, rollback, checkpoint, and read-only/reopen persistence check
npm run evaluate    # Scores all 4 evaluation cases (incl. 80-doc OpenTelemetry) + 5-case baseline comparison
npm run mcp:smoke   # Single-file .rl export + read-only MCP stdio end-to-end verification
npm run mcp:compare # Reproducible MCP vs flat search comparison across both bundled .rl stores
npm run build:pages # Builds interactive browser Relate WASM 1.6.0 workbench (dist-pages/)
npm run reproduce   # Clean-room copy: npm ci + verify + doctor in a fresh temp directory
```

GitHub Actions (`.github/workflows/verify.yml`) runs `npm ci`, `npm run verify`, `npm run doctor`, `npm run evaluate`, `npm run mcp:smoke`, and `npm run mcp:compare` across `ubuntu-latest`, `macos-latest`, and `windows-latest`.

---

## Scope, Limitations & Disclosures

- **Honest boundaries:** Faultline calculates **confirmed dependency reachability** (review candidates), not automated semantic failure prediction. Recording **Keep / Revise / Defer** captures an auditable team decision, not completed implementation.
- **No runtime LLM calls:** Zero AI API keys required. Both single-document and bulk folder scanners are deterministic rule-based extractors producing verified UTF-16 quotes; all imported links remain `proposed` until a human confirms them.
- **Scale & storage:** Local loopback server and browser WASM worker support bounded traversal up to 8 hops / 500 paths (blocking incomplete applies) and up to 200 sources, 250 items, and 600 dependency records.
- **External data & licenses:** `evaluation/otel-spec-corpus.json` and `examples/otel-spec-corpus.rl` contain 80 verbatim excerpts from [OpenTelemetry Specification](https://github.com/open-telemetry/opentelemetry-specification) (CNCF, Apache-2.0, commit `d3b3d668`). SemVer 2.0.0 excerpts are CC BY 3.0 by Tom Preston-Werner and the SemVer Team. See [THIRD_PARTY.md](THIRD_PARTY.md).
- **AI & human-study disclosure:** AI coding assistants (Codex and Antigravity) assisted architecture, implementation, tests, and documentation under participant direction. Demo video narration uses TTS disclosed in [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md). Independent external human user studies (X05–X09) have not been conducted.

---

## 한국어 요약 안내

**Faultline**(구 Ripple)은 요구사항·명세·API 계약이 바뀌었을 때 **임베디드 Relate 그래프 데이터베이스(로컬 네이티브 `1.0.1` + 브라우저 라이브 `@relate/relate-wasm@1.6.0`)**로 확정된 다단계 파급 경로와 불변 원문 인용(UTF-16 오프셋)을 추적하고, 충돌 안전한 **유지(Keep) / 수정(Revise) / 보류(Defer)** 검토 원장을 기록하며, 같은 그래프와 인간 판단 사유를 **로컬 MCP 서버(`npm run mcp`)**로 AI 코딩 에이전트에 제공하는 워크벤치입니다.

- **무설치 브라우저 라이브 WASM 워크벤치:** [https://piecemakerz.github.io/Faultline/](https://piecemakerz.github.io/Faultline/) — 서버 없이 브라우저 Web Worker에서 실제 `@relate/relate-wasm@1.6.0`이 부팅되어 **OpenTelemetry 80문서 14개 SIG 코퍼스** 포함 5개 사례 전환, 변경 적용·리뷰 저장, What-If 토글, 실시간 읽기 전용 Cypher 콘솔을 바로 체험할 수 있습니다.
- **로컬 실행 및 폴더 일괄 임포트:** `npm ci && npm run dev` 후 **http://127.0.0.1:4317** 열기, 내 Markdown/ADR 폴더 스캔은 `npm run import:folder -- <폴더> --dry-run`. 상단 **Language → 한국어**로 한국어 UI를 사용할 수 있습니다.
- **문서 및 검증:** [MCP 실증 비교](docs/MCP_COMPARISON.md) · [현재 상태](docs/STATUS.md) · [실행 계획](docs/PLAN.md) · [설계 결정](docs/ARCHITECTURE.md) · [해커톤 제출 키트](docs/HACKATHON_SUBMISSION.md) · [데모 대본](docs/DEMO_SCRIPT.md) · [판단과 학습 기록](docs/learning/README.md).
