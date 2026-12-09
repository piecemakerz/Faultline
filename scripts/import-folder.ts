// Deterministic CLI tool: import any local folder of Markdown specs / ADRs into a Ripple Relate database
// (or preview JSON summary). Every extracted cross-document dependency is saved strictly as 'proposed'
// for explicit human confirmation—zero LLM API keys required.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newUuid } from '../shared/crypto-utils.js';
import { scanMarkdownCorpus, type CorpusFileInput } from '../shared/corpus-importer.js';
import { Ingestion } from '../server/ingestion.js';
import { RippleStore } from '../server/store.js';

const DEFAULT_EXCLUDE_RX =
  /(^|\/)(node_modules|\.git|dist|dist-pages|README\.md|CHANGELOG\.md|template\.md)$/i;

export function collectMarkdownFiles(
  rootDir: string,
  excludeRx: RegExp = DEFAULT_EXCLUDE_RX,
): CorpusFileInput[] {
  const root = resolve(rootDir);
  const out: CorpusFileInput[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
        walk(full);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        const relPath = relative(root, full).replace(/\\/g, '/');
        if (!excludeRx.test(relPath)) {
          out.push({ relPath, text: readFileSync(full, 'utf8') });
        }
      }
    }
  };
  walk(root);
  return out;
}

export function importFolderToStore(
  folderPath: string,
  store: RippleStore,
  options?: { defaultOwner?: string; maxFiles?: number },
) {
  const files = collectMarkdownFiles(folderPath).slice(0, options?.maxFiles ?? 150);
  const plan = scanMarkdownCorpus(files, { defaultOwner: options?.defaultOwner ?? 'Core Spec' });
  const ingestion = new Ingestion(store);

  const sourceIds = new Map<string, string>();
  const itemIds = new Map<string, string>();
  let createdSources = 0;
  let createdItems = 0;
  let createdProposedLinks = 0;

  for (const doc of plan.docs) {
    const savedSource = ingestion.source({
      requestId: newUuid(),
      expectedVersion: 0,
      title: `${doc.title} (${doc.relPath})`,
      text: doc.text,
    });
    sourceIds.set(doc.key, savedSource.id);
    createdSources++;

    const savedItem = ingestion.item({
      requestId: newUuid(),
      kind: doc.kind,
      title: doc.title,
      body: doc.body,
      owner: doc.owner,
      evidence: {
        sourceId: savedSource.id,
        start: doc.itemQuoteStart,
        end: doc.itemQuoteEnd,
        quote: doc.itemQuote,
      },
    });
    itemIds.set(doc.key, savedItem.id);
    createdItems++;
  }

  // Always save extracted cross-document links as 'proposed'—humans confirm before impact traversal.
  for (const edge of plan.edges) {
    const fromId = itemIds.get(edge.fromKey);
    const toId = itemIds.get(edge.toKey);
    const sourceId = sourceIds.get(edge.fromKey);
    if (!fromId || !toId || !sourceId) continue;
    ingestion.candidate({
      requestId: newUuid(),
      from: fromId,
      to: toId,
      fromRevision: 1,
      toRevision: 1,
      evidence: {
        sourceId,
        start: edge.start,
        end: edge.end,
        quote: edge.quote,
      },
    });
    createdProposedLinks++;
  }

  return {
    folder: resolve(folderPath),
    scannedFiles: files.length,
    createdSources,
    createdItems,
    createdProposedLinks,
    normativeHintCount: plan.edges.filter((e) => e.normative).length,
    skippedFiles: plan.skippedFiles,
    note: 'All extracted cross-document links were saved with status="proposed" for explicit human confirmation.',
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let folder = '';
  let dbPath = '';
  let dryRun = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--db') dbPath = args[++i] ?? '';
    else if (a === '--dry-run') dryRun = true;
    else if (!folder) folder = a;
    else throw new Error(`Unexpected argument: ${a}`);
  }
  if (!folder || !statSync(resolve(folder)).isDirectory()) {
    console.error(
      'Usage: npm run import:folder -- <markdown-dir> [--db <path.rl|dir>] [--dry-run]',
    );
    process.exit(1);
  }
  if (dryRun || !dbPath) {
    const files = collectMarkdownFiles(folder);
    const plan = scanMarkdownCorpus(files);
    console.log(
      JSON.stringify(
        {
          mode: 'dry-run',
          scannedFiles: files.length,
          docs: plan.docs.length,
          proposedLinks: plan.edges.length,
          normativeHints: plan.edges.filter((e) => e.normative).length,
          distinctOwners: [...new Set(plan.docs.map((d) => d.owner))].sort(),
          skippedFiles: plan.skippedFiles,
        },
        null,
        2,
      ),
    );
  } else {
    const store = new RippleStore(resolve(dbPath));
    store.seed();
    const summary = importFolderToStore(folder, store);
    store.checkpoint();
    console.log(JSON.stringify(summary, null, 2));
  }
}
