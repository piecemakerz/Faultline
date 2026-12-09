# Reproducible MCP vs Flat-Search Context Comparison

Generated directly from real stdio JSON-RPC 2.0 sessions against bundled read-only `.rl` stores (`npm run mcp:compare`). Zero paid LLM API calls were made; this measures deterministic retrieval completeness (impacted items, multi-hop depth, cross-team reach, and prior human review rationales).

| Bundled `.rl` store                  | Target change                                    | Faultline MCP (`ripple_trace_impact` + `ripple_decision_history`)                                               | Flat keyword baseline (No-MCP)                                                 |
| ------------------------------------ | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `examples/ripple-review-contract.rl` | Review writes accept status and reason           | **4 targets** (2 hops, 1 teams/SIGs, **1.00 P / 1.00 R**, 0.326 ms) + **1 human review rationale** (`defer`)    | 0.67 P / 0.50 R (**2 missed**, **1 false positives**, **0 human rationales**)  |
| `examples/otel-spec-corpus.rl`       | OpenTelemetry Common Configuration Specification | **18 targets** (5 hops, 6 teams/SIGs, **1.00 P / 1.00 R**, 13.375 ms) + **1 human review rationale** (`revise`) | 0.21 P / 0.56 R (**8 missed**, **38 false positives**, **0 human rationales**) |

## Observed Human Review Rationales Returned to Agents over MCP

- **ripple-review-contract** (`examples/ripple-review-contract.rl`): `DEFER` on _Rebuild the judge store after the API change_ — "Rebuild the judge store after updating the evaluation worker payload. Verify both retry calls and reopen the packaged native store before publishing."
- **otel-spec-corpus** (`examples/otel-spec-corpus.rl`): `REVISE` on _Logs Exporter - Standard output_ — "Reached 2 hops away across Logs SIG: audit Logs Exporter - Standard output against strict top-level config schema validation before releasing SDK startup changes."

## Scope & Honest Limits

- This harness measures deterministic context retrieval over real Relate `.rl` stores via live stdio MCP JSON-RPC 2.0, not live LLM code-generation scores or human developer time savings.
- Reproduce locally anytime with `npm run mcp:compare`.
