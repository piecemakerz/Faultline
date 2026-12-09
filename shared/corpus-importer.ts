// Deterministic rule-based multi-document Markdown/ADR/Spec folder importer.
// Extracts one item per document and cross-document Markdown link dependencies with verified UTF-16 quotes.
// Never calls any LLM; when imported into a live workspace, extracted links remain 'proposed' until human confirmation.
import { sha256Hex } from './crypto-utils.js';
import { WORKSPACE_LIMITS } from './limits.js';
import type { ItemKind } from './types.js';

export interface CorpusFileInput {
  /** Posix-style relative path inside the corpus folder (e.g. "configuration/common.md"). */
  relPath: string;
  text: string;
}

export interface ImportedCorpusDoc {
  key: string;
  relPath: string;
  title: string;
  kind: ItemKind;
  owner: string;
  body: string;
  /** Start UTF-16 offset of the preserved text slice within the original file. */
  start: number;
  /** End UTF-16 offset (exclusive) of the preserved text slice within the original file. */
  end: number;
  text: string;
  hash: string;
  itemQuote: string;
  itemQuoteStart: number;
  itemQuoteEnd: number;
}

export interface ImportedCorpusEdge {
  fromKey: string;
  toKey: string;
  fromRelPath: string;
  toRelPath: string;
  normative: boolean;
  quote: string;
  start: number;
  end: number;
  cue: string;
}

export interface CorpusImportPlan {
  docs: ImportedCorpusDoc[];
  edges: ImportedCorpusEdge[];
  skippedFiles: string[];
}

const NORMATIVE_LINE_RX =
  /\b(MUST|SHALL|REQUIRED|SHOULD|DEPENDS ON|REQUIRES|CONFORM|DEFINED IN|SPECIFIED IN|SPECIFICATION|INHERIT|PROPAGAT|IMPLEMENT)\b/i;
const NORMATIVE_PARA_RX = /\b(MUST|SHOULD|REQUIRED|SHALL)\b/;
const NON_NORMATIVE_HINT_RX = /\b(optional|for example|see also|e\.g\.)\b/i;
const MARKDOWN_LINK_RX = /\[([^\]]+)\]\(([^)#?\s]+\.md)(?:#[^)\s]*)?\)/g;

function normalizePosix(raw: string): string {
  const parts = raw.replace(/\\/g, '/').split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return stack.join('/');
}

function dirnamePosix(relPath: string): string {
  const idx = relPath.lastIndexOf('/');
  return idx < 0 ? '' : relPath.slice(0, idx);
}

export function keyFromRelPath(relPath: string): string {
  const stem = relPath.replace(/\.md$/i, '').replace(/[^a-zA-Z0-9]+/g, '_');
  const clean = stem.replace(/^_+|_+$/g, '').toUpperCase();
  return clean.slice(0, 48) || 'DOC';
}

export function ownerFromRelPath(relPath: string, defaultOwner = 'Core Spec'): string {
  const clean = normalizePosix(relPath);
  const slash = clean.indexOf('/');
  if (slash < 0) return defaultOwner;
  const folder = clean.slice(0, slash);
  const label = folder
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
  return label ? `${label} SIG` : defaultOwner;
}

function inferKind(relPath: string, title: string): ItemKind {
  const lower = `${relPath} ${title}`.toLowerCase();
  if (/(common|data-model|protocol|context|baggage|resource|entity|entities|schema)/.test(lower))
    return 'Assumption';
  if (/(sdk|exporter|processor|collector|compatibility|noop|migration|env)/.test(lower))
    return 'Task';
  return 'Decision';
}

function extractTitle(
  relPath: string,
  text: string,
): { title: string; line: string; start: number } {
  const lines = text.split('\n');
  let offset = 0;
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const match = /^#\s+(.+)$/.exec(trimmed);
    if (match) {
      const lead = rawLine.length - rawLine.trimStart().length;
      const clean = match[1]
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*_]/g, '')
        .trim();
      return {
        title: (clean || relPath).slice(0, 145),
        line: trimmed,
        start: offset + lead,
      };
    }
    offset += rawLine.length + 1;
  }
  const firstNonEmpty = lines.findIndex((l) => l.trim().length > 0);
  if (firstNonEmpty >= 0) {
    let off = 0;
    for (let i = 0; i < firstNonEmpty; i++) off += lines[i].length + 1;
    const rawLine = lines[firstNonEmpty];
    const trimmed = rawLine.trim();
    const lead = rawLine.length - rawLine.trimStart().length;
    return {
      title: relPath.replace(/\.md$/i, '').slice(0, 145),
      line: trimmed,
      start: off + lead,
    };
  }
  return { title: relPath.slice(0, 145), line: '', start: 0 };
}

export function extractBodySummary(text: string, fallbackTitle: string): string {
  const lines = text.split('\n');
  const picked: string[] = [];
  let inFence = false;
  let inHtmlComment = false;
  let inFrontmatter = false;
  let inDetails = false;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (i === 0 && trimmed === '---') {
      inFrontmatter = true;
      continue;
    }
    if (inFrontmatter) {
      if (trimmed === '---') inFrontmatter = false;
      continue;
    }
    if (inHtmlComment) {
      if (trimmed.includes('-->')) inHtmlComment = false;
      continue;
    }
    if (trimmed.startsWith('<!--')) {
      if (!trimmed.includes('-->')) inHtmlComment = true;
      continue;
    }
    if (inDetails) {
      if (trimmed.includes('</details>')) inDetails = false;
      continue;
    }
    if (trimmed.startsWith('<details')) {
      if (!trimmed.includes('</details>')) inDetails = true;
      continue;
    }
    if (trimmed.startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (
      !trimmed ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('<summary') ||
      trimmed.startsWith('</summary') ||
      trimmed.startsWith('**Status**') ||
      trimmed.startsWith('|') ||
      trimmed.startsWith('>') ||
      /^[-*+]\s*\[[^\]]+\]\(#/.test(trimmed)
    ) {
      if (picked.length > 0 && trimmed === '') break;
      continue;
    }
    picked.push(trimmed);
    if (picked.join(' ').length >= 260) break;
  }
  const clean = picked
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return (clean || `Specification contract for ${fallbackTitle}.`).slice(0, 480);
}

interface RawLinkCandidate {
  targetRel: string;
  quote: string;
  start: number;
  end: number;
  normative: boolean;
  cue: string;
}

function scanDocumentLinks(
  relPath: string,
  text: string,
  validPaths: Set<string>,
): RawLinkCandidate[] {
  const dir = dirnamePosix(relPath);
  const byTarget = new Map<string, RawLinkCandidate>();
  MARKDOWN_LINK_RX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = MARKDOWN_LINK_RX.exec(text)) !== null) {
    const rawTarget = match[2];
    if (/^https?:/i.test(rawTarget)) continue;
    const targetRel = normalizePosix(dir ? `${dir}/${rawTarget}` : rawTarget);
    if (targetRel === relPath || !validPaths.has(targetRel)) continue;

    const lineStartRaw = text.lastIndexOf('\n', match.index) + 1;
    const lineEndRaw = text.indexOf('\n', match.index + match[0].length);
    const rawLine = text.slice(lineStartRaw, lineEndRaw === -1 ? text.length : lineEndRaw);
    const trimmed = rawLine.trim();
    if (
      !trimmed ||
      trimmed.length < 25 ||
      trimmed.length > 600 ||
      trimmed.startsWith('<!--') ||
      trimmed.startsWith('**Status**') ||
      trimmed.startsWith('|')
    )
      continue;

    const lead = rawLine.length - rawLine.trimStart().length;
    const start = lineStartRaw + lead;
    const end = start + trimmed.length;
    if (text.slice(start, end) !== trimmed) continue;

    const pStart = text.lastIndexOf('\n\n', lineStartRaw);
    const pEnd = text.indexOf('\n\n', lineEndRaw === -1 ? text.length : lineEndRaw);
    const paragraph = text.slice(pStart === -1 ? 0 : pStart, pEnd === -1 ? text.length : pEnd);
    const lineCue = NORMATIVE_LINE_RX.exec(trimmed)?.[1];
    const paraCue = NORMATIVE_PARA_RX.exec(paragraph)?.[1];
    const normative = Boolean(lineCue || (paraCue && !NON_NORMATIVE_HINT_RX.test(trimmed)));
    const cue = lineCue ?? (normative && paraCue ? `paragraph:${paraCue}` : 'cross-reference');

    const prev = byTarget.get(targetRel);
    if (!prev || (!prev.normative && normative)) {
      byTarget.set(targetRel, { targetRel, quote: trimmed, start, end, normative, cue });
    }
  }
  return [...byTarget.values()];
}

function choosePreservedWindow(
  text: string,
  requiredSpans: Array<{ start: number; end: number }>,
  maxLength: number,
  tightenToSpans = false,
): { start: number; end: number; slice: string } {
  if (text.length <= maxLength && !tightenToSpans)
    return { start: 0, end: text.length, slice: text };
  const valid = requiredSpans.filter(
    (s) => s.start >= 0 && s.end > s.start && s.end <= text.length,
  );
  if (!valid.length) {
    const end = Math.min(text.length, tightenToSpans ? Math.min(maxLength, 1600) : maxLength);
    return { start: 0, end, slice: text.slice(0, end) };
  }
  const maxEnd = Math.max(...valid.map((s) => s.end));
  if (tightenToSpans) {
    const targetEnd = Math.min(text.length, maxLength, Math.max(1600, maxEnd + 240));
    return { start: 0, end: targetEnd, slice: text.slice(0, targetEnd) };
  }
  if (maxEnd <= maxLength) {
    const end = Math.min(text.length, maxLength);
    return { start: 0, end, slice: text.slice(0, end) };
  }
  return { start: 0, end: maxLength, slice: text.slice(0, maxLength) };
}

function uniqueQuoteInSlice(slice: string, quote: string): { start: number; end: number } | null {
  if (!quote) return null;
  const first = slice.indexOf(quote);
  if (first < 0) return null;
  if (slice.lastIndexOf(quote) !== first) return null;
  return { start: first, end: first + quote.length };
}

export function scanMarkdownCorpus(
  files: CorpusFileInput[],
  options?: {
    maxSourceText?: number;
    defaultOwner?: string;
    tightenToSpans?: boolean;
    pruneCyclicInformational?: boolean;
  },
): CorpusImportPlan {
  const maxSourceText = Math.min(
    options?.maxSourceText ?? WORKSPACE_LIMITS.maxSourceText,
    WORKSPACE_LIMITS.maxSourceText,
  );
  const defaultOwner = options?.defaultOwner ?? 'Core Spec';
  const tightenToSpans = options?.tightenToSpans ?? false;
  const pruneCyclicInformational = options?.pruneCyclicInformational ?? true;
  const normalizedFiles = files
    .map((f) => ({ relPath: normalizePosix(f.relPath), text: f.text.replace(/\r\n/g, '\n') }))
    .filter((f) => f.relPath.endsWith('.md') && f.text.trim().length > 0)
    .sort((a, b) => a.relPath.localeCompare(b.relPath));

  const validPaths = new Set(normalizedFiles.map((f) => f.relPath));
  const usedKeys = new Set<string>();
  const keyByRel = new Map<string, string>();
  const docs: ImportedCorpusDoc[] = [];
  const edges: ImportedCorpusEdge[] = [];
  const skippedFiles: string[] = [];

  for (const file of normalizedFiles) {
    let key = keyFromRelPath(file.relPath);
    let suffix = 2;
    while (usedKeys.has(key)) {
      key = `${keyFromRelPath(file.relPath).slice(0, 44)}_${suffix++}`;
    }
    usedKeys.add(key);
    keyByRel.set(file.relPath, key);
  }

  for (const file of normalizedFiles) {
    const titleInfo = extractTitle(file.relPath, file.text);
    const linkCandidates = scanDocumentLinks(file.relPath, file.text, validPaths);
    const titleSpan = titleInfo.line
      ? [{ start: titleInfo.start, end: titleInfo.start + titleInfo.line.length }]
      : [];
    const window = choosePreservedWindow(
      file.text,
      [...titleSpan, ...linkCandidates.map((c) => ({ start: c.start, end: c.end }))],
      maxSourceText,
      tightenToSpans,
    );

    // Find a unique verbatim item quote inside the preserved slice
    let itemQuote = titleInfo.line;
    let itemLoc = uniqueQuoteInSlice(window.slice, itemQuote);
    if (!itemLoc) {
      for (const rawLine of window.slice.split('\n')) {
        const candidate = rawLine.trim();
        if (candidate.length >= 16 && candidate.length <= 240) {
          const found = uniqueQuoteInSlice(window.slice, candidate);
          if (found) {
            itemQuote = candidate;
            itemLoc = found;
            break;
          }
        }
      }
    }
    if (!itemLoc) {
      skippedFiles.push(file.relPath);
      continue;
    }

    const fromKey = keyByRel.get(file.relPath)!;
    docs.push({
      key: fromKey,
      relPath: file.relPath,
      title: titleInfo.title,
      kind: inferKind(file.relPath, titleInfo.title),
      owner: ownerFromRelPath(file.relPath, defaultOwner),
      body: extractBodySummary(window.slice, titleInfo.title),
      start: window.start,
      end: window.end,
      text: window.slice,
      hash: sha256Hex(window.slice),
      itemQuote,
      itemQuoteStart: itemLoc.start,
      itemQuoteEnd: itemLoc.end,
    });

    for (const candidate of linkCandidates) {
      if (candidate.start < window.start || candidate.end > window.end) continue;
      const loc = uniqueQuoteInSlice(window.slice, candidate.quote);
      if (!loc) continue;
      const toKey = keyByRel.get(candidate.targetRel);
      if (!toKey || toKey === fromKey) continue;
      edges.push({
        fromKey,
        toKey,
        fromRelPath: file.relPath,
        toRelPath: candidate.targetRel,
        normative: candidate.normative,
        quote: candidate.quote,
        start: loc.start,
        end: loc.end,
        cue: candidate.cue,
      });
    }
  }

  const validKeys = new Set(docs.map((d) => d.key));
  const validEdges = edges.filter((e) => validKeys.has(e.fromKey) && validKeys.has(e.toKey));
  if (!pruneCyclicInformational) {
    return { docs, edges: validEdges, skippedFiles };
  }

  // Keep every normative edge verbatim, and only admit informational (proposed) edges that do not introduce cycles.
  const normativeEdges = validEdges.filter((e) => e.normative);
  const infoEdges = validEdges.filter((e) => !e.normative);
  const adj = new Map<string, Set<string>>();
  const addAdj = (from: string, to: string) => {
    const set = adj.get(from);
    if (set) set.add(to);
    else adj.set(from, new Set([to]));
  };
  const canReach = (start: string, target: string): boolean => {
    const seen = new Set<string>([start]);
    const queue = [start];
    for (let i = 0; i < queue.length; i++) {
      const cur = queue[i];
      if (cur === target) return true;
      for (const next of adj.get(cur) ?? []) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return false;
  };
  for (const e of normativeEdges) addAdj(e.fromKey, e.toKey);
  const keptInfo: ImportedCorpusEdge[] = [];
  for (const e of infoEdges) {
    if (canReach(e.toKey, e.fromKey)) continue;
    addAdj(e.fromKey, e.toKey);
    keptInfo.push(e);
  }
  return {
    docs,
    edges: [...normativeEdges, ...keptInfo],
    skippedFiles,
  };
}
