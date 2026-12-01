/**
 * Safe Markdown renderer & interactive checklist utilities.
 * Pure ES module compatible with both browser and Node.js tests.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(url) {
  const trimmed = url.trim();
  if (/^(https?:|mailto:|tel:|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return '#';
}

function formatInline(rawText) {
  let text = escapeHtml(rawText);

  // Protect inline code spans first
  const codeTokens = [];
  text = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${code}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // Links [label](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const safeHref = escapeHtml(sanitizeUrl(href));
    return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Bold, italic, strikethrough
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // Restore inline code tokens
  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)]);
  return text;
}

const TASK_RE = /^[-*]\s+\[([ xX])\]\s+(.*)$/;
const UL_RE = /^[-*]\s+(.*)$/;
const OL_RE = /^\d+\.\s+(.*)$/;
const HEADING_RE = /^(#{1,3})\s+(.*)$/;

/**
 * Render Markdown text into sanitized HTML.
 * Checklist items include `data-line-index` for direct toggling in preview.
 */
export function renderMarkdown(markdown) {
  const source = String(markdown ?? '').replace(/\r\n/g, '\n');
  if (!source.trim()) {
    return '<p class="preview-empty"><em>Chưa có nội dung. Hãy bắt đầu viết...</em></p>';
  }

  const lines = source.split('\n');
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = escapeHtml(line.trim().slice(3).trim());
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(escapeHtml(lines[i]));
        i += 1;
      }
      i += 1;
      const langAttr = lang ? ` data-lang="${lang}"` : '';
      html.push(`<pre><code${langAttr}>${codeLines.join('\n')}</code></pre>`);
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^\s*(?:---|\*\*\*|___)\s*$/.test(line)) {
      html.push('<hr />');
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = line.match(HEADING_RE);
    if (headingMatch) {
      const level = headingMatch[1].length;
      html.push(`<h${level}>${formatInline(headingMatch[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quoteLines.push(formatInline(lines[i].replace(/^\s*>\s?/, '')));
        i += 1;
      }
      html.push(`<blockquote>${quoteLines.join('<br />')}</blockquote>`);
      continue;
    }

    // Simple pipe table (header + separator + rows)
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const parseRow = (rowStr) =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => formatInline(cell.trim()));

      const headers = parseRow(line);
      i += 2; // skip header & divider
      const bodyRows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        bodyRows.push(parseRow(lines[i]));
        i += 1;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>`;
      const tbody = bodyRows.length
        ? `<tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`
        : '';
      html.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // Task list
    if (TASK_RE.test(line)) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(TASK_RE);
        if (!m) break;
        const checked = m[1].toLowerCase() === 'x';
        items.push(
          `<li class="task-item${checked ? ' is-checked' : ''}">` +
            `<input type="checkbox" class="task-checkbox" data-line-index="${i}"${checked ? ' checked' : ''} />` +
            `<span class="task-text">${formatInline(m[2])}</span>` +
          `</li>`
        );
        i += 1;
      }
      html.push(`<ul class="task-list">${items.join('')}</ul>`);
      continue;
    }

    // Unordered list
    if (UL_RE.test(line)) {
      const items = [];
      while (i < lines.length) {
        if (TASK_RE.test(lines[i])) break;
        const m = lines[i].match(UL_RE);
        if (!m) break;
        items.push(`<li>${formatInline(m[1])}</li>`);
        i += 1;
      }
      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (OL_RE.test(line)) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(OL_RE);
        if (!m) break;
        items.push(`<li>${formatInline(m[1])}</li>`);
        i += 1;
      }
      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !HEADING_RE.test(lines[i]) &&
      !lines[i].trimStart().startsWith('>') &&
      !TASK_RE.test(lines[i]) &&
      !UL_RE.test(lines[i]) &&
      !OL_RE.test(lines[i]) &&
      !/^\s*(?:---|\*\*\*|___)\s*$/.test(lines[i])
    ) {
      paraLines.push(formatInline(lines[i]));
      i += 1;
    }
    html.push(`<p>${paraLines.join('<br />')}</p>`);
  }

  return html.join('\n');
}

/**
 * Toggle a markdown checkbox `- [ ]` / `- [x]` at a specific 0-based line index.
 */
export function toggleTaskAtLine(markdown, lineIndex) {
  const lines = String(markdown ?? '').replace(/\r\n/g, '\n').split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return markdown;
  const match = lines[lineIndex].match(/^([-*]\s+\[)([ xX])(\]\s+.*)$/);
  if (!match) return markdown;
  const nextState = match[2].toLowerCase() === 'x' ? ' ' : 'x';
  lines[lineIndex] = `${match[1]}${nextState}${match[3]}`;
  return lines.join('\n');
}

/**
 * Count total and completed checklist items in a note.
 */
export function countChecklistStats(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n/g, '\n').split('\n');
  let total = 0;
  let completed = 0;
  for (const line of lines) {
    const m = line.match(TASK_RE);
    if (m) {
      total += 1;
      if (m[1].toLowerCase() === 'x') completed += 1;
    }
  }
  return { total, completed };
}

/**
 * Create a clean plain-text preview snippet from Markdown content.
 */
export function extractPlainSnippet(markdown, maxLen = 120) {
  const plain = String(markdown ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[-*]\s+\[[ xX]\]\s+/gm, '☐ ')
    .replace(/^[-*]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/[*_~`]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (!plain) return 'Ghi chú trống...';
  return plain.length > maxLen ? `${plain.slice(0, maxLen).trim()}…` : plain;
}
