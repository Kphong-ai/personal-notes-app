import { countChecklistStats } from './markdown.js';

export const STORAGE_KEY = 'sotay_personal_notes_v2';

export const NOTE_ACCENTS = [
  { id: 'default', label: 'Mặc định', swatch: 'transparent' },
  { id: 'amber', label: 'Vàng ấm', swatch: '#f59e0b' },
  { id: 'emerald', label: 'Xanh ngọc', swatch: '#10b981' },
  { id: 'sky', label: 'Xanh trời', swatch: '#0ea5e9' },
  { id: 'violet', label: 'Tím dịu', swatch: '#8b5cf6' },
  { id: 'rose', label: 'Hồng phấn', swatch: '#f43f5e' },
];

export const FOLDER_COLORS = [
  '#0f766e',
  '#2563eb',
  '#d97706',
  '#7c3aed',
  '#db2777',
  '#059669',
  '#475569',
];

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

export function createInitialData(now = Date.now()) {
  const folders = [
    { id: 'fld_personal', name: 'Cá nhân', color: '#0f766e' },
    { id: 'fld_work', name: 'Công việc', color: '#2563eb' },
    { id: 'fld_study', name: 'Học tập & Sách', color: '#7c3aed' },
    { id: 'fld_health', name: 'Sức khỏe & Tài chính', color: '#d97706' },
  ];

  // 12 meaningful personal notes spanning 7 distinct days (Day 0 to Day -6)
  const notes = [
    {
      id: 'note_welcome',
      title: 'Chào mừng đến với Sổ Tay AI Cá Nhân',
      content: `## Không gian ghi chú thông minh & riêng tư

Mọi ghi chú của bạn được **lưu tự động ngay trên trình duyệt** (\`localStorage\`), tích hợp **Trợ lý AI** giúp tóm tắt, gợi ý thẻ và trích xuất việc cần làm chỉ với 1 chạm.

### Những tính năng nổi bật
- **Ghim & Yêu thích**: Giữ những ghi chú quan trọng luôn ở trên cùng.
- **Thư mục & Thẻ (#tag)**: Phân loại linh hoạt theo dự án hoặc chủ đề.
- **Checklist tương tác**: Chuyển sang chế độ **Xem** hoặc **Chia đôi** để tick hoàn thành trực tiếp.
- **Trợ lý AI tích hợp**: Nhấn nút **✨ Trợ lý AI** để tóm tắt ghi chú, trích xuất đầu việc hoặc hỏi đáp trên toàn bộ kho ghi chú.

> Mẹo: Dữ liệu mẫu bao gồm 12 ghi chú thực tế trải dài trong 7 ngày liên tiếp để bạn trải nghiệm ngay.`,
      folderId: 'fld_personal',
      tags: ['hướng-dẫn', 'ai', 'bắt-đầu'],
      pinned: true,
      favorite: true,
      accent: 'emerald',
      trashed: false,
      createdAt: now - 6 * DAY_MS,
      updatedAt: now - 15 * 60_000,
    },
    {
      id: 'note_today_tasks',
      title: 'Ngày 7 — Việc cần làm hôm nay',
      content: `### Danh sách ưu tiên trong ngày

- [x] Uống một ly nước ấm buổi sáng và giãn cơ 10 phút
- [x] Kiểm tra lịch làm việc và trả lời email quan trọng
- [ ] Hoàn thành báo cáo tổng kết tuần gửi nhóm
- [ ] Dành 45 phút ôn tập kiến thức lập trình web
- [ ] Đi bộ thư giãn 25 phút buổi chiều

---
*Ghi chú: Tick trực tiếp vào ô vuông ở chế độ **Xem** hoặc **Chia đôi** để cập nhật tiến độ.*`,
      folderId: 'fld_personal',
      tags: ['việc-cần-làm', 'hằng-ngày', 'kế-hoạch'],
      pinned: true,
      favorite: false,
      accent: 'amber',
      trashed: false,
      createdAt: now - 3 * HOUR_MS,
      updatedAt: now - 30 * 60_000,
    },
    {
      id: 'note_ai_research',
      title: 'Ngày 6 — Ghi chú nghiên cứu AI trong quản lý tri thức',
      content: `## Ứng dụng AI giúp ghi chú hiệu quả hơn

Khi số lượng ghi chú tăng lên nhiều tuần, việc đọc lại toàn bộ mất rất nhiều thời gian. AI giải quyết 4 bài toán cốt lõi:

1. **Tóm tắt tự động**: Rút gọn ghi chú dài thành 3 gạch đầu dòng trọng tâm.
2. **Gắn thẻ ngữ nghĩa**: Tự đề xuất \`#tag\` dựa trên nội dung thay vì gắn tay.
3. **Trích xuất hành động**: Biến đoạn văn tự sự thành danh sách \`- [ ] Việc cần làm\`.
4. **Hỏi đáp kho ghi chú**: Truy vấn bằng ngôn ngữ tự nhiên để tìm nhanh thông tin cũ.

Cần kiểm thử thêm độ chính xác khi phân tích ghi chú tiếng Việt có dấu và viết tắt.`,
      folderId: 'fld_study',
      tags: ['ai', 'nghiên-cứu', 'công-nghệ'],
      pinned: false,
      favorite: true,
      accent: 'violet',
      trashed: false,
      createdAt: now - 1 * DAY_MS - 2 * HOUR_MS,
      updatedAt: now - 1 * DAY_MS,
    },
    {
      id: 'note_meeting_sprint',
      title: 'Ngày 6 — Biên bản họp lập kế hoạch tuần mới',
      content: `## Thông tin cuộc họp
- **Thành phần:** Nhóm sản phẩm & kỹ thuật (4 thành viên)
- **Mục tiêu:** Chốt phạm vi tính năng cho bản phát hành cuối tuần.

### Nội dung thống nhất
- Hoàn thiện giao diện 3 cột thân thiện trên cả máy tính và điện thoại.
- Tích hợp tính năng xuất Markdown và sao lưu JSON.
- Phải rà soát kỹ luồng khôi phục ghi chú từ Thùng rác trước thứ Sáu.

### Đầu việc tiếp theo
- [x] Chốt danh sách yêu cầu giao diện
- [ ] Viết bộ kiểm thử tự động cho module lưu trữ
- [ ] Chuẩn bị bản trình bày demo 5 phút`,
      folderId: 'fld_work',
      tags: ['cuộc-họp', 'công-việc', 'việc-cần-làm'],
      pinned: false,
      favorite: false,
      accent: 'sky',
      trashed: false,
      createdAt: now - 1 * DAY_MS - 5 * HOUR_MS,
      updatedAt: now - 1 * DAY_MS - 3 * HOUR_MS,
    },
    {
      id: 'note_finance_month',
      title: 'Ngày 5 — Theo dõi chi tiêu & Ngân sách cá nhân',
      content: `## Tổng hợp chi tiêu tuần vừa qua

| Hạng mục | Số tiền (VNĐ) | Ghi chú |
| --- | --- | --- |
| Ăn uống & Cà phê | 680.000 | Tự nấu bữa tối 4/7 ngày |
| Di chuyển & Xăng xe | 150.000 | Đổ xăng 1 lần |
| Sách & Khóa học | 240.000 | Mua sách kỹ năng mới |
| Tiết kiệm mục tiêu | 1.500.000 | Chuyển vào quỹ dự phòng |

### Nhận xét
- Chi phí ăn ngoài giảm 20% so với tuần trước nhờ lên thực đơn trước.
- Cần duy trì mức trích quỹ tiết kiệm ngay đầu mỗi tuần.`,
      folderId: 'fld_health',
      tags: ['tài-chính', 'ngân-sách', 'kế-hoạch'],
      pinned: false,
      favorite: true,
      accent: 'amber',
      trashed: false,
      createdAt: now - 2 * DAY_MS - 4 * HOUR_MS,
      updatedAt: now - 2 * DAY_MS,
    },
    {
      id: 'note_reading_atomic',
      title: 'Ngày 4 — Tóm tắt sách: Atomic Habits',
      content: `## 4 Quy luật thay đổi hành vi (James Clear)

> "Bạn không vươn tới tầm cao của mục tiêu, bạn rơi xuống mức độ của hệ thống."

1. **Làm cho nó rõ ràng (Obvious)**: Thiết kế môi trường để thói quen tốt dễ nhìn thấy.
2. **Làm cho nó hấp dẫn (Attractive)**: Ghép việc cần làm với hoạt động bạn thích.
3. **Làm cho nó dễ dàng (Easy)**: Áp dụng quy tắc 2 phút để bắt đầu không áp lực.
4. **Làm cho nó thỏa mãn (Satisfying)**: Theo dõi chuỗi ngày duy trì để tạo động lực.

### Áp dụng cá nhân
- Đặt bình nước trên bàn làm việc mỗi tối.
- Viết ít nhất 1 ghi chú tổng kết ngắn mỗi ngày trước khi ngủ.`,
      folderId: 'fld_study',
      tags: ['đọc-sách', 'phát-triển-bản-thân'],
      pinned: false,
      favorite: true,
      accent: 'violet',
      trashed: false,
      createdAt: now - 3 * DAY_MS - 3 * HOUR_MS,
      updatedAt: now - 3 * DAY_MS,
    },
    {
      id: 'note_workout_plan',
      title: 'Ngày 4 — Lịch tập luyện & Phục hồi thể lực',
      content: `### Kế hoạch vận động 3 buổi/tuần
- **Thứ Hai:** Chạy bộ nhẹ 30 phút + giãn cơ chân.
- **Thứ Tư:** Tập thân trên & cơ lõi (Push-up, Plank, Dumbbell).
- **Thứ Sáu:** Đạp xe hoặc đi bộ nhanh 40 phút.

### Checklist dinh dưỡng & giấc ngủ
- [x] Uống đủ 2 lít nước mỗi ngày
- [x] Ngủ trước 23:15 để đảm bảo 7.5 giờ ngủ
- [ ] Chuẩn bị hạt và trái cây cho bữa phụ buổi chiều`,
      folderId: 'fld_health',
      tags: ['sức-khỏe', 'thể-thao', 'việc-cần-làm'],
      pinned: false,
      favorite: false,
      accent: 'emerald',
      trashed: false,
      createdAt: now - 3 * DAY_MS - 7 * HOUR_MS,
      updatedAt: now - 3 * DAY_MS - 2 * HOUR_MS,
    },
    {
      id: 'note_js_tips',
      title: 'Ngày 3 — Ghi chú kỹ thuật: ES Modules & LocalStorage',
      content: `## Các lưu ý khi xây dựng Web App thuần không cần Framework

- Dùng \`<script type="module">\` giúp tách rõ tầng lưu trữ (\`storage.js\`), xử lý nội dung (\`markdown.js\`) và điều khiển giao diện (\`app.js\`).
- Luôn **escape HTML** trước khi render Markdown để phòng tránh lỗ hổng XSS.
- Nên viết hàm \`normalizeState()\` để đảm bảo dữ liệu nhập từ file JSON cũ không làm lỗi ứng dụng.

\`\`\`js
const safeSave = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};
\`\`\``,
      folderId: 'fld_study',
      tags: ['lập-trình', 'javascript', 'học-tập'],
      pinned: false,
      favorite: false,
      accent: 'sky',
      trashed: false,
      createdAt: now - 4 * DAY_MS - 4 * HOUR_MS,
      updatedAt: now - 4 * DAY_MS,
    },
    {
      id: 'note_project_ideas',
      title: 'Ngày 2 — Kho ý tưởng dự án cuối tuần',
      content: `### Danh sách ý tưởng nhỏ có thể làm nhanh
1. **Công cụ Pomodoro tối giản**: Kết hợp âm thanh mưa nhẹ và thống kê phiên tập trung.
2. **Sổ công thức nấu ăn gia đình**: Tìm món theo nguyên liệu có sẵn trong tủ lạnh.
3. **Ứng dụng nhật ký biết ơn**: Gợi ý 3 câu hỏi phản tư mỗi tối.

Cần chọn 1 ý tưởng phù hợp nhất để phác thảo giao diện vào cuối tuần sau.`,
      folderId: 'fld_work',
      tags: ['ý-tưởng', 'dự-án'],
      pinned: false,
      favorite: false,
      accent: 'violet',
      trashed: false,
      createdAt: now - 5 * DAY_MS - 2 * HOUR_MS,
      updatedAt: now - 5 * DAY_MS,
    },
    {
      id: 'note_grocery_weekend',
      title: 'Ngày 2 — Danh sách mua sắm & Chuẩn bị đồ ăn',
      content: `### Thực phẩm cần mua cho 3 ngày tới
- [x] Gạo lứt, yến mạch và sữa hạt không đường
- [x] Ức gà, cá hồi và trứng gà ta
- [x] Bông cải xanh, cà chua bi, bơ và chuối
- [ ] Hạt điều rang không muối

### Mẹo bảo quản
- Chia sẵn phần rau vào hộp kín để nấu nhanh trong 15 phút mỗi tối.`,
      folderId: 'fld_personal',
      tags: ['mua-sắm', 'nấu-ăn', 'việc-cần-làm'],
      pinned: false,
      favorite: false,
      accent: 'rose',
      trashed: false,
      createdAt: now - 5 * DAY_MS - 6 * HOUR_MS,
      updatedAt: now - 5 * DAY_MS - 1 * HOUR_MS,
    },
    {
      id: 'note_english_vocab',
      title: 'Ngày 1 — Nhật ký học tiếng Anh chuyên ngành',
      content: `### Cụm từ hữu ích gặp hôm nay
- **Streamline workflow**: Tối ưu hóa quy trình làm việc.
- **Actionable insights**: Thông tin chi tiết có thể hành động ngay.
- **Single source of truth**: Nguồn dữ liệu chuẩn duy nhất.

### Bài tập thực hành
- Viết 3 câu ví dụ gắn với dự án quản lý ghi chú cá nhân.
- Nghe 15 phút podcast công nghệ khi đi bộ.`,
      folderId: 'fld_study',
      tags: ['tiếng-anh', 'học-tập'],
      pinned: false,
      favorite: false,
      accent: 'default',
      trashed: false,
      createdAt: now - 6 * DAY_MS - 4 * HOUR_MS,
      updatedAt: now - 6 * DAY_MS,
    },
    {
      id: 'note_gratitude_day1',
      title: 'Ngày 1 — Nhật ký khởi đầu tuần mới',
      content: `### 3 điều mình thấy biết ơn hôm nay
1. Thời tiết buổi sáng mát mẻ, giúp tinh thần tỉnh táo khi bắt đầu công việc.
2. Hoàn thành trọn vẹn buổi dọn dẹp bàn làm việc gọn gàng.
3. Có cuộc trò chuyện vui vẻ cùng gia đình vào bữa tối.

### Mục tiêu 7 ngày tới
- Duy trì thói quen ghi chép mỗi ngày để lưu lại ý tưởng, công việc và tiến độ học tập.`,
      folderId: 'fld_personal',
      tags: ['nhật-ký', 'cảm-xúc'],
      pinned: false,
      favorite: true,
      accent: 'rose',
      trashed: false,
      createdAt: now - 6 * DAY_MS - 8 * HOUR_MS,
      updatedAt: now - 6 * DAY_MS - 5 * HOUR_MS,
    },
  ];

  return {
    version: 2,
    theme: 'light',
    editorMode: 'split',
    aiApiKey: '',
    folders,
    notes,
  };
}

export function getTemplateContent(templateKey) {
  const today = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  switch (templateKey) {
    case 'todo':
      return {
        title: `Việc cần làm — ${today}`,
        content: `### Mục tiêu chính hôm nay\n- [ ] Nhiệm vụ quan trọng #1\n- [ ] Nhiệm vụ quan trọng #2\n- [ ] Nhiệm vụ nhỏ cần xử lý\n\n### Ghi chú thêm\n`,
        tags: ['việc-cần-làm'],
        accent: 'amber',
      };
    case 'meeting':
      return {
        title: `Biên bản cuộc họp — ${today}`,
        content: `## Thông tin chung\n- **Thời gian:** ${today}\n- **Thành phần:** \n\n## Nội dung trao đổi\n- \n\n## Đầu việc cần làm\n- [ ] \n`,
        tags: ['cuộc-họp'],
        accent: 'sky',
      };
    case 'journal':
      return {
        title: `Nhật ký ngày ${today}`,
        content: `### 3 điều mình thấy biết ơn hôm nay\n1. \n2. \n3. \n\n### Cảm xúc & bài học trong ngày\n`,
        tags: ['nhật-ký'],
        accent: 'rose',
      };
    case 'blank':
    default:
      return {
        title: '',
        content: '',
        tags: [],
        accent: 'default',
      };
  }
}

export function normalizeState(raw) {
  const fallback = createInitialData();
  if (!raw || typeof raw !== 'object') return fallback;

  const folders = Array.isArray(raw.folders) && raw.folders.length
    ? raw.folders
        .filter((f) => f && typeof f.id === 'string' && typeof f.name === 'string')
        .map((f) => ({
          id: f.id,
          name: f.name.trim() || 'Thư mục',
          color: typeof f.color === 'string' ? f.color : '#0f766e',
        }))
    : fallback.folders;

  const validFolderIds = new Set(folders.map((f) => f.id));
  const defaultFolderId = folders[0]?.id ?? null;

  const notes = Array.isArray(raw.notes)
    ? raw.notes
        .filter((n) => n && typeof n.id === 'string')
        .map((n) => ({
          id: n.id,
          title: typeof n.title === 'string' ? n.title : '',
          content: typeof n.content === 'string' ? n.content : '',
          folderId: n.folderId && validFolderIds.has(n.folderId) ? n.folderId : defaultFolderId,
          tags: Array.isArray(n.tags)
            ? [...new Set(n.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))]
            : [],
          pinned: Boolean(n.pinned),
          favorite: Boolean(n.favorite),
          accent: NOTE_ACCENTS.some((a) => a.id === n.accent) ? n.accent : 'default',
          trashed: Boolean(n.trashed),
          createdAt: Number.isFinite(n.createdAt) ? n.createdAt : Date.now(),
          updatedAt: Number.isFinite(n.updatedAt) ? n.updatedAt : Date.now(),
        }))
    : fallback.notes;

  return {
    version: 2,
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    editorMode: ['edit', 'split', 'preview'].includes(raw.editorMode) ? raw.editorMode : 'split',
    aiApiKey: typeof raw.aiApiKey === 'string' ? raw.aiApiKey : '',
    folders,
    notes,
  };
}

export function loadAppState(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return createInitialData();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createInitialData();
  }
}

export function saveAppState(state, storage = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function filterAndSortNotes(notes, options = {}) {
  const {
    view = 'all',
    folderId = null,
    tag = null,
    query = '',
    sortBy = 'updatedDesc',
  } = options;

  const q = query.trim().toLowerCase();

  const filtered = notes.filter((note) => {
    if (view === 'trash') {
      if (!note.trashed) return false;
    } else {
      if (note.trashed) return false;
      if (view === 'pinned' && !note.pinned) return false;
      if (view === 'favorites' && !note.favorite) return false;
      if (view === 'tasks' && countChecklistStats(note.content).total === 0) return false;
      if (view === 'folder' && note.folderId !== folderId) return false;
    }

    if (tag && !note.tags.includes(tag.toLowerCase())) return false;

    if (q) {
      const cleanQ = q.startsWith('#') ? q.slice(1) : q;
      const inTitle = note.title.toLowerCase().includes(q);
      const inBody = note.content.toLowerCase().includes(q);
      const inTags = note.tags.some((t) => t.toLowerCase().includes(cleanQ));
      if (!inTitle && !inBody && !inTags) return false;
    }

    return true;
  });

  filtered.sort((a, b) => {
    if (view !== 'trash' && a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    if (sortBy === 'titleAsc') {
      return (a.title || 'Không tiêu đề').localeCompare(b.title || 'Không tiêu đề', 'vi');
    }
    if (sortBy === 'createdDesc') {
      return b.createdAt - a.createdAt;
    }
    return b.updatedAt - a.updatedAt;
  });

  return filtered;
}

export function collectTagCounts(notes) {
  const map = new Map();
  for (const note of notes) {
    if (note.trashed) continue;
    for (const tag of note.tags) {
      map.set(tag, (map.get(tag) || 0) + 1);
    }
  }
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
}

/**
 * Compute activity span in days and unique active dates for non-trashed notes.
 */
export function computeActivityStats(notes) {
  const active = notes.filter((n) => !n.trashed);
  if (!active.length) {
    return { totalNotes: 0, distinctDays: 0, spanDays: 0 };
  }
  const dayKeys = new Set();
  let minTs = Infinity;
  let maxTs = -Infinity;

  for (const n of active) {
    const ts = Number.isFinite(n.updatedAt) ? n.updatedAt : n.createdAt;
    const d = new Date(ts);
    dayKeys.add(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
    if (ts < minTs) minTs = ts;
    if (ts > maxTs) maxTs = ts;
  }

  const spanDays = Math.max(1, Math.round((maxTs - minTs) / DAY_MS) + 1);
  return {
    totalNotes: active.length,
    distinctDays: dayKeys.size,
    spanDays,
  };
}
