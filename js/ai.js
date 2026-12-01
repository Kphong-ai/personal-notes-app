/**
 * AI Assistant Engine for Personal Notes ("Trợ lý AI Ghi Chú").
 * Works 100% locally out-of-the-box using Vietnamese/English NLP heuristics,
 * and optionally enhances results via Gemini REST API when the user provides an API key.
 */

import { countChecklistStats, extractPlainSnippet } from './markdown.js';

const TOPIC_LEXICON = [
  {
    tag: 'công-việc',
    keywords: ['họp', 'dự án', 'báo cáo', 'nhóm', 'sprint', 'phát hành', 'khách hàng', 'deadline', 'công việc', 'kế hoạch'],
  },
  {
    tag: 'học-tập',
    keywords: ['học', 'ôn tập', 'bài tập', 'khóa học', 'nghiên cứu', 'kiến thức', 'tiếng anh', 'lập trình', 'module', 'code'],
  },
  {
    tag: 'đọc-sách',
    keywords: ['sách', 'tác giả', 'chương', 'trích dẫn', 'đọc sách', 'podcast', 'atomic habits', 'deep work'],
  },
  {
    tag: 'sức-khỏe',
    keywords: ['tập', 'chạy bộ', 'đi bộ', 'ngủ', 'nước', 'dinh dưỡng', 'thể lực', 'giãn cơ', 'sức khỏe', 'yến mạch'],
  },
  {
    tag: 'tài-chính',
    keywords: ['chi tiêu', 'ngân sách', 'tiết kiệm', 'tiền', 'vnđ', 'quỹ', 'thu nhập', 'mua sắm', 'hóa đơn'],
  },
  {
    tag: 'việc-cần-làm',
    keywords: ['việc cần làm', 'ưu tiên', 'hoàn thành', 'chuẩn bị', 'kiểm tra', '- [ ]', '- [x]', 'checklist'],
  },
  {
    tag: 'ý-tưởng',
    keywords: ['ý tưởng', 'thử nghiệm', 'sáng tạo', 'phác thảo', 'mô hình', 'cải tiến'],
  },
  {
    tag: 'nhật-ký',
    keywords: ['biết ơn', 'cảm xúc', 'hôm nay', 'nhật ký', 'tâm trạng', 'cuối ngày', 'gia đình'],
  },
  {
    tag: 'ai',
    keywords: ['trí tuệ nhân tạo', 'ai', 'tóm tắt', 'ngữ nghĩa', 'llm', 'gemini', 'tự động'],
  },
];

const ACTION_VERBS_RE =
  /^(?:cần|phải|nên|hãy|nhớ|sẽ|hoàn thành|chuẩn bị|kiểm tra|gửi|viết|đọc|mua|lập|tạo|rà soát|cập nhật|ôn tập|đặt|liên hệ|chia)\b/i;

function normalizeText(text) {
  return String(text ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_~`>|]/g, ' ')
    .replace(/\[([ xX])\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitSentences(markdown) {
  const cleaned = String(markdown ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')
    .map((line) => line.replace(/^#{1,6}\s+/, '').replace(/^[-*]\s+(?:\[[ xX]\]\s+)?/, '').replace(/^\d+\.\s+/, '').replace(/^>\s?/, '').trim())
    .filter((line) => line.length >= 12);

  const sentences = [];
  for (const block of cleaned) {
    const parts = block.split(/(?<=[.!?])\s+/);
    for (const p of parts) {
      const s = p.trim();
      if (s.length >= 12) sentences.push(s);
    }
  }
  return sentences;
}

/**
 * Local Extractive Summarizer
 */
export function summarizeNoteLocal(title, content) {
  const sentences = splitSentences(content);
  if (!sentences.length) {
    return {
      mode: 'local',
      bullets: ['Ghi chú hiện còn ngắn hoặc chưa có nội dung để tóm tắt.'],
      wordSavedRatio: 0,
    };
  }

  const titleWords = new Set(
    normalizeText(title)
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );

  // Word frequency map
  const freq = new Map();
  for (const s of sentences) {
    for (const w of normalizeText(s).toLowerCase().split(/\s+/)) {
      if (w.length > 2) freq.set(w, (freq.get(w) || 0) + 1);
    }
  }

  const scored = sentences.map((s, idx) => {
    const words = normalizeText(s).toLowerCase().split(/\s+/);
    let score = 0;
    for (const w of words) {
      score += freq.get(w) || 0;
      if (titleWords.has(w)) score += 2.5;
    }
    score = score / Math.max(4, Math.sqrt(words.length));
    if (idx === 0) score *= 1.25;
    if (ACTION_VERBS_RE.test(s)) score *= 1.15;
    return { sentence: s, idx, score };
  });

  const topCount = Math.min(3, scored.length);
  const chosen = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topCount)
    .sort((a, b) => a.idx - b.idx)
    .map((item) => item.sentence);

  const origLen = normalizeText(content).length || 1;
  const sumLen = chosen.join(' ').length;
  const wordSavedRatio = Math.max(0, Math.round((1 - sumLen / origLen) * 100));

  return {
    mode: 'local',
    bullets: chosen,
    wordSavedRatio,
  };
}

/**
 * Local Semantic Tag Suggester
 */
export function suggestTagsLocal(title, content, existingTags = []) {
  const hay = `${title} ${content}`.toLowerCase();
  const existingSet = new Set(existingTags.map((t) => t.toLowerCase()));
  const suggestions = [];

  for (const topic of TOPIC_LEXICON) {
    let hits = 0;
    for (const kw of topic.keywords) {
      if (hay.includes(kw)) hits += 1;
    }
    if (hits > 0 && !existingSet.has(topic.tag)) {
      suggestions.push({ tag: topic.tag, score: hits });
    }
  }

  return suggestions
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((s) => s.tag);
}

/**
 * Extract actionable tasks from prose and convert to `- [ ] ...` items.
 */
export function extractActionItemsLocal(content) {
  const lines = String(content ?? '').replace(/\r\n/g, '\n').split('\n');
  const existingTasks = new Set();
  const candidates = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const taskMatch = trimmed.match(/^[-*]\s+\[[ xX]\]\s+(.+)$/);
    if (taskMatch) {
      existingTasks.add(taskMatch[1].trim().toLowerCase());
      continue;
    }
    const clean = trimmed
      .replace(/^[-*]\s+/, '')
      .replace(/^\d+\.\s+/, '')
      .replace(/^>\s?/, '')
      .trim();
    if (clean.length < 8 || clean.startsWith('#')) continue;

    // Split into sentences in case a paragraph has multiple action sentences
    const parts = clean.split(/(?<=[.!?])\s+/);
    for (const p of parts) {
      const s = p.replace(/[.!?]+$/, '').trim();
      if (s.length < 8) continue;
      if (ACTION_VERBS_RE.test(s) || /\b(?:cần|phải|trước\s+\d{1,2}[:h]|deadline|ưu tiên)\b/i.test(s)) {
        const cleanedTask = s.replace(/^(?:cần|phải|nên|hãy|nhớ)\s+/i, '');
        const capitalized = cleanedTask.charAt(0).toUpperCase() + cleanedTask.slice(1);
        if (!existingTasks.has(capitalized.toLowerCase())) {
          existingTasks.add(capitalized.toLowerCase());
          candidates.push(capitalized);
        }
      }
    }
  }

  return candidates.slice(0, 6);
}

/**
 * Clean & structure raw note text into tidy Markdown.
 */
export function polishMarkdownLocal(title, content) {
  const lines = String(content ?? '').replace(/\r\n/g, '\n').split('\n');
  const formatted = [];
  let prevEmpty = false;

  for (const raw of lines) {
    const line = raw.replace(/\s+$/g, '');
    if (!line.trim()) {
      if (!prevEmpty && formatted.length > 0) {
        formatted.push('');
      }
      prevEmpty = true;
      continue;
    }
    prevEmpty = false;

    // Normalize bullet markers
    if (/^\s*[•●–]\s+/.test(line)) {
      formatted.push(line.replace(/^\s*[•●–]\s+/, '- '));
    } else if (/^\s*\[\s?\]\s+/.test(line)) {
      formatted.push(line.replace(/^\s*\[\s?\]\s+/, '- [ ] '));
    } else {
      formatted.push(line);
    }
  }

  const body = formatted.join('\n').trim();
  if (!body && title) {
    return `## ${title}\n\n- `;
  }
  return body;
}

/**
 * Knowledge Base Q&A across all non-trashed notes.
 */
export function askKnowledgeBaseLocal(question, notes) {
  const q = String(question ?? '').trim().toLowerCase();
  const activeNotes = notes.filter((n) => !n.trashed);

  if (!q) {
    return {
      answer: 'Hãy nhập câu hỏi về ghi chú, công việc hoặc chủ đề bạn muốn AI tổng hợp.',
      matches: [],
    };
  }

  // Special intent: pending tasks / việc cần làm
  if (/(việc cần làm|chưa xong|còn lại|checklist|nhiệm vụ|task|todo)/i.test(q)) {
    const pendingItems = [];
    const matchedNotes = [];
    for (const n of activeNotes) {
      const lines = n.content.split('\n');
      const openTasks = lines
        .map((l) => l.match(/^[-*]\s+\[\s\]\s+(.+)$/))
        .filter(Boolean)
        .map((m) => m[1].trim());
      if (openTasks.length) {
        matchedNotes.push({ id: n.id, title: n.title || 'Không tiêu đề', snippet: `${openTasks.length} việc chưa hoàn thành` });
        openTasks.forEach((t) => pendingItems.push(`- **${n.title}**: ${t}`));
      }
    }

    if (pendingItems.length) {
      return {
        answer: `Tìm thấy **${pendingItems.length} đầu việc chưa hoàn thành** trên ${matchedNotes.length} ghi chú:\n\n${pendingItems.slice(0, 8).join('\n')}`,
        matches: matchedNotes.slice(0, 5),
      };
    }
  }

  // Special intent: summary / timeline / thống kê
  if (/(tổng hợp|thống kê|mấy ngày|bao nhiêu ghi chú|tuần này|chủ đề)/i.test(q)) {
    let totalTasks = 0;
    let doneTasks = 0;
    const tagSet = new Set();
    const daySet = new Set();
    for (const n of activeNotes) {
      const st = countChecklistStats(n.content);
      totalTasks += st.total;
      doneTasks += st.completed;
      n.tags.forEach((t) => tagSet.add(`#${t}`));
      daySet.add(new Date(n.updatedAt).toLocaleDateString('vi-VN'));
    }
    return {
      answer:
        `Kho ghi chú hiện có **${activeNotes.length} ghi chú** trải dài qua **${daySet.size} ngày**.\n` +
        `- Tiến độ việc cần làm: **${doneTasks}/${totalTasks}** mục đã hoàn thành.\n` +
        `- Các chủ đề nổi bật: ${[...tagSet].slice(0, 8).join(', ') || 'Chưa gắn thẻ'}.`,
      matches: activeNotes.slice(0, 4).map((n) => ({
        id: n.id,
        title: n.title || 'Không tiêu đề',
        snippet: extractPlainSnippet(n.content, 85),
      })),
    };
  }

  // Keyword relevance scoring across title, tags, and content
  const tokens = q
    .replace(/[?!.,;:()]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const ranked = activeNotes
    .map((n) => {
      const titleLow = n.title.toLowerCase();
      const bodyLow = n.content.toLowerCase();
      const tagsLow = n.tags.join(' ').toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (titleLow.includes(tok)) score += 4;
        if (tagsLow.includes(tok)) score += 3;
        if (bodyLow.includes(tok)) score += 1.5;
      }
      return { note: n, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  if (!ranked.length) {
    return {
      answer: `Không tìm thấy nội dung khớp trực tiếp với "${question}". Thử hỏi theo từ khóa ngắn hơn (ví dụ: "sách", "tài chính", "việc cần làm", "cuộc họp").`,
      matches: [],
    };
  }

  const summaries = ranked.map(({ note }) => {
    const sum = summarizeNoteLocal(note.title, note.content);
    return `**${note.title || 'Không tiêu đề'}**: ${sum.bullets[0] || extractPlainSnippet(note.content, 95)}`;
  });

  return {
    answer: `Dựa trên **${ranked.length} ghi chú liên quan nhất**:\n\n${summaries.map((s) => `- ${s}`).join('\n')}`,
    matches: ranked.map(({ note }) => ({
      id: note.id,
      title: note.title || 'Không tiêu đề',
      snippet: extractPlainSnippet(note.content, 90),
    })),
  };
}

/**
 * Optional Gemini Cloud Enhancement when user provides an API key.
 */
export async function callGeminiIfConfigured(apiKey, promptText) {
  const key = String(apiKey || '').trim();
  if (!key) return null;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 512 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}`);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}
