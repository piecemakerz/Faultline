import express, { type ErrorRequestHandler } from 'express';
import { z, ZodError } from 'zod';
import { AppError } from './errors.js';
import type { RippleStore } from './store.js';
import { Ingestion } from './ingestion.js';
import { readHistory } from './history.js';
import { readChanges } from './changes.js';
import { loadCuratedCase, readInsights } from './insights.js';

const id = z.string().min(1).max(150);
export const changeInput = z
  .object({
    requestId: z.uuid(),
    itemId: id,
    expectedRevision: z.number().int().positive(),
    after: z.string().trim().min(1).max(10000),
    evidenceId: id,
  })
  .strict();
const reviewInput = z
  .object({
    requestId: z.uuid(),
    expectedRevision: z.number().int().nonnegative().safe(),
    status: z.enum(['keep', 'revise', 'defer']),
    reason: z.string().trim().min(1, 'Add a reason for your decision.').max(4000),
  })
  .strict();
const cypherQueryInput = z
  .object({
    cypher: z.string().trim().min(1, 'Enter a read-only Cypher query.').max(4000),
    params: z.record(z.string(), z.unknown()).optional(),
    maxRows: z.number().int().min(1).max(200).optional(),
  })
  .strict();

function parseIncludeProposed(value: unknown): boolean {
  if (value === undefined || value === '' || value === 'false') return false;
  if (value === 'true') return true;
  throw new AppError(400, 'INVALID_INPUT', 'includeProposed must be true or false.');
}

export function createApp(store: RippleStore) {
  const app = express();
  const ingestion = new Ingestion(store);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    // Loopback binding plus Host/Origin checks prevent arbitrary sites from writing to the local app.
    const host = req.headers.host ?? '';
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host))
      return res.status(403).json({ error: 'This app is available on localhost only.' });
    if (req.headers.origin && req.headers.origin !== `http://${host}`)
      return res.status(403).json({ error: 'Cross-origin requests are not allowed.' });
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.path.startsWith('/api')) res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '256kb' }));
  app.get('/api/health', (_req, res) => {
    store.query('RETURN 1 AS ok');
    res.json({ ok: true, engine: 'Relate', version: '1.0.1' });
  });
  app.get('/api/workspace', (_req, res) => res.json(store.workspace()));
  app.get('/api/insights', (_req, res) => res.json(readInsights(store)));
  app.get('/api/history', (req, res) => res.json(readHistory(store, req.query)));
  app.get('/api/items/:id/impact', (req, res) =>
    res.json(
      parseIncludeProposed(req.query.includeProposed)
        ? store.whatIfImpact(req.params.id)
        : store.impact(req.params.id),
    ),
  );
  app.get('/api/items/:id/trace', (req, res) =>
    res.json(
      parseIncludeProposed(req.query.includeProposed)
        ? store.traceWhatIfImpact(req.params.id)
        : store.traceImpact(req.params.id),
    ),
  );
  app.get('/api/items/:id/upstream', (req, res) => res.json(store.upstream(req.params.id)));
  app.get('/api/evidence/:id', (req, res) => res.json(store.getEvidence(req.params.id)));
  app.get('/api/changes', (req, res) => res.json(readChanges(store, req.query)));
  app.get('/api/changes/:id', (req, res) => res.json(store.getChange(req.params.id)));
  app.post('/api/cypher/query', (req, res) => {
    const input = cypherQueryInput.parse(req.body);
    res.json(store.queryReadOnly(input.cypher, input.params ?? {}, input.maxRows ?? 50));
  });
  // All store calls are synchronous; no await may interleave a transaction on this connection.
  app.post('/api/cases/:caseName/load', (req, res) =>
    res.status(201).json(loadCuratedCase(store, ingestion, req.params.caseName)),
  );
  app.post('/api/sources', (req, res) => res.status(201).json(ingestion.source(req.body)));
  app.post('/api/items', (req, res) => res.status(201).json(ingestion.item(req.body)));
  app.post('/api/candidates', (req, res) => res.status(201).json(ingestion.candidate(req.body)));
  app.put('/api/candidates/:id', (req, res) => res.json(ingestion.decide(req.params.id, req.body)));
  app.post('/api/dependencies/:id/replacements', (req, res) =>
    res.status(201).json(ingestion.replace(req.params.id, req.body)),
  );
  app.post('/api/proposals', (req, res) => res.status(201).json(ingestion.proposal(req.body)));
  app.post('/api/changes', (req, res) =>
    res.status(201).json(store.applyChange(changeInput.parse(req.body))),
  );
  app.put('/api/changes/:changeId/reviews/:itemId', (req, res) => {
    const input = reviewInput.parse(req.body);
    res.json(store.saveReview(req.params.changeId, req.params.itemId, input));
  });
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));
  const errors: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
    if (error instanceof ZodError)
      return void res.status(400).json({ error: error.issues[0].message, code: 'INVALID_INPUT' });
    if (error instanceof AppError)
      return void res.status(error.status).json({ error: error.message, code: error.code });
    if (error instanceof SyntaxError && 'body' in error)
      return void res.status(400).json({ error: 'Invalid JSON request.' });
    if (typeof error === 'object' && error && 'status' in error && error.status === 413)
      return void res.status(413).json({ error: 'Request is too large.' });
    console.error(error);
    res.status(500).json({
      error: 'The operation could not be saved. Your input is preserved; try again.',
      code: 'STORE_ERROR',
    });
  };
  app.use(errors);
  return app;
}
