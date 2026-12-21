# Bộ tài nguyên sản xuất video đa nền tảng — APC Explorers

Tài liệu này hướng dẫn quy trình tạo, xuất hàng loạt và gắn video giới thiệu + animation giải thích cho **toàn bộ 82 trang** (Hub trung tâm + 81 trang tra cứu chuyên ngành) trong kho `apc-explorers`, tối ưu cho **YouTube (16:9)**, **YouTube Shorts / TikTok / Instagram Reels (9:16)** và **LinkedIn**, giữ đúng tông màu **sáng, rõ ràng, dễ đọc** của hệ thống.

---

## 1. Kiến trúc tài nguyên trong kho

| Thành phần | Đường dẫn | Vai trò |
| --- | --- | --- |
| **Manifest video toàn bộ 82 trang** | `tools/video-manifest.json` | Chứa hook 3 giây (EN/VI/ZH), kịch bản 15–30s, prompt AI (Veo, Runway, CapCut, Remotion), tiêu đề, mô tả, hashtag và link UTM cho từng trang. |
| **Script tạo/cập nhật manifest** | `tools/build-video-manifest.js` | Tự động quét toàn bộ thư mục trang thật (bỏ qua 25 thư mục redirect), trích xuất tab, quy chuẩn QCVN/TCVN và sinh lại `tools/video-manifest.json`. |
| **Module hiển thị trên trang con** | `apc-video-kit.js` | Render khối Video & Hướng dẫn 3 bước + Kênh media + Bộ sao chép link UTM (3 ngôn ngữ EN/VI/ZH, lazy-load YouTube `youtube-nocookie.com` & MP4, tương thích iframe Google Sites, không ảnh hưởng `apc-related.js`). |
| **Script gắn module an toàn** | `tools/attach-video-kit.js` | Tự động gắn `<script src="../apc-video-kit.js"></script>` vào các trang công cụ mục tiêu, bỏ qua redirect/hub, hỗ trợ `--dry-run`, `--only=...`, `--remove`. |
| **Đồng bộ Hub** | `tools/sync-hub.js` | Đồng bộ `index.html` → `hub/index.html` sau khi cập nhật khu vực video & animation trên Hub. |

---

## 2. Quy chuẩn thẩm mỹ video (Tông sáng — Architectural Light)

- **Bảng màu đồng bộ với giao diện web:**
  - Nền chính: `#FFFFFF` (trắng bản vẽ) và `#F6F8FA` (xám sáng nhẹ) — **không dùng nền đen gắt** để đồng bộ với trang web và đọc tốt trên màn hình di động ngoài công trường.
  - Chữ chính: `#14181F` (độ tương phản cao > 14:1), chữ phụ `#56606D`.
  - Nhấn mạnh pháp lý / cảnh báo: `#C8191E` (đỏ QCVN), thông số kỹ thuật: `#0469A8` (xanh blueprint), đạt chuẩn: `#1D6B3F` (xanh lá).
- **Vùng an toàn (Safe Zone):**
  - **9:16 (Shorts / TikTok / Reels — 1080×1920):** chừa trống **220 px** phía dưới (nơi hiển thị caption/tên kênh) và **140 px** cạnh phải (nút Like/Share).
  - **16:9 (YouTube / LinkedIn / Web Embed — 1920×1080):** tiêu đề hook ở 1/3 trên, giao diện tính toán/bản vẽ ở giữa, thanh URL + UTM ở dải dưới.
- **Tốc độ & phụ đề:** nhịp 4 cảnh trong **24–26 giây** (0–3s Hook → 3–10s Chọn thông số → 10–21s Đối chiếu QCVN/TCVN → 21–26s CTA + Link UTM). Luôn có phụ đề đậm dễ đọc khi xem tắt tiếng (muted autoplay).

---

## 3. Quy trình sản xuất video hàng loạt (Batch Workflow)

### Bước 1 — Cập nhật manifest mới nhất
Khi thêm trang mới hoặc sửa tên tab/quy chuẩn, chạy:
```bash
node tools/build-video-manifest.js
```
Kết quả cập nhật `tools/video-manifest.json` cho toàn bộ các trang hiện có.

### Bước 2 — Chọn luồng xuất video theo công cụ

#### A. Luồng tự động hóa 100% bằng **Remotion** (khuyên dùng khi xuất 20–82 trang hàng loạt)
Mỗi trang trong `tools/video-manifest.json` đã có sẵn cấu hình `aiPrompts.remotion` (`compositionId`, `fps: 30`, `durationInFrames: 750`, `palette`, `props`).
1. Tạo dự án Remotion đọc trực tiếp `tools/video-manifest.json`.
2. Tạo 2 template component tái sử dụng: `ApcShort9x16` (1080×1920) và `ApcWide16x9` (1920×1080), nhận `props` từ từng mục trong `manifest.pages`.
3. Chạy vòng lặp render hàng loạt bằng CLI:
```bash
node -e "
const m = require('./tools/video-manifest.json');
for (const p of m.pages.slice(0, 10)) {
  console.log(\`npx remotion render src/index.ts ApcShort9x16 out/\${p.slug}-vi-9x16.mp4 --props='\${JSON.stringify(p.aiPrompts.remotion.props)}'\`);
}
"
```

#### B. Luồng tạo video AI / Motion bằng **Veo** hoặc **Runway**
1. Mở `tools/video-manifest.json`, lọc theo `slug` (ví dụ `far`, `fire`, `parking`, `unit-design`, `architecture-design`).
2. Sao chép trực tiếp `aiPrompts.veo` (cho Google Veo) hoặc `aiPrompts.runway` (cho Runway Gen-4) để tạo clip nền animation bản vẽ + chuyển động giao diện tông sáng.
3. Ghép 4 đoạn theo `script15to30s` (có sẵn `time`, `onScreenText` EN/VI/ZH và `voiceover` EN/VI/ZH).

#### C. Luồng dựng nhanh hàng loạt trên **CapCut**
1. Quay màn hình ngắn 10 giây thao tác trên trang thật (tỷ lệ 1300px cho 16:9 hoặc 390px cho 9:16).
2. Áp dụng đúng mốc cắt và kiểu chữ từ trường `aiPrompts.capcut` (0s / 3s / 10s / 21s).
3. Dán `onScreenText` (VI cho kênh Việt Nam, EN cho kênh quốc tế, ZH cho đối tác Hoa ngữ) và xuất MP4 H.264.

---

## 4. Quy trình đăng lên YouTube / Shorts / TikTok / Reels / LinkedIn & kéo traffic UTM

1. **Chuẩn hóa Metadata cho từng video:** lấy trực tiếp từ `social` trong `tools/video-manifest.json`:
   - **Tiêu đề:** `social.title.vi` (hoặc `.en` / `.zh`)
   - **Mô tả:** `social.description.vi` (đã chèn sẵn link UTM về đúng trang công cụ và link Hub)
   - **Hashtag:** `social.hashtags`
   - **Link ghim bình luận / Bio / Description:** lấy đúng nền tảng trong `social.utmLinks.<lang>.<platform>`:
     - `youtube`: `...?lang=vi&utm_source=youtube&utm_medium=social_video&utm_campaign=apc_video_<slug>`
     - `youtube_shorts`: `...?lang=vi&utm_source=youtube_shorts&utm_medium=short_video&utm_campaign=apc_video_<slug>`
     - `tiktok`: `...?lang=vi&utm_source=tiktok&utm_medium=short_video&utm_campaign=apc_video_<slug>`
     - `instagram_reels`: `...?lang=vi&utm_source=instagram_reels&utm_medium=short_video&utm_campaign=apc_video_<slug>`
     - `linkedin`: `...?lang=vi&utm_source=linkedin&utm_medium=social_video&utm_campaign=apc_video_<slug>`
2. **Gắn YouTube ID lên web (Lazy-load không làm chậm trang):**
   - Mở `apc-video-kit.js`, điền ID video đã đăng vào bảng `YOUTUBE_IDS`:
     ```js
     var YOUTUBE_IDS = {
       'far': { en: 'YOUTUBE_ID_EN', vi: 'YOUTUBE_ID_VI', zh: 'YOUTUBE_ID_ZH' },
       'fire': 'YOUTUBE_ID_COMMON'
     };
     ```
   - Hoặc thêm `<meta name="apc-youtube" content="YOUTUBE_ID">` vào `<head>` của trang cụ thể.
   - `apc-video-kit.js` chỉ tải iframe `youtube-nocookie.com` **khi người dùng bấm Play**, kèm sẵn nút **Mở trên YouTube ↗** làm fallback an toàn khi nhúng trong Google Sites iframe.
3. **Cập nhật link kênh chính thức:** chỉnh 1 lần duy nhất tại biến `CHANNELS` trong `apc-video-kit.js` và khối `.vs-soc-grid` trong `index.html` (sau đó chạy `node tools/sync-hub.js`).

---

## 5. Gắn module `apc-video-kit.js` vào các trang con

Luôn chạy khô (`--dry-run`) trước để kiểm tra danh sách an toàn:
```bash
# 1. Chạy khô kiểm tra các trang đủ điều kiện (tự bỏ qua 25 trang redirect & hub)
node tools/attach-video-kit.js --dry-run

# 2. Gắn vào một nhóm trang cụ thể (nếu muốn thử nghiệm từng đợt)
node tools/attach-video-kit.js --apply --only=architecture-design,far,fire,parking,unit-design

# 3. Gắn hàng loạt cho toàn bộ 81 trang công cụ
node tools/attach-video-kit.js --apply
```

Sau khi gắn hoặc sửa `apc-video-kit.js`, nhớ tăng phiên bản cache trong `sw.js` (ví dụ `apc-v101` → `apc-v102`).
