# Faultline — 100-Second Narrated Demo Video Script & Shot List (v0.3.0)

Target: **95–110 seconds**, crisp **1920×1080 (16:9)** live capture + clear English narration + burned-in subtitles, recorded against the **Live Browser Relate WASM 1.6.0 Workbench** (`dist-pages/` or GitHub Pages) and real terminal CLI/MCP output.

---

## Shot-by-Shot Script (Target: ~100 seconds)

### 0:00 – 0:12 · Opening Hook & Brand Identity (`Faultline`)

- **Screen:** Branded 6-second Faultline intro card (_"One change. Trace every faultline — with source proof, human review decisions, and live Relate Cypher."_) cutting straight into the live browser workbench at `https://piecemakerz.github.io/Faultline/` showing the green **Live Relate WASM 1.6.0** top banner and the **80-doc OpenTelemetry Specification** graph already rendered.
- **Voiceover:**
  > "When a core specification or API contract changes, text search finds the sentence—not the downstream teams five hops away, and never why humans deferred a task last time. This is **Faultline**, an evidence-backed change-impact workbench and decision ledger powered by **Relate by Neo4j**."

### 0:12 – 0:34 · Real 80-Doc OpenTelemetry Corpus & 5-Hop Cross-SIG Trace (Live WASM)

- **Screen:** Click a 4–5 hop indirect node (e.g., _Metrics Exporter - Prometheus_ or _Logs Exporter - Standard output_) on the OpenTelemetry map → highlight the exact multi-hop chain crossing from `Configuration SIG` to `Logs SIG` / `Metrics SIG` → click **Open original source** to show the verbatim Apache-2.0 Markdown text and highlighted UTF-16 character range → toggle **What-If: include unconfirmed** to reveal dashed proposed candidates (`18 → 35` impacts) while noting Apply stays confirmed-only.
- **Voiceover:**
  > "Here, running live in the browser via Relate WebAssembly 1.6.0, we bulk-imported 80 real OpenTelemetry specification documents spanning 14 SIG teams—with zero LLM API keys. Tightening one Common Configuration rule reaches 18 specs across 6 teams up to 5 hops away, while excluding 61 unrelated specs. Every hop links to an immutable UTF-16 source quote, and What-If previews unconfirmed links without polluting Apply."

### 0:34 – 0:54 · Live Read-Only Cypher Console (Proving Real Relate In-Browser)

- **Screen:** Expand **Relate live query** under the map showing `Relate WASM 1.6.0 · ~11 ms` and the parameterized `DEPENDS_ON*1..8 {status:'confirmed'}` query → click **Cross-team dependencies** preset in the **Live Cypher console (read-only)** to display live returned rows → click **Test write guard (blocked)** to show the Relate WASM engine refusing `CREATE` in read-only access mode.
- **Voiceover:**
  > "Everything on screen is backed by live openCypher inside the browser tab. Expand Relate live query to inspect exact phase timings, run custom read-only Cypher across teams, and verify that Relate's own access guard blocks writes."

### 0:54 – 1:14 · Atomic Apply, Conflict-Safe Human Review Ledger & Decision Brief

- **Screen:** Click **Apply & start review** right in the browser WASM workbench → pick **Revise** or **Defer**, enter a concise rationale, click **Save & continue** → switch to **Decision brief** showing saved counts, exact paths, and verbatim quotes → click **Download brief**. (Or quick-switch to **Review API contract (applied · Defer)** to show multi-hop review + brief.)
- **Voiceover:**
  > "Unlike read-only graph viewers, Faultline closes the human governance loop. Applying snapshots pre-change paths atomically in one Relate transaction. Teams record Keep, Revise, or Defer with revision-checked conflict protection, immutable review history, and an auditable Markdown decision brief."

### 1:14 – 1:32 · Local Relate MCP + Bundled `.rl` + Quantitative Comparison

- **Screen:** Terminal running `npm run mcp:compare` (showing live stdio JSON-RPC 2.0 against `examples/otel-spec-corpus.rl` and `examples/ripple-review-contract.rl`: `1.00 P / 1.00 R` + saved human `Revise`/`Defer` rationales vs flat keyword search `0.21 P / 0.56 R`, 8 missed, 38 false positives, 0 human rationales) and briefly showing **Graph insights** blast-radius ranking.
- **Voiceover:**
  > "Finally, Faultline exposes the exact same Relate graph—and the human review rationales—to AI coding agents over a 7-tool local MCP server or directly from two bundled `.rl` files. Across 5 cases, Relate confirmed paths hit 1.00 precision and recall versus 0.31 precision for keyword search and 0.49 recall for same-team filtering."

### 1:32 – 1:42 · Close & Reproducibility

- **Screen:** Split closing frame: live browser WASM URL (`piecemakerz.github.io/Faultline`), `relate query examples/otel-spec-corpus.rl`, and green 3-OS CI (`111/111` tests).
- **Voiceover:**
  > "Zero servers, zero API keys, verified across macOS, Linux, and Windows with 111 real-Relate tests. Try **Faultline** live in your browser today."
