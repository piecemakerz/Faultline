import { useEffect, useState } from 'react';
import { ArrowUpRight, Database, GitBranch, Play, Terminal } from 'lucide-react';
import type {
  EvidenceDetail,
  ImpactTrace,
  ReadOnlyCypherResult,
  UpstreamResult,
} from '../shared/types.js';
import { api } from './api.js';
import { useI18n } from './i18n.js';
import { itemTitle } from './sample-content.js';

interface CypherPreset {
  id: string;
  label: string;
  cypher: string;
}

function buildPresets(targetId: string): CypherPreset[] {
  return [
    {
      id: 'paths',
      label: 'Confirmed multi-hop paths',
      cypher: `MATCH p=(i:Item)-[:DEPENDS_ON*1..8 {status:'confirmed'}]->(a:Item {id:'${targetId.replace(/'/g, '')}'})
WHERE i.id <> a.id AND all(n IN nodes(p) WHERE single(m IN nodes(p) WHERE m.id = n.id))
RETURN i.title AS impacted, i.owner AS owner, length(p) AS hops
ORDER BY hops ASC, impacted ASC LIMIT 25`,
    },
    {
      id: 'cross-owner',
      label: 'Cross-team dependencies',
      cypher: `MATCH (from:Item)-[r:DEPENDS_ON {status:'confirmed'}]->(to:Item)
WHERE from.owner <> to.owner
RETURN from.title AS dependent, from.owner AS dependentOwner, to.title AS upstream, to.owner AS upstreamOwner
ORDER BY dependentOwner, dependent LIMIT 25`,
    },
    {
      id: 'reviews',
      label: 'Saved review decisions',
      cypher: `MATCH (h:ReviewEvent)-[:FOR_REVIEW]->(r:Review)-[:FOR_ITEM]->(i:Item)
RETURN i.title AS item, h.status AS decision, h.reason AS reason, h.createdAt AS recordedAt
ORDER BY h.createdAt DESC LIMIT 20`,
    },
    {
      id: 'guard',
      label: 'Test write guard (blocked)',
      cypher: `CREATE (:BlockedWrite {note: 'Read-only console refuses mutations'})`,
    },
  ];
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

export function RelateInspector({
  targetId,
  selectedId,
  applied = false,
  includeProposed = false,
  onEvidence,
}: {
  targetId: string;
  selectedId?: string;
  applied?: boolean;
  includeProposed?: boolean;
  onEvidence: (evidence: EvidenceDetail) => void;
}) {
  const { t, language } = useI18n();
  const [trace, setTrace] = useState<ImpactTrace>();
  const [upstream, setUpstream] = useState<UpstreamResult>();
  const [loadingUpstream, setLoadingUpstream] = useState(false);
  const [open, setOpen] = useState(false);

  const presets = buildPresets(targetId);
  const [cypherText, setCypherText] = useState(presets[0].cypher);
  const [cypherBusy, setCypherBusy] = useState(false);
  const [cypherError, setCypherError] = useState('');
  const [cypherResult, setCypherResult] = useState<ReadOnlyCypherResult>();

  useEffect(() => {
    setCypherText(buildPresets(targetId)[0].cypher);
    setCypherResult(undefined);
    setCypherError('');
  }, [targetId]);

  useEffect(() => {
    const abort = new AbortController();
    const query = includeProposed ? '?includeProposed=true' : '';
    api<ImpactTrace>(`/api/items/${encodeURIComponent(targetId)}/trace${query}`, {
      signal: abort.signal,
    })
      .then((data) => {
        if (!abort.signal.aborted) setTrace(data);
      })
      .catch(() => {
        if (!abort.signal.aborted) setTrace(undefined);
      });
    return () => abort.abort();
  }, [targetId, includeProposed]);

  useEffect(() => {
    if (!open || !selectedId) return;
    const abort = new AbortController();
    setLoadingUpstream(true);
    api<UpstreamResult>(`/api/items/${encodeURIComponent(selectedId)}/upstream`, {
      signal: abort.signal,
    })
      .then((data) => {
        if (!abort.signal.aborted) setUpstream(data);
      })
      .catch(() => {
        if (!abort.signal.aborted) setUpstream(undefined);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoadingUpstream(false);
      });
    return () => abort.abort();
  }, [open, selectedId]);

  async function runCypher(statement: string) {
    setCypherBusy(true);
    setCypherError('');
    try {
      const res = await api<ReadOnlyCypherResult>('/api/cypher/query', {
        method: 'POST',
        body: JSON.stringify({ cypher: statement, maxRows: 50 }),
      });
      setCypherResult(res);
    } catch (error) {
      setCypherResult(undefined);
      setCypherError(error instanceof Error ? error.message : String(error));
    } finally {
      setCypherBusy(false);
    }
  }

  if (!trace) return null;
  const { telemetry } = trace;
  return (
    <details
      className="relate-inspector"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <Database size={15} aria-hidden="true" />
        <strong>{t('Relate live query')}</strong>
        {includeProposed && <span className="relate-whatif-tag">{t('What-If')}</span>}
        <span className="relate-metrics">
          {t('{0} ms · {1} nodes · {2} links', [
            telemetry.elapsedMs,
            telemetry.graphNodes,
            telemetry.graphRelationships,
          ])}
        </span>
      </summary>
      <div className="relate-inspector-body">
        {applied && (
          <p className="helper">
            {t(
              'Live telemetry for current confirmed dependencies. The saved change above preserves its original pre-change snapshot.',
            )}
          </p>
        )}
        {includeProposed && !applied && (
          <p className="helper">
            {t(
              'Read-only What-If query including unconfirmed proposed candidates. Applying a change always snapshots confirmed links only.',
            )}
          </p>
        )}
        <div className="relate-phase-strip" aria-label={t('Relate engine timing')}>
          <span>
            {t('Engine')}: <strong>{`${telemetry.engine} ${telemetry.version}`}</strong>
          </span>
          <span>
            {t('Parse')}: <strong>{telemetry.parseMs} ms</strong>
          </span>
          <span>
            {t('Plan')}: <strong>{telemetry.planMs} ms</strong>
          </span>
          <span>
            {t('Execute')}: <strong>{telemetry.executeMs} ms</strong>
          </span>
          <span>
            {t('Rows')}: <strong>{telemetry.rowsReturned}</strong>
          </span>
        </div>
        <div className="relate-cypher-block">
          <div className="relate-cypher-head">
            <Terminal size={14} aria-hidden="true" />
            <span>{t('Parameterized openCypher ($id = "{0}")', [telemetry.targetId])}</span>
          </div>
          <pre>
            <code>{telemetry.cypher}</code>
          </pre>
        </div>

        <div className="relate-console-box">
          <div className="relate-cypher-head">
            <Play size={14} aria-hidden="true" />
            <span>{t('Live Cypher console (read-only)')}</span>
          </div>
          <div className="relate-console-presets" role="group" aria-label={t('Cypher presets')}>
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="relate-preset-btn"
                onClick={() => {
                  setCypherText(preset.cypher);
                  void runCypher(preset.cypher);
                }}
              >
                {t(preset.label)}
              </button>
            ))}
          </div>
          <textarea
            className="relate-console-input"
            rows={4}
            spellCheck={false}
            aria-label={t('Read-only Cypher statement')}
            value={cypherText}
            onChange={(event) => setCypherText(event.target.value)}
          />
          <div className="relate-console-actions">
            <button
              type="button"
              className="studio-button secondary"
              disabled={cypherBusy || !cypherText.trim()}
              onClick={() => void runCypher(cypherText)}
            >
              <Play size={14} aria-hidden="true" />
              {cypherBusy ? t('Running…') : t('Run Cypher (read-only)')}
            </button>
            {cypherResult && (
              <span className="relate-metrics">
                {t('{0} {1} · {2} ms · {3} rows', [
                  cypherResult.engine,
                  cypherResult.version,
                  cypherResult.elapsedMs,
                  cypherResult.rows.length,
                ])}
              </span>
            )}
          </div>
          {cypherError && (
            <div className="relate-console-error" role="alert">
              {cypherError}
            </div>
          )}
          {cypherResult && (
            <div className="relate-console-table-wrap">
              {cypherResult.rows.length === 0 ? (
                <p className="helper">{t('Query returned 0 rows.')}</p>
              ) : (
                <table className="relate-console-table">
                  <thead>
                    <tr>
                      {cypherResult.columns.map((col) => (
                        <th key={col}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cypherResult.rows.map((row, idx) => (
                      <tr key={idx}>
                        {cypherResult.columns.map((col) => (
                          <td key={col}>{formatCell(row[col])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {cypherResult.truncated && (
                <p className="helper">{t('Showing the first 50 rows.')}</p>
              )}
            </div>
          )}
        </div>

        {selectedId && (
          <div className="relate-upstream-box">
            <div className="relate-cypher-head">
              <GitBranch size={14} aria-hidden="true" />
              <span>
                {t('Upstream prerequisites for {0}', [
                  upstream ? itemTitle(upstream.item, language) : selectedId,
                ])}
              </span>
            </div>
            {loadingUpstream ? (
              <p className="helper">{t('Querying upstream Relate paths…')}</p>
            ) : upstream && upstream.dependencies.length > 0 ? (
              <ul className="relate-upstream-list">
                {upstream.dependencies.map((dep) => {
                  const firstEdge = dep.paths[0]?.edges[0];
                  return (
                    <li key={dep.item.id}>
                      <div>
                        <strong>{itemTitle(dep.item, language)}</strong>
                        <small>
                          {t('{0} · {1} {2}', [
                            t(dep.item.kind),
                            dep.depth,
                            dep.depth === 1 ? t('hop upstream') : t('hops upstream'),
                          ])}
                        </small>
                      </div>
                      {firstEdge?.evidence && (
                        <button
                          className="studio-link"
                          onClick={() => firstEdge.evidence && onEvidence(firstEdge.evidence)}
                        >
                          {t('Inspect source')}
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="helper">{t('No confirmed upstream prerequisites for this item.')}</p>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
