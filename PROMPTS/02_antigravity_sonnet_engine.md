# PROMPT 2 — Chạy trên Antigravity (Model: Claude Sonnet 5.5 Medium)
# Mục tiêu: Code 2 lõi logic khó nhất: YouTube Smart Skip Engine & Chef Dropzone chịu lỗi

<boi_canh>
Dự án Dinner Table đã có sẵn khung Vite + React + TS + PWA + Firestore + Hash Router + `src/i18n/strings.ts` từ Bước 1.
Cần xây dựng 2 mô-đun lõi với độ ổn định cao trên Desktop, Android Chrome PWA và iOS Safari PWA.
</boi_canh>

<yeu_cau_chinh_xac>
1. **Schema & 3-Layer Tolerant Parser (`src/core/lessonSchema.ts`):**
   - Định nghĩa Flat JSON Schema bằng `zod`: `title`, `videos[]` (tự trích YouTube `videoId` từ mọi dạng link `youtube.com/watch?v=`, `youtu.be/`, `shorts/`, hoặc ID thuần), `skips[]` (`v`, `start`, `end`, `reason?`), `notes[]` (`v`, `at`, `duration` mặc định `8`, `pause` mặc định `false`, `md`), `refs[]` (`v?`, `at?`, `title`, `summary`, `url`), `quizzes[]` (`v?`, `at?`, `q`, `options`, `answer`, `explain?`), và cờ `_end?: boolean`.
   - Hỗ trợ parse linh hoạt thời gian: số giây (`195`) lẫn chuỗi `"MM:SS"` / `"HH:MM:SS"`.
   - Đường ống phân tích 3 lớp: (1) `jsonrepair` gỡ markdown fence & vá lỗi ngoặc/dấu phẩy → (2) `JSON.parse` → (3) `zod.safeParse` kèm cô lập lỗi từng item (1 note lỗi không làm sập cả bài) và kiểm tra cờ `_end: true` (nếu thiếu thì cảnh báo nhẹ có thể bị cắt cụt). Trả về danh sách lỗi rõ ràng theo từng trường/dòng.
   - Tạo sẵn 1 **Bài học mẫu (Sample Lesson)** chuẩn JSON tích hợp sẵn (`src/core/sampleLessons.ts`) dùng video học tập YouTube nhúng được, có đủ `skips`, `notes` (có công thức KaTeX), `refs`, `quizzes` để người dùng bấm thử ngay ở màn hình mở đầu.

2. **YouTube Smart Skip Engine (`src/core/useSmartYouTubePlayer.ts` & `src/components/YouTubeStage.tsx`):**
   - Dùng trực tiếp **YouTube IFrame Player API** (không dùng Plyr/Vidstack).
   - Bắt buộc cấu hình `playerVars: { playsinline: 1, fs: 0, rel: 0, modestbranding: 1, enablejsapi: 1, origin: window.location.origin }` và đặt `referrerpolicy="strict-origin-when-cross-origin"` trên `<iframe>` (né lỗi Error 153 mới của YouTube).
   - Memo hóa `<YouTubeStage />` theo `videoId` để khi Firestore cập nhật Note/Skip/Quiz mà `videoId` không đổi thì video KHÔNG bị reload.
   - **Smart Skip State Machine:**
     - Chỉ chạy polling `setInterval` (200ms) khi trạng thái `PLAYING (1)`, dừng ngay khi `PAUSED`/`BUFFERING`/`ENDED`.
     - Chỉ auto-skip khi thời gian đi tuyến tính qua đầu đoạn (`prevTime < start && currentTime >= start`), dùng `seekTo(end, true)`, lưu `lastSkippedSegment` + vùng đệm keyframe `0.5s` để chống lặp skip vô hạn.
     - Nếu người dùng chủ động kéo tua ngược vào giữa đoạn bị cắt → KHÔNG tự cắt lại đoạn đó cho tới khi ra khỏi đoạn.
     - Nếu đoạn skip kết thúc sát `duration - 1s` → tự gọi chuyển sang video kế tiếp trong playlist thay vì `seekTo(duration)`.
     - Khi auto-skip kích hoạt: phát sự kiện hiện **Unskip Toast trong 5 giây** (bấm để quay lại `start` và tạm bỏ qua skip cho đoạn đó).
     - Chuyển video bằng `loadVideoById` trên cùng instance `<iframe>`, **lưu và khôi phục `playbackRate`** sau khi video mới vào `PLAYING`. Nếu sau 2 giây trên iOS Safari video kế tiếp không tự chạy, hiện nút chạm lớn *"Chạm để phát video tiếp theo"*.
   - **Hybrid Fullscreen:** Feature-detect `Element.requestFullscreen` + `screen.orientation.lock('landscape')` cho Android/Desktop/iPadOS; fallback **Custom CSS Fullscreen** (`position: fixed; inset: 0; width: 100dvw; height: 100dvh;`) cho iPhone Safari PWA. Đảm bảo không thẻ tổ tiên nào của player có `transform` hay `overflow: hidden` phá vỡ `position: fixed`.

3. **Chef Dropzone (`src/pages/ChefPage.tsx` — route `#/chef` & `#/chef/:id`):**
   - Tuyệt đối không có popup/modal/banner cản màn hình.
   - Tab **Nhập JSON (mặc định)**: dùng **Uncontrolled `<textarea id="chef-json">`** (`useRef`, KHÔNG dùng React `value` + `onChange`) kèm `<label htmlFor="chef-json">` rõ ràng để AI Browser Agent dùng lệnh `fill()` nạp cục JSON lớn trong 1 phát ăn 100%.
   - Nút `<button id="chef-submit" type="submit">` ghim cố định ở thanh trên/dưới luôn thấy trong viewport.
   - Vùng trạng thái `<div id="chef-status" role="status" aria-live="polite">` hiển thị ngay link kết quả trong `<input id="chef-result-url" readOnly />` + thẻ `<a href>`, nút sao chép, và hiển thị lỗi từng dòng nếu JSON hỏng.
   - Tab **Chỉnh tay**: form gọn cho phép thêm/xóa video, mốc skip, note, ref, quiz rồi lưu thẳng lên Firestore.
</yeu_cau_chinh_xac>

<rang_buoc>
- Chạy `npm run build` đảm bảo 0 lỗi TypeScript và đẩy code lên repo.
- Mọi chuỗi hiển thị đều đọc từ `useI18n()` (`src/i18n/strings.ts`), không hardcode chữ.
</rang_buoc>
