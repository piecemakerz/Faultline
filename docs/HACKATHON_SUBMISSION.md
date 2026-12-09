# Faultline — Devpost Submission Kit (D-3 Upgraded Edition)

Updated: **2026-12-09 KST** (Deadline: **2026-12-12 11:00 KST / December 11, 18:00 PST**).
Copy-ready text for updating [https://devpost.com/software/ripple-hdcfi9](https://devpost.com/software/ripple-hdcfi9) on the [Relate by Neo4j Hackathon](https://relate.devpost.com/).

---

## Devpost Form Fields (Copy-Ready)

### Project Name

`Faultline`

### Tagline / Elevator Pitch (137 chars)

`Live Relate WASM + MCP change-impact workbench & decision ledger: trace 5-hop spec cascades with UTF-16 proof and share human rationales.`

### Built With (Tags)

`relate`, `neo4j`, `cypher`, `webassembly`, `mcp`, `typescript`, `react`, `vite`, `nodejs`, `react-flow`

### Links & Relate Mode

- **Live Browser Relate WASM Workbench (0 install):** `https://piecemakerz.github.io/Faultline/`
- **GitHub Repository:** `https://github.com/piecemakerz/Faultline` (Public, `relate` + `relate-neo4j-hackathon` topics, MIT License)
- **Public Release (`v0.3.0-hackathon`):** `https://github.com/piecemakerz/Faultline/releases/tag/v0.3.0-hackathon`
- **Demo Video (1:57, 1080p narrated):** `https://youtu.be/s-_SV8etbrU`
- **Bundled Persistent Stores in Repo:** `examples/otel-spec-corpus.rl` (80 OpenTelemetry specs, 14 SIGs) and `examples/ripple-review-contract.rl` (real API change)
- **Relate Mode (Devpost Additional Info):** `Directory` (live local WAL + Parquet checkpoints) + **Browser `@relate/relate-wasm@1.6.0`** (live interactive GitHub Pages) + **Single-file `.rl`** (two frozen samples in `examples/`)

---

## Project Story (Devpost Markdown)

### Inspiration

Most dependency tools stop at static code calls—or show a read-only graph and walk away. When a specification, architecture decision, or API contract changes, teams still face two harder problems:

1. **Multi-hop cross-team consequences vanish under text search.** Tightening one shared configuration rule can affect exporters and SDKs five hops away across six different teams.
2. **Even when humans review the impact and decide _why_ a task was kept, revised, or deferred, that rationale disappears into chat threads—so AI coding agents blindly violate it on the next PR.**

We built **Faultline** _(formerly early working name Ripple)_ to close the complete **human + AI agent change-governance loop** on **Relate by Neo4j**:

> _When an assumption or specification changes, trace every confirmed multi-hop downstream obligation with exact UTF-16 source proof, record conflict-safe human `Keep / Revise / Defer` decisions in an atomic ledger, and serve both the blast radius and the human rationale to AI coding agents over MCP—with zero database servers and zero paid AI API keys._

### What it does

1. **Interactive Browser Relate WASM 1.6.0 Workbench (zero install):** Open the live link and a real `@relate/relate-wasm@1.6.0` engine boots inside a Dedicated Web Worker—no read-only mock JSON. Judges can switch between **5 real cases**, click **Apply & start review**, save **Keep / Revise / Defer** rationales, toggle **What-If**, scan their own Markdown, and execute custom read-only queries in the built-in **Live Cypher Console** (including a 1-click write-guard test).
2. **Real 80-Document CNCF OpenTelemetry Specification Corpus (`14 SIG teams`):** Using our deterministic bulk folder importer (`npm run import:folder`, zero LLM keys), Faultline ingests **80 technical Markdown specifications** from `open-telemetry/opentelemetry-specification` (Apache-2.0) with verbatim UTF-16 citations. Tightening `OpenTelemetry Common Configuration Specification` (`Configuration SIG`) traces **18 downstream specs across 6 SIGs up to 5 hops away** (37 paths, ~11 ms in Relate)—catching `Logs SDK`, `Metrics OTLP/Prometheus Exporters`, and `Zipkin Exporter` while cleanly excluding 61 unrelated specs.
3. **Weakest-Link Staleness Badges & Isolated What-If Preview:** Highlights confirmed links citing superseded document versions (`Older source`) without mutating immutable quotes, and overlays dashed unconfirmed `proposed` candidates in read-only **What-If** mode (`?includeProposed=true`) while keeping `Apply` strictly confirmed-only.
4. **Atomic Pre-Change Snapshots & Conflict-Safe Human Review Ledger:** Applying a change atomically snapshots pre-change paths and source versions alongside per-item `Review` records in one explicit Relate transaction. Saves enforce `expectedRevision` + UUID `requestId` idempotency, blocking stale tabs with side-by-side comparison while preserving immutable `ReviewEvent` history and exporting a Markdown **Decision brief**.
5. **Local Relate MCP Server (`7 tools`) + Portable `.rl` Stores:** Exposes the same graph and recorded human review rationales over stdio JSON-RPC 2.0 (`npm run mcp`)—either live over loopback or read-only against bundled `.rl` stores (`examples/otel-spec-corpus.rl` & `examples/ripple-review-contract.rl`).

### How we built it with Relate

- **Shared Core Across Dual Real Relate Engines:** A thin `RelateDriver` interface lets the exact same `RippleStoreCore`, `Ingestion`, `History`, `Changes`, and `Insights` TypeScript engine run on both **native `@relate/relate@1.0.1`** (local single-writer Directory WAL + Parquet or single-file `.rl`) and **browser `@relate/relate-wasm@1.6.0`** (Web Worker with explicit `begin()/commit()/rollback()`, statement timeout, and engine-level `{ readOnly: true }` execution).
- **Fast Inline-Filtered openCypher Traversal:** Upgrading `MATCH p=(i:Item)-[:DEPENDS_ON*1..8 {status:'confirmed'}]->(a:Item {id:$id})` cut 80-doc OpenTelemetry traversal from `1,099 ms` down to **`~11 ms` (~100x faster)** while guaranteeing cycle termination, deduplication, and bounded traversal (8 hops / 500 paths).
- **Zero-API-Key Deterministic Ingestion:** Single-document highlight-to-quote UTF-16 capture, rule-based Markdown/ADR scanning, and bulk folder import (`shared/corpus-importer.ts`) extract verbatim-quoted drafts while keeping every extracted link `proposed` until a human confirms it.

### Accomplishments that we're proud of

- **111 automated tests passing across real native Relate AND real `@relate/relate-wasm@1.6.0`** (including 80-doc OpenTelemetry separate-process persistence, WASM interactive Apply/Review/409 conflict/read-only Cypher write block, transaction rollback, ABA protection, bundled `.rl` SHA-256 invariance, and both MCP stdio framing modes).
- **Reproducible 5-Case Quantitative Baseline (`npm run evaluate`):** Across 5 cases (35 expected impacts, including the 80-doc / 14-SIG OpenTelemetry corpus):
  - **Relate confirmed traversal:** **1.00 P / 1.00 R (F1 1.00, 0 FN, 0 FP, 5/5 exact)**
  - **Keyword search baseline:** **0.31 P / 0.57 R (F1 0.40, 15 FN, 44 FP)** — on OpenTelemetry alone, keyword search drops to **0.21 P / 0.56 R** (missing 8 indirect specs across Logs/Metrics/Resource/Trace SIGs with 38 false positives).
  - **Same-owner (SIG) baseline:** **0.65 P / 0.49 R (F1 0.56, 18 FN, 9 FP)** — on OpenTelemetry, filtering by `Configuration SIG` misses **15 cross-SIG specs** (**0.17 Recall**).
- **Reproducible Live MCP Comparison (`npm run mcp:compare` / `docs/MCP_COMPARISON.md`):** Real stdio JSON-RPC 2.0 sessions against both bundled `.rl` stores retrieve 100% of 2-to-5-hop impacts in `0.9–10.4 ms` plus recorded human `Defer`/`Revise` rationales that flat search cannot see.
- **3-OS GitHub Actions (`ubuntu-latest`, `macos-latest`, `windows-latest`)** verifying `npm ci`, `verify`, `doctor`, `evaluate`, `mcp:smoke`, and `mcp:compare`.

### AI & Third-Party Disclosures

- AI coding assistants (Codex and Antigravity) assisted architecture, implementation, tests, documentation, and case curation under participant direction. Demo video narration uses disclosed TTS. **Faultline itself makes zero runtime AI API calls and requires no API keys.**
- `evaluation/otel-spec-corpus.json` and `examples/otel-spec-corpus.rl` use 80 verbatim excerpts from OpenTelemetry Specification (CNCF, Apache-2.0, commit `d3b3d668`). SemVer 2.0.0 excerpts are CC BY 3.0 by Tom Preston-Werner and the SemVer Team. Full notices in `THIRD_PARTY.md` and `docs/AI_DISCLOSURE.md`.
- Independent external human user studies and real-team time-saving measurements have not been conducted.
