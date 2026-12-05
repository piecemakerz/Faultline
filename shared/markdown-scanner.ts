// Deterministic rule-based Markdown/text scanner for Ripple item and dependency drafts.
// Produces exact UTF-16 [start, end) quotes from the saved SourceVersion text without calling any LLM.
// Extracted dependencies are drafts only and must be saved as proposed candidates for explicit human confirmation.
import type { Item, ItemKind, SourceVersion } from './types.js';

export interface ScannedItemDraft {
  tempId: string;
  kind: ItemKind;
  title: string;
  body: string;
  start: number;
  end: number;
  quote: string;
  cue: string;
}

export interface ScannedLinkDraft {
  id: string;
  fromRef: { kind: 'draft'; tempId: string } | { kind: 'existing'; itemId: string };
  toRef: { kind: 'draft'; tempId: string } | { kind: 'existing'; itemId: string };
  fromLabel: string;
  toLabel: string;
  start: number;
  end: number;
  quote: string;
  cue: string;
}

export interface DocumentScanResult {
  sourceId: string;
  items: ScannedItemDraft[];
  links: ScannedLinkDraft[];
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'into',
  'when',
  'then',
  'will',
  'must',
  'should',
  'shall',
  'because',
  'depends',
  'depend',
  'relies',
  'rely',
  'requires',
  'require',
  'based',
  'support',
  'implement',
  'build',
  'update',
  'item',
  'task',
  'decision',
  'assumption',
  'real',
  'time',
  'only',
  'after',
  'before',
  'have',
  'does',
  'not',
]);

function keywords(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(tokens);
}

function cleanTitle(raw: string): string {
  const trimmed = raw
    .replace(/^[-*+]\s*(\[[ xX]\]\s*)?/, '')
    .replace(/^(?:\d+[.)]\s*)/, '')
    .replace(
      /^(?:\[(?:assumption|decision|task|requirement|fact|premise)\]|(?:assumption|decision|task|requirement|fact|premise|전제|가정|요구사항|결정|작업|할\s*일))\s*[:\-–—]\s*/i,
      '',
    )
    .replace(/\s*\((?:depends\s+on|relies\s+on|requires|based\s+on|의존)\s*:[^)]+\)\s*$/i, '')
    .replace(/\s+(?:depends\s+on|relies\s+on|requires|based\s+on)\s*:\s*.+$/i, '')
    .trim();
  const sentence = trimmed.split(/(?<=[.!?])\s+/)[0] ?? trimmed;
  const plain = sentence.replace(/[.!?]+$/, '').trim();
  if (plain.length <= 72) return plain;
  return `${plain.slice(0, 69).trimEnd()}…`;
}

function headingSectionKind(heading: string): ItemKind | null {
  const lower = heading.toLowerCase();
  if (/(assumption|context|premise|requirement|constraint|전제|가정|배경|요구)/.test(lower))
    return 'Assumption';
  if (/(decision|architecture|choice|policy|결정|방침|설계)/.test(lower)) return 'Decision';
  if (/(task|action|todo|implementation|consequence|work|follow[- ]?up|작업|구현|후속)/.test(lower))
    return 'Task';
  return null;
}

function classifySegment(
  line: string,
  sectionKind: ItemKind | null,
): { kind: ItemKind; cue: string } | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length < 12) return null;
  if (/^#{1,6}\s/.test(trimmed)) return null;
  if (/^```/.test(trimmed) || /^[-=_*]{3,}$/.test(trimmed)) return null;
  if (/^synthetic demo\b/i.test(trimmed)) return null;

  // 1. Explicit prefixes/tags win immediately.
  if (
    /^(?:[-*+]\s*)?(?:\[?(?:assumption|premise|requirement|fact)\]?|전제|가정|요구사항)\s*[:\-–—]/i.test(
      trimmed,
    )
  ) {
    return { kind: 'Assumption', cue: 'explicit tag' };
  }
  if (/^(?:[-*+]\s*)?(?:\[?(?:decision|policy)\]?|결정|방침)\s*[:\-–—]/i.test(trimmed)) {
    return { kind: 'Decision', cue: 'explicit tag' };
  }
  if (
    /^(?:[-*+]\s*\[\s*[xX ]?\s*\]|[-*+]\s*(?:\[?(?:task|todo|action)\]?|작업|할\s*일)\s*[:\-–—]|(?:\[?(?:task|todo|action)\]?|작업|할\s*일)\s*[:\-–—])/i.test(
      trimmed,
    )
  ) {
    return { kind: 'Task', cue: 'explicit tag' };
  }

  // 2. Section heading context (e.g., ADR "## Context", "## Decision", "## Consequences").
  if (sectionKind && (/^[-*+\d]/.test(trimmed) || trimmed.length >= 24)) {
    return { kind: sectionKind, cue: 'section heading' };
  }

  // 3. Natural-language cues (English + Korean).
  if (
    /\b(?:we will|decided to|will display|will send|must be|shall |policy:|keep |avoid )\b|(?:하기로|결정한다|표시한다|제공한다|적용한다)/i.test(
      trimmed,
    )
  ) {
    return { kind: 'Decision', cue: 'decision phrasing' };
  }
  if (
    /^(?:[-*+]\s*)?(?:build|implement|update|rebuild|migrate|add|create|verify|test|ship|deploy|refactor|fix|prepare|reset)\b|(?:구현|수정|갱신|재생성|작성|검증|배포)/i.test(
      trimmed,
    )
  ) {
    return { kind: 'Task', cue: 'action phrasing' };
  }
  if (
    /\b(?:updates|provides|refreshed|returns|accepts|requires|assumes|depends on|relies on|is limited|only supports)\b|(?:갱신한다|제공한다|반환한다|허용한다|전제로)/i.test(
      trimmed,
    )
  ) {
    return { kind: 'Assumption', cue: 'fact phrasing' };
  }
  return null;
}

interface Segment {
  text: string;
  start: number;
  end: number;
  sectionKind: ItemKind | null;
}

function splitSegments(text: string): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;
  let inFence = false;
  let sectionKind: ItemKind | null = null;
  const lineRegex = /[^\r\n]+/g;
  for (const match of text.matchAll(lineRegex)) {
    const raw = match[0];
    const lineStart = match.index ?? cursor;
    cursor = lineStart + raw.length;
    const trimmed = raw.trim();
    if (trimmed.startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const heading = trimmed.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      sectionKind = headingSectionKind(heading[1]);
      continue;
    }
    const leadingSpaces = raw.length - raw.trimStart().length;
    const trailingSpaces = raw.length - raw.trimEnd().length;
    const start = lineStart + leadingSpaces;
    const end = lineStart + raw.length - trailingSpaces;
    if (end > start) {
      segments.push({ text: text.slice(start, end), start, end, sectionKind });
    }
  }
  return segments;
}

export function scanSourceDocument(
  source: Pick<SourceVersion, 'id' | 'text'>,
  existingItems: readonly Pick<Item, 'id' | 'kind' | 'title' | 'body'>[] = [],
): DocumentScanResult {
  const existingTitles = new Set(existingItems.map((i) => i.title.trim().toLowerCase()));
  const segments = splitSegments(source.text);
  const items: ScannedItemDraft[] = [];
  const seenTitles = new Set<string>();

  for (const seg of segments) {
    const classified = classifySegment(seg.text, seg.sectionKind);
    if (!classified) continue;
    const title = cleanTitle(seg.text);
    const normalized = title.toLowerCase();
    if (!title || title.length < 4) continue;
    if (seenTitles.has(normalized) || existingTitles.has(normalized)) continue;
    if (source.text.slice(seg.start, seg.end) !== seg.text) continue;
    seenTitles.add(normalized);
    items.push({
      tempId: `draft-${items.length + 1}`,
      kind: classified.kind,
      title,
      body: seg.text,
      start: seg.start,
      end: seg.end,
      quote: seg.text,
      cue: classified.cue,
    });
    if (items.length >= 20) break;
  }

  type TargetNode = {
    ref: { kind: 'draft'; tempId: string } | { kind: 'existing'; itemId: string };
    idHint?: string;
    label: string;
    kind: ItemKind;
    words: Set<string>;
    order: number;
  };

  const allTargets: TargetNode[] = [
    ...existingItems.map((item, idx) => ({
      ref: { kind: 'existing' as const, itemId: item.id },
      idHint: item.id,
      label: item.title,
      kind: item.kind,
      words: keywords(`${item.title} ${item.body}`),
      order: -1000 + idx,
    })),
    ...items.map((draft, idx) => ({
      ref: { kind: 'draft' as const, tempId: draft.tempId },
      label: draft.title,
      kind: draft.kind,
      words: keywords(`${draft.title} ${draft.body}`),
      order: idx,
    })),
  ];

  const links: ScannedLinkDraft[] = [];
  const seenEdges = new Set<string>();
  const refKey = (ref: ScannedLinkDraft['fromRef']) =>
    ref.kind === 'draft' ? `d:${ref.tempId}` : `e:${ref.itemId}`;

  const addLink = (
    from: TargetNode,
    to: TargetNode,
    start: number,
    end: number,
    quote: string,
    cue: string,
  ) => {
    const fromKey = refKey(from.ref);
    const toKey = refKey(to.ref);
    if (fromKey === toKey) return;
    const edgeKey = `${fromKey}->${toKey}`;
    if (seenEdges.has(edgeKey)) return;
    if (source.text.slice(start, end) !== quote) return;
    seenEdges.add(edgeKey);
    links.push({
      id: `link-${links.length + 1}`,
      fromRef: from.ref,
      toRef: to.ref,
      fromLabel: from.label,
      toLabel: to.label,
      start,
      end,
      quote,
      cue,
    });
  };

  const explicitDepPattern =
    /(?:depends\s+on|relies\s+on|requires|based\s+on|after|의존|기반)\s*[:\-]?\s*\[?\[?([^\]\n.;)]+)/i;
  const causalPattern =
    /\b(?:because|depends on|relies on|requires|to implement|to support|based on|from the decision|after)\b|(?:때문|의존|기반|구현하기 위해|지원하기 위해)/i;

  for (let i = 0; i < items.length; i++) {
    const draft = items[i];
    const fromNode = allTargets.find(
      (t) => t.ref.kind === 'draft' && t.ref.tempId === draft.tempId,
    )!;
    const explicit = draft.quote.match(explicitDepPattern);
    if (explicit) {
      const targetText = explicit[1].trim().toLowerCase();
      const targetWords = keywords(targetText);
      const matched = allTargets.find((candidate) => {
        if (refKey(candidate.ref) === refKey(fromNode.ref)) return false;
        if (candidate.idHint && targetText.includes(candidate.idHint.toLowerCase())) return true;
        if (targetText.includes(candidate.label.toLowerCase())) return true;
        let overlap = 0;
        for (const w of targetWords) if (candidate.words.has(w)) overlap++;
        return overlap >= 2;
      });
      if (matched) {
        addLink(fromNode, matched, draft.start, draft.end, draft.quote, 'explicit dependency');
        continue;
      }
    }

    if (causalPattern.test(draft.quote)) {
      const clauseIndex = draft.quote.search(causalPattern);
      const clauseText = clauseIndex >= 0 ? draft.quote.slice(clauseIndex) : draft.quote;
      const clauseWords = keywords(clauseText);
      let best: { node: TargetNode; score: number } | undefined;
      for (const candidate of allTargets) {
        if (refKey(candidate.ref) === refKey(fromNode.ref)) continue;
        // Prefer upstream candidates (Assumptions before Decisions before Tasks, or earlier items).
        if (candidate.order > fromNode.order && candidate.kind === 'Task') continue;
        let overlap = 0;
        for (const w of clauseWords) if (candidate.words.has(w)) overlap++;
        if (overlap >= 2 && (!best || overlap > best.score)) {
          best = { node: candidate, score: overlap };
        }
      }
      if (best) {
        addLink(fromNode, best.node, draft.start, draft.end, draft.quote, 'causal phrase');
      }
    }
    if (links.length >= 25) break;
  }

  return { sourceId: source.id, items, links };
}
