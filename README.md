# Sổ Tay — Quản Lý Ghi Chú Cá Nhân

Ứng dụng web quản lý ghi chú cá nhân tối giản, hỗ trợ Markdown, checklist tương tác, phân loại theo thư mục & `#tag`, giao diện Sáng/Tối và tích hợp **Trợ lý AI Ghi Chú**.

- **Bản chạy trực tiếp (Netlify):** https://so-tay-ghi-chu-ca-nhan.netlify.app

## Tính năng chính

- **Bố cục 3 cột trực quan & responsive:** Thanh điều hướng (Bộ lọc nhanh, Thư mục, `#tag`), danh sách ghi chú và trình soạn thảo/xem trước.
- **Soạn thảo Markdown & Checklist tương tác:** 3 chế độ *Soạn*, *Chia đôi*, *Xem*; tick trực tiếp vào `- [ ]` trong vùng Xem trước để đồng bộ ngược lại nội dung Markdown.
- **Bộ dữ liệu mẫu thực tế:** 12 ghi chú cá nhân trải dài trong 7 ngày liên tiếp kèm bộ đếm thống kê hoạt động.
- **Trợ lý AI Ghi Chú (`js/ai.js`):**
  - Tóm tắt ý chính ghi chú & chèn nhanh vào đầu bài.
  - Gợi ý thẻ `#tag` theo ngữ nghĩa.
  - Trích xuất câu hành động thành checklist `- [ ]`.
  - Chuẩn hóa định dạng Markdown.
  - Hỏi đáp trên toàn bộ kho ghi chú kèm liên kết tới ghi chú gốc.
  - Hoạt động 100% cục bộ (offline), hỗ trợ nâng cấp tùy chọn bằng Gemini API Key.
- **Lưu trữ & Sao lưu:** Tự động lưu vào `localStorage`, hỗ trợ xuất ghi chú `.md`, sao lưu và khôi phục toàn bộ dữ liệu bằng file `.json`.

## Cấu trúc thư mục

```text
personal-notes-app/
├── index.html          # Giao diện chính 3 cột & ngăn kéo Trợ lý AI
├── styles/
│   └── main.css        # Hệ thống thiết kế Sáng/Tối & responsive
├── js/
│   ├── app.js          # Điều phối giao diện, sự kiện & phím tắt
│   ├── storage.js      # Lưu trữ localStorage, lọc/tìm kiếm & 12 ghi chú mẫu
│   ├── markdown.js     # Render Markdown chống XSS & xử lý checklist
│   └── ai.js           # Động cơ Trợ lý AI cục bộ & tùy chọn Gemini API
├── tests/
│   └── notes.test.mjs  # Bộ kiểm thử đơn vị (node:test)
├── server.mjs          # Máy chủ tĩnh cục bộ (Node.js)
├── netlify.toml        # Cấu hình triển khai tĩnh trên Netlify
└── package.json
```

## Chạy cục bộ & Kiểm thử

Yêu cầu: Node.js 18+.

```bash
# Khởi chạy ứng dụng tại http://127.0.0.1:4173
node server.mjs

# Chạy kiểm thử đơn vị
node --test tests/notes.test.mjs
```
