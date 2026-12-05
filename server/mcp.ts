// Local Model Context Protocol (MCP) server for Ripple over stdio JSON-RPC 2.0.
// Supports read-only direct Relate access (--db <path.rl|dir>) and live loopback HTTP API access (--api http://127.0.0.1:4317).
// Never opens a live database for writing from a second process.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Candidate,
  EvidenceDetail,
  HistoryPage,
  ImpactTrace,
  UpstreamResult,
  Workspace,
  WorkspaceInsights,
} from '../shared/types.js';
import { readHistory } from './history.js';
import { loadCuratedCase, readInsights } from './insights.js';
import { Ingestion } from './ingestion.js';
import { RippleStore } from './store.js';

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpBackend {
  readonly mode: 'read-only-db' | 'live-api' | 'memory-sample';
  workspace(): Promise<Workspace>;
  traceImpact(itemId: string): Promise<ImpactTrace>;
  upstream(itemId: string): Promise<UpstreamResult>;
  insights(): Promise<WorkspaceInsights>;
  evidence(evidenceId: string): Promise<EvidenceDetail>;
  history(params: {
    itemId?: string;
    kind?: string;
    status?: string;
    q?: string;
    limit?: number;
  }): Promise<HistoryPage>;
  proposeCandidate(input: {
    from: string;
    to: string;
    sourceId: string;
    quote: string;
  }): Promise<Candidate>;
}

export const MCP_SERVER_INFO = {
  name: 'ripple-relate-mcp',
  version: '0.1.0',
};

export const MCP_PROTOCOL_VERSION = '2024-11-05';

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'ripple_workspace_overview',
    description:
      'List all tracked assumptions, decisions, tasks, confirmed/proposed dependencies, open proposals, and Relate storage details in the Ripple workspace.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'ripple_trace_impact',
    description:
      'Query Relate confirmed dependencies (downstream -[:DEPENDS_ON*1..8]-> target) to find every downstream decision and task affected if an item changes, along with exact dependency paths, verbatim UTF-16 source quotes, excluded items, and native Cypher telemetry.',
    inputSchema: {
      type: 'object',
      properties: {
        itemId: {
          type: 'string',
          description: 'Exact item ID (e.g., A1 or I-86b38fbf). Provide itemId or query.',
        },
        query: {
          type: 'string',
          description: 'Case-insensitive title or ID substring used to resolve a single item.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'ripple_upstream_context',
    description:
      'Reverse-traverse Relate confirmed dependencies (item -[:DEPENDS_ON*1..8]-> prerequisite) to see every upstream assumption and decision a task or decision relies on, with verbatim source quotes.',
    inputSchema: {
      type: 'object',
      properties: {
        itemId: { type: 'string', description: 'Exact item ID.' },
        query: { type: 'string', description: 'Title or ID substring to resolve a single item.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'ripple_graph_insights',
    description:
      'Run workspace-wide Relate graph analytics: rank load-bearing items by downstream blast radius (direct/indirect dependents and chain depth) and list confirmed dependencies whose cited source document has a newer saved version.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'ripple_read_evidence',
    description:
      'Read the immutable SourceVersion text, SHA-256 hash, exact UTF-16 [start, end) quote span, and any newer document version for an evidence record.',
    inputSchema: {
      type: 'object',
      properties: {
        evidenceId: { type: 'string', description: 'Evidence ID returned by an impact or link.' },
      },
      required: ['evidenceId'],
      additionalProperties: false,
    },
  },
  {
    name: 'ripple_decision_history',
    description:
      'Query immutable Change snapshots, per-change Keep/Revise/Defer review decisions and rationales, and superseded relationship replacements from Relate.',
    inputSchema: {
      type: 'object',
      properties: {
        itemId: { type: 'string', description: 'Optional item ID filter.' },
        kind: {
          type: 'string',
          enum: ['change', 'review', 'relationship'],
          description: 'Optional event type filter.',
        },
        status: {
          type: 'string',
          enum: ['keep', 'revise', 'defer'],
          description: 'Optional review decision filter (implies review events).',
        },
        q: { type: 'string', description: 'Optional text search over titles, changes, reasons.' },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
          description: 'Max events (default 25).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'ripple_propose_candidate',
    description:
      'Live API mode only: submit a verbatim-quoted dependency candidate (from depends on to) as status="proposed" for explicit human confirmation in Ripple. Never auto-confirms.',
    inputSchema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'Dependent item ID.' },
        to: { type: 'string', description: 'Prerequisite item ID.' },
        sourceId: { type: 'string', description: 'Saved immutable SourceVersion ID.' },
        quote: {
          type: 'string',
          description: 'Exact verbatim quote appearing once in the saved source text.',
        },
      },
      required: ['from', 'to', 'sourceId', 'quote'],
      additionalProperties: false,
    },
  },
];

export function createStoreBackend(
  store: RippleStore,
  mode: 'read-only-db' | 'memory-sample' = 'read-only-db',
): McpBackend {
  return {
    mode,
    async workspace() {
      return store.workspace();
    },
    async traceImpact(itemId) {
      return store.traceImpact(itemId);
    },
    async upstream(itemId) {
      return store.upstream(itemId);
    },
    async insights() {
      return readInsights(store);
    },
    async evidence(evidenceId) {
      return store.getEvidence(evidenceId);
    },
    async history(params) {
      const cleaned: Record<string, unknown> = {};
      if (params.itemId) cleaned.itemId = params.itemId;
      if (params.kind) cleaned.kind = params.kind;
      if (params.status) cleaned.status = params.status;
      if (params.q) cleaned.q = params.q;
      if (params.limit !== undefined) cleaned.limit = params.limit;
      return readHistory(store, cleaned);
    },
    async proposeCandidate() {
      throw new Error(
        'ripple_propose_candidate requires live API mode (--api http://127.0.0.1:4317). Direct Relate store mode is strictly read-only to preserve the single-writer invariant.',
      );
    },
  };
}

export function createApiBackend(baseUrl: string): McpBackend {
  const parsed = new URL(baseUrl);
  if (
    parsed.protocol !== 'http:' ||
    (parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost')
  ) {
    throw new Error('RIPPLE_API_URL must use loopback http://127.0.0.1 or http://localhost.');
  }
  const origin = parsed.origin;
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(origin + path, {
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
    });
    const text = await res.text();
    const data = text ? (JSON.parse(text) as unknown) : undefined;
    if (!res.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : `HTTP ${res.status}`;
      throw new Error(message);
    }
    return data as T;
  }

  return {
    mode: 'live-api',
    workspace: () => request<Workspace>('/api/workspace'),
    traceImpact: (itemId) => request<ImpactTrace>(`/api/items/${encodeURIComponent(itemId)}/trace`),
    upstream: (itemId) =>
      request<UpstreamResult>(`/api/items/${encodeURIComponent(itemId)}/upstream`),
    insights: () => request<WorkspaceInsights>('/api/insights'),
    evidence: (evidenceId) =>
      request<EvidenceDetail>(`/api/evidence/${encodeURIComponent(evidenceId)}`),
    history: (params) => {
      const q = new URLSearchParams();
      if (params.itemId) q.set('itemId', params.itemId);
      if (params.kind) q.set('kind', params.kind);
      if (params.status) q.set('status', params.status);
      if (params.q) q.set('q', params.q);
      if (params.limit !== undefined) q.set('limit', String(params.limit));
      const suffix = q.toString() ? `?${q.toString()}` : '';
      return request<HistoryPage>(`/api/history${suffix}`);
    },
    async proposeCandidate(input) {
      const ws = await request<Workspace>('/api/workspace');
      const fromItem = ws.items.find((i) => i.id === input.from);
      const toItem = ws.items.find((i) => i.id === input.to);
      if (!fromItem) throw new Error(`Dependent item not found: ${input.from}`);
      if (!toItem) throw new Error(`Prerequisite item not found: ${input.to}`);
      const source = ws.sources.find((s) => s.id === input.sourceId);
      if (!source) throw new Error(`Source version not found: ${input.sourceId}`);
      const first = source.text.indexOf(input.quote);
      if (first < 0)
        throw new Error('Quote does not match any verbatim passage in the specified source.');
      if (source.text.indexOf(input.quote, first + 1) >= 0) {
        throw new Error(
          'Quote occurs multiple times in the source; provide a longer verbatim quote for unambiguous UTF-16 offsets.',
        );
      }
      return request<Candidate>('/api/candidates', {
        method: 'POST',
        body: JSON.stringify({
          requestId: randomUUID(),
          from: fromItem.id,
          to: toItem.id,
          fromRevision: fromItem.revision,
          toRevision: toItem.revision,
          evidence: {
            sourceId: source.id,
            start: first,
            end: first + input.quote.length,
            quote: input.quote,
          },
        }),
      });
    },
  };
}

async function resolveItemId(backend: McpBackend, args: Record<string, unknown>): Promise<string> {
  const explicit = typeof args.itemId === 'string' ? args.itemId.trim() : '';
  if (explicit) return explicit;
  const query = typeof args.query === 'string' ? args.query.trim().toLowerCase() : '';
  if (!query) throw new Error('Provide either itemId or query.');
  const ws = await backend.workspace();
  const exact = ws.items.find(
    (i) => i.id.toLowerCase() === query || i.title.toLowerCase() === query,
  );
  if (exact) return exact.id;
  const matches = ws.items.filter(
    (i) => i.id.toLowerCase().includes(query) || i.title.toLowerCase().includes(query),
  );
  if (matches.length === 1) return matches[0].id;
  if (matches.length === 0) throw new Error(`No item matches "${args.query}".`);
  throw new Error(
    `Multiple items match "${args.query}": ${matches.map((m) => `${m.id} (${m.title})`).join(', ')}. Pass itemId explicitly.`,
  );
}

export async function handleToolCall(
  backend: McpBackend,
  name: string,
  args: Record<string, unknown> = {},
): Promise<{ content: { type: 'text'; text: string }[]; isError?: boolean }> {
  try {
    let payload: unknown;
    switch (name) {
      case 'ripple_workspace_overview': {
        const ws = await backend.workspace();
        payload = {
          mode: backend.mode,
          database: ws.database,
          synthetic: ws.synthetic,
          counts: {
            sources: ws.sources.length,
            items: ws.items.length,
            confirmedDependencies: ws.dependencies.filter((d) => d.status === 'confirmed').length,
            proposedCandidates: ws.candidates.filter((c) => c.status === 'proposed').length,
            proposals: ws.proposals.length,
            recentChanges: ws.changePage.entries.length,
          },
          items: ws.items,
          proposals: ws.proposals,
          sources: ws.sources.map((s) => ({
            id: s.id,
            documentId: s.documentId,
            title: s.title,
            version: s.version,
            hash: s.hash,
            length: s.text.length,
          })),
        };
        break;
      }
      case 'ripple_trace_impact': {
        const id = await resolveItemId(backend, args);
        payload = await backend.traceImpact(id);
        break;
      }
      case 'ripple_upstream_context': {
        const id = await resolveItemId(backend, args);
        payload = await backend.upstream(id);
        break;
      }
      case 'ripple_graph_insights': {
        payload = await backend.insights();
        break;
      }
      case 'ripple_read_evidence': {
        const evidenceId = typeof args.evidenceId === 'string' ? args.evidenceId.trim() : '';
        if (!evidenceId) throw new Error('evidenceId is required.');
        payload = await backend.evidence(evidenceId);
        break;
      }
      case 'ripple_decision_history': {
        payload = await backend.history({
          itemId: typeof args.itemId === 'string' ? args.itemId : undefined,
          kind: typeof args.kind === 'string' ? args.kind : undefined,
          status: typeof args.status === 'string' ? args.status : undefined,
          q: typeof args.q === 'string' ? args.q : undefined,
          limit: typeof args.limit === 'number' ? args.limit : undefined,
        });
        break;
      }
      case 'ripple_propose_candidate': {
        const from = typeof args.from === 'string' ? args.from.trim() : '';
        const to = typeof args.to === 'string' ? args.to.trim() : '';
        const sourceId = typeof args.sourceId === 'string' ? args.sourceId.trim() : '';
        const quote = typeof args.quote === 'string' ? args.quote : '';
        if (!from || !to || !sourceId || !quote.trim()) {
          throw new Error('from, to, sourceId, and a non-empty quote are required.');
        }
        payload = await backend.proposeCandidate({ from, to, sourceId, quote });
        break;
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
    return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] };
  } catch (error) {
    return {
      isError: true,
      content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }],
    };
  }
}

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

export async function dispatchJsonRpc(
  backend: McpBackend,
  req: JsonRpcRequest,
): Promise<JsonRpcResponse | null> {
  // Notifications have no id and expect no reply.
  if (req.id === undefined) return null;
  const id = req.id;
  try {
    switch (req.method) {
      case 'initialize': {
        const clientVersion =
          typeof req.params?.protocolVersion === 'string'
            ? req.params.protocolVersion
            : MCP_PROTOCOL_VERSION;
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: clientVersion,
            capabilities: { tools: { listChanged: false } },
            serverInfo: MCP_SERVER_INFO,
            instructions:
              'Ripple exposes a Relate embedded graph of source-backed assumptions, decisions, tasks, and review history. Query impacts and upstream context before proposing edits; candidates proposed via ripple_propose_candidate remain unconfirmed until a human confirms them in Ripple.',
          },
        };
      }
      case 'ping':
        return { jsonrpc: '2.0', id, result: {} };
      case 'tools/list':
        return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
      case 'tools/call': {
        const toolName = typeof req.params?.name === 'string' ? req.params.name : '';
        const toolArgs =
          req.params?.arguments && typeof req.params.arguments === 'object'
            ? (req.params.arguments as Record<string, unknown>)
            : {};
        if (!toolName) {
          return { jsonrpc: '2.0', id, error: { code: -32602, message: 'Tool name is required.' } };
        }
        return { jsonrpc: '2.0', id, result: await handleToolCall(backend, toolName, toolArgs) };
      }
      default:
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Method not found: ${req.method}` },
        };
    }
  } catch (error) {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: error instanceof Error ? error.message : String(error) },
    };
  }
}

export function startStdioServer(backend: McpBackend) {
  let buffer = Buffer.alloc(0);
  let framing: 'lsp' | 'ndjson' = 'ndjson';

  function writeMessage(msg: JsonRpcResponse) {
    const json = JSON.stringify(msg);
    if (framing === 'lsp') {
      const body = Buffer.from(json, 'utf8');
      process.stdout.write(`Content-Length: ${body.length}\r\n\r\n`);
      process.stdout.write(body);
    } else {
      process.stdout.write(`${json}\n`);
    }
  }

  let chain = Promise.resolve();
  function enqueue(raw: string) {
    chain = chain.then(async () => {
      let req: JsonRpcRequest;
      try {
        req = JSON.parse(raw) as JsonRpcRequest;
      } catch {
        writeMessage({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' },
        });
        return;
      }
      const res = await dispatchJsonRpc(backend, req);
      if (res) writeMessage(res);
    });
  }

  process.stdin.on('data', (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length > 0) {
      // Skip leading blank CR/LF bytes between messages.
      while (buffer.length > 0 && (buffer[0] === 0x0d || buffer[0] === 0x0a)) {
        buffer = buffer.subarray(1);
      }
      if (buffer.length === 0) return;
      const headPreview = buffer.subarray(0, Math.min(buffer.length, 32)).toString('utf8');
      const lowerPreview = headPreview.toLowerCase();
      const maybeHeader =
        lowerPreview.startsWith('content-length:') ||
        lowerPreview.startsWith('content-type:') ||
        'content-length:'.startsWith(lowerPreview) ||
        'content-type:'.startsWith(lowerPreview);
      if (maybeHeader) {
        framing = 'lsp';
        const sep = buffer.indexOf('\r\n\r\n');
        if (sep < 0) return;
        const header = buffer.subarray(0, sep).toString('utf8');
        const match = header.match(/Content-Length:\s*(\d+)/i);
        if (!match) {
          buffer = Buffer.alloc(0);
          return;
        }
        const length = Number(match[1]);
        const bodyStart = sep + 4;
        if (buffer.length < bodyStart + length) return;
        const raw = buffer.subarray(bodyStart, bodyStart + length).toString('utf8');
        buffer = buffer.subarray(bodyStart + length);
        enqueue(raw);
      } else {
        const nl = buffer.indexOf('\n');
        if (nl < 0) return;
        const line = buffer.subarray(0, nl).toString('utf8').trim();
        buffer = buffer.subarray(nl + 1);
        if (!line) continue;
        framing = 'ndjson';
        enqueue(line);
      }
    }
  });
}

function parseCli(argv: string[]): McpBackend {
  let dbPath = '';
  let apiUrl = '';
  let sample = false;
  let caseName = '';
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--db') dbPath = argv[++i] ?? '';
    else if (arg === '--api') apiUrl = argv[++i] ?? '';
    else if (arg === '--sample') sample = true;
    else if (arg === '--case') caseName = argv[++i] ?? '';
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (sample) {
    const store = new RippleStore(':memory:');
    store.seed();
    if (caseName) {
      loadCuratedCase(store, new Ingestion(store), caseName);
    }
    return createStoreBackend(store, 'memory-sample');
  }
  if (apiUrl || (!dbPath && process.env.RIPPLE_API_URL)) {
    return createApiBackend(apiUrl || process.env.RIPPLE_API_URL!);
  }
  const targetDb = dbPath || process.env.RIPPLE_DB_PATH;
  if (targetDb) {
    const resolved = resolve(targetDb);
    if (!existsSync(resolved)) {
      throw new Error(
        `Relate store not found at ${resolved}. Export one with npm run export:rl or connect to a running server with --api http://127.0.0.1:4317.`,
      );
    }
    return createStoreBackend(new RippleStore(resolved, { readOnly: true }), 'read-only-db');
  }
  // Default when invoked with no flags: connect to the standard loopback Ripple API server.
  return createApiBackend('http://127.0.0.1:4317');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const backend = parseCli(process.argv.slice(2));
  process.stderr.write(
    `Ripple Relate MCP server ready (mode=${backend.mode}, protocol=${MCP_PROTOCOL_VERSION})\n`,
  );
  startStdioServer(backend);
}
