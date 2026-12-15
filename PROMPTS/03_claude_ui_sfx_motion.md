# PROMPT 3 — Chạy trên Claude (hoặc Claude Sonnet 5.5 Medium trên Antigravity)
# Mục tiêu: Thổi hồn Giao diện Final theo 2 Mockup + 14 Asset, Theme OKLCH 3 chế độ, Micro-SFX & Animation/Transition mượt

<boi_canh>
Repo: https://github.com/harieedawwn/dinner-table
Lõi PWA, Firebase Firestore, YouTube Smart Skip Engine và Chef Dropzone đã hoạt động.
Trong repo có sẵn:
- 2 mockup chuẩn gu đã duyệt: `design/mockup-desktop-splitview.png` (Light mode) và `design/mockup-mobile-fullscreen.png` (Dark mode).
- 14 asset PNG nền trong suốt trong `public/assets/` và `public/icons/` (xem danh sách trong `ASSETS_INDEX.md`).
- Bộ chuỗi song ngữ `src/i18n/strings.ts` (nếu người dùng đính kèm file `strings.ts` mới từ Acc 1 thì thay thế thẳng vào).
</boi_canh>

<yeu_cau_chinh_xac>
1. **Thiết kế giao diện bám sát 2 Mockup & sử dụng trọn bộ 14 Asset:**
   - **Sảnh mở đầu (`#/` — Zero-Tutorial):** Không slogan, không lời giới thiệu dài. Hiển thị ảnh minh họa `empty-plate.png`, ô dán link/mã bài học + nút Mở, nút Tạo bài mới, thẻ **Bài học mẫu** (bấm vào chạy ngay) và danh sách bài gần đây.
   - **Màn hình học (`#/t/:id`):**
     - Thanh header mảnh: logo `favicon-64.png`, tên bài học, nút đổi ngôn ngữ `VI/EN`, nút Theme (`icon-theme.png`), nút Âm thanh (`icon-sound.png`), nút Trình nhập liệu (`icon-chef.png`), và nút cập nhật 1 chạm (`icon-update.png`) chỉ hiện khi có bản cập nhật Firestore hoặc PWA.
     - **Thanh Timeline tùy chỉnh:** tô màu accent cho đoạn giữ lại, làm mờ đoạn bị cắt, chấm nhỏ đánh dấu vị trí Note/Quiz, nút bật/tắt Smart Skip (`icon-smart-skip.png`), và **Unskip Toast 5 giây** kèm `icon-unskip.png` + thanh đếm ngược mảnh mỗi khi vừa nhảy đoạn.
     - **2 chế độ xem:**
       - *Fullscreen:* Timed Note hiển thị dạng pill kính mờ (backdrop-blur) neo ở **mép trên (top safe zone)** để không che bảng/slide/phụ đề, tự ẩn mượt sau `duration` giây; thanh điều khiển dưới tôn trọng `env(safe-area-inset-*)`.
       - *Split-view:* Tỷ lệ **60/40** trên điện thoại xoay ngang, **65/35** trên máy tính (khóa `clamp(320px, 32vw, 460px)` trên màn 21:9), có nút ẩn/hiện 1 chạm (`icon-splitview.png`). Panel phải gồm 4 tab icon (`icon-timed-note.png`, `icon-ref-card.png`, `icon-quiz.png`, `icon-playlist.png`) render Markdown + công thức KaTeX sạch đẹp.
   - **Màn hình nhập liệu (`#/chef`):** Sạch, rõ, hiện `chef-serving.png` khi lưu thành công; giữ nguyên Uncontrolled `<textarea id="chef-json">`, `<button id="chef-submit">`, `#chef-status`, `#chef-result-url` để không phá tương thích AI Agent.

2. **Hệ thống Theme 3 chế độ chuẩn OKLCH (`src/styles/theme.css`):**
   - Light Mode (nền kem ấm `#FAF8F5`, chữ than `#1E1E22`, accent mặc định `#D96B43`), Dark Mode (`#161618`), và **Custom Accent** (bộ chọn màu tự do + vài chấm màu gợi ý).
   - Dùng **OKLCH Relative Color Syntax** khóa độ sáng `L <= 0.52` cho nền nút accent để mọi màu người dùng chọn đều giữ độ tương phản chữ trắng $\ge 4.8:1$ (chuẩn WCAG AA).

3. **Micro-SFX tinh tế bằng Web Audio API (`src/core/sfx.ts`):**
   - Tổng hợp hoàn toàn bằng code (oscillator + gain envelope ngắn 25–80ms, 0ms độ trễ, KHÔNG tải file MP3, KHÔNG nhạc nền).
   - Tạo 5 âm thanh dịu tai, có cảm giác "chạm sướng tay": `tap` (click nhẹ gỗ/gốm), `skip` (whoosh cực êm khi Smart Skip nhảy đoạn), `note` (pop nhẹ khi Timed Note hiện), `correct` / `wrong` (cho Quiz), `ready` (chime nhẹ khi lưu bài / có cập nhật).
   - Tự `AudioContext.resume()` sau cử chỉ chạm đầu tiên, âm lượng mặc định êm nhẹ (~18% gain), có nút Mute 1 chạm lưu vào `localStorage`.

4. **Chuyển động & Transition mượt sáng tạo (60 FPS trên điện thoại):**
   - Chỉ animate `transform` và `opacity`; tôn trọng `prefers-reduced-motion`.
   - Chuyển đổi mượt giữa Fullscreen ↔ Split-view, hiệu ứng trượt nhẹ cho Timed Note top-pill, hiệu ứng spring nhẹ cho Unskip toast & Quiz feedback, phản hồi chạm $\le 100$ms.
   - Responsive hoàn hảo từ 360px dọc, điện thoại xoay ngang (`100dvh`, `safe-area-inset-*`, vùng chạm $\ge 44$px) tới màn hình 21:9.
</yeu_cau_chinh_xac>

<rang_buoc>
- Tuyệt đối không thêm nhạc nền, không thêm slogan/màn hình hướng dẫn tutorial dài.
- Giữ nguyên toàn bộ ID DOM của `#/chef` (`#chef-json`, `#chef-submit`, `#chef-status`, `#chef-result-url`).
- Kiểm tra `npm run build` 0 lỗi và push lên `main` để GitHub Actions tự deploy.
</rang_buoc>
