# Faultline (formerly Ripple) execution plan

## Repository rename (`piecemakerz/Faultline`) & Track B final video/Devpost update (D30–D31) — 2026-12-09

1. [complete] Renamed `piecemakerz/Ripple` → `piecemakerz/Faultline` directly on GitHub (preserving full commit/PR/CI/release history and 301 redirect), aligned active URLs (`28ba847`), verified 3-OS CI green ([Run #48285992093](https://github.com/piecemakerz/Faultline/actions/runs/48285992093)) and live `/Faultline/` Relate WASM 1.6.0 on **https://piecemakerz.github.io/Faultline/** (0 console/HTTP errors).
2. [complete] Produced 1:57 (`117.37s`) narrated 1080p `Faultline` demo video (6 participant-generated Google AI Studio `Gemini 3.8 Flash TTS` clips synced to live Relate WASM 1.6.0 Playwright captures, `-16 LUFS`, native 1080p ASS captions, FFmpeg 0 decode errors) and 16:9 / 3:2 branded thumbnails + gallery slides.
3. [complete] Uploaded publicly to **https://youtu.be/s-_SV8etbrU** (unauthenticated oEmbed HTTP 200, `playabilityStatus: OK`, `Public`, `117s`, custom thumbnail & links verified).
4. [complete] Participant updated Devpost (**https://devpost.com/software/ripple-hdcfi9**) with `Faultline` branding, new video, 3:2 gallery, `/Faultline/` URLs, and `examples/otel-spec-corpus.rl` _(automated scraping blocked by Cloudflare challenge; recorded honestly without bypass)_. Aligned `README.md`, `docs/AI_DISCLOSURE.md`, `docs/HACKATHON_SUBMISSION.md`, and re-froze `docs/learning/RETROSPECTIVE.md` (preserving prior 12/05 freeze).

Next: await official Relate by Neo4j Hackathon judging results (after **2026-12-12 11:00 KST**), then complete Sections 2–6 of `docs/learning/RETROSPECTIVE.md` with observed outcomes and feedback. Independent human user studies (X05–X09) remain uncollected (`0` participants).

## Track A public delivery & `v0.3.0-hackathon` release (D29) — 2026-12-09

1. [complete] Committed and pushed D27/D28 Faultline upgrade cleanly to `origin/main` (`0c0d195f21cc8b144ec8ce0334816f374c9fc642`).
2. [complete] Verified **3-OS GitHub Actions** (`ubuntu-latest`, `macos-latest`, `windows-latest`) green on [Run #48235910369](https://github.com/piecemakerz/Ripple/actions/runs/48235910369) (`111/111` tests + `doctor` + `evaluate` + `mcp:smoke` + `mcp:compare`) and `npm run ci:status`.
3. [complete] Verified **Live Browser `@relate/relate-wasm@1.6.0`** GitHub Pages deployment ([Run #48235910196](https://github.com/piecemakerz/Ripple/actions/runs/48235910196)) on **https://piecemakerz.github.io/Ripple/** in unauthenticated Chrome (0 console/HTTP errors, 80-doc OTel boot, `1.1 ms` Live Cypher query + blocked `CREATE` guard, live interactive Apply).
4. [complete] Published [`v0.3.0-hackathon`](https://github.com/piecemakerz/Ripple/releases/tag/v0.3.0-hackathon) pinned to `0c0d195` (preserving `v0.2.0-hackathon` untouched) and verified anonymous HTTP 200 + exact SHA-256 downloads for all 4 assets (`faultline-otel-spec-corpus.rl`, `faultline-ripple-review-contract.rl`, `faultline-judge-bundle-v0.3.0-hackathon.zip`, `SHA256SUMS.txt`).

Next (**Track B** — before **2026-12-12 11:00 KST**): capture & produce the new **Faultline** narrated demo video (`docs/DEMO_SCRIPT.md`), update Devpost (`https://devpost.com/software/ripple-hdcfi9`) with Faultline branding + live WASM URL + `v0.3.0-hackathon` release, and re-freeze `docs/learning/RETROSPECTIVE.md`. Independent human user studies (X05–X09) remain uncollected (`0` participants).

## D27/D28 D-3 competitiveness upgrades & Faultline rebrand — 2026-12-09

1. [complete] Recorded competitive analysis across 301 Devpost submissions & 28 competitor repositories plus D27/D28/X27 learning entries.
2. [complete] Extracted runtime-neutral `RelateDriver` / `RippleStoreCore` / `readInsights`, optimized `IMPACT_QUERY`/`UPSTREAM_QUERY` (~100× faster via inline `{status:'confirmed'}` filter) and `readInsights()` (single-query BFS), and kept local native backend pinned on `@relate/relate@1.0.1`.
3. [complete] Built deterministic bulk Markdown/Spec folder importer (`shared/corpus-importer.ts`, `scripts/import-folder.ts`, `npm run import:folder`) and 80-document CNCF OpenTelemetry Specification corpus (`evaluation/otel-spec-corpus.json`, frozen read-only `examples/otel-spec-corpus.rl`, 14 SIG owners, 18 impacts across 6 SIGs up to 5 hops).
4. [complete] Embedded pinned `@relate/relate-wasm@1.6.0` in a dedicated browser Web Worker (`src/wasm-worker.ts`, `src/wasm-driver.ts`, `src/wasm-router.ts`, `src/wasm-client.ts`) for `npm run build:pages`, added **Live Cypher console (read-only)** (`src/RelateInspector.tsx` + native `POST /api/cypher/query`), and rebranded all user-facing UI, SVG favicon/header mark, EN/KO catalogs, and docs to **Faultline**.
5. [complete] Built reproducible live stdio MCP vs flat search comparison (`scripts/mcp-compare.ts`, `npm run mcp:compare`, `docs/MCP_COMPARISON.md`) and wired it into `.github/workflows/verify.yml`.
6. [complete] Passed full local verification (`npm run verify` **111/111**, `doctor`, `evaluate`, `mcp:smoke`, `mcp:compare`, `build:pages`) and real Chrome desktop/390px browser QA on both `/Ripple/` live WASM and isolated local native Express (catching and fixing OTel frontmatter/TOC prose extraction and 390px Cypher console grid clipping).

Next (awaiting user approval for external publication before **2026-12-12 11:00 KST**): commit & push to `origin/main` → verify 3-OS GitHub Actions + live GitHub Pages WASM deployment → publish `v0.3.0-hackathon` GitHub release → re-record Faultline demo video (`docs/DEMO_SCRIPT.md`) → update Devpost (`ripple-hdcfi9`) and re-freeze `docs/learning/RETROSPECTIVE.md`. Independent human user studies (X05–X09) remain uncollected (`0` participants, confirmed unavailable).

## Track B demo video, Devpost submission & documentation freeze (D26) — 2026-12-05

1. [complete] Produced 1:51 (`111.16s`) 1080p narrated English demo video (7.6s Ripple intro hook + 6 live Playwright captures + participant-generated `Gemini 3.8 Flash TTS` voiceover + burned-in English subtitles; FFmpeg full decode 0 errors) and branded 16:9 YouTube + 3:2 Devpost cover thumbnails.
2. [complete] Uploaded video publicly to https://youtu.be/CcgasE5jW00 (anonymous oEmbed HTTP 200 + live playback verified).
3. [complete] Submitted Ripple to _Relate by Neo4j Hackathon_ on Devpost at https://devpost.com/software/ripple-hdcfi9 (`Directory` mode, `examples/ripple-review-contract.rl`); live browser audit caught missing `AI & Third-Party Disclosures`, participant added it, and second browser audit verified clean rendering across all sections, tags, links, and media.
4. [complete] Aligned `README.md` (`## How it uses Relate` + YouTube/Devpost links), updated `docs/AI_DISCLOSURE.md`, `docs/HACKATHON_SUBMISSION.md`, `docs/STATUS.md`, recorded D26/X26, and froze pre-result submission facts in `docs/learning/RETROSPECTIVE.md` without moving `v0.2.0-hackathon` (`c4f8225`).

Next: await official hackathon judging results (after **2026-12-12 11:00 KST** / voting window), then complete Sections 2–6 of `docs/learning/RETROSPECTIVE.md` with observed outcomes and external feedback; independent user observations (X05–X09) remain separate post-submission work.

## Track A public delivery & release (D25) — 2026-12-05

1. [complete] Committed and pushed Track C + D23 to `origin/main` (`c4f82259b1cea8bcf8712a63ffec9e7d2af3dac7`).
2. [complete] Verified **3-OS GitHub Actions** (`ubuntu-latest`, `macos-latest`, `windows-latest`) green on [Run #47466169139](https://github.com/piecemakerz/Ripple/actions/runs/47466169139) and `npm run ci:status`.
3. [complete] Enabled GitHub Pages (`build_type: workflow`), verified [Deploy #47466303471](https://github.com/piecemakerz/Ripple/actions/runs/47466303471), set repository `homepage` to https://piecemakerz.github.io/Ripple/, and visually verified the live public URL in browser (0 console/HTTP errors).
4. [complete] Generated verified `.rl` exports + clean judge bundle (`judge:inspect` passed) outside the repository, published [`v0.2.0-hackathon`](https://github.com/piecemakerz/Ripple/releases/tag/v0.2.0-hackathon), and verified anonymous HTTP 200 downloads + exact SHA-256 matches for all 4 assets.

Next: **Track B** — record/upload 95s narrated demo video (`docs/DEMO_SCRIPT.md`), submit on Devpost (`docs/HACKATHON_SUBMISSION.md`) before **2026-12-12 11:00 KST**, and freeze actual submission facts in `docs/learning/RETROSPECTIVE.md`.

## Track C differentiation upgrades (D24) — 2026-12-05

1. [complete] **C-1:** Extended `scripts/evaluation/score.ts` & `run.ts` with target-title keyword search and same-owner baselines across all 4 cases (`inventory-sample`, `async-owner`, `semver-deprecation`, `ripple-review-contract`), added regression tests, and documented observed results + scope limits in `README.md` and `docs/HACKATHON_SUBMISSION.md`.
2. [complete] **C-2:** Bundled verified frozen read-only `examples/ripple-review-contract.rl` (135,168 bytes) + `examples/README.md`, allowlisted only this static sample in `.gitignore`, marked `*.rl binary` in `.gitattributes`, added `examples` to `reproduce.ts` & `judge-bundle.ts`, and automated read-only SHA-256 invariance tests.
3. [complete] **C-3:** Added read-only `WHAT_IF_IMPACT_QUERY` (`?includeProposed=true`) while preserving strictly confirmed-only default `impact`/`applyChange`, plus `Older source` weakest-link badges and dashed What-If node/edge/trail previews with complete EN/KO translations.
4. [complete] **C-4:** Added separate zero-dependency static preview build (`npm run build:pages` → `dist-pages/`) generated from real native Relate 1.0.1 for all 4 cases, read-only banner + 4-case quick switcher, and `.github/workflows/pages.yml`.
5. [complete] Passed `npm run verify` (105/105), `doctor`, `evaluate`, `mcp:smoke`, `build:pages`, and real desktop/390px browser checks on both live (port 4373) and `/Ripple/` static preview (port 4374) servers (catching and fixing 390px Korean signal-node title clipping).

Next (awaiting user approval for external actions): **Track A** (commit & push → verify 3-OS GitHub Actions + GitHub Pages deploy & `homepage` → publish `v0.2.0-hackathon` release with `.rl` + judge bundle) → **Track B** (95s narrated demo video → Devpost submission → freeze `docs/learning/RETROSPECTIVE.md`) before **2026-12-12 11:00 KST**.

## Award-readiness upgrades — 2026-12-04

1. [complete] Recorded D23/X23 before edits. Added real Relate engine telemetry (`GET /api/items/:id/trace`), reverse upstream dependency traversal (`GET /api/items/:id/upstream`), workspace blast-radius & stale-source radar (`GET /api/insights`), idempotent in-app curated case loading (`POST /api/cases/:caseName/load`), and portable single-file `.rl` export + separate-process read-only verification (`npm run export:rl`).
2. [complete] Built zero-dependency local Relate MCP server over stdio JSON-RPC 2.0 (`server/mcp.ts`, 7 tools) supporting read-only `.rl`/directory mode and live loopback HTTP API mode (where `ripple_propose_candidate` creates unconfirmed `proposed` candidates only), plus `npm run mcp:smoke`.
3. [complete] Reduced manual onboarding friction with direct DOM highlight-to-quote UTF-16 capture, deterministic rule-based Markdown/ADR draft scanner (`shared/markdown-scanner.ts`), live Relate Cypher/upstream inspector (`src/RelateInspector.tsx`), and the `Graph insights` view (`src/GraphInsights.tsx`) with complete EN/KO translations.
4. [complete] Passed full verification (`npm run verify` 100/100 after re-audit fixes, `doctor`, `evaluate`, `mcp:smoke`), inspected desktop/390px rendered screens in real Chrome against an isolated single-owner `.rl` store (catching and fixing scanner checkbox alignment), completed critical re-audit (capacity preflight, live-vs-snapshot notice, partial MCP header framing, MCP `cwd`), and wrote the new-session handoff guide ([HANDOFF_2026-12-04.md](HANDOFF_2026-12-04.md)).

Next session starts from [HANDOFF_2026-12-04.md](HANDOFF_2026-12-04.md): **Track C (user-approved D24: C-1 baseline comparison → C-2 frozen read-only `.rl` sample → C-3 path staleness badge & What-If proposed toggle → C-4 GitHub Pages zero-install read-only preview)** → **Track A (push → 3-OS CI → Pages → `.rl` + judge release)** → **Track B (narrated YouTube/Vimeo video → Devpost submit → freeze `RETROSPECTIVE.md`)** before **2026-12-12 11:00 KST**.

## Merge the approved candidate — 2026-12-04

1. [complete] Merge the reviewed candidate PR #1 into `main` with the expected PR head SHA.
2. [complete] Confirm merge commit `019d87db73528370904fecee3d51c371ff51be69` passed Windows `npm ci`, `npm run verify` and `npm run doctor`.
3. [complete] Fast-forward the clean local `main` checkout and update current README/status links. Preserve prerelease tag `v0.1.0-hackathon.20261126` on its verified candidate commit.

Next: complete participant-specific facts, confirm submission-compatible video playback and submit on Devpost. These remain separate from merging; independent-user efficacy is still unmeasured.

## Publish the approved verified candidate — 2026-11-26

1. [complete] Approved artifact hashes and all 513 source-file hashes rechecked; candidate published as `b577290` on `codex/hackathon-verified-20261126`. Executable inputs preserved.
2. [complete] [Draft PR #1](https://github.com/piecemakerz/Ripple/pull/1) opened; exact candidate commit passed Verify Ripple. Main remains unmerged.
3. [complete] [Public prerelease](https://github.com/piecemakerz/Ripple/releases/tag/v0.1.0-hackathon.20261126) contains the approved ZIP/video and three supporting files. All five anonymous downloads returned 200 with matching hashes. [Publication evidence](PUBLICATION_2026-11-26.md) records the fixed tag, source correspondence and remaining submission limits.

Next: participant facts, a submission-compatible video link with observed playback, and actual Devpost review/submission. Independent-user efficacy remains unmeasured. No final submission or main merge is inferred from this completed publication.

## Implement critical-review improvements — 2026-11-26

1. [complete] Revision-checked, idempotent review writes and explicit conflict comparison protect drafts/history. New-source comparison preserves original quotes and snapshots.
2. [complete] User-selected actual Ripple API change frozen as six excerpts, six items and four confirmed connections. Four targets/four paths include the judge bundle; LANGUAGE stays out. Preparation: 21 writes, observed 160ms, excluding unmeasured reading/authoring.
3. [complete] Final app and clean package verify **91/91**, doctor and read-only native inspection passed. Actual two-tab/390px/failure/retry/v2/export/restart and clean-package source UI checked. Improved 110s video fully decoded and every scene inspected. Matching source/store/media delivery and exact hashes are prepared; public publication and independent-user evidence remain separate.

No agents, paid model calls, broad redesign or fabricated user outcomes. Existing unrelated work and the earlier candidate artifacts remain preserved. Complete local reviewable delivery before any required public-action confirmation.

## Critical winning-readiness reassessment — 2026-11-26

1. [complete] Rechecked official criteria, three comparable public entries and public main. A selected competitor's README/source was read; no competitor runtime or human outcome was verified.
2. [complete] Captured eight current app views and one current video frame. Native API probes confirmed topology-only candidate sets, stale review overwrite with retained history, and old evidence after source v2. Actual brief download succeeded. Existing runtime files match the prior verified bundle.
3. [complete] Recorded [six prioritized findings](HACKATHON_CRITICAL_REVIEW_2026-11-26.md), scoped strengths, limits and acceptance criteria. Product code and prior candidate media/bundle were preserved; no publication, additional agents or human-validation claims.

Next: matching public delivery, one real shareable change with preparation costs and a non-obvious downstream task, a clearer demo, and review-save conflict protection. No new broad redesign or runtime AI work is justified by the current evidence.

## Hackathon readiness and judge reproduction — 2026-11-26

1. [complete] Compared current official rules, public repository and local implementation; preserved the Nov 24 scoring correction and unresolved participant/submission facts in [the assessment](HACKATHON_READINESS_2026-11-26.md).
2. [complete] Implemented direct case/review entry and an isolated source/native-store package with hash checks, read-only inspection and separate writable launch copies. Browser checks caught and fixed the sample's independent selection state.
3. [complete] Full gate 84/84, clean installation, native persistence and actual SemVer/sample/390px checks passed. Prepared a 110-second captioned screen presentation and the local judge bundle. [STATUS](STATUS.md) and [QA](QA.md) distinguish generated material, observed behavior and remaining public delivery.

Next: publish the reviewed current source and matching media/store, verify that exact public commit and logged-out access, then complete participant facts and the Devpost submission. Independently observe 2–3 target users including preparation cost; no human outcome is inferred from this development check.

No extra agents or model calls. Keep all existing unrelated changes. Public upload and final Devpost submission are not inferred from local artifact creation.

## Actual zoom, screen reader and novice-flow follow-up — 2026-11-25

1. [complete] Verified actual Chrome 200% and selected Windows Narrator speech output, with native sample/personal flows in an isolated store. Kept browser/DOM observations distinct from speech and independent-human evidence.
2. [complete] Fixed single-choice semantics, visible decision target, forced verbose reason help and source-dialog focus return, including the async loading case.
3. [complete] Final verify passed 81/81 and all gates. Checked 390 CSS px, failure/retry, reload, history and source focus. [Report](ACCESSIBILITY_FOLLOWUP.md) records 21 accepted app captures, speech transcripts and limits. User explicitly accepted the current screen-reader scope and marked the work complete.

Closed within the user's accepted scope. Narrator stopped, zoom restored to 110%, viewport reset, QA 4364 stopped; fresh latest-build preview remains on 4363. No additional agents, model calls, dependencies, commit or publication. Independent-human comprehension remains outside this completed development check; no further screen-reader work is queued.

## Implement novice-audit improvements — 2026-11-25

1. [complete] Addressed F01/F03/F05/F06: document/relationship unload protection, aligned guide labels/direction, reading-only sample tasks and an explicit new decision.
2. [complete] Addressed F02/F04/F07–F11: concrete purpose/input/output, four document tasks with contextual evidence selection, both sample handoffs, preserved selection/visible change context, translated-title discovery, exact-quote errors and shared action styles.
3. [complete] Final `npm run verify` passed 79/79 and all gates. Native sample/personal flows, failure/retry, reload/new-tab persistence, selected keyboard paths and 390/640px layouts checked. Actual browser zoom did not respond and is explicitly unverified. [Results and 23 captures](FIRST_USE_IMPROVEMENTS.md), D16/X16 and QA record evidence and tool failures.

Next: observe unfamiliar people using the improved first screen and reaching a personal-document decision (X06/X07). Independent participants remain zero. Fresh local preview on 4363; QA 4362 closed. No publication or commit.

Design: retain porcelain `#f8f9fa`, white `#ffffff`, ink `#202b36`, muted `#626e78`, petrol `#235c61`, boundary `#dce2e5`; keep local Pretendard for Korean/reading and Space Grotesk for the existing wordmark/display. Left-aligned concrete product explanation, quiet connected-data map, one active document task. No new imagery or package. Primary actions share petrol; warnings retain semantic colors.

```text
What Ripple does + input / result / manual preparation   [Learn with example]
Real inventory change and connected work                [My document]
My document: 1 Source | 2 Items | 3 Connection | 4 Update
             current task / its evidence / one save and next step
Review: changed context + selected proof | choose a decision + reason
```

Critique: another instruction panel would compound the audited density. Replace overlapping navigation/numbering, keep forms mounted while hidden to preserve drafts, and make the full map/details optional during judgment. A collapsed explanation must not hide the current change or any original evidence.

## Novice comprehension and usability audit — 2026-11-25

1. [complete] Captured English/Korean entry, impact/evidence, apply/review, personal-document preparation and History on two isolated native stores. Inspected desktop, 390px, selected keyboard paths, save failure/retry and fresh-tab persistence. Reproduced loss of an unsaved document title/body on reload; review drafts have a separate existing unload guard.
2. [complete] Recorded 11 ranked findings, 21 accepted current-run screenshots, implementation locations and acceptance criteria in [the comprehensive novice audit](NOVICE_UX_AUDIT.md). Observed behavior is separate from novice-comprehension hypotheses. App code is unchanged.
3. [complete] Saved the independent-human observation protocol and updated D15/X15, architecture, QA and status. Audit servers/tabs were closed and request/viewport overrides cleared. Build passed; the full verify suite and remote CI were not rerun for this documentation-only audit.

Recommended next implementation: protect document drafts and fix guide label/direction mismatches, irrelevant creation tools during reading tasks, and preselected review decisions (F01/F03/F05/F06). Then unify first-screen explanation, personal setup and sample handoff (F02/F04/F07). X06/X07 still need real unfamiliar participants; no simulated user is counted as independent human validation.

## Visual refinement after user rejection — 2026-11-15

1. [complete] Captured the current entry and D1 review. Multiple tinted panels, heavy dark chrome, large graph fills and inconsistent Korean fallback compete with the source→impact story. D14 records the user's aesthetic rejection separately from the prior functional pass.
2. [complete] Refined the existing CSS/entry composition with a white shell, deep petrol selected paths/actions, a compact source comparison and local Pretendard Variable 1.3.9 with its license. The primary action now sits below the introductory sentence. Existing semantics, failure feedback, focus and explicit writes remain.
3. [complete] Verify passed 72/72 and all gates. Fresh native flow at 4354 passed original proof, apply, failed save/retry, three decisions, 4/4 and reload. English/Korean drafts and 1440/1024/390px layouts inspected. Compared current-run before/after captures; [the report](VISUAL_REFINEMENT.md) separates these observations from still-pending user aesthetic acceptance. Fresh 4353 preview retained. Next: user feedback and the existing X06/X07 observations.

Tokens: porcelain `#f8f9fa`, white `#ffffff`, ink `#202b36`, muted `#626e78`, petrol `#235c61`, boundary `#dce2e5`. Use existing Space Grotesk for the wordmark/English display and self-hosted Pretendard Variable 1.3.9 for Korean and reading UI, with upstream OFL included. Warm amber appears only as a small source marker. Keep the real graph as the memorable element; remove the competing yellow hero banner, colored lane pills, full-surface node fills and mint action strip. This is a refinement of the existing selected source/code, not another concept vote.

```text
Ripple   Change review   Documents   History                    Language
One change. How far does it reach?              [real time → daily]
Short task explanation      [Explore impact] [Own document]
Actual connected context: quiet nodes / one selected petrol path
Selected evidence with original text                 Decision + reason
```

Critique before build: simply desaturating everything would repeat the user's earlier monochrome complaint. Keep one strong selection/action color and warm change marker; use typography and measured spacing for hierarchy. No new imagery, animation system, backend work or package dependency is needed.

## Hackathon-selected Ripple Map implementation — 2026-11-15

1. [complete] Rechecked the official challenge and rules; selected displayed concept 3, Ripple Map, under the user's delegated choice. D13 records why connected context and visible evidence favor this direction, and the published scoring conflict.
2. [complete] Implemented the selected map-first entry and graph/evidence/decision review composition using native API results and the existing graph library. Original source versions, explicit writes, bilingual drafts, history and current guardrails remain. Mobile puts the primary action before the vertical map and focuses the selected proof.
3. [complete] Final verify passed 72 tests and all gates. Desktop and 390px primary/failure/retry/reload flows passed; selected-image comparison passed after compacting optional guidance, aligning the legend and removing the obstructing mobile sticky toolbar. See [design QA](../design-qa.md), STATUS and QA for evidence and limits. Next: observe an unfamiliar user explaining an indirect impact, then rehearse the two-minute hackathon story; neither is established by these development checks.

Design tokens: forest `#153f43`, teal `#007f78`, mist `#f7fbfa`, ink `#15363c`, apricot `#ffdc9c`, task blue `#e9f4ff`. Local Space Grotesk display and IBM Plex Sans reading/UI with Korean sans fallback. Left-aligned header, meaningful connected data as the centerpiece, compact preserved-source reading below the selected path, a stable white decision rail. Reuse the existing ring wordmark and icon/graph libraries; the image has no standalone photo/illustration assets. The graph remains live selectable UI, never a raster mock.

```text
Ripple | Change review | Documents & relationships | History | Language
One change. How far does it reach?       [Real time → daily]
Changed premise       Decisions         Tasks
      A1 ───────────── D1 ────────────── T1
          └─────────── D2 ────────────── T2
[Own document]                          [Explore sample impact]
Review: selected path + original proof  | Keep / Revise / Defer + reason
```

Critique: a generic dashboard would conceal the relationship advantage. This design makes the native connected paths the main interaction. The first CTA reveals evidence without saving; Apply remains explicit. Mobile uses a vertical map and a full-size item selector rather than shrinking labels. Presentation arrows show propagation; stored `DEPENDS_ON` edges remain unchanged. Existing error/limited/empty states and the optional detailed guide take precedence over decorative fidelity.

## Product Design concept comparison — 2026-11-15

1. [complete] Inspect the current first encounter and focused review screenshots, product constraints and existing design decisions. The user requests three visual alternatives before implementation.
2. [complete] Generated and visually inspected three independent concept boards, each pairing a first screen with a review screen. Display order: 1 Warm Focus, 2 Clear Desk, 3 Ripple Map. Korean reading aids, visible English original evidence and explicit review decisions appear in each.
3. [complete] Compared the results: Warm Focus emphasizes first use, Clear Desk supports repeated comparison, Ripple Map explains connected impacts. See [the comparison](DESIGN_CONCEPTS.md) and learning decision D12. Next: user preference, then implementation and usability validation. These static proposals have not changed the app.

## Interactive first encounter and expressive color — 2026-11-15

1. [complete] Replaced the fresh sample's competing panels with an interactive source → actual native impacts/evidence → explicit review encounter. Personal-document/full-workspace exits and return retain drafts; existing guide progress and detailed walkthrough remain available.
2. [complete] Review defaults to one item with an accessible selector, optional full queue, contextual reason prompts and blue/apricot/mint state colors. All saves still use the existing atomic/idempotent flow and review history.
3. [complete] Final verify passed 71 tests and all gates. Production previews at 4350/4351 passed source/apply/review failure recovery, saved decisions/reload, item/language draft retention, guide resume, own-document focus and 1440/1024/390px inspection. STATUS/QA record screenshots and limits. Next: independent novice comprehension and first personal review observation; automation is not that evidence.

Design: cloud `#f5f8ff`, ink `#202b46`, river blue `#2854e8`, deep blue `#18307a`, apricot `#ffe3c7`, mint `#cff1e3`. Keep local Space Grotesk for expressive large headings and IBM Plex Sans for reading. Left-aligned story and controls; a blue stage with a warm source sheet is the memorable centerpiece. Colors identify source change, connected work and decision feedback, always with text/icons. Motion only follows a reveal/selection, respecting reduced motion.

```text
One change, a few things to rethink   [Supplier update: real time → daily]
[Find affected work]                 [Open original source]
Actual affected items → select one → its preserved evidence path
[Apply & start review]               [Use my document / full workspace]
One selected item + evidence         [Keep / Revise / Defer + reason]
```

Critique: recoloring the current dense screen would leave first-use comprehension unchanged; adding another instruction panel would increase it. The initial encounter temporarily hides regular panels, teaches by selecting real consequences, then hands directly to the existing save flow. The full seven-task walkthrough remains optional. No simulated impacts, model calls, schema changes or new dependencies.

## Hackathon learning records — 2026-11-15

1. [complete] Inspect existing requirements, decisions, audits, evaluation limits and submission records; identify evidence that can be reconstructed and information that was never recorded.
2. [complete] Added six Korean learning documents, nine reconstructed decisions plus the current recording decision, ten verbatim source excerpts, historical observations, six prospective validation plans and a portable template. Connected AGENTS, README and AI_WORKFLOW.
3. [complete] Checked local learning links, ten verbatim excerpts, ten unique decision IDs and formatting. Final `npm run verify` passed all 69 tests, types, skill/native checks and production build. The first gate's missing TypeScript executable was restored from the exact official pinned package after SHA-512 verification; the failure remains recorded in STATUS. Next: record the next material decision before implementation, then collect unaided-user evidence. The separate Korean sample reading-aid work below remains intact.

## Korean sample reading aids — 2026-11-15

1. [complete] Added identity/content-guarded Korean titles, descriptions, three complete inventory documents and seven evidence sentences. Original data and evidence semantics are preserved.
2. [complete] Verified preview/apply, selections, all three decisions, failure/retry, reload, translated History and bilingual Markdown download at 4346. Source comparisons, English mode, custom-document fallback and 1440/1024/390px layouts checked. The final production build at 4347 shows the same bilingual source with no warning/error logs.
3. [complete] Final verify passed 69 tests and all formatting/type/skill/native/build gates. README, architecture, QA and status updated. Next: unaided Korean usability observation; extend the authored catalog only when additional example content is selected.

Keep existing paper/iris/plum styling. Korean reading text comes first, with a keyboard-accessible English-original disclosure. The original alone supplies copyable evidence and stored offsets. Critique: parallel editors would obscure which text is authoritative; a reading aid plus original disclosure keeps the evidence workflow clear without a second editable state.

## English / Korean language selection — 2026-11-15

1. [complete] Added English/Korean selection with a versioned browser preference, English fallback and storage-failure handling. Original sources, quotes, user text, identifiers and database semantics remain unchanged.
2. [complete] Localized navigation, document preparation, walkthrough, impact/review/brief, History, accessible names and known feedback. Structured messages translate receipts at render time; stable keys and canonical option values preserve mounted drafts and API inputs.
3. [complete] Final verify passed 66 tests and all format/type/skill/native/build gates. Korean seven-step walkthrough, Apply, all three decisions, failure/retry, both-language draft retention, Korean source/item saves, Markdown download and reload persistence passed at 4345. English/Korean desktop, 1024px and 390px inspected. Next: unaided Korean novice observation; physical devices and screen readers remain unverified.

## From sample to first personal review — 2026-11-15

1. [complete] Inspect the sample handoff and Documents forms. Saving produces a generic message; empty evidence and disabled actions give no direct next step. Existing sample counts obscure what still needs to be prepared for the user's document.
2. [complete] Added a compact document → evidenced items → confirmed dependency → update route, contextual empty states and save receipts with direct next actions. Explained original relationship evidence versus new update evidence. All forms, explicit writes, source versions and zero-impact changes remain available; personal progress is not inferred from sample counts. Failed writes offer a direct return to their save form.
3. [complete] Isolated native stores at 4343/4344 completed personal source v1/v2 → two items → confirmed dependency → preview/apply → saved Revise/reason. Completed-sample handoff checked at 4342 in both sizes. Failed source/review writes recovered, drafts survived navigation, reload retained saved reviews and History. Mobile zero-impact preview returned to confirm a candidate and then found its dependent. 1440/1024/390px inspected without overflow. Final verify passed 62 tests and all format/type/skill/native/build gates. Next: unaided novice observation; physical devices and assistive-technology sessions remain unverified.

Keep paper `#f4f4f7`, white `#ffffff`, ink `#282335`, plum `#302944`, iris `#6546c7`, boundary `#dcd9e3`, Space Grotesk headings and IBM Plex Sans reading/forms. Left-aligned task route, a purposeful source-to-item illustration in empty evidence, and a receipt immediately next to each saved form. No new tooltip overlay, simulated progress, dependency or backend change.

```text
Your document → Your first review       [Start with a document]
Save source — Add evidenced items — Confirm a link — Preview an update
Working form / original source / item form
Saved: concrete object + next task       [Go to the relevant control]
```

Critique: another full tutorial would compete with the existing workflow/sample guide. Use small contextual guidance and explicit jumps, with collapsed general guidance and no new persisted checklist. Let existing native data validate real saves; in-session receipts are navigation aids, not a durable completion record.

## First-use walkthrough audit — 2026-11-15

1. [complete] Capture the fresh inventory flow, steps 1–7 and completion at desktop/mobile sizes on an isolated native store. Observed: empty creation forms compete with reading; the persistent bar loses the actual task/next action; impact jump targets the first quote instead of required task evidence; fresh apply uses replay copy; review reason has no sample scaffolding; completion prioritizes Replay.
2. [complete] Kept the paper/iris/plum tokens and current layouts. The sticky guide names the task, real pending/ready status and one state-dependent action (task, return, or named next step). Exact source dialogs offer continuation; the impact jump targets the actual T1 source. Optional document tools fold without unmounting drafts; contextual reason examples never prefill/save. Completion prioritizes the user's document editor.
3. [complete] Fresh desktop/mobile seven-step flows passed on isolated native stores at 4341/4342. Exact/wrong-source gates, failure/retry, pause/reload, off-task return, drafts, editor focus and complete replay checked; replay retained revision 2 and five events. 1440/1024/390px inspected, plus a 320px brief check, without document overflow. Final verify passed 60 tests, format/types/skill/native checks/build. Accepted screenshots and limits are in ONBOARDING_AUDIT.md and QA.md. Next: observe an unfamiliar user completing the flow without assistance; this audit does not measure comprehension.

```text
Sample · 3/7  Read task evidence    [Instructions] [Pause] [Go to task evidence]
Coach: what changed → what to inspect → what this teaches
Actual working screen + exact target/source
After observation:                 [Next: Apply change]
```

Critique: adding another large tutorial panel would make the competing interfaces worse. Keep the existing coach; make its action available where users work. Guide tasks remain separate from the three Change review workspace modes. No automatic mutation, review rationale, new dependency or external service. This is a heuristic walkthrough, not an independent novice user study.

## Sample walkthrough — 2026-11-15

1. [complete] Inspect the native inventory sample, existing source dialog, review transitions and saved-change lookup. Existing workflow guidance explains stages but does not lead a first-time user through actual tasks.
2. [complete] Added a seven-step, screen-local sample walkthrough: new source, confirmed relationship, downstream evidence, explicit apply, all review decisions, saved brief, and History. Advancement uses observed reads/persisted results; pause/back/resume/restart use validated browser-local progress scoped to this workspace. Replay reuses a matching saved sample change; no automatic writes or data resets.
3. [complete] Fresh desktop/mobile walkthroughs passed on separate native stores at 4338/4339. Replay preserved revision 2 and five events. Failed source/apply/review/history requests held progress and recovered; drafts survived navigation; resume restored 1/4. 1440/1024/390px screenshots inspected without overflow. Final verify passed 59 tests plus format/types/skill/native checks/build. Storage denial/invalid data and change isolation covered by automated tests; physical devices and independent novice comprehension remain next.

Keep paper `#f4f4f7`, white `#ffffff`, ink `#282335`, plum `#302944`, iris `#6546c7`, boundary `#dcd9e3`; existing local fonts. A compact in-flow coach replaces the general workflow map during the walkthrough. It gives one task, its target control, an observed completion message, and Back/Continue/Pause. Highlight actual target controls with an outline, never an overlay that blocks input. Mobile stacks the coach actions and keeps the task reachable by explicit focus/scroll controls.

```text
Welcome: Try the inventory sample [Start] [Not now]
Active: Sample walkthrough · Step 3 of 7 [Pause]
        Follow the downstream evidence
        One task + real completion status [Show task] [Back] [Continue]
        Existing screen, controls and exact evidence
Finish: Saved decisions and history retained [Use your own context] [Replay guide]
```

Critique: a generic tooltip carousel can advance without accomplishing anything and may obscure mobile controls. Use actual source/evidence loads, applied change identity and saved reviews for completion. Keep mutations in their existing explicit controls, and use replay to inspect existing records instead of resetting the sample. No new dependency, backend query, database schema or paid service is needed.

## Visible workflow and stage guidance — 2026-11-15

1. [complete] Inspect navigation and preserved state. The screens expose their own controls but do not explain the whole source → relationship → impact → decision → brief → history journey.
2. [complete] Add a collapsible connected workflow map with current-location and real-data labels. Selecting a stage reveals its input, task, output and a direct destination. Share Documents panel state with App so guide navigation preserves mounted drafts. Explain preview prerequisites and saved-only review progress without claiming implementation completion.
3. [complete] Verify all guide destinations, preview/applied states, retained drafts, failed-save counts and native change/review persistence. Inspect 1440px/1024px/390px; final verify passed 56 tests plus types/build. New native tests cover loading, limits, missing/empty results and progress isolated to each change. Preview: port 4337.

Tokens remain paper `#f4f4f7`, white `#ffffff`, ink `#282335`, plum `#302944`, iris `#6546c7`, boundary `#dcd9e3`. Local Space Grotesk headings and IBM Plex Sans text. Use a connected route, not another summary-card grid. Scope labels distinguish workspace counts from selected-change decisions. Current location is a ring plus text; no fabricated completion percentage. Guide tasks use Input → Action → Outcome, not checkboxes that imply completed work.

```text
Workflow guide                                     Hide
Sources — Relationships — Explore — Review — Brief — History
                 [select a stage]
Input                    Your task                 Outcome
                                     [Open the relevant screen]
Current working screen (existing forms, map, evidence and reviews)
```

Critique: an always-expanded checklist would push the work below the fold and repeat existing controls. Keep the route compact, reveal task detail only on selection, collapse it after opening a destination, and allow reopening without losing any drafts. Use code-native icons/connectors and existing data; no image service, dependency or backend migration is needed.

Next: observe whether new users can identify their next task without assistance. Guidance and view selection remain session-only; actual decisions remain persisted. See QA.md for accepted screenshots and the resolved local TypeScript-executable failure.

## Documents and History visual continuity — 2026-11-15

1. [complete] Inspect existing forms, relationship amendments and history filters. Documents buries its input workflow beneath a long relationship list; both views retain older blue/green styling and weak hierarchy.
2. [complete] Apply the paper/iris/plum system to mounted document panels, source reading, relationship forms and a filter-plus-record History layout. Preserve handlers, idempotency, revisions, exact quotes, source versions, pagination and draft retention.
3. [complete] Verify actual upload/version/item/candidate/confirmation/replacement/preview/apply/review and history search/evidence/navigation on an isolated native store; inspect 1440px, 1024px and 390px, pass the final 54-test verify gate and update evidence. Also fix History evidence-trigger focus loss found during keyboard QA.

Tokens: paper `#f4f4f7`, surface `#ffffff`, ink `#282335`, action panel `#302944`, iris `#6546c7`, boundary `#dcd9e3`. Local Space Grotesk headings and IBM Plex Sans reading/forms, left-aligned. White surfaces hold original sources and historical records; the dark surface holds the current action or search. Use visible text/icons for statuses and exact existing data for counts.

```text
Documents & relationships      source / item / confirmed counts
[Sources & items] [Relationships] [Preview change]
Sources: [preserve document] [original evidence] [add item, dark]
Relations: [candidates + confirmed records + editor] [propose, dark]
Preview: [selected evidence context] [preview form]

Workspace history                                     Refresh
[filter panel, dark] [event count / page]
                    [change / review / relationship records]
```

Critique: consistent styling alone leaves Documents' long scroll intact. Keep all forms mounted while switching panels, and keep the selected evidence visible across panels. History's dark filter panel can collapse on narrow screens while retaining its fields. No backend, dependency, source or fixture migration is needed.

Completed preview: port 4336. Evidence and limits: QA.md and STATUS.md. Next: independent usability testing across the source → relationship → change → history workflow; physical devices and other browser engines remain unverified.

## Component hierarchy and visual finish — 2026-11-15

1. [complete] Inspect the running UI and existing styles. Small low-emphasis metadata, repetitive outlined boxes and tiny decision controls weaken hierarchy.
2. [complete] Refine the existing three-stage flow: connected stage navigation, distinct selected queue rows, a readable evidence document with source headers, and a contrasting decision panel with descriptive choices. Keep API, state transitions and data semantics unchanged.
3. [complete] Inspect desktop/mobile preview/apply, selection, source, save/retry and persistence; pass the 54-test gate and record current evidence in QA.md and STATUS.md. Preview runs at port 4335.

Tokens: paper `#f4f4f7`, surface `#ffffff`, ink `#282335`, decision panel `#302944`, iris `#6546c7`, boundary `#dcd9e3`. Retain Space Grotesk for headings and IBM Plex Sans for reading. Increase the supporting type scale and distinguish reading surfaces from action controls. Align left. Use a solid dark decision panel as the single strong visual anchor; retain quiet evidence and queue surfaces. Hover, pressed, saved and disabled states must be visibly different; motion responds only to interaction and respects reduced motion.

```text
Change title                                  Switch change
[1 Explore impact] — [2 Review decisions] — [3 Decision brief]  saved/total
Queue + counts | white evidence document + source headers | dark decision panel
               | new context → exact quote → exact quote  | Keep / Revise / Defer
```

Critique: adding decorative imagery, arbitrary metrics or another palette would not improve this reading task. Give the existing source → impact → review content stronger hierarchy. No new dependency, fabricated data, animation library or backend change is needed.

Next: assess the final component hierarchy with actual users; independent usability and physical-device validation remain outstanding.

## Consequence-to-decision workspace — 2026-11-15

1. [complete] Inspect the current screen and official judging criteria. The existing map buries evidence, manual item switching interrupts review, and recorded decisions have no portable outcome.
2. [complete] Replace the scrolling dashboard with three working stages: Explore impact, Review decisions, Decision brief. Add an evidence trail with exact inline quotes, a direct-first review queue, save-and-next and a local Markdown brief from saved records. Preserve all API, graph, source and review semantics.
3. [complete] Pass the final 54-test native verification gate and actual desktop/mobile preview/apply, alternate paths, evidence, failure/retry, persistence and downloaded-brief checks. Record accepted screenshots, limits and next steps in CONSEQUENCE_WORKSPACE.md, QA.md and STATUS.md.

Design: a consequence-reading instrument, not a conversation. Porcelain `#f6f5f9`, white `#ffffff`, plum ink `#302944`, iris `#6546c7`, mist `#eae5f6`, rust `#a13e2c`. Keep local Space Grotesk headings and IBM Plex Sans reading text. Left-aligned typography; a spacious pale graph and compact change sheet in Explore; queue, readable evidence trail and decision form in Review; a document-like outcome in Brief. Mobile follows the same stages with a native item selector and explicit jumps between evidence and decision. No decorative imagery or new runtime dependencies.

```text
Ripple    Change review / Documents / History
Actual change title                        Switch change
Explore impact       Review decisions       Decision brief
Explore: [interactive map / selected item] [before / after / apply]
Review:  [ordered queue] [exact evidence trail] [decision / save & next]
Brief:   [saved outcomes / owners / reasons / exclusions] [download]
```

Brief critique: another reskin of the blue dashboard would not solve the user's feedback. Replace its information architecture and add a concrete handoff artifact; reserve color for origin, selected paths and recorded decisions. The graph remains an authoritative API result, never a client simulation. No risk score, predicted breakage, completion claim or AI-generated rationale is invented.

Complete locally at port 4333. Next competition evidence is an observed comparison with real users, followed by a two-minute demonstration ending in the decision brief. Neither human validation nor measured time savings is claimed by automated QA.

## Product Design follow-through

1. [complete] Load the installed Product Design audit workflow and saved-context preflight; capture the current desktop/mobile journey. No saved plugin context was present. Preserve the working canvas direction and native data.
2. [complete] Fix observed friction: reduce repeated header chrome, move mobile panel focus/scroll with selection, always expose mobile comparison, and distinguish an unchanged saved review from unsaved edits.
3. [complete] Recheck the captured desktop/390px states plus fresh apply, original evidence, retry and persistence; pass the 51-test verify gate and record accepted screenshots and limits in PRODUCT_DESIGN_AUDIT.md.

Design brief refinement: retain the signal-blue canvas, midnight navigation, local Space Grotesk/IBM Plex Sans and existing tokens. Bring the actual task higher by removing the generic slogan and duplicate workspace label, reducing heading scale and vertical chrome. Desktop keeps a collapsed saved comparison; mobile Change always shows its content. Panel navigation must take users to the selected panel below the sticky buttons. Saved/unsaved feedback stays adjacent to the decision form. This is a focused correction of the current app, not a new concept or prototype template.

## Canvas redesign — user rejected the first refresh

1. [complete] Establish a distinct canvas-first identity and review useful tools. Apply frontend-design, React guidance and interface review; add pinned React Flow/Dagre and locally bundled Space Grotesk/IBM Plex Sans.
2. [complete] Rebuild the workbench as a change comparison above an interactive dependency canvas with a focused review inspector. Preserve native DB/API/evidence semantics and existing workflows. Applied comparisons collapse on demand; mobile maps use vertical layout and a readable Focus item view.
3. [complete] Pass verify and final clean-install reproduction (50 tests/build/native restart); inspect 1440px, 1024px and 390px preview, apply, navigation, exact evidence, failed saves/retries, persistence and shared views. Save new canvas screenshots and record actual limits in QA/STATUS.

Design brief: a change-impact analysis instrument for engineers. Palette: signal blue `#2854e8`, midnight `#172447`, canvas `#edf1f9`, paper `#ffffff`, text `#202942`, copper `#a44b22` for proposed changes. Space Grotesk provides distinctive headings; IBM Plex Sans provides readable operational text. Left-aligned content, horizontal before/after comparison and a large pannable/zoomable map replace the three equal card columns. The inspector offers item selection and a focused decision form, with the full queue on demand.

```text
Ripple   Change review / Documents / History              Local
Change review                         selected change + paging
┌ Change comparison: before → proposed/applied ┐ ┌ Review ┐
│ Evidence                       Apply/status │ │ Item   │
├ Dependency canvas ── counts / zoom / fit ────┤ │ Reason │
│ prerequisite ← dependent ← downstream       │ │ Save   │
│ Selected path evidence                      │ │ Next   │
└ Excluded items disclosure ──────────────────┘ └ Queue  ┘
```

Brief critique: a decorative dashboard, chat-style card stack or additional metric tiles would repeat the rejected result. Spend the visual emphasis on the blue graph canvas and actual dependency structure; use quiet comparison and inspector surfaces around it. Tools must improve this workflow: no stock imagery, decorative AI artwork, framework migration or unrelated plugin installation. Plugin discovery can offer a design-review connection without blocking local implementation.

Complete locally at port 4331. Product Design was initially suggested, then installed by the user and applied in the follow-through above. Figma was not written to. Next design decision is the user's assessment of this working direction, followed by any focused refinement. Physical-device/cross-browser testing and large-graph performance measurements remain outside the verified scope.

## Change review design refresh — 2026-11-14

Historical first iteration, superseded by the canvas redesign above after the user's visual feedback.

1. [complete] Review and install Anthropic frontend-design at `41bbe19d1a1a7eaab5e7bb9050a417e5c6cffc8f`; retain its license and add the snapshot to integrity checks.
2. [complete] Refine Change review around a compact workspace header, readable before/after content, a prominent dependency map and explicit review states. Keep existing data/API behavior and draft preservation.
3. [complete] Pass the full verify gate (48 tests/build); inspect preview/apply, impact/path selection, original evidence, failed-save recovery and persisted reviews at desktop and 390px using an isolated native store. Inspect the 1024px layout and shared Documents/History views too.
4. [complete] Record actual screen evidence, design decisions, checks and exact-HEAD CI scope; preserve the earlier uncommitted submission documents.

Design brief: an engineer assessing a proposed change needs to see what changed, why an item is affected and what decision is saved. Base tokens: canvas `#f5f7f6`, surface `#ffffff`, ink `#20332d`, muted `#586a62`, accent `#255e4b`, boundary `#d9e2dc`. Retain local DM Sans for UI/body and Manrope for the wordmark; use sentence-case labels, 13–15px reading text and 24px page titles. Left-align content. Use a quiet change column, an open graph surface and a review queue/detail column; at narrow widths, use three clearly labeled panel buttons with explicit next actions.

```text
Ripple   Change review | Documents & relationships | History   Local
Change review                         review decisions recorded
[Selected change / proposal]                      [page controls]
[Before / after]       [Dependency map]       [Affected items]
[Apply / source]      [Selected path evidence] [Decision + reason]
```

Brief review: retain the three-column spatial relationship because it mirrors change → consequence → judgment. Remove the decorative rail, marketing headline and repeated step labels. Use the actual graph as the distinctive element; avoid adding generic metrics cards, new font packages or decorative animation. No framework, database or graph-library migration is required.

This requested slice is complete locally. The isolated production preview remains on port 4330; screenshot evidence and limits are in [QA.md](QA.md). No commit, push, Figma write or deployment was requested. Dense/deep graph layout and real-device/user studies remain separate future work.

## Hackathon direction and semantic assessment — 2026-11-14

The user delegated prioritization to the hackathon criteria. Lead with the SemVer release-planning case, supported by the ownership regression. Human adjudication remains optional evidence for submission preparation, and mandatory before claiming human validation or starting the planned human comparison.

1. [complete] Recheck the current Devpost overview, Rules and deadline; add required `relate` and recommended `relate-neo4j-hackathon` topics while retaining the existing topic.
2. [complete] Assess all 39 subjects as AI-authored judgments in a separate artifact directory, keeping human provenance and frozen fixtures unchanged; rerun both native evaluations.
3. [complete] Prepare a closed SemVer sample archive, verify all 17 file hashes after extraction and reopen the extracted native store in a separate process. Inspect a separate copy in the production browser.
4. [complete] Prepare an English submission draft, two-minute recording script and judge runbook; reconcile the audit, architecture, README and AI disclosure.
5. [complete] Verify documentation formatting, 108 local links and whitespace; record exact-HEAD CI scope and remaining submission work.

Next delivery after this slice: publish the prepared source documentation and verified sample archive, record and publish the demo, then complete the Devpost entry with the participant's own eligibility and final submission decisions. No runtime AI, new agent, application hosting or benchmark study is needed for this slice. See [submission runbook](HACKATHON_SUBMISSION.md) and [AI assessment](HACKATHON_SEMANTIC_ASSESSMENT.md).

## Semantic review workflow — 2026-11-14

1. [complete] Build a loopback review worksheet for both frozen cases: scenario, items, every relationship and complete gold query paths/exclusions with exact source context (39 subjects).
2. [complete] Save versioned review artifacts outside the repository; validate case/fixture/checklist identity, completeness, reasons and explicit reviewer provenance without changing gold labels.
3. [complete] Test validation, HTTP failures and restart; pass verify (46 tests/build) and clean-install reproduce/doctor; inspect desktop/390px review/save/download flows plus the existing application change/evidence/review flow. Record results and a prospective manual-comparison protocol.
4. [complete] Publish implementation commit `092fb57` to `main` and confirm its Windows installation, verify and doctor CI passed. See STATUS.md for the exact run and publication evidence.

The implementation is published and its exact-commit CI passed. The human worksheet is available at port 4324, with no QA judgments in its default directory. Actual human semantic review is still pending; automated QA cannot supply a human attestation. Manual comparison measurements follow completed semantic adjudication; no accuracy or time-saving claim is introduced. See SEMANTIC_REVIEW.md and STATUS.md.

## Second independent public-document evaluation — 2026-11-14

1. [complete] Freeze four attributed SemVer 2.0.0 excerpts, nine items and six confirmed edges, with explicit paths/exclusions and disclosed hypothetical release decisions.
2. [complete] Run both cases separately or as a suite without changing the first fixture; test multi-path deduplication, alternate-path omissions and case/hash isolation through HTTP/native Relate and separate processes.
3. [complete] Pass verify (41 tests/build), doctor and clean-install reproduce; inspect preview/apply, evidence, reviews, restart and measured desktop/390px screens. Record attribution, results and limits.
4. [complete] Publish implementation commit `74a3a38` to `main` and confirm its Windows installation, verify and doctor CI passed. See STATUS.md for the exact run and publication evidence.

Next: human semantic review of both gold graphs (especially ATOMIC → OWNER and MAJOR → DEPRECATE), then a scoped manual-workflow comparison. The second case implementation is published and its exact-commit CI passed. Scalability, extraction and submission assets remain separate work.

## Real-document evaluation — 2026-11-14

1. [complete] Freeze four public Ripple document excerpts and independently listed expected paths/exclusions for a hypothetical asynchronous-store migration; label all curation as not human-reviewed.
2. [complete] Add `evaluate` and `evaluate:demo`, HTTP/native-Relate ingestion, strict scoring, separate-process restoration and corruption/omission regressions.
3. [complete] Run verify (37 tests/build), doctor and clean-install reproduce; inspect preview/apply, paths/evidence, review persistence, production-owner restart and desktop/390px screens.
4. [complete] Record provenance, score denominators, semantic-review limits, command instructions and CI scope in EVALUATION/QA/STATUS/ARCHITECTURE.
5. [complete] Publish implementation commit `684362d` to `main` and confirm its Windows installation, verify and doctor CI passed. See STATUS.md for the run link.

The second public-document case is now complete above. Human semantic review remains pending. Large-workspace scan/traversal/detail measurements and a pending-review work queue remain separate slices. No AI-provider or submission-publication decision was made.

## Bounded change loading — 2026-11-14

1. [complete] Replace full-snapshot workspace bootstrap with 25 change summaries and a validated cursor API; preserve existing records and on-demand detail.
2. [complete] Add accessible saved-change paging, selected-change retention, error recovery and historical navigation.
3. [complete] Verify native pagination/payload bounds, historical detail and restart; inspect desktop/390px production flows on a disposable store. `verify`: 34 tests/build; `doctor`: passed.
4. [complete] Record measurements, CI scope, design decisions and remaining limits.
5. [complete] Publish implementation commit `599b715` to `main` and confirm its Windows installation, verify and doctor CI passed. See STATUS.md for the run link.

The subsequent real-document evaluation slice above now supplies one reproducible case with explicit expected impacts and quotes. Before large-workspace claims, separately measure engine scan/traversal costs and single-change detail size.

## Item history — 2026-11-14

1. [complete] Add a read-only, filtered and paginated history API over saved changes, review events and relationship replacements.
2. [complete] Build the History view with item/type/decision/date/text filters and links to preserved change context and evidence.
3. [complete] Verify native DB/API semantics, the completion gate (31 tests), restart doctor and desktop/390px browser flows on a disposable store.
4. [complete] Record observed evidence, design decisions and remaining limits.
5. [complete] Publish implementation commit `b3b024a` to `main` and confirm its Windows installation, verify and doctor CI passed. See STATUS.md for the run link.

The subsequent bounded change-loading slice above addresses workspace snapshot bootstrap. Real-document evaluation and broader scalability evidence remain outstanding. Item history implementation, publication and exact-commit CI are complete.

## Confirmed relationship amendments — 2026-11-14

1. [complete] Atomically supersede confirmed edges with revision checks, exact evidence and retry receipts; retain all historical paths and reviews.
2. [complete] Add an editor and readable relationship history, including original evidence.
3. [complete] Verify native DB rollback/conflicts/restart, HTTP validation, full completion gate (27 tests) and browser desktop/390px flows.
4. [complete] Record observed results, design decisions and remaining limits.
5. [complete] Publish implementation commit `5884ce1` to `main` and confirm its Windows installation, verify and doctor CI passed. See STATUS.md for the run link.

Next: real-document evaluation and broader history filtering. Implementation publication and CI are complete. No AI extraction/provider decisions made.

## Active M2 slice — 2026-11-14

Authorized: paste/upload text or Markdown, immutable source versions, manual items and dependency candidates with exact evidence, confirmation and existing impact/change/review integration. No AI extraction or hosting.

1. [complete] Add bounded, transactional, idempotent ingestion and candidate validation APIs; preserve version-1 stores.
2. [complete] Build document/version, evidence, item and candidate UI and generic change proposals.
3. [complete] Test native DB/API rollback, conflicts, original evidence and restart; run verify (21 tests) and doctor.
4. [complete] Inspect desktop and 390px browser flows on a disposable store; record results and limits.

The subsequent confirmed-relationship amendment slice is complete above. Next: real-document evaluation, broader history UX and optional AI extraction after provider/budget decisions. M2 publication is complete: implementation commit `5406668` is on `main`, and its Windows CI passed installation, verify and doctor. See STATUS.md for the run link.

Earlier authorized scope: Astra development setup + M0 + M1, and publication to `piecemakerz/Ripple` on GitHub. No hosted app deployment or paid extraction API.

1. [complete] Bootstrap isolated Git project, pinned dependencies, Astra config, persistent instructions and reproducible commands.
2. [complete] Prove native Relate persistence, parameterized multi-hop queries and transaction rollback on Windows.
3. [complete] Implement sample/source model, impact service, atomic/idempotent changes and per-change reviews.
4. [complete] Build the change → impact path → evidence → review screen, including responsive and error states.
5. [complete] Run real-DB edge-case/restart tests, browser E2E, typecheck and production build; leave the app runnable and handoff current.

Beyond the completed manual M2 slice: optional AI candidate extraction; M3 broader review/history UX and evaluation; M4 submission preparation. Consult original handoff for full acceptance.

## Hackathon audit

- [complete] Compare updated official requirements/Rules with the current implementation, rerun native checks, and record findings in `docs/HACKATHON_AUDIT.md`.
- [complete] Publish the source to the existing public `piecemakerz/Ripple` repository; preserve its MIT license and initial commit, sanitize local paths, document setup/AI use, and verify GitHub Actions. First implementation run passed: see `docs/STATUS.md`.
- [not started] Remaining submission preparation: inspectable sample store, demo, final distribution notices and Devpost submission. These gaps are separate from M2 feature development; repository publication does not mark submission readiness complete.
- [unresolved] Overview and Official Rules disagree on scoring weights and existing-project eligibility. Preserve the discrepancy in planning until clarified by the organizer.

## Official Relate resources

- [complete] Review the four organizer-linked resources against the installed Node binding and Ripple's graph/evidence design.
- [complete] Connect the package's official Node/TypeScript skill to the Astra startup instructions and add a version-aware development preflight.
- [complete] Run the preflight, launcher check and completion gate; record the adoption decisions. Changes are covered by the same GitHub Actions workflow when published.

## AI development tooling

- [complete] Install reviewed, pinned Relate/React/UI skills in the project and add a focused Ripple verification skill.
- [complete] Add skill integrity checks and an exact-commit GitHub Actions status command; connect them to the existing launcher and checks.
- [complete] Validate installed skills/scripts, actual Codex discovery and clean-install reproduction; publish and verify Windows CI. GitHub plugin installation/account connection and repository/CI access were confirmed.
