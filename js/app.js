import {
  renderMarkdown,
  toggleTaskAtLine,
  countChecklistStats,
  extractPlainSnippet,
  escapeHtml,
} from './markdown.js';
import {
  NOTE_ACCENTS,
  FOLDER_COLORS,
  generateId,
  getTemplateContent,
  loadAppState,
  saveAppState,
  normalizeState,
  filterAndSortNotes,
  collectTagCounts,
  computeActivityStats,
} from './storage.js';
import {
  summarizeNoteLocal,
  suggestTagsLocal,
  extractActionItemsLocal,
  polishMarkdownLocal,
  askKnowledgeBaseLocal,
  callGeminiIfConfigured,
} from './ai.js';

const state = loadAppState();

const ui = {
  view: 'all', // 'all' | 'pinned' | 'favorites' | 'tasks' | 'trash' | 'folder'
  folderId: null,
  activeTag: null,
  query: '',
  sortBy: 'updatedDesc',
  activeNoteId: null,
  editingFolderId: null,
  modalFolderColor: FOLDER_COLORS[0],
};

// DOM Elements
const el = {
  appShell: document.getElementById('appShell'),
  sidebarBackdrop: document.getElementById('sidebarBackdrop'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  newNoteBtn: document.getElementById('newNoteBtn'),
  openAiSidebarBtn: document.getElementById('openAiSidebarBtn'),
  openAiTopbarBtn: document.getElementById('openAiTopbarBtn'),
  activityStatsBadge: document.getElementById('activityStatsBadge'),
  quickFilterList: document.getElementById('quickFilterList'),
  folderList: document.getElementById('folderList'),
  addFolderBtn: document.getElementById('addFolderBtn'),
  sidebarTagList: document.getElementById('sidebarTagList'),
  clearTagFilterBtn: document.getElementById('clearTagFilterBtn'),
  exportAllBtn: document.getElementById('exportAllBtn'),
  importJsonInput: document.getElementById('importJsonInput'),

  mobileMenuBtn: document.getElementById('mobileMenuBtn'),
  currentViewTitle: document.getElementById('currentViewTitle'),
  currentViewCount: document.getElementById('currentViewCount'),
  templateMenuBtn: document.getElementById('templateMenuBtn'),
  templateMenu: document.getElementById('templateMenu'),
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  sortSelect: document.getElementById('sortSelect'),
  emptyTrashBtn: document.getElementById('emptyTrashBtn'),
  notesListContainer: document.getElementById('notesListContainer'),

  emptyEditorState: document.getElementById('emptyEditorState'),
  emptyCreateBtn: document.getElementById('emptyCreateBtn'),
  editorWorkspace: document.getElementById('editorWorkspace'),
  trashBanner: document.getElementById('trashBanner'),
  restoreNoteBtn: document.getElementById('restoreNoteBtn'),
  deleteForeverBtn: document.getElementById('deleteForeverBtn'),
  backToListBtn: document.getElementById('backToListBtn'),
  noteFolderSelect: document.getElementById('noteFolderSelect'),
  noteColorPicker: document.getElementById('noteColorPicker'),
  modeButtons: document.querySelectorAll('.mode-btn'),
  pinNoteBtn: document.getElementById('pinNoteBtn'),
  favNoteBtn: document.getElementById('favNoteBtn'),
  duplicateNoteBtn: document.getElementById('duplicateNoteBtn'),
  exportNoteMdBtn: document.getElementById('exportNoteMdBtn'),
  trashNoteBtn: document.getElementById('trashNoteBtn'),

  noteTitleInput: document.getElementById('noteTitleInput'),
  noteTagsPills: document.getElementById('noteTagsPills'),
  tagInput: document.getElementById('tagInput'),
  existingTagsList: document.getElementById('existingTagsList'),
  formatToolbar: document.getElementById('formatToolbar'),
  editorBodyContainer: document.getElementById('editorBodyContainer'),
  noteBodyInput: document.getElementById('noteBodyInput'),
  notePreview: document.getElementById('notePreview'),

  saveStatus: document.getElementById('saveStatus'),
  wordCountLabel: document.getElementById('wordCountLabel'),
  charCountLabel: document.getElementById('charCountLabel'),
  checklistDot: document.getElementById('checklistDot'),
  checklistProgressLabel: document.getElementById('checklistProgressLabel'),
  timestampsLabel: document.getElementById('timestampsLabel'),

  folderModal: document.getElementById('folderModal'),
  folderModalTitle: document.getElementById('folderModalTitle'),
  folderForm: document.getElementById('folderForm'),
  folderNameInput: document.getElementById('folderNameInput'),
  folderColorOptions: document.getElementById('folderColorOptions'),
  closeFolderModalBtn: document.getElementById('closeFolderModalBtn'),
  cancelFolderModalBtn: document.getElementById('cancelFolderModalBtn'),

  aiDrawer: document.getElementById('aiDrawer'),
  aiEngineBadge: document.getElementById('aiEngineBadge'),
  closeAiDrawerBtn: document.getElementById('closeAiDrawerBtn'),
  aiSummarizeBtn: document.getElementById('aiSummarizeBtn'),
  aiSuggestTagsBtn: document.getElementById('aiSuggestTagsBtn'),
  aiExtractTasksBtn: document.getElementById('aiExtractTasksBtn'),
  aiPolishBtn: document.getElementById('aiPolishBtn'),
  aiNoteResultBox: document.getElementById('aiNoteResultBox'),
  aiQuickPrompts: document.getElementById('aiQuickPrompts'),
  aiQaForm: document.getElementById('aiQaForm'),
  aiQuestionInput: document.getElementById('aiQuestionInput'),
  aiQaOutput: document.getElementById('aiQaOutput'),
  aiApiKeyInput: document.getElementById('aiApiKeyInput'),
  saveAiKeyBtn: document.getElementById('saveAiKeyBtn'),

  toastContainer: document.getElementById('toastContainer'),
};

let saveTimer = null;

function persist(immediate = false) {
  el.saveStatus.textContent = 'Đang lưu...';
  if (saveTimer) clearTimeout(saveTimer);
  const runSave = () => {
    saveAppState(state);
    el.saveStatus.textContent = 'Đã lưu';
  };
  if (immediate) {
    runSave();
  } else {
    saveTimer = setTimeout(runSave, 180);
  }
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  el.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 2600);
}

function formatRelativeTime(ts) {
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'Vừa xong';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)} phút trước`;
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)} giờ trước`;
  return new Date(ts).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatExactTime(ts) {
  return new Date(ts).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function getActiveNote() {
  return state.notes.find((n) => n.id === ui.activeNoteId) || null;
}

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
}

function applyEditorMode(mode) {
  state.editorMode = ['edit', 'split', 'preview'].includes(mode) ? mode : 'split';
  el.editorBodyContainer.classList.remove('mode-edit', 'mode-split', 'mode-preview');
  el.editorBodyContainer.classList.add(`mode-${state.editorMode}`);
  el.modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.editorMode);
  });
  el.formatToolbar.classList.toggle('hidden', state.editorMode === 'preview');
}

function getFilteredNotes() {
  return filterAndSortNotes(state.notes, {
    view: ui.view,
    folderId: ui.folderId,
    tag: ui.activeTag,
    query: ui.query,
    sortBy: ui.sortBy,
  });
}

function renderSidebar() {
  const activeNotes = state.notes.filter((n) => !n.trashed);
  const actStats = computeActivityStats(state.notes);
  el.activityStatsBadge.textContent = `📅 ${actStats.totalNotes} ghi chú • ${actStats.spanDays} ngày (${actStats.distinctDays} ngày có ghi)`;
  const quickFilters = [
    { id: 'all', label: 'Tất cả ghi chú', icon: '📄', count: activeNotes.length },
    { id: 'pinned', label: 'Đã ghim', icon: '📌', count: activeNotes.filter((n) => n.pinned).length },
    { id: 'favorites', label: 'Yêu thích', icon: '⭐', count: activeNotes.filter((n) => n.favorite).length },
    {
      id: 'tasks',
      label: 'Có việc cần làm',
      icon: '☑️',
      count: activeNotes.filter((n) => countChecklistStats(n.content).total > 0).length,
    },
    { id: 'trash', label: 'Thùng rác', icon: '🗑️', count: state.notes.filter((n) => n.trashed).length },
  ];

  el.quickFilterList.innerHTML = quickFilters
    .map(
      (item) => `
      <li class="nav-item-row ${ui.view === item.id ? 'active' : ''}">
        <button class="nav-item-btn" type="button" data-view="${item.id}">
          <span>${item.icon}</span>
          <span class="nav-item-label">${item.label}</span>
          <span class="nav-count">${item.count}</span>
        </button>
      </li>`
    )
    .join('');

  el.folderList.innerHTML = state.folders
    .map((folder) => {
      const count = activeNotes.filter((n) => n.folderId === folder.id).length;
      const isActive = ui.view === 'folder' && ui.folderId === folder.id;
      return `
        <li class="nav-item-row ${isActive ? 'active' : ''}">
          <button class="nav-item-btn" type="button" data-folder-id="${escapeHtml(folder.id)}">
            <span class="folder-dot" style="background:${escapeHtml(folder.color)}"></span>
            <span class="nav-item-label">${escapeHtml(folder.name)}</span>
            <span class="nav-count">${count}</span>
          </button>
          <div class="folder-actions">
            <button class="icon-btn-sm" type="button" data-edit-folder="${escapeHtml(folder.id)}" title="Đổi tên thư mục">✎</button>
            ${
              state.folders.length > 1
                ? `<button class="icon-btn-sm" type="button" data-delete-folder="${escapeHtml(folder.id)}" title="Xóa thư mục">✕</button>`
                : ''
            }
          </div>
        </li>`;
    })
    .join('');

  const tagCounts = collectTagCounts(state.notes);
  el.clearTagFilterBtn.classList.toggle('hidden', !ui.activeTag);
  if (!tagCounts.length) {
    el.sidebarTagList.innerHTML = '<span style="font-size:12px;color:var(--text-muted);padding:2px">Chưa có thẻ nào</span>';
  } else {
    el.sidebarTagList.innerHTML = tagCounts
      .map(
        ({ name, count }) => `
        <button
          type="button"
          class="sidebar-tag-chip ${ui.activeTag === name ? 'active' : ''}"
          data-tag="${escapeHtml(name)}"
        >#${escapeHtml(name)} <span>(${count})</span></button>`
      )
      .join('');
  }

  el.existingTagsList.innerHTML = tagCounts
    .map(({ name }) => `<option value="${escapeHtml(name)}"></option>`)
    .join('');
}

function getViewHeading() {
  if (ui.activeTag) return `Thẻ #${ui.activeTag}`;
  switch (ui.view) {
    case 'pinned':
      return 'Ghi chú đã ghim';
    case 'favorites':
      return 'Ghi chú yêu thích';
    case 'tasks':
      return 'Danh sách việc cần làm';
    case 'trash':
      return 'Thùng rác';
    case 'folder': {
      const f = state.folders.find((item) => item.id === ui.folderId);
      return f ? f.name : 'Thư mục';
    }
    default:
      return 'Tất cả ghi chú';
  }
}

function renderNotesList() {
  const list = getFilteredNotes();
  el.currentViewTitle.textContent = getViewHeading();
  el.currentViewCount.textContent = `${list.length} ghi chú`;

  const trashCount = state.notes.filter((n) => n.trashed).length;
  el.emptyTrashBtn.classList.toggle('hidden', ui.view !== 'trash' || trashCount === 0);

  if (!list.length) {
    el.notesListContainer.innerHTML = `
      <div class="empty-list-msg">
        ${
          ui.query || ui.activeTag
            ? 'Không tìm thấy ghi chú phù hợp với từ khóa hoặc thẻ đang lọc.'
            : ui.view === 'trash'
              ? 'Thùng rác đang trống.'
              : 'Chưa có ghi chú nào ở mục này. Nhấn <strong>Ghi chú mới</strong> để bắt đầu!'
        }
      </div>`;
    return;
  }

  // Ensure activeNoteId belongs to visible list if possible
  if (!list.some((n) => n.id === ui.activeNoteId)) {
    ui.activeNoteId = list[0].id;
  }

  const folderMap = new Map(state.folders.map((f) => [f.id, f]));
  const pinnedNotes = ui.view !== 'trash' ? list.filter((n) => n.pinned) : [];
  const normalNotes = ui.view !== 'trash' ? list.filter((n) => !n.pinned) : list;

  const renderCard = (note) => {
    const folder = folderMap.get(note.folderId);
    const stats = countChecklistStats(note.content);
    const badges = [];
    if (note.pinned) badges.push('<span title="Đã ghim">📌</span>');
    if (note.favorite) badges.push('<span title="Yêu thích">⭐</span>');

    const tagsHtml = note.tags
      .slice(0, 3)
      .map((t) => `<span class="mini-tag">#${escapeHtml(t)}</span>`)
      .join('');

    const checklistBadge =
      stats.total > 0 ? `<span class="mini-tag">☑ ${stats.completed}/${stats.total}</span>` : '';

    return `
      <article
        class="note-card ${note.id === ui.activeNoteId ? 'active' : ''}"
        data-note-id="${escapeHtml(note.id)}"
        data-accent="${escapeHtml(note.accent || 'default')}"
        tabindex="0"
      >
        <div class="note-card-top">
          <div class="note-card-title">${escapeHtml(note.title.trim() || 'Ghi chú không tiêu đề')}</div>
          <div class="note-card-badges">${badges.join('')}</div>
        </div>
        <div class="note-card-snippet">${escapeHtml(extractPlainSnippet(note.content, 110))}</div>
        <div class="note-card-meta">
          <div class="note-card-tags">
            ${folder ? `<span class="mini-tag" style="border-left:3px solid ${escapeHtml(folder.color)}">${escapeHtml(folder.name)}</span>` : ''}
            ${checklistBadge}
            ${tagsHtml}
          </div>
          <span>${formatRelativeTime(note.updatedAt)}</span>
        </div>
      </article>`;
  };

  const parts = [];
  if (pinnedNotes.length) {
    parts.push('<div class="list-group-label">Đã ghim</div>');
    parts.push(pinnedNotes.map(renderCard).join(''));
    if (normalNotes.length) {
      parts.push('<div class="list-group-label">Khác</div>');
    }
  }
  parts.push(normalNotes.map(renderCard).join(''));

  el.notesListContainer.innerHTML = parts.join('');
}

function renderEditor() {
  const note = getActiveNote();
  const hasNote = Boolean(note);

  el.emptyEditorState.classList.toggle('hidden', hasNote);
  el.editorWorkspace.classList.toggle('hidden', !hasNote);
  if (!note) return;

  el.trashBanner.classList.toggle('hidden', !note.trashed);

  // Folder selector
  el.noteFolderSelect.innerHTML = state.folders
    .map(
      (f) =>
        `<option value="${escapeHtml(f.id)}" ${f.id === note.folderId ? 'selected' : ''}>${escapeHtml(f.name)}</option>`
    )
    .join('');

  // Accent swatches
  el.noteColorPicker.innerHTML = NOTE_ACCENTS.map(
    (a) => `
      <button
        type="button"
        class="color-swatch ${note.accent === a.id ? 'active' : ''}"
        data-accent-choice="${a.id}"
        title="Màu nhấn: ${a.label}"
        aria-label="Màu nhấn ${a.label}"
        style="background:${a.swatch === 'transparent' ? 'var(--bg-elevated)' : a.swatch}"
      ></button>`
  ).join('');

  el.pinNoteBtn.classList.toggle('is-active', note.pinned);
  el.favNoteBtn.classList.toggle('is-star-active', note.favorite);
  el.trashNoteBtn.classList.toggle('hidden', note.trashed);

  if (el.noteTitleInput.value !== note.title) {
    el.noteTitleInput.value = note.title;
  }
  if (el.noteBodyInput.value !== note.content) {
    el.noteBodyInput.value = note.content;
  }

  el.noteTitleInput.disabled = note.trashed;
  el.noteBodyInput.disabled = note.trashed;
  el.tagInput.disabled = note.trashed;
  el.noteFolderSelect.disabled = note.trashed;

  renderNoteTags(note);
  renderPreviewAndStats(note);
}

function renderNoteTags(note) {
  el.noteTagsPills.innerHTML = note.tags
    .map(
      (tag) => `
      <span class="tag-pill">
        #${escapeHtml(tag)}
        ${
          note.trashed
            ? ''
            : `<button class="tag-pill-remove" type="button" data-remove-tag="${escapeHtml(tag)}" aria-label="Xóa thẻ ${escapeHtml(tag)}">✕</button>`
        }
      </span>`
    )
    .join('');
}

function renderPreviewAndStats(note) {
  el.notePreview.innerHTML = renderMarkdown(note.content);

  const trimmed = note.content.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = note.content.length;
  el.wordCountLabel.textContent = `${words} từ`;
  el.charCountLabel.textContent = `${chars} ký tự`;

  const stats = countChecklistStats(note.content);
  const showChecklist = stats.total > 0;
  el.checklistDot.classList.toggle('hidden', !showChecklist);
  el.checklistProgressLabel.classList.toggle('hidden', !showChecklist);
  if (showChecklist) {
    el.checklistProgressLabel.textContent = `${stats.completed}/${stats.total} hoàn thành`;
  }

  el.timestampsLabel.textContent = `Cập nhật: ${formatExactTime(note.updatedAt)}`;
}

function renderAll() {
  renderSidebar();
  renderNotesList();
  renderEditor();
}

function createNewNote(templateKey = 'blank') {
  const tpl = getTemplateContent(templateKey);
  const targetFolderId =
    ui.view === 'folder' && ui.folderId
      ? ui.folderId
      : state.folders[0]?.id ?? null;

  if (ui.view === 'trash') {
    ui.view = 'all';
    ui.folderId = null;
  }

  const now = Date.now();
  const newNote = {
    id: generateId('note'),
    title: tpl.title,
    content: tpl.content,
    folderId: targetFolderId,
    tags: ui.activeTag ? [...new Set([...tpl.tags, ui.activeTag])] : tpl.tags,
    pinned: ui.view === 'pinned',
    favorite: ui.view === 'favorites',
    accent: tpl.accent,
    trashed: false,
    createdAt: now,
    updatedAt: now,
  };

  state.notes.unshift(newNote);
  ui.activeNoteId = newNote.id;
  persist(true);
  renderAll();
  el.appShell.classList.add('mobile-editor-open');
  el.noteTitleInput.focus();
}

function applyMarkdownFormat(fmt) {
  const note = getActiveNote();
  if (!note || note.trashed) return;

  const textarea = el.noteBodyInput;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const value = textarea.value;
  const selected = value.slice(start, end);

  let replacement = '';
  let cursorOffset = 0;

  const insertAtLineStart = (prefix) => {
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const before = value.slice(0, lineStart);
    const after = value.slice(lineStart);
    textarea.value = `${before}${prefix}${after}`;
    const nextPos = start + prefix.length;
    textarea.setSelectionRange(nextPos, nextPos);
    return true;
  };

  switch (fmt) {
    case 'h2':
      insertAtLineStart('## ');
      break;
    case 'h3':
      insertAtLineStart('### ');
      break;
    case 'ul':
      insertAtLineStart('- ');
      break;
    case 'ol':
      insertAtLineStart('1. ');
      break;
    case 'todo':
      insertAtLineStart('- [ ] ');
      break;
    case 'quote':
      insertAtLineStart('> ');
      break;
    case 'bold':
      replacement = `**${selected || 'chữ đậm'}**`;
      cursorOffset = selected ? replacement.length : 2;
      break;
    case 'italic':
      replacement = `*${selected || 'chữ nghiêng'}*`;
      cursorOffset = selected ? replacement.length : 1;
      break;
    case 'strike':
      replacement = `~~${selected || 'gạch ngang'}~~`;
      cursorOffset = selected ? replacement.length : 2;
      break;
    case 'code':
      replacement = `\`${selected || 'code'}\``;
      cursorOffset = selected ? replacement.length : 1;
      break;
    case 'codeblock':
      replacement = `\n\`\`\`\n${selected || 'nội dung mã'}\n\`\`\`\n`;
      cursorOffset = 5;
      break;
    case 'hr':
      replacement = `\n---\n`;
      cursorOffset = replacement.length;
      break;
    default:
      return;
  }

  if (replacement) {
    textarea.value = value.slice(0, start) + replacement + value.slice(end);
    const pos = start + cursorOffset;
    textarea.setSelectionRange(pos, selected ? pos : pos + (replacement.length - cursorOffset * 2));
  }

  note.content = textarea.value;
  note.updatedAt = Date.now();
  persist();
  renderPreviewAndStats(note);
  renderNotesList();
  textarea.focus();
}

function openFolderModal(folder = null) {
  ui.editingFolderId = folder ? folder.id : null;
  el.folderModalTitle.textContent = folder ? 'Chỉnh sửa thư mục' : 'Tạo thư mục mới';
  el.folderNameInput.value = folder ? folder.name : '';
  ui.modalFolderColor = folder ? folder.color : FOLDER_COLORS[0];

  el.folderColorOptions.innerHTML = FOLDER_COLORS.map(
    (c) => `
      <button
        type="button"
        class="folder-color-swatch ${ui.modalFolderColor === c ? 'active' : ''}"
        data-folder-color="${c}"
        style="background:${c}"
        aria-label="Chọn màu ${c}"
      ></button>`
  ).join('');

  el.folderModal.classList.remove('hidden');
  el.folderNameInput.focus();
}

function closeFolderModal() {
  el.folderModal.classList.add('hidden');
  ui.editingFolderId = null;
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Event Listeners
function bindEvents() {
  el.themeToggleBtn.addEventListener('click', () => {
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
    persist(true);
  });

  el.newNoteBtn.addEventListener('click', () => createNewNote('blank'));
  el.emptyCreateBtn.addEventListener('click', () => createNewNote('blank'));

  el.mobileMenuBtn.addEventListener('click', () => {
    el.appShell.classList.toggle('sidebar-open');
  });

  el.sidebarBackdrop.addEventListener('click', () => {
    el.appShell.classList.remove('sidebar-open');
  });

  el.backToListBtn.addEventListener('click', () => {
    el.appShell.classList.remove('mobile-editor-open');
  });

  // Quick filter clicks
  el.quickFilterList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-view]');
    if (!btn) return;
    ui.view = btn.dataset.view;
    ui.folderId = null;
    ui.activeTag = null;
    el.appShell.classList.remove('sidebar-open');
    renderAll();
  });

  // Folder list clicks & actions
  el.folderList.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit-folder]');
    if (editBtn) {
      const folder = state.folders.find((f) => f.id === editBtn.dataset.editFolder);
      if (folder) openFolderModal(folder);
      return;
    }

    const delBtn = e.target.closest('[data-delete-folder]');
    if (delBtn) {
      const id = delBtn.dataset.deleteFolder;
      if (state.folders.length <= 1) return;
      const folder = state.folders.find((f) => f.id === id);
      const fallbackId = state.folders.find((f) => f.id !== id)?.id;
      state.folders = state.folders.filter((f) => f.id !== id);
      state.notes.forEach((n) => {
        if (n.folderId === id) n.folderId = fallbackId;
      });
      if (ui.folderId === id) {
        ui.view = 'all';
        ui.folderId = null;
      }
      persist(true);
      renderAll();
      showToast(`Đã xóa thư mục "${folder?.name || ''}"`);
      return;
    }

    const folderBtn = e.target.closest('[data-folder-id]');
    if (folderBtn) {
      ui.view = 'folder';
      ui.folderId = folderBtn.dataset.folderId;
      ui.activeTag = null;
      el.appShell.classList.remove('sidebar-open');
      renderAll();
    }
  });

  // Sidebar tags
  el.sidebarTagList.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-tag]');
    if (!chip) return;
    const tag = chip.dataset.tag;
    ui.activeTag = ui.activeTag === tag ? null : tag;
    if (ui.view === 'trash') ui.view = 'all';
    el.appShell.classList.remove('sidebar-open');
    renderAll();
  });

  el.clearTagFilterBtn.addEventListener('click', () => {
    ui.activeTag = null;
    renderAll();
  });

  // Template menu
  el.templateMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    el.templateMenu.classList.toggle('hidden');
  });

  el.templateMenu.addEventListener('click', (e) => {
    const item = e.target.closest('[data-template]');
    if (!item) return;
    el.templateMenu.classList.add('hidden');
    createNewNote(item.dataset.template);
  });

  document.addEventListener('click', (e) => {
    if (!el.templateMenu.contains(e.target) && e.target !== el.templateMenuBtn) {
      el.templateMenu.classList.add('hidden');
    }
  });

  // Search & sort
  el.searchInput.addEventListener('input', () => {
    ui.query = el.searchInput.value;
    el.clearSearchBtn.classList.toggle('hidden', !ui.query);
    renderNotesList();
    renderEditor();
  });

  el.clearSearchBtn.addEventListener('click', () => {
    ui.query = '';
    el.searchInput.value = '';
    el.clearSearchBtn.classList.add('hidden');
    renderNotesList();
    renderEditor();
    el.searchInput.focus();
  });

  el.sortSelect.addEventListener('change', () => {
    ui.sortBy = el.sortSelect.value;
    renderNotesList();
  });

  // Empty trash
  el.emptyTrashBtn.addEventListener('click', () => {
    const trashCount = state.notes.filter((n) => n.trashed).length;
    if (!trashCount) return;
    state.notes = state.notes.filter((n) => !n.trashed);
    ui.activeNoteId = null;
    persist(true);
    renderAll();
    showToast(`Đã dọn sạch ${trashCount} ghi chú trong thùng rác`);
  });

  // Select note from list
  el.notesListContainer.addEventListener('click', (e) => {
    const card = e.target.closest('[data-note-id]');
    if (!card) return;
    ui.activeNoteId = card.dataset.noteId;
    renderNotesList();
    renderEditor();
    el.appShell.classList.add('mobile-editor-open');
  });

  // Editor mode switcher
  el.modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyEditorMode(btn.dataset.mode);
      persist(true);
    });
  });

  // Note metadata controls
  el.noteFolderSelect.addEventListener('change', () => {
    const note = getActiveNote();
    if (!note) return;
    note.folderId = el.noteFolderSelect.value;
    note.updatedAt = Date.now();
    persist(true);
    renderSidebar();
    renderNotesList();
  });

  el.noteColorPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-accent-choice]');
    if (!btn) return;
    const note = getActiveNote();
    if (!note) return;
    note.accent = btn.dataset.accentChoice;
    note.updatedAt = Date.now();
    persist(true);
    renderNotesList();
    renderEditor();
  });

  el.pinNoteBtn.addEventListener('click', () => {
    const note = getActiveNote();
    if (!note) return;
    note.pinned = !note.pinned;
    note.updatedAt = Date.now();
    persist(true);
    renderAll();
    showToast(note.pinned ? 'Đã ghim ghi chú' : 'Đã bỏ ghim ghi chú');
  });

  el.favNoteBtn.addEventListener('click', () => {
    const note = getActiveNote();
    if (!note) return;
    note.favorite = !note.favorite;
    note.updatedAt = Date.now();
    persist(true);
    renderAll();
    showToast(note.favorite ? 'Đã thêm vào Yêu thích' : 'Đã bỏ khỏi Yêu thích');
  });

  el.duplicateNoteBtn.addEventListener('click', () => {
    const note = getActiveNote();
    if (!note) return;
    const now = Date.now();
    const copy = {
      ...note,
      id: generateId('note'),
      title: note.title ? `${note.title} (Bản sao)` : 'Ghi chú (Bản sao)',
      tags: [...note.tags],
      pinned: false,
      trashed: false,
      createdAt: now,
      updatedAt: now,
    };
    state.notes.unshift(copy);
    ui.activeNoteId = copy.id;
    if (ui.view === 'trash') ui.view = 'all';
    persist(true);
    renderAll();
    showToast('Đã nhân bản ghi chú');
  });

  el.exportNoteMdBtn.addEventListener('click', () => {
    const note = getActiveNote();
    if (!note) return;
    const safeName = (note.title || 'ghi-chu')
      .toLowerCase()
      .replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF-]+/gi, '-')
      .replace(/^-|-$/g, '');
    const md = `# ${note.title || 'Không tiêu đề'}\n\n${note.content}`;
    downloadFile(`${safeName || 'ghi-chu'}.md`, md, 'text/markdown;charset=utf-8');
    showToast('Đã tải xuống file Markdown');
  });

  el.trashNoteBtn.addEventListener('click', () => {
    const note = getActiveNote();
    if (!note) return;
    note.trashed = true;
    note.pinned = false;
    note.updatedAt = Date.now();
    ui.activeNoteId = null;
    persist(true);
    renderAll();
    el.appShell.classList.remove('mobile-editor-open');
    showToast('Đã chuyển ghi chú vào Thùng rác');
  });

  el.restoreNoteBtn.addEventListener('click', () => {
    const note = getActiveNote();
    if (!note) return;
    note.trashed = false;
    note.updatedAt = Date.now();
    ui.view = 'all';
    persist(true);
    renderAll();
    showToast('Đã khôi phục ghi chú');
  });

  el.deleteForeverBtn.addEventListener('click', () => {
    const note = getActiveNote();
    if (!note) return;
    state.notes = state.notes.filter((n) => n.id !== note.id);
    ui.activeNoteId = null;
    persist(true);
    renderAll();
    showToast('Đã xóa vĩnh viễn ghi chú');
  });

  // Title & Content live editing
  el.noteTitleInput.addEventListener('input', () => {
    const note = getActiveNote();
    if (!note) return;
    note.title = el.noteTitleInput.value;
    note.updatedAt = Date.now();
    persist();
    renderNotesList();
    el.timestampsLabel.textContent = `Cập nhật: ${formatExactTime(note.updatedAt)}`;
  });

  el.noteBodyInput.addEventListener('input', () => {
    const note = getActiveNote();
    if (!note) return;
    note.content = el.noteBodyInput.value;
    note.updatedAt = Date.now();
    persist();
    renderPreviewAndStats(note);
    renderNotesList();
  });

  // Interactive checklist toggle in preview
  el.notePreview.addEventListener('change', (e) => {
    const checkbox = e.target.closest('.task-checkbox');
    if (!checkbox) return;
    const note = getActiveNote();
    if (!note || note.trashed) return;
    const lineIndex = Number(checkbox.dataset.lineIndex);
    note.content = toggleTaskAtLine(note.content, lineIndex);
    note.updatedAt = Date.now();
    el.noteBodyInput.value = note.content;
    persist(true);
    renderPreviewAndStats(note);
    renderNotesList();
    renderSidebar();
  });

  // Tag input
  el.tagInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ',') return;
    e.preventDefault();
    const note = getActiveNote();
    if (!note || note.trashed) return;
    const rawTag = el.tagInput.value.trim().replace(/^#/, '').toLowerCase();
    if (rawTag && !note.tags.includes(rawTag)) {
      note.tags.push(rawTag);
      note.updatedAt = Date.now();
      persist(true);
      renderAll();
    }
    el.tagInput.value = '';
  });

  el.noteTagsPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-tag]');
    if (!btn) return;
    const note = getActiveNote();
    if (!note || note.trashed) return;
    const tagToRemove = btn.dataset.removeTag;
    note.tags = note.tags.filter((t) => t !== tagToRemove);
    note.updatedAt = Date.now();
    persist(true);
    renderAll();
  });

  // Formatting toolbar
  el.formatToolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fmt]');
    if (!btn) return;
    applyMarkdownFormat(btn.dataset.fmt);
  });

  // Folder Modal
  el.addFolderBtn.addEventListener('click', () => openFolderModal(null));
  el.closeFolderModalBtn.addEventListener('click', closeFolderModal);
  el.cancelFolderModalBtn.addEventListener('click', closeFolderModal);
  el.folderModal.addEventListener('click', (e) => {
    if (e.target === el.folderModal) closeFolderModal();
  });

  el.folderColorOptions.addEventListener('click', (e) => {
    const swatch = e.target.closest('[data-folder-color]');
    if (!swatch) return;
    ui.modalFolderColor = swatch.dataset.folderColor;
    el.folderColorOptions.querySelectorAll('.folder-color-swatch').forEach((node) => {
      node.classList.toggle('active', node.dataset.folderColor === ui.modalFolderColor);
    });
  });

  el.folderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = el.folderNameInput.value.trim();
    if (!name) return;

    if (ui.editingFolderId) {
      const folder = state.folders.find((f) => f.id === ui.editingFolderId);
      if (folder) {
        folder.name = name;
        folder.color = ui.modalFolderColor;
      }
      showToast('Đã cập nhật thư mục');
    } else {
      const newFolder = {
        id: generateId('fld'),
        name,
        color: ui.modalFolderColor,
      };
      state.folders.push(newFolder);
      ui.view = 'folder';
      ui.folderId = newFolder.id;
      showToast(`Đã tạo thư mục "${name}"`);
    }

    persist(true);
    closeFolderModal();
    renderAll();
  });

  // JSON Export / Import
  el.exportAllBtn.addEventListener('click', () => {
    const dateSlug = new Date().toISOString().slice(0, 10);
    downloadFile(`sotay-backup-${dateSlug}.json`, JSON.stringify(state, null, 2), 'application/json');
    showToast('Đã xuất file sao lưu JSON');
  });

  el.importJsonInput.addEventListener('change', async () => {
    const file = el.importJsonInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const next = normalizeState(parsed);
      state.folders = next.folders;
      state.notes = next.notes;
      state.theme = next.theme;
      state.editorMode = next.editorMode;
      applyTheme(state.theme);
      applyEditorMode(state.editorMode);
      ui.view = 'all';
      ui.folderId = null;
      ui.activeTag = null;
      ui.activeNoteId = state.notes[0]?.id ?? null;
      persist(true);
      renderAll();
      showToast(`Đã khôi phục ${state.notes.length} ghi chú`);
    } catch {
      showToast('File JSON không hợp lệ');
    } finally {
      el.importJsonInput.value = '';
    }
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const isMod = e.ctrlKey || e.metaKey;
    if (isMod && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      el.searchInput.focus();
      el.searchInput.select();
    } else if (isMod && e.altKey && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      createNewNote('blank');
    } else if (isMod && document.activeElement === el.noteBodyInput) {
      if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        applyMarkdownFormat('bold');
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        applyMarkdownFormat('italic');
      }
    } else if (e.key === 'Escape' && !el.folderModal.classList.contains('hidden')) {
      closeFolderModal();
    } else if (e.key === 'Escape' && !el.aiDrawer.classList.contains('hidden')) {
      el.aiDrawer.classList.add('hidden');
    }
  });

  // AI Drawer events
  const openAiDrawer = () => {
    el.aiDrawer.classList.remove('hidden');
    el.appShell.classList.remove('sidebar-open');
    updateAiEngineBadge();
  };

  el.openAiSidebarBtn.addEventListener('click', openAiDrawer);
  el.openAiTopbarBtn.addEventListener('click', openAiDrawer);
  el.closeAiDrawerBtn.addEventListener('click', () => {
    el.aiDrawer.classList.add('hidden');
  });

  el.aiSummarizeBtn.addEventListener('click', () => runAiSummarize());
  el.aiSuggestTagsBtn.addEventListener('click', () => runAiSuggestTags());
  el.aiExtractTasksBtn.addEventListener('click', () => runAiExtractTasks());
  el.aiPolishBtn.addEventListener('click', () => runAiPolish());

  el.aiQuickPrompts.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-ai-q]');
    if (!chip) return;
    el.aiQuestionInput.value = chip.dataset.aiQ;
    runAiQa(chip.dataset.aiQ);
  });

  el.aiQaForm.addEventListener('submit', (e) => {
    e.preventDefault();
    runAiQa(el.aiQuestionInput.value);
  });

  el.aiQaOutput.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump-note]');
    if (!btn) return;
    ui.view = 'all';
    ui.folderId = null;
    ui.activeTag = null;
    ui.activeNoteId = btn.dataset.jumpNote;
    renderAll();
    el.appShell.classList.add('mobile-editor-open');
  });

  el.saveAiKeyBtn.addEventListener('click', () => {
    state.aiApiKey = el.aiApiKeyInput.value.trim();
    persist(true);
    updateAiEngineBadge();
    showToast(state.aiApiKey ? 'Đã lưu Gemini API Key' : 'Đã chuyển về AI Nội bộ');
  });
}

function updateAiEngineBadge() {
  const hasKey = Boolean(state.aiApiKey && state.aiApiKey.trim());
  el.aiEngineBadge.textContent = hasKey ? 'Gemini Cloud + AI Nội bộ' : 'AI Nội bộ thông minh (Offline)';
  if (el.aiApiKeyInput.value !== (state.aiApiKey || '')) {
    el.aiApiKeyInput.value = state.aiApiKey || '';
  }
}

async function runAiSummarize() {
  const note = getActiveNote();
  if (!note) {
    showToast('Vui lòng chọn một ghi chú trước');
    return;
  }

  el.aiNoteResultBox.classList.remove('hidden');
  el.aiNoteResultBox.innerHTML = '<em>Đang phân tích và tóm tắt...</em>';

  let bullets = [];
  let sourceLabel = 'AI Nội bộ';

  if (state.aiApiKey) {
    try {
      const cloudText = await callGeminiIfConfigured(
        state.aiApiKey,
        `Hãy tóm tắt ngắn gọn ghi chú sau thành tối đa 3 gạch đầu dòng tiếng Việt rõ ý:\nTiêu đề: ${note.title}\nNội dung:\n${note.content}`
      );
      if (cloudText) {
        bullets = cloudText
          .split('\n')
          .map((l) => l.replace(/^[-*•]\s*/, '').trim())
          .filter(Boolean);
        sourceLabel = 'Gemini Cloud';
      }
    } catch {
      // Fallback to local AI
    }
  }

  if (!bullets.length) {
    const localRes = summarizeNoteLocal(note.title, note.content);
    bullets = localRes.bullets;
  }

  const summaryMarkdown = `> **✨ Tóm tắt AI (${sourceLabel}):**\n${bullets.map((b) => `> - ${b}`).join('\n')}`;

  el.aiNoteResultBox.innerHTML = `
    <div><strong>Tóm tắt (${escapeHtml(sourceLabel)}):</strong></div>
    <div>${renderMarkdown(bullets.map((b) => `- ${b}`).join('\n'))}</div>
    <div class="ai-result-actions">
      <button class="btn btn-primary btn-sm" type="button" id="applyAiSummaryBtn">Chèn vào đầu ghi chú</button>
    </div>
  `;

  document.getElementById('applyAiSummaryBtn')?.addEventListener('click', () => {
    if (note.trashed) return;
    note.content = `${summaryMarkdown}\n\n${note.content}`.trim();
    note.updatedAt = Date.now();
    el.noteBodyInput.value = note.content;
    persist(true);
    renderPreviewAndStats(note);
    renderNotesList();
    showToast('Đã chèn tóm tắt AI vào ghi chú');
  });
}

function runAiSuggestTags() {
  const note = getActiveNote();
  if (!note) {
    showToast('Vui lòng chọn một ghi chú trước');
    return;
  }

  const suggestions = suggestTagsLocal(note.title, note.content, note.tags);
  el.aiNoteResultBox.classList.remove('hidden');

  if (!suggestions.length) {
    el.aiNoteResultBox.innerHTML = '<div>Ghi chú này đã có đầy đủ thẻ phù hợp hoặc chưa đủ từ khóa mới.</div>';
    return;
  }

  el.aiNoteResultBox.innerHTML = `
    <div><strong>Thẻ #tag AI đề xuất:</strong></div>
    <div class="ai-result-actions">
      ${suggestions.map((t) => `<button class="sidebar-tag-chip" type="button" data-ai-add-tag="${escapeHtml(t)}">+ #${escapeHtml(t)}</button>`).join('')}
    </div>
    <div class="ai-result-actions">
      <button class="btn btn-primary btn-sm" type="button" id="applyAllAiTagsBtn">Áp dụng tất cả (${suggestions.length})</button>
    </div>
  `;

  el.aiNoteResultBox.querySelectorAll('[data-ai-add-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (note.trashed) return;
      const t = btn.dataset.aiAddTag;
      if (!note.tags.includes(t)) {
        note.tags.push(t);
        note.updatedAt = Date.now();
        persist(true);
        renderAll();
        btn.remove();
        showToast(`Đã thêm thẻ #${t}`);
      }
    });
  });

  document.getElementById('applyAllAiTagsBtn')?.addEventListener('click', () => {
    if (note.trashed) return;
    suggestions.forEach((t) => {
      if (!note.tags.includes(t)) note.tags.push(t);
    });
    note.updatedAt = Date.now();
    persist(true);
    renderAll();
    el.aiNoteResultBox.innerHTML = '<div>✅ Đã gắn toàn bộ thẻ gợi ý vào ghi chú.</div>';
    showToast('Đã áp dụng các thẻ AI gợi ý');
  });
}

function runAiExtractTasks() {
  const note = getActiveNote();
  if (!note) {
    showToast('Vui lòng chọn một ghi chú trước');
    return;
  }

  const items = extractActionItemsLocal(note.content);
  el.aiNoteResultBox.classList.remove('hidden');

  if (!items.length) {
    el.aiNoteResultBox.innerHTML = '<div>Không phát hiện câu hành động mới nào cần trích xuất thành checklist.</div>';
    return;
  }

  const checklistMd = items.map((t) => `- [ ] ${t}`).join('\n');
  el.aiNoteResultBox.innerHTML = `
    <div><strong>Phát hiện ${items.length} việc cần làm:</strong></div>
    <div>${renderMarkdown(checklistMd)}</div>
    <div class="ai-result-actions">
      <button class="btn btn-primary btn-sm" type="button" id="insertAiTasksBtn">Chèn Checklist vào cuối ghi chú</button>
    </div>
  `;

  document.getElementById('insertAiTasksBtn')?.addEventListener('click', () => {
    if (note.trashed) return;
    note.content = `${note.content.trim()}\n\n### Việc cần làm (AI trích xuất)\n${checklistMd}`;
    note.updatedAt = Date.now();
    el.noteBodyInput.value = note.content;
    persist(true);
    renderAll();
    showToast(`Đã chèn ${items.length} việc cần làm`);
  });
}

function runAiPolish() {
  const note = getActiveNote();
  if (!note) {
    showToast('Vui lòng chọn một ghi chú trước');
    return;
  }

  const polished = polishMarkdownLocal(note.title, note.content);
  el.aiNoteResultBox.classList.remove('hidden');

  if (polished === note.content.trim()) {
    el.aiNoteResultBox.innerHTML = '<div>✅ Bố cục Markdown của ghi chú đã gọn gàng sẵn!</div>';
    return;
  }

  el.aiNoteResultBox.innerHTML = `
    <div><strong>Bản chuẩn hóa Markdown đề xuất:</strong></div>
    <div>${renderMarkdown(polished)}</div>
    <div class="ai-result-actions">
      <button class="btn btn-primary btn-sm" type="button" id="applyAiPolishBtn">Áp dụng định dạng mới</button>
    </div>
  `;

  document.getElementById('applyAiPolishBtn')?.addEventListener('click', () => {
    if (note.trashed) return;
    note.content = polished;
    note.updatedAt = Date.now();
    el.noteBodyInput.value = polished;
    persist(true);
    renderAll();
    showToast('Đã chuẩn hóa định dạng ghi chú');
  });
}

async function runAiQa(question) {
  const q = String(question ?? '').trim();
  if (!q) return;

  el.aiQaOutput.classList.remove('hidden');
  el.aiQaOutput.innerHTML = '<em>AI đang tra cứu kho ghi chú...</em>';

  const localRes = askKnowledgeBaseLocal(q, state.notes);
  let answerMd = localRes.answer;

  if (state.aiApiKey) {
    try {
      const contextSnippet = state.notes
        .filter((n) => !n.trashed)
        .slice(0, 12)
        .map((n) => `- [${n.title}] (#${n.tags.join(', #')}): ${n.content.slice(0, 260)}`)
        .join('\n');
      const cloudAns = await callGeminiIfConfigured(
        state.aiApiKey,
        `Dựa trên kho ghi chú cá nhân sau, hãy trả lời ngắn gọn bằng tiếng Việt câu hỏi: "${q}"\n\nDữ liệu ghi chú:\n${contextSnippet}`
      );
      if (cloudAns) answerMd = cloudAns;
    } catch {
      // Fallback to local answer
    }
  }

  const matchesHtml = localRes.matches.length
    ? `<div class="ai-match-links">
        <div style="font-size:11.5px;color:var(--text-muted);font-weight:600">Ghi chú liên quan:</div>
        ${localRes.matches
          .map(
            (m) => `
          <button class="ai-match-btn" type="button" data-jump-note="${escapeHtml(m.id)}">
            <strong>📄 ${escapeHtml(m.title)}</strong>
            <span>${escapeHtml(m.snippet)}</span>
          </button>`
          )
          .join('')}
      </div>`
    : '';

  el.aiQaOutput.innerHTML = `<div>${renderMarkdown(answerMd)}</div>${matchesHtml}`;
}

// Init
applyTheme(state.theme);
applyEditorMode(state.editorMode);
updateAiEngineBadge();
ui.activeNoteId = state.notes.find((n) => !n.trashed)?.id ?? null;
bindEvents();
renderAll();
