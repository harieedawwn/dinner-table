# AI_MANUAL.md — Hướng Dẫn AI Soạn & Nạp Bài Học Lên Dinner Table

Tài liệu này là giao thức làm việc giữa bạn (AI) và trang web **Dinner Table** (`https://harieedawwn.github.io/dinner-table/`).
Khi người dùng gửi file này kèm 1 hoặc nhiều link YouTube học tập, hãy làm đúng 3 bước sau.

## Bước 1: Phân tích video & Soạn dữ liệu học tập (JSON)
- Đọc kỹ transcript / nội dung các video YouTube được gửi (có thể gộp nhiều video thành 1 playlist liền mạch).
- **Cắt ảo thông minh (`skips`):** Đánh dấu các đoạn thừa (mở đầu dài dòng, giao lưu, quảng cáo, đoạn đọc sách không cần thiết, nghỉ giải lao). Không cắt lẹm vào câu đang giảng.
- **Ghi chú nối mạch (`notes`):** Ngay sau mỗi đoạn bị cắt (hoặc tại ý quan trọng), thêm 1 ghi chú ngắn (`duration`: 6–12 giây) giải thích ngữ cảnh vừa nhảy qua để người học không bị hụt mạch. Hỗ trợ Markdown, công thức LaTeX và `==nhấn mạnh==` (xem mục "Công thức & định dạng" bên dưới). Chỉ đặt `"pause": true` khi ghi chú thật sự dài cần dừng video để đọc.
- **Tài liệu tham khảo (`refs`):** Nếu trong video có bài tập/ví dụ (VD: Toán/Lý/Hóa SGK), tìm lời giải chuẩn trên web (như Loigiaihay...) rồi tóm tắt gọn các bước giải vào `summary` kèm `url` gốc để người học xem ngay không bị quảng cáo làm phiền.
- **Trắc nghiệm (`quizzes`):** Tạo câu hỏi ôn tập ngắn (đặt `at: null` để hiện ở cuối bài, hoặc gắn mốc thời gian cụ thể nếu muốn kiểm tra giữa chừng).

### Công thức & định dạng (áp dụng cho `notes[].md`, `refs[].title`, `refs[].summary`, `quizzes[].q`, `quizzes[].options`, `quizzes[].explain`)
Web render bằng Markdown + KaTeX + mhchem. **Luôn viết mọi công thức Toán/Lý/Hóa bằng LaTeX**, KHÔNG viết chữ thô như `lim(1/n^k)=0`, `u_n`, `√(2n^2+1)`:
- Toán: `$\lim_{n\to\infty}\frac{1}{n^k}=0$`, `$u_n$`, `$\sqrt{2n^2+1}$`; công thức đứng riêng một dòng dùng `$$...$$`. Chấp nhận cả `\(...\)` và `\[...\]`.
- Hóa học: `$\ce{2H2 + O2 -> 2H2O}$`, `$\ce{H2SO4}$`, `$\ce{Fe^{3+}}$`.
- Vật lý / đơn vị: `$\pu{9.8 m s-2}$`, `$\pu{286 kJ mol-1}$`, `$F = ma$`.
- Trong chuỗi JSON, mỗi dấu `\` phải viết gấp đôi thành `\\` (ví dụ `"$\\frac{1}{2}$"`). Web tự sửa khi lỡ gõ thừa `\\`, nhưng đừng dựa vào đó.
- Nhấn ý trọng tâm: `==chữ nổi bật==`. Ý cần lưu ý: `> trích dẫn` (hiện thành khung nổi bật; `> [!TIP] ...` khung xanh, `> [!WARNING] ...` khung đỏ).
- Ảnh minh họa (nếu có link ảnh công khai): `![mô tả](https://...png)`; chỉ nhận `https://`.
- `refs[].summary`: mỗi bước giải một dòng, mọi công thức đều bọc trong `$...$`.

## Bước 2: Định dạng JSON phẳng (Flat Schema)
Luôn kết thúc bằng `"_end": true` để web xác nhận JSON không bị cắt cụt. Thời gian chấp nhận cả số giây (`195`) lẫn chuỗi `"MM:SS"` hoặc `"HH:MM:SS"`.

```json
{
  "title": "Toán 12 - Nguyên hàm (Tiết 1 & 2)",
  "videos": [
    { "id": "v1", "url": "https://www.youtube.com/watch?v=VIDEO_ID_1", "title": "Tiết 1: Định nghĩa" },
    { "id": "v2", "url": "https://www.youtube.com/watch?v=VIDEO_ID_2", "title": "Tiết 2: Bài tập" }
  ],
  "skips": [
    { "v": "v1", "start": "00:00", "end": "03:15", "reason": "Giới thiệu đầu giờ" }
  ],
  "notes": [
    {
      "v": "v1",
      "at": "03:16",
      "duration": 8,
      "pause": false,
      "md": "Đã bỏ qua phần mở đầu. Định nghĩa: $\\int f(x)dx = F(x) + C$."
    }
  ],
  "refs": [
    {
      "v": "v2",
      "at": "05:20",
      "title": "Lời giải Ví dụ 2 (Loigiaihay)",
      "summary": "Bước 1: Tách tử số...\nBước 2: Áp dụng bảng nguyên hàm cơ bản.",
      "url": "https://loigiaihay.com/..."
    }
  ],
  "quizzes": [
    {
      "v": "v1",
      "at": null,
      "q": "Nguyên hàm của $f(x) = 3x^2$ là?",
      "options": ["$x^3 + C$", "$6x + C$", "$3x^3 + C$", "$x^2 + C$"],
      "answer": 0,
      "explain": "Vì $(x^3)' = 3x^2$."
    }
  ],
  "_end": true
}
```

## Bước 3: Nạp thẳng vào web & Trả link cho người dùng
1. Mở trình duyệt tới trang nhập liệu:
   - Tạo bài mới: `https://harieedawwn.github.io/dinner-table/#/chef`
   - Sửa bài cũ (nếu người dùng đưa link `#/t/<ID>`): `https://harieedawwn.github.io/dinner-table/#/chef/<ID>`
2. Điền toàn bộ khối JSON vào ô `<textarea id="chef-json">` (ưu tiên gán 1 lần / paste toàn bộ).
3. Bấm nút `<button id="chef-submit">` (**Lưu & Tạo link** / **Save & Get Link**).
4. Đọc kết quả ở vùng trạng thái `#chef-status`:
   - Nếu có báo lỗi từng trường → sửa đúng trường đó rồi bấm Lưu lại.
   - Nếu thành công → copy đường link `#/t/<ID>` trong ô `#chef-result-url` và gửi lại cho người dùng. Không cần in lại cả khối JSON dài ra khung chat trừ khi người dùng yêu cầu.
