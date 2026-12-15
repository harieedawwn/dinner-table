# PROMPT 1 — Chạy trên Antigravity (Model: Gemini 4 Carbon Medium)
# Mục tiêu: Dựng khung dự án Vite + React + TS + Tailwind + PWA + Firebase + GitHub Actions Deploy

<boi_canh>
Repo GitHub: https://github.com/harieedawwn/dinner-table
Live URL (GitHub Pages): https://harieedawwn.github.io/dinner-table/ (subpath `/dinner-table/`).
Trong thư mục gốc của repo đã giải nén sẵn gói `dinner-table-handoff-pack.zip` gồm:
- `public/icons/` (4 cỡ icon PWA) & `public/assets/` (13 asset PNG nền trong suốt) & `ASSETS_INDEX.md`
- `src/config/firebase.ts` (đã điền sẵn `firebaseConfig` thật và hàm `ensureAnonymousAuth()`)
- `src/i18n/strings.ts` (bộ từ điển song ngữ VI/EN chuẩn)
- `AI_MANUAL.md`
</boi_canh>

<yeu_cau_chinh_xac>
1. Khởi tạo dự án **Vite + React + TypeScript + Tailwind CSS** ngay tại thư mục gốc repo (giữ nguyên các file đã giải nén trong `public/`, `src/config/firebase.ts`, `src/i18n/strings.ts`, `AI_MANUAL.md`).
2. Cài đầy đủ thư viện cần thiết cho toàn bộ dự án: `firebase`, `vite-plugin-pwa`, `jsonrepair`, `zod`, `marked`, `katex`, `@types/katex`, `nanoid`, `lucide-react`.
3. Cấu hình `vite.config.ts` với `base: '/dinner-table/'` và `vite-plugin-pwa`:
   - `registerType: 'prompt'` (KHÔNG dùng `autoUpdate` để tránh reload ngang video).
   - `manifest`: `name: "Dinner Table"`, `short_name: "Dinner Table"`, `id: "/dinner-table/"`, `scope: "/dinner-table/"`, `start_url: "/dinner-table/"`, `display: "standalone"`, `theme_color: "#D96B43"`, `background_color: "#FAF8F5"`, gắn đúng các file trong `public/icons/`.
   - `workbox`: `cleanupOutdatedCaches: true`, `ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^zarsrc$/]`.
4. Tạo hook `src/hooks/usePwaUpdate.ts`: đăng ký Service Worker với `updateViaCache: 'none'`, tự kiểm tra update mỗi khi `document.visibilityState === 'visible'` (hỗ trợ iOS Safari PWA), và trả về `{ needRefresh, applyUpdate }` để UI hiện nút cập nhật 1 chạm.
5. Tạo lớp dữ liệu Firestore `src/services/tableStore.ts`:
   - `saveTable(payload, existingId?)`: gọi `ensureAnonymousAuth()` ngầm, lưu lên collection `tables/{id}` (tạo ID mới 21 ký tự bằng `nanoid(21)` nếu chưa có) kèm `updatedAt: Date.now()`.
   - `useTableSubscription(tableId)`: dùng `onSnapshot` nhưng tách 2 state `activeTable` và `pendingTable`. Lần tải đầu gán vào `activeTable`; các lần thay đổi sau chỉ gán vào `pendingTable` và bật `hasPendingUpdate = true` + hàm `applyPendingUpdate()` để người dùng bấm cập nhật mà không làm giật video.
   - Lưu lịch sử các bàn đã mở vào `localStorage` (`recentTables`).
6. Tạo **Hash Router** đơn giản, sạch (`#/`, `#/t/:id`, `#/chef`, `#/chef/:id`) đọc `window.location.hash` (miễn nhiễm với `?zarsrc=` / `?fbclid=` của Zalo/FB).
7. Tạo Context song ngữ `src/i18n/I18nContext.tsx` dùng `src/i18n/strings.ts` (tự nhận diện ngôn ngữ trình duyệt lần đầu, lưu vào `localStorage`, có nút đổi nhanh `VI / EN`).
8. Tạo bộ **GitHub Actions workflow** `.github/workflows/deploy.yml` tự build và deploy lên GitHub Pages mỗi khi push lên nhánh `main`.
9. Tạo khung trang tạm sạch cho 3 route (`Home`, `TableView`, `ChefView`) để chạy `npm run build` thành công 0 lỗi TypeScript và đẩy lên GitHub Pages chạy được ngay.
</yeu_cau_chinh_xac>

<rang_buoc>
- Không xóa hoặc ghi đè `src/config/firebase.ts`, `public/icons/`, `public/assets/`, `design/`.
- Giữ ngôn ngữ UI an toàn, tự nhiên, không ép ẩn dụ bàn ăn/nhà bếp vào chữ nút bấm (đọc toàn bộ text từ `strings.ts`).
- Chạy `npm run build` kiểm tra 0 lỗi trước khi kết thúc.
</rang_buoc>
