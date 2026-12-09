import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  Copy,
  Database,
  Layers3,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { CuratedCaseId, LoadedCaseResponse, WorkspaceInsights } from '../shared/types.js';
import { api } from './api.js';
import { isStaticPreview } from './static-preview.js';
import { isWasmWorkbench } from './wasm-client.js';
import { useI18n } from './i18n.js';
import { itemTitle } from './sample-content.js';

const CURATED_CASES: {
  id: CuratedCaseId;
  title: string;
  summary: string;
  stats: string;
}[] = [
  {
    id: 'otel-spec-corpus',
    title: 'OpenTelemetry 80-doc Specification corpus',
    summary:
      'Bulk-imported CNCF Apache-2.0 specification (80 Markdown files, 14 SIG teams): tightening Common Configuration reaches 18 downstream specs across 6 SIGs up to 5 hops away while excluding 61 unrelated specs.',
    stats: '80 docs · 18 targets · 37 paths · 5 hops · 6 SIGs',
  },
  {
    id: 'ripple-review-contract',
    title: 'Review API contract change',
    summary:
      'Real codebase change: adding expectedRevision and requestId reaches the browser UI, evaluation worker, and the judge-store package two hops away, while excluding LANGUAGE.',
    stats: '6 excerpts · 4 targets · 4 paths',
  },
  {
    id: 'semver-deprecation',
    title: 'SemVer 2.0.0 deprecation delay',
    summary:
      'External public specification with converging paths: delaying a deprecation minor release affects 5 targets across 7 paths while excluding metadata and unconfirmed candidates.',
    stats: '4 excerpts · 5 targets · 7 paths',
  },
  {
    id: 'async-owner',
    title: 'Storage owner migration',
    summary:
      'Architecture regression case tracing a single-writer storage constraint across synchronous transactions, rollback guarantees, and read-only inspection boundaries.',
    stats: '4 excerpts · multi-hop regression',
  },
];

export function GraphInsights({
  active,
  refreshToken,
  onOpenProposal,
  onReviewDocuments,
  onCaseLoaded,
}: {
  active: boolean;
  refreshToken: unknown;
  onOpenProposal: (proposalId: string, itemId?: string) => void;
  onReviewDocuments: () => void;
  onCaseLoaded: (loaded: LoadedCaseResponse) => Promise<void>;
}) {
  const { t, language } = useI18n();
  const [insights, setInsights] = useState<WorkspaceInsights>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loadingCase, setLoadingCase] = useState<CuratedCaseId | null>(null);
  const [copied, setCopied] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    setLoading(true);
    setError('');
    api<WorkspaceInsights>('/api/insights', { signal: abort.signal })
      .then((data) => {
        if (!abort.signal.aborted) setInsights(data);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError((e as Error).message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [active, refreshToken, reloadKey]);

  async function handleLoadCase(caseName: CuratedCaseId) {
    if (loadingCase) return;
    setLoadingCase(caseName);
    setError('');
    try {
      const loaded = await api<LoadedCaseResponse>(`/api/cases/${caseName}/load`, {
        method: 'POST',
      });
      await onCaseLoaded(loaded);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingCase(null);
    }
  }

  function copySnippet(key: string, text: string) {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).then(() => {
        setCopied(key);
        setTimeout(() => setCopied(''), 2000);
      });
    }
  }

  const origin =
    !isStaticPreview() && !isWasmWorkbench() && typeof window !== 'undefined'
      ? window.location.origin
      : 'http://127.0.0.1:4317';
  const mcpConfig = JSON.stringify(
    {
      mcpServers: {
        faultline: {
          command: 'npm',
          args: ['run', '--silent', 'mcp', '--', '--api', origin],
          cwd: '/path/to/Faultline',
        },
      },
    },
    null,
    2,
  );
  const rlCommand = 'npm run export:rl -- --case otel-spec-corpus';

  return (
    <section className="insights-view" aria-labelledby="insights-title">
      <header className="workspace-heading">
        <div>
          <span className="workspace-caption">
            <Database size={15} aria-hidden="true" />
            {t('Relate graph analytics')}
          </span>
          <h1 id="insights-title">{t('Graph insights & agent access')}</h1>
          <p>
            {t(
              'See which assumptions carry the largest blast radius, check dependencies citing older document versions, load curated cases, or connect AI coding agents via MCP.',
            )}
          </p>
        </div>
        <button
          className="studio-button secondary"
          disabled={loading}
          onClick={() => setReloadKey((k) => k + 1)}
        >
          <RefreshCw size={15} aria-hidden="true" />
          {t('Refresh insights')}
        </button>
      </header>

      {error && (
        <div className="banner error" role="alert">
          <span>{t(error)}</span>
        </div>
      )}

      {insights && (
        <div className="insights-summary-strip" aria-label={t('Relate graph summary')}>
          <div>
            <strong>{insights.summary.totalItems}</strong>
            <span>{t('Tracked items')}</span>
          </div>
          <div>
            <strong>{insights.summary.confirmedDependencies}</strong>
            <span>{t('Confirmed links')}</span>
          </div>
          <div>
            <strong>{insights.summary.sourceVersions}</strong>
            <span>{t('Immutable sources')}</span>
          </div>
          <div>
            <strong>{insights.summary.appliedChanges}</strong>
            <span>{t('Applied changes')}</span>
          </div>
          <div>
            <strong>{insights.summary.reviewEvents}</strong>
            <span>{t('Review events')}</span>
          </div>
          <div>
            <strong>{insights.telemetry.elapsedMs} ms</strong>
            <span>{insights.summary.storageMode}</span>
          </div>
        </div>
      )}

      <div className="insights-grid">
        <section className="insights-card" aria-labelledby="blast-radius-heading">
          <div className="insights-card-head">
            <div>
              <h2 id="blast-radius-heading">{t('Load-bearing items (blast radius)')}</h2>
              <p>
                {t(
                  'Ranked by confirmed downstream reach in Relate. High-reach assumptions deserve extra review before changing.',
                )}
              </p>
            </div>
            <Layers3 size={18} aria-hidden="true" />
          </div>
          {loading && !insights ? (
            <p className="helper">
              <LoaderCircle size={15} className="spin" aria-hidden="true" />{' '}
              {t('Computing Relate blast radius…')}
            </p>
          ) : (
            <div className="blast-list">
              {(insights?.blastRadius ?? []).slice(0, 12).map((entry) => (
                <article key={entry.item.id} className="blast-row">
                  <div className="blast-main">
                    <span className={`blast-kind kind-${entry.item.kind.toLowerCase()}`}>
                      {t(entry.item.kind)}
                    </span>
                    <strong>{itemTitle(entry.item, language)}</strong>
                    <small>
                      {t('{0} direct · {1} indirect · max depth {2} · {3} upstream', [
                        entry.directDownstream,
                        entry.indirectDownstream,
                        entry.maxDownstreamDepth,
                        entry.upstreamCount,
                      ])}
                    </small>
                  </div>
                  <div className="blast-actions">
                    <span className="blast-badge">
                      {t('{0} impacted', [entry.totalDownstream])}
                    </span>
                    {entry.proposalId && (
                      <button
                        className="studio-link"
                        onClick={() => onOpenProposal(entry.proposalId!)}
                      >
                        {t('Explore impact')}
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="insights-card" aria-labelledby="stale-radar-heading">
          <div className="insights-card-head">
            <div>
              <h2 id="stale-radar-heading">{t('Stale-source dependency radar')}</h2>
              <p>
                {t(
                  'Confirmed dependencies whose original quote comes from a document with a newer saved version. Old quotes stay immutable until you choose to replace them.',
                )}
              </p>
            </div>
            <AlertTriangle size={18} aria-hidden="true" />
          </div>
          {!insights?.staleDependencies.length ? (
            <div className="insights-clear">
              <ShieldCheck size={18} aria-hidden="true" />
              <p>
                {t(
                  'All confirmed dependencies cite the latest saved version of their source document.',
                )}
              </p>
            </div>
          ) : (
            <ul className="stale-list">
              {insights.staleDependencies.map((stale) => (
                <li key={stale.dependencyId}>
                  <div>
                    <strong>
                      {itemTitle(stale.from, language)} → {itemTitle(stale.to, language)}
                    </strong>
                    <p>
                      {t('{0}: cited v{1}, newer v{2} saved', [
                        stale.sourceTitle,
                        stale.currentVersion,
                        stale.latestVersion,
                      ])}
                    </p>
                  </div>
                  <button className="studio-link" onClick={onReviewDocuments}>
                    {t('Review in Documents')}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="insights-divider" />

          <div className="insights-card-head">
            <div>
              <h2 id="cases-heading">{t('Curated evaluation cases')}</h2>
              <p>
                {t(
                  'Load a real codebase or public specification case directly into this Relate store via the standard ingestion API.',
                )}
              </p>
            </div>
          </div>
          <div className="case-cards">
            {CURATED_CASES.map((item) => (
              <article key={item.id} className="case-card">
                <div>
                  <strong>{t(item.title)}</strong>
                  <p>{t(item.summary)}</p>
                  <small>{t(item.stats)}</small>
                </div>
                <button
                  className="studio-button secondary"
                  disabled={!!loadingCase}
                  onClick={() => void handleLoadCase(item.id)}
                >
                  {loadingCase === item.id ? (
                    <LoaderCircle size={15} className="spin" aria-hidden="true" />
                  ) : (
                    <ArrowRight size={15} aria-hidden="true" />
                  )}
                  {loadingCase === item.id ? t('Loading case…') : t('Load & explore')}
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="insights-card insights-mcp" aria-labelledby="mcp-heading">
        <div className="insights-card-head">
          <div>
            <h2 id="mcp-heading">{t('Connect AI coding agents via Relate MCP')}</h2>
            <p>
              {t(
                'Let Claude Code, Cursor, Codex, or Antigravity query downstream impacts, upstream assumptions, and recorded review rationales directly from Relate—with zero extra AI API keys.',
              )}
            </p>
          </div>
          <Bot size={20} aria-hidden="true" />
        </div>
        <div className="mcp-columns">
          <div>
            <div className="mcp-snippet-head">
              <strong>{t('MCP client configuration (live workspace)')}</strong>
              <button className="studio-link" onClick={() => copySnippet('mcp', mcpConfig)}>
                {copied === 'mcp' ? <Check size={14} /> : <Copy size={14} />}
                {copied === 'mcp' ? t('Copied') : t('Copy JSON')}
              </button>
            </div>
            <pre>
              <code>{mcpConfig}</code>
            </pre>
            <p className="helper">
              {t(
                'Exposes 7 tools including ripple_trace_impact, ripple_upstream_context, ripple_graph_insights, ripple_decision_history, and ripple_propose_candidate (proposed only; humans confirm).',
              )}
            </p>
          </div>
          <div>
            <div className="mcp-snippet-head">
              <strong>{t('Export portable single-file .rl store')}</strong>
              <button className="studio-link" onClick={() => copySnippet('rl', rlCommand)}>
                {copied === 'rl' ? <Check size={14} /> : <Copy size={14} />}
                {copied === 'rl' ? t('Copied') : t('Copy command')}
              </button>
            </div>
            <pre>
              <code>{rlCommand}</code>
            </pre>
            <p className="helper">
              {t(
                'Produces a verified single-file Relate database (.rl) you can inspect directly with the Relate CLI or mount in read-only MCP mode (--db path/to/store.rl).',
              )}
            </p>
          </div>
        </div>
      </section>
    </section>
  );
}
