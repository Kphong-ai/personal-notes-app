import test from 'node:test';
import assert from 'node:assert/strict';

import {
  renderMarkdown,
  toggleTaskAtLine,
  countChecklistStats,
  extractPlainSnippet,
} from '../js/markdown.js';
import {
  createInitialData,
  normalizeState,
  loadAppState,
  saveAppState,
  filterAndSortNotes,
  collectTagCounts,
  computeActivityStats,
} from '../js/storage.js';
import {
  summarizeNoteLocal,
  suggestTagsLocal,
  extractActionItemsLocal,
  polishMarkdownLocal,
  askKnowledgeBaseLocal,
} from '../js/ai.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
  };
}

test('renderMarkdown escapes HTML and renders headings, lists, and checkboxes safely', () => {
  const md = `## Tiêu đề\n<script>alert(1)</script>\n- [ ] Việc 1\n- [x] Việc 2\n[link](javascript:alert(1))`;
  const html = renderMarkdown(md);

  assert.match(html, /<h2>Tiêu đề<\/h2>/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /class="task-checkbox" data-line-index="2"/);
  assert.match(html, /class="task-checkbox" data-line-index="3" checked/);
  assert.match(html, /href="#"/);
});

test('toggleTaskAtLine toggles checkbox state at the specified line index', () => {
  const md = `# List\n- [ ] Mua sữa\n- [x] Đọc sách`;
  const toggled = toggleTaskAtLine(md, 1);
  assert.equal(toggled, `# List\n- [x] Mua sữa\n- [x] Đọc sách`);
  const untoggled = toggleTaskAtLine(toggled, 2);
  assert.equal(untoggled, `# List\n- [x] Mua sữa\n- [ ] Đọc sách`);
});

test('countChecklistStats and extractPlainSnippet work accurately', () => {
  const md = `## Kế hoạch\n- [x] Xong 1\n- [ ] Chưa xong\n- [X] Xong 2`;
  assert.deepEqual(countChecklistStats(md), { total: 3, completed: 2 });
  const snippet = extractPlainSnippet(md, 40);
  assert.ok(snippet.includes('Kế hoạch'));
});

test('initial seed dataset satisfies >= 10 meaningful notes and >= 5 days span', () => {
  const initial = createInitialData(1_764_576_000_000);
  assert.ok(initial.notes.length >= 10, `Expected >= 10 notes, got ${initial.notes.length}`);

  const stats = computeActivityStats(initial.notes);
  assert.equal(stats.totalNotes, initial.notes.length);
  assert.ok(stats.distinctDays >= 5, `Expected >= 5 distinct days, got ${stats.distinctDays}`);
  assert.ok(stats.spanDays >= 5, `Expected >= 5 days span, got ${stats.spanDays}`);
});

test('storage persistence, filtering, sorting, and tag counts', () => {
  const storage = createMemoryStorage();
  const initial = createInitialData(1_764_576_000_000);
  assert.equal(saveAppState(initial, storage), true);

  const loaded = loadAppState(storage);
  assert.equal(loaded.notes.length, initial.notes.length);
  assert.equal(loaded.folders.length, initial.folders.length);

  const pinnedOnly = filterAndSortNotes(loaded.notes, { view: 'pinned' });
  assert.ok(pinnedOnly.every((n) => n.pinned && !n.trashed));

  const searchResult = filterAndSortNotes(loaded.notes, { query: '#đọc-sách' });
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].id, 'note_reading_atomic');

  const tagCounts = collectTagCounts(loaded.notes);
  assert.ok(tagCounts.some((t) => t.name === 'hướng-dẫn' && t.count === 1));

  const normalized = normalizeState({
    theme: 'dark',
    notes: [{ id: 'n1', title: 'Test', tags: ['Work', 'work'] }],
    folders: [{ id: 'f1', name: 'F1' }],
  });
  assert.equal(normalized.theme, 'dark');
  assert.deepEqual(normalized.notes[0].tags, ['work']);
});

test('AI assistant functions summarize, suggest tags, extract tasks, polish, and answer Q&A', () => {
  const title = 'Kế hoạch học lập trình và họp dự án';
  const body = `• Cần hoàn thành báo cáo sprint trước thứ Năm.\n• Phải ôn tập kiến thức javascript và đọc sách mới.\n[ ] Chuẩn bị slide demo 5 phút.`;

  const summary = summarizeNoteLocal(title, body);
  assert.ok(summary.bullets.length >= 1);

  const tags = suggestTagsLocal(title, body, []);
  assert.ok(tags.includes('công-việc'));
  assert.ok(tags.includes('học-tập'));

  const tasks = extractActionItemsLocal(body);
  assert.ok(tasks.length >= 2);
  assert.ok(tasks.some((t) => t.toLowerCase().includes('báo cáo sprint')));

  const polished = polishMarkdownLocal(title, body);
  assert.match(polished, /^- Cần hoàn thành/m);
  assert.match(polished, /^- \[ \] Chuẩn bị slide/m);

  const initial = createInitialData(1_764_576_000_000);
  const qaTasks = askKnowledgeBaseLocal('Những việc cần làm nào chưa xong?', initial.notes);
  assert.ok(qaTasks.matches.length >= 1);
  assert.match(qaTasks.answer, /chưa hoàn thành/);

  const qaStats = askKnowledgeBaseLocal('Thống kê tổng hợp 7 ngày qua', initial.notes);
  assert.match(qaStats.answer, /12 ghi chú/);
});
