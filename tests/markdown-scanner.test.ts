import assert from 'node:assert/strict';
import test from 'node:test';
import { scanSourceDocument } from '../shared/markdown-scanner.js';

test('deterministic Markdown scanner extracts exact UTF-16 quotes across CRLF, ADR sections, and Korean prose', () => {
  const text = [
    '# ADR-012: Notification Delivery',
    '',
    '## Context',
    '- Assumption: Supplier webhook latency stays under 500ms during peak checkout.',
    '',
    '## Decision',
    '- Decision: Display instant confirmation toast because supplier webhook latency stays under 500ms during peak checkout.',
    '',
    '## Tasks',
    '- [ ] Build checkout toast banner (depends on: Display instant confirmation toast)',
    '- 작업: 결제 알림 배너 상태 점검 (기반: Display instant confirmation toast)',
    '',
    '```ts',
    '// Task: fenced code blocks must be ignored',
    '```',
  ].join('\r\n');

  const scan = scanSourceDocument({ id: 'S-1', text }, []);
  assert.equal(scan.items.length, 4);
  assert.deepEqual(
    scan.items.map((i) => i.kind),
    ['Assumption', 'Decision', 'Task', 'Task'],
  );

  // Every extracted item and link must match the exact UTF-16 slice of source.text.
  for (const item of scan.items) {
    assert.equal(text.slice(item.start, item.end), item.quote);
    assert.ok(item.quote.trim().length > 0);
  }
  assert.ok(scan.links.length >= 2);
  for (const link of scan.links) {
    assert.equal(text.slice(link.start, link.end), link.quote);
    assert.notDeepEqual(link.fromRef, link.toRef);
  }
});

test('scanner skips already-existing item titles and links new drafts to existing workspace items', () => {
  const text =
    'Task: Rebuild billing PDF renderer because existing tax policy requires rounded cents.';
  const scan = scanSourceDocument({ id: 'S-2', text }, [
    {
      id: 'I-TAX',
      kind: 'Assumption',
      title: 'Existing tax policy requires rounded cents',
      body: 'Existing tax policy requires rounded cents for every invoice.',
    },
  ]);
  assert.equal(scan.items.length, 1);
  assert.equal(scan.items[0].kind, 'Task');
  assert.equal(scan.links.length, 1);
  assert.deepEqual(scan.links[0].toRef, { kind: 'existing', itemId: 'I-TAX' });
});
