# Bundled Read-Only Relate Sample (`.rl`)

This directory contains a **frozen, read-only sample Relate database** generated from Ripple's real API contract change case (`ripple-review-contract`), so judges or engineers with the `relate` CLI can inspect the live graph immediately after `git clone`—without running `npm ci` or starting a server.

> **Read-only boundary:** Active user workspaces always remain excluded from Git (`.gitignore` ignores `*.rl` globally and allowlists only this frozen sample). Never point a writable server directly at `examples/ripple-review-contract.rl`; copy it outside the repository if you want a writable workspace, or open it strictly read-only.

## Artifact Metadata

| Field           | Value                                                               |
| --------------- | ------------------------------------------------------------------- |
| File            | [`ripple-review-contract.rl`](ripple-review-contract.rl)            |
| Engine          | `@relate/relate@1.0.1` (`Single-file (.rl)`)                        |
| Size            | `135,168` bytes                                                     |
| SHA-256         | `b08cfd9d892e388b4878025adabe29dde6a2f11849b712debdcd115ed33ffe9f`  |
| Case            | `ripple-review-contract` (plus built-in inventory seed)             |
| Provenance      | 6 frozen MIT code excerpts from this repository + AI-curated graph  |
| Verified result | 4 impacted items, `BUNDLE > WORKER > API` (2 hops), 1 saved `defer` |

## 3-Second Inspection with `relate` CLI (No `npm ci` Required)

Trace confirmed downstream dependency paths from the changed review API contract:

```bash
relate query examples/ripple-review-contract.rl \
  "MATCH p=(dep:Item)-[:DEPENDS_ON*1..8]->(target:Item {title: 'Review writes accept status and reason'})
   WHERE all(r IN relationships(p) WHERE r.status = 'confirmed')
   RETURN [n IN nodes(p) | n.title] AS path, length(p) AS hops
   ORDER BY hops, path"
```

Inspect the saved `defer` review decision and rationale:

```bash
relate query examples/ripple-review-contract.rl \
  "MATCH (r:Review)-[:FOR_ITEM]->(i:Item)
   RETURN i.title AS item, r.status AS status, r.reason AS reason
   ORDER BY status, item"
```

Inspect verbatim UTF-16 source evidence anchored to immutable `SourceVersion` hashes:

```bash
relate query examples/ripple-review-contract.rl \
  "MATCH (dep:Item)-[d:DEPENDS_ON {status: 'confirmed'}]->(up:Item)
   MATCH (e:Evidence {id: d.evidenceId})-[:FROM_SOURCE]->(s:SourceVersion)
   RETURN dep.title AS dependent, up.title AS upstream, s.title AS source, e.start AS utf16Start, e.end AS utf16End, e.quote AS quote"
```

## Read-Only MCP Access (After `npm ci`)

```bash
npm run mcp -- --db examples/ripple-review-contract.rl
```

## Automated Verification

[`tests/insights.test.ts`](../tests/insights.test.ts) opens `examples/ripple-review-contract.rl` with `Database.open(path, { readOnly: true })` and verifies the recorded SHA-256, all 4 impacted items, the 2-hop `BUNDLE > WORKER > API` path, `LANGUAGE` exclusion, the saved `defer` review, and byte-identical immutability after reading.
