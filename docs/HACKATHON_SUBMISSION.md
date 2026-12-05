# Ripple — Devpost Submission Kit

Updated: **2026-12-05 KST** (Deadline: **2026-12-12 11:00 KST / December 11, 18:00 PST** — **Submitted on Devpost**).
Copy-ready text for the [Relate by Neo4j Hackathon](https://relate.devpost.com/) submission form, paired with the judge quick-start and final pre-submission checklist.

---

## Devpost Form Fields (Copy-Ready)

### Project Name

`Ripple`

### Tagline (max 140 chars)

`Local change-impact workbench & MCP context server on Relate: trace source-backed dependencies, inspect blast radius, and record reviews.`

### Built With (Tags)

`relate`, `neo4j`, `cypher`, `mcp`, `typescript`, `react`, `vite`, `nodejs`, `express`, `react-flow`

### GitHub Repository URL, Demo Video & Live Links

- **Devpost Submission:** `https://devpost.com/software/ripple-hdcfi9` (Submitted to _Relate by Neo4j Hackathon_)
- **Demo Video (YouTube, 1:51, 1080p, narrated + English subtitles):** `https://youtu.be/CcgasE5jW00`
- **Repository:** `https://github.com/piecemakerz/Ripple` (Public, tagged with `relate`, `relate-neo4j-hackathon`, `relate-hackathon`, MIT License)
- **Live Zero-Install Static Preview (GitHub Pages):** `https://piecemakerz.github.io/Ripple/`
- **Verified Hackathon Release (`v0.2.0-hackathon`):** `https://github.com/piecemakerz/Ripple/releases/tag/v0.2.0-hackathon` (pinned to 3-OS CI commit `c4f82259b1cea8bcf8712a63ffec9e7d2af3dac7` with portable `.rl` files + judge bundle ZIP + SHA-256 checksums)
- **Relate Mode & Persistent Store in Repo (Devpost Additional Info):** `Directory` (live WAL + Parquet checkpoints outside Git) + bundled frozen read-only single-file store at `examples/ripple-review-contract.rl`

---

## Project Story (Devpost Markdown)

### Inspiration

Requirements, architecture decisions, and API contracts change constantly. Finding the sentence that changed is easy with search—finding every downstream decision, implementation task, and release deliverable that silently relied on it is hard, especially two or three hops away. Both human engineers and AI coding agents routinely edit a spec or API without seeing indirect obligations or why earlier review decisions were made.

We built **Ripple** to answer one concrete question for developers, tech leads, and AI coding agents:

> _When this assumption or contract changes, what downstream decisions and tasks deserve another look—what exact source text proves why—and what did we decide to do about each one?_

### What it does

Ripple is a local change-impact workbench and **Model Context Protocol (MCP)** context server backed by **Relate by Neo4j**:

1. **Trace real multi-hop consequences with verbatim proof:** Connect Assumptions, Decisions, and Tasks through confirmed `downstream -[:DEPENDS_ON]-> upstream` relationships anchored to immutable `SourceVersion` documents and exact UTF-16 character spans.
   - In our **real Ripple API change case**, requiring `expectedRevision` and `requestId` on review saves impacts the browser caller, the evaluation worker, draft recovery, and—**two hops away**—rebuilding the frozen judge-store package, while excluding the unrelated language preference.
   - In our **SemVer 2.0.0 deprecation case**, delaying a deprecation minor release surfaces 5 impacted items across **7 converging paths**, deduplicating reviews while excluding build metadata and unconfirmed candidates.
2. **Inspect live Relate Cypher, path staleness, What-If preview & graph analytics:** Every impact map highlights links citing superseded document versions (`Older source` weakest-link badges without mutating preserved quotes), offers a read-only **What-If: include unconfirmed** toggle (`?includeProposed=true`) to preview dashed `proposed` candidate paths before confirming (while **Apply** remains strictly confirmed-only), and includes a collapsible **Relate live query** inspector showing the exact parameterized openCypher statement, live native phase timings (`parseMs`, `planMs`, `executeMs`), nodes/links traversed, and an **upstream prerequisite trace**. The **Graph insights** view ranks **load-bearing items by blast radius** across the workspace and runs a **Stale-Source Dependency Radar**.
3. **Commit atomic snapshots & conflict-safe human reviews:** Applying a change atomically snapshots pre-change paths and evidence in Relate alongside per-item review records. Engineers record **Keep / Revise / Defer** with a rationale, protected by revision preconditions, UUID retry idempotency, side-by-side multi-tab conflict comparison, immutable `ReviewEvent` history, and an evidence-complete **Decision brief** Markdown export.
4. **Fast document onboarding without an AI API key:** Paste or upload Markdown/text specs, **highlight any passage directly** to capture exact UTF-16 offsets in one click, or run the deterministic **Quick draft scan** to extract tagged items, ADR sections, checklists, and `proposed` dependency candidates—keeping explicit human confirmation before anything enters impact traversal.
5. **Connect AI coding agents directly via Relate MCP (`npm run mcp`):** Expose 7 tools over stdio JSON-RPC 2.0 (`ripple_workspace_overview`, `ripple_trace_impact`, `ripple_upstream_context`, `ripple_graph_insights`, `ripple_read_evidence`, `ripple_decision_history`, and live-mode `ripple_propose_candidate`) so Claude Code, Cursor, Codex, or Antigravity can query blast radius and prior review rationales directly from Relate—either live over loopback or directly against a portable single-file `.rl` database.

### How we built it with Relate

- **Embedded native engine (`@relate/relate@1.0.1`):** Runs in-process inside a loopback Node.js/Express TypeScript server with zero external database setup. Supports both persistent directories (WAL + Parquet checkpoints) and portable **single-file `.rl` databases** (`npm run export:rl`).
- **Graph schema & openCypher:** Models `Item`, `SourceVersion`, `Evidence`, `Change`, `Review`, `ReviewEvent`, `Proposal`, `Person`, and `Mutation` nodes with `DEPENDS_ON`, `EVIDENCED_BY`, `FROM_SOURCE`, `CHANGES`, `FOR_CHANGE`, `FOR_ITEM`, `FOR_REVIEW`, and `OWNED_BY` relationships.
- **Safety & determinism:** All queries bind parameters (never string interpolation), terminate cycles, bound depth (8 hops) and path counts (500 paths) with explicit warnings that block incomplete applies, serialize single-writer mutations in explicit `begin()` / `commit()` / `rollback()` transactions, and use `Database.open(path, { readOnly: true })` for concurrent inspection and standalone MCP reads.
- **Frontend & accessibility:** React 19, Vite, TypeScript strict mode, React Flow + Dagre for read-only impact maps, full English + Korean localization preserving verbatim source text, and responsive 390px mobile layouts.

### Challenges we ran into

- **Preventing silent overwrites & broken provenance:** Two tabs reading the same pending review could overwrite each other; we added server-enforced `expectedRevision` checks, durable `Mutation` receipts, and explicit UI comparison recovery while preserving full `ReviewEvent` history.
- **Reducing manual graph-preparation friction without introducing hallucinated edges:** Manually copying exact UTF-16 quotes across multiple items was slow. Adding direct DOM highlight-to-quote capture plus a deterministic Markdown/ADR draft scanner dramatically cut input steps while strictly preserving verbatim UTF-16 validation and keeping every extracted link `proposed` until a human confirms it.
- **Honoring Relate's single-writer model alongside agent access:** Opening a live store for writes from two processes violates embedded DB safety. We solved this cleanly with two MCP modes: direct `{ readOnly: true }` access on closed `.rl` / directory snapshots, and loopback HTTP delegation to the single-owner Express server for live workspaces and candidate proposals.

### Accomplishments that we're proud of

- **105 automated tests** running against real native Relate (including transaction rollback, revision conflicts, ABA protection, cycle termination, separate-process restart recovery, bundled read-only `.rl` SHA-256 invariance, What-If proposed traversal isolation, stale-source weakest-link detection, static preview bundle routing, capacity preflight, deterministic UTF-16 scanning, and both stdio MCP framing modes).
- **Zero-install static preview target (`npm run build:pages` + `.github/workflows/pages.yml`):** Exports native Relate 1.0.1 outputs for all 4 cases into a read-only GitHub Pages preview bundle (`dist-pages/`) with zero external dependencies or local path leakage, alongside the bundled 135 KB `examples/ripple-review-contract.rl` sample for instant `relate query` inspection.
- **Zero-API-key reproducibility** across macOS, Linux, and Windows (`npm ci && npm run dev`, plus `npm run mcp:smoke` and `npm run export:rl`).
- **One-click curated case switching** inside the running app so judges can explore the real Ripple API change, SemVer 2.0.0 multi-path convergence, and the introductory example without juggling servers or ports.
- **Reproducible baseline comparison (`npm run evaluate`):** Across the 3 curated fixtures plus the built-in synthetic inventory sample (4 primary queries, 17 expected impacts), Relate confirmed traversal achieves **1.00 precision / 1.00 recall (0 misses, 0 false positives)** compared with **0.63 precision / 0.59 recall (7 misses including 2-hop `BUNDLE`, `RECOVERY`, `PATCH_RESET`, `CORE_RESET`; 6 false positives including `T3` and `LANGUAGE`)** for target-title keyword search and **0.67 precision / 0.82 recall (3 cross-owner misses, 7 false positives)** for same-owner filtering. _(Curated/synthetic fixture scope only; not an independent human study.)_

### What we learned

- Connected graphs shine when they bridge **human decisions and AI agent workflows**: humans confirm high-stakes dependencies and record _why_ a task was kept, revised, or deferred, and AI agents query that same embedded Relate graph via MCP before making edits.
- Transparency beats overclaiming: explicitly distinguishing confirmed reachability from failure prediction, keeping review decisions distinct from completed implementation, and exposing live Cypher queries builds real engineering trust.

### What's next

- Conduct structured user sessions with external engineering leads to measure preparation time versus missed-dependency reduction on real team RFCs/ADRs.
- Add optional pluggable LLM candidate extraction (BYOK/local) behind the exact same UTF-16 quote validator and `proposed` human confirmation gate.
- Explore browser-embedded `@relate/relate-wasm` for a zero-install static showcase alongside the local native workbench.

### AI & Third-Party Disclosures

- AI coding assistants (Codex and Antigravity) assisted design, implementation, tests, documentation, and case curation under participant direction. Demo video narration was generated with Gemini 3.8 Flash TTS. Ripple itself makes **no runtime AI API calls** and needs no API keys.
- Source excerpts in the Ripple API case are MIT-licensed code from this repository. Supporting SemVer 2.0.0 excerpts are by Tom Preston-Werner and the SemVer Team under CC BY 3.0 with hypothetical release labels added by Ripple. Full notices are in `THIRD_PARTY.md` and `docs/AI_DISCLOSURE.md`.
- Independent external user effectiveness and time savings have not been measured.

---

## Judge Try-It Guide (Paste into Devpost "Try it out" / Testing Instructions)

**0-install browser preview (1 click):**

Open **https://piecemakerz.github.io/Ripple/** to explore all 4 native-Relate-generated cases (applied Ripple API change with saved `Defer` & downloadable Decision Brief, SemVer 2.0.0 7-path convergence + What-If toggle, Storage owner `Older source` badges + UTF-16 source highlights, and the EN/KO inventory example).

**3-second `relate` CLI inspection (zero `npm ci` required):**

```bash
git clone https://github.com/piecemakerz/Ripple.git
cd Ripple
relate query examples/ripple-review-contract.rl \
  "MATCH p=(i:Item)-[:DEPENDS_ON*1..8]->(a:Item {title: 'Review writes accept status and reason'}) WHERE all(r IN relationships(p) WHERE r.status = 'confirmed') RETURN [n IN nodes(p) | n.title] AS path, length(p) AS hops"
```

**Full interactive workbench & MCP:**

```bash
npm ci
npm run dev
```

1. Open **http://127.0.0.1:4317**.
2. Explore the built-in example, expand **Relate live query** to inspect the live openCypher query and execution time, then open **Graph insights** to view **Load-bearing items (blast radius)** and click **Load & explore** on **Ripple review API contract change** or **SemVer 2.0.0 deprecation delay**.
3. Apply a change, record **Keep / Revise / Defer** with a reason, reload to verify Relate persistence, and download the Markdown **Decision brief**.
4. Test the local **Relate MCP server** and **single-file `.rl` export** in one command:
   ```bash
   npm run mcp:smoke
   npm run verify
   npm run doctor
   ```

---

## Pre-Submission External Checklist (Participant Actions Required)

| #   | Action                                                                                                                                   | Status                | Notes                                                                                                                                                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Push latest commits to `origin/main` and verify green **3-OS GitHub Actions** (`ubuntu-latest`, `macos-latest`, `windows-latest`)        | **Done (2026-12-05)** | Commit `c4f8225` passed [Run #47466169139](https://github.com/piecemakerz/Ripple/actions/runs/47466169139) on all 3 OSes                                                                                                            |
| 2   | Deploy zero-install **GitHub Pages** preview & set repository `homepage`                                                                 | **Done (2026-12-05)** | Live at https://piecemakerz.github.io/Ripple/ ([Run #47466303471](https://github.com/piecemakerz/Ripple/actions/runs/47466303471)); browser verified (0 errors)                                                                     |
| 3   | Publish final **GitHub Release** (`v0.2.0-hackathon`) attaching `.rl` stores + judge bundle ZIP + `SHA256SUMS.txt`                       | **Done (2026-12-05)** | [v0.2.0-hackathon](https://github.com/piecemakerz/Ripple/releases/tag/v0.2.0-hackathon) — all 4 attachments passed anonymous HTTP 200 + SHA-256 check                                                                               |
| 4   | Record & upload a **90–110s narrated demo video** to **YouTube or Vimeo** (public/unlisted, playable without login)                      | **Done (2026-12-05)** | Uploaded 1:51 (`111.16s`) 1080p narrated video to https://youtu.be/CcgasE5jW00 (MP4 SHA-256 `8cb103c5...`, FFmpeg decode 0 errors, YouTube oEmbed HTTP 200 & live playback verified)                                                |
| 5   | Verify eligibility, set 3:2 thumbnail, paste Devpost copy + AI/license disclosures, and click **Submit** before **2026-12-12 11:00 KST** | **Done (2026-12-05)** | Submitted at https://devpost.com/software/ripple-hdcfi9 (`Directory` mode + `examples/ripple-review-contract.rl`); live browser audit verified clean gallery, links, tags & disclosures; frozen in `docs/learning/RETROSPECTIVE.md` |
