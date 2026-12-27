#!/usr/bin/env node
/* APC Design Hub: Studio-Quality 9:16 YouTube Shorts Batch Video Renderer.
   Produces vertical 1080x1920, 24fps, 48-56s MP4 videos matching APC Design Hub's exact light
   architectural branding (grid paper, red/blue/green/amber accents, chapter progress bar,
   real captured Vietnamese UI screenshots with smooth Ken Burns zoom/pan, row-by-row animated
   metric cards & tables, APC red-square outro, neural Vietnamese voiceover + subtle ambient pad,
   and 9:16 safe-zone synchronized subtitles).

   Usage (from repo root):
     node tools/render-batch-shorts.js --only=setback,far,fire,parking,unit-design --lang=vi
     node tools/render-batch-shorts.js --only=setback --lang=all --engine=auto
     node tools/render-batch-shorts.js --only=setback --lang=en --voice="en-US-AndrewMultilingualNeural"
     node tools/render-batch-shorts.js --only=setback --lang=zh --voice="zh-CN-YunyangNeural" */

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MANIFEST_PATH = path.join(__dirname, 'video-manifest.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp'
};

function getFfmpegPath() {
  const out = execFileSync('python', ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).trim();
  if (!out || !fs.existsSync(out)) throw new Error('imageio-ffmpeg binary not found');
  return out;
}

/* Curated Batch 1 scripts (5 core pages WITHOUT existing video) — 100% verified to Vietnam codes */
const BATCH_SPECS = {
  setback: {
    brandHeader: 'DESIGN HUB · KHOẢNG LÙI CÔNG TRÌNH',
    hookTag: 'LỖI HAY BỊ TRẢ HỒ SƠ XIN PHÉP',
    hookTitle: 'Lộ giới 12m, nhà cao 22m phải lùi mấy mét?',
    hookSub: 'Đừng nhớ nhầm bảng cũ — kiểm tra ngay theo QCVN 01:2026!',
    codes: ['QCVN 01:2026/BXD', 'QĐ 81/2026 TP.HCM', 'QĐ 73/2024 Hà Nội'],
    uiShots: [
      { tab: 'section', badge: 'BƯỚC 1 · NHẬP LỘ GIỚI & CHIỀU CAO', focus: { sx: 0.0, sy: 0.06, sw: 1.0, sh: 0.62, ex: 0.05, ey: 0.14, ew: 0.88, eh: 0.56 } },
      { tab: 'drawings', badge: 'BƯỚC 2 · ĐỐI CHIẾU BẢN VẼ TỶ LỆ', focus: { sx: 0.0, sy: 0.08, sw: 1.0, sh: 0.65, ex: 0.06, ey: 0.18, ew: 0.86, eh: 0.55 } }
    ],
    metricsTitle: 'Con số kiểm soát cốt lõi',
    metricsCode: 'QCVN 01:2026 · Bảng 7',
    metrics: [
      { val: '0 – 6 m', label: 'Khoảng lùi tối thiểu', sub: 'Theo bề rộng đường & chiều cao H', color: '#0469a8' },
      { val: '≥ 6 m', label: 'Công trình cao ≥ 28 m', sub: 'Bắt buộc lùi trên mọi tuyến đường', color: '#c8191e' },
      { val: '0,9 – 1,4 m', label: 'Độ vươn ban công', sub: 'Phụ thuộc lộ giới & quy chế TP', color: '#b45f06' },
      { val: '≥ 3,5 m', label: 'Cao độ đáy ô văng', sub: 'An toàn thông thủy vỉa hè đô thị', color: '#1d6b3f' }
    ],
    tableTitle: 'So sánh nhanh áp dụng thực tế',
    tableRows: [
      ['Đường < 19 m · H < 19 m', 'Lùi 0 m (theo quy hoạch)'],
      ['Đường < 19 m · H = 22 m', 'Lùi tối thiểu 3 m'],
      ['Đường ≥ 22 m · H ≥ 28 m', 'Lùi tối thiểu 6 m'],
      ['TP.HCM vs Hà Nội', 'Đối chiếu QĐ 81/2026 & QĐ 73/2024']
    ],
    benefits: [
      'Tự kéo thanh trượt kiểm tra lô đất trong 10 giây',
      'Mặt cắt chỉ giới đường đỏ & CGXD tự vẽ đúng tỷ lệ',
      'Tránh sai khoảng lùi & độ vươn khi nộp hồ sơ XPXD'
    ],
    beats: [
      {
        id: 'hook', chapter: '01 · Hook',
        lines: [
          { voice: 'Lộ giới mười hai mét, xây nhà cao hai mươi hai mét thì phải lùi bao nhiêu mét để không bị trả hồ sơ xin phép?', caption: 'Lộ giới 12m, nhà cao 22m phải lùi mấy mét?' }
        ]
      },
      {
        id: 'ui1', chapter: '02 · Tự kiểm tra',
        lines: [
          { voice: 'Đừng dò tay bảng PDF cũ nữa. Mở ngay trang Khoảng lùi công trình trên Design Hub.', caption: 'Mở trang Khoảng lùi trên Design Hub (miễn phí)' },
          { voice: 'Bước một, kéo thanh trượt bề rộng lộ giới và chiều cao công trình, mặt cắt chỉ giới đường đỏ và chỉ giới xây dựng sẽ cập nhật tức thì.', caption: 'Bước 1: Kéo thanh trượt lộ giới & chiều cao H' }
        ]
      },
      {
        id: 'ui2', chapter: '03 · Bản vẽ tỷ lệ',
        lines: [
          { voice: 'Bước hai, chuyển sang tab Bản vẽ và Ban công để kiểm tra ngay độ vươn tối đa ra mặt phố cùng cao độ thông thủy an toàn.', caption: 'Bước 2: Xem mặt cắt tỷ lệ & độ vươn ban công' }
        ]
      },
      {
        id: 'metrics', chapter: '04 · Quy chuẩn',
        lines: [
          { voice: 'Nắm chắc các mốc vàng theo QCVN 01 năm 2026: nhà từ hai mươi tám mét trở lên bắt buộc lùi tối thiểu sáu mét trên mọi tuyến đường.', caption: 'QCVN 01:2026: H ≥ 28m bắt buộc lùi ≥ 6m' },
          { voice: 'Trang cũng đối chiếu sẵn Quyết định 81 của Thành phố Hồ Chí Minh và Quyết định 73 của Hà Nội để bạn áp dụng chuẩn từng địa phương.', caption: 'Đối chiếu sẵn TP.HCM (QĐ 81) & Hà Nội (QĐ 73)' }
        ]
      },
      {
        id: 'value', chapter: '05 · Lợi ích',
        lines: [
          { voice: 'Nhờ kiểm tra trực quan trước khi vẽ, bạn chốt mặt bằng nhanh gấp mười lần và tránh lỗi bị trả hồ sơ thẩm định.', caption: 'Chốt phương án nhanh · Tránh lỗi trả hồ sơ' }
        ]
      },
      {
        id: 'cta', chapter: '06 · Dùng ngay',
        lines: [
          { voice: 'Bấm ngay link miễn phí ở phần mô tả hoặc bình luận ghim để tự kiểm tra lô đất của bạn trên Design Hub nhé!', caption: 'Bấm link ở mô tả / bình luận ghim để dùng miễn phí 👇' }
        ]
      }
    ]
  },

  far: {
    brandHeader: 'DESIGN HUB · HỆ SỐ SỬ DỤNG ĐẤT (FAR)',
    hookTag: 'TỐI ƯU DIỆN TÍCH SÀN HỢP PHÁP',
    hookTitle: 'Làm sao xin thưởng hệ số FAR theo QCVN 01:2026?',
    hookSub: 'Tính nhanh FAR gốc, thưởng TOD & giới hạn trần 13–18 lần!',
    codes: ['QCVN 01:2026/BXD', 'Bảng 12 · Mục 2.5.3.5', 'TT 34/2026/TT-BXD'],
    uiShots: [
      { tab: 'calc', badge: 'BƯỚC 1 · NHẬP LÔ ĐẤT & SỐ TẦNG TÍNH FAR', focus: { sx: 0.0, sy: 0.05, sw: 1.0, sh: 0.62, ex: 0.04, ey: 0.14, ew: 0.90, eh: 0.56 } },
      { tab: 'drawings', badge: 'BƯỚC 2 · ĐỐI CHIẾU SƠ ĐỒ FAR LINH HOẠT', focus: { sx: 0.0, sy: 0.08, sw: 1.0, sh: 0.65, ex: 0.06, ey: 0.17, ew: 0.86, eh: 0.56 } }
    ],
    metricsTitle: 'Giới hạn & cơ chế thưởng FAR',
    metricsCode: 'QCVN 01:2026/BXD',
    metrics: [
      { val: '≤ 13', label: 'Trần FAR tiêu chuẩn', sub: 'Công trình cao ≥ 46 m (2.5.3.5)', color: '#0469a8' },
      { val: '≤ 18', label: 'Trần FAR khi đủ điều kiện', sub: 'Khu TOD / hạ tầng đáp ứng sức chứa', color: '#1d6b3f' },
      { val: '3 loại', label: 'FAR linh hoạt mới', sub: 'Gốc · Thưởng cộng thêm · Khu TOD', color: '#b45f06' },
      { val: 'NĐ 103', label: 'Nghĩa vụ tài chính', sub: 'Điều 14 tính tiền phần sàn tăng thêm', color: '#c8191e' }
    ],
    tableTitle: 'Quy trình tự rà soát FAR dự án',
    tableRows: [
      ['Bước 1 · Tính FAR gốc', 'Tổng diện tích sàn nổi / diện tích đất'],
      ['Bước 2 · Kiểm tra sức chứa', 'Hạ tầng kỹ thuật & hạ tầng xã hội'],
      ['Bước 3 · Hệ số thưởng TOD', 'Áp dụng quanh nhà ga đường sắt đô thị'],
      ['Bước 4 · Đối chiếu 1/500', 'Khớp quy chế TP.HCM & Hà Nội']
    ],
    benefits: [
      'Tự tính ngay tổng diện tích sàn GFA & hệ số FAR',
      'Hiểu rõ điều kiện nâng trần FAR từ 13 lên đến 18',
      'Nắm quy định nộp tiền sàn tăng thêm theo NĐ 103/2024'
    ],
    beats: [
      {
        id: 'hook', chapter: '01 · Hook',
        lines: [
          { voice: 'Cùng một diện tích khu đất, vì sao có dự án xin được hệ số sử dụng đất cao hơn hẳn theo QCVN 01 năm 2026?', caption: 'Vì sao cùng lô đất nhưng được thưởng thêm FAR?' }
        ]
      },
      {
        id: 'ui1', chapter: '02 · Tự tính FAR',
        lines: [
          { voice: 'Mở trang Hệ số sử dụng đất linh hoạt trên Design Hub để tự tính cho dự án của bạn chỉ trong vài chục giây.', caption: 'Mở công cụ Hệ số FAR linh hoạt trên Design Hub' },
          { voice: 'Bước một, nhập diện tích lô đất, mật độ khối đế, khối tháp và số tầng để hệ thống tự tính FAR gốc và tổng diện tích sàn.', caption: 'Bước 1: Nhập diện tích đất & số tầng → ra ngay FAR' }
        ]
      },
      {
        id: 'ui2', chapter: '03 · Sơ đồ TOD',
        lines: [
          { voice: 'Bước hai, mở tab Bản vẽ và Ba loại FAR linh hoạt để đối chiếu điều kiện thưởng sàn quanh khu vực TOD và giới hạn sức chứa hạ tầng.', caption: 'Bước 2: Đối chiếu bản vẽ FAR linh hoạt & khu TOD' }
        ]
      },
      {
        id: 'metrics', chapter: '04 · Mốc QCVN',
        lines: [
          { voice: 'Ghi nhớ hai mốc quan trọng: công trình từ bốn mươi sáu mét có trần FAR là mười ba, và có thể lên tối đa mười tám khi đáp ứng đủ điều kiện mục 2.5.3.5.', caption: 'Công trình ≥ 46m: trần FAR 13 (tối đa 18 khi đủ ĐK)' },
          { voice: 'Trang còn tóm tắt rõ cách tính nghĩa vụ tài chính phần sàn tăng thêm theo Nghị định 103.', caption: 'Tóm tắt sẵn cách tính phí tăng FAR (NĐ 103/2024)' }
        ]
      },
      {
        id: 'value', chapter: '05 · Lợi ích',
        lines: [
          { voice: 'Chủ đầu tư và kiến trúc sư chốt bài toán hiệu quả sử dụng đất nhanh hơn, chuẩn quy chuẩn mới và giảm rủi ro điều chỉnh quy hoạch.', caption: 'Tối ưu GFA hợp pháp · Giảm rủi ro điều chỉnh 1/500' }
        ]
      },
      {
        id: 'cta', chapter: '06 · Dùng ngay',
        lines: [
          { voice: 'Bấm ngay link miễn phí ở mô tả hoặc bình luận ghim để tự tính FAR cho khu đất của bạn trên Design Hub!', caption: 'Bấm link ở mô tả / bình luận ghim để tính FAR ngay 👇' }
        ]
      }
    ]
  },

  fire: {
    brandHeader: 'DESIGN HUB · PHÒNG CHÁY CHỮA CHÁY',
    hookTag: 'TRÁNH KẸT THẨM DUYỆT PCCC',
    hookTitle: '3 lỗi PCCC QCVN 06 hay làm kẹt hồ sơ nhất!',
    hookSub: 'Tự kiểm tra đường xe chữa cháy, lối thoát nạn & khoang cháy.',
    codes: ['QCVN 06:2022/BXD', 'Luật 55/2024/QH15', 'NĐ 105/2025/NĐ-CP'],
    uiShots: [
      { tab: 'height', badge: 'BƯỚC 1 · XÁC ĐỊNH CHIỀU CAO PCCC & NGƯỠNG', focus: { sx: 0.0, sy: 0.06, sw: 1.0, sh: 0.62, ex: 0.05, ey: 0.14, ew: 0.88, eh: 0.56 } },
      { tab: 'escape', badge: 'BƯỚC 2 · ĐỐI CHIẾU LỐI THOÁT NẠN & KHOẢNG CÁCH', focus: { sx: 0.0, sy: 0.06, sw: 1.0, sh: 0.64, ex: 0.05, ey: 0.16, ew: 0.88, eh: 0.56 } }
    ],
    metricsTitle: 'Thông số PCCC bắt buộc kiểm tra',
    metricsCode: 'QCVN 06:2022 + SĐ 1:2023',
    metrics: [
      { val: '≥ 3,5 m', label: 'Đường xe chữa cháy', sub: 'Rộng thông thủy & cao ≥ 4,5 m', color: '#c8191e' },
      { val: '> 28 m', label: 'Thang không nhiễm khói', sub: 'Bắt buộc N1 / N2 có sảnh tăng áp', color: '#0469a8' },
      { val: '> 50 m', label: 'Thang máy chữa cháy', sub: 'Hoặc tầng hầm sâu hơn 9 m', color: '#b45f06' },
      { val: '> 100 m', label: 'Tầng / gian lánh nạn', sub: 'Bố trí cách nhau tối đa 20 tầng', color: '#1d6b3f' }
    ],
    tableTitle: 'Checklist tự soát hồ sơ PCCC',
    tableRows: [
      ['1. Đường & bãi đỗ xe chữa cháy', 'Rộng ≥ 3,5 m · khoảng cách tới tường'],
      ['2. Khoảng cách thoát nạn', 'Hành lang cụt & 2 lối ra phân tán'],
      ['3. Bậc chịu lửa & khoang cháy', 'Giới hạn REI tường, sàn, vách ngăn'],
      ['4. Căn cứ pháp lý 2025–2026', 'Luật 55/2024 & NĐ 105/2025 hợp nhất']
    ],
    benefits: [
      'Đủ 14 mục tra cứu PCCC từ quy trình đến chi tiết kỹ thuật',
      'Cập nhật sẵn văn bản hợp nhất 92/VBHN-BXD (2026)',
      'Phát hiện sớm lỗi thoát nạn trước khi nộp thẩm duyệt'
    ],
    beats: [
      {
        id: 'hook', chapter: '01 · Hook',
        lines: [
          { voice: 'Chỉ một lỗi nhỏ về khoảng cách thoát nạn hay đường xe chữa cháy cũng có thể làm hồ sơ PCCC bị trả lại cả tháng!', caption: '1 lỗi nhỏ PCCC có thể làm kẹt thẩm duyệt cả tháng!' }
        ]
      },
      {
        id: 'ui1', chapter: '02 · Chiều cao PCCC',
        lines: [
          { voice: 'Mở ngay trang Phòng cháy chữa cháy trên Design Hub để tự rà soát toàn bộ hồ sơ theo QCVN 06.', caption: 'Mở trang PCCC QCVN 06 trên Design Hub' },
          { voice: 'Bước một, kiểm tra đúng cách đo chiều cao PCCC và các mốc kích hoạt yêu cầu về bậc chịu lửa, thang thoát nạn và thang máy chữa cháy.', caption: 'Bước 1: Kiểm tra chiều cao PCCC & mốc kích hoạt' }
        ]
      },
      {
        id: 'ui2', chapter: '03 · Lối thoát nạn',
        lines: [
          { voice: 'Bước hai, mở tab Đường thoát nạn và Đường xe chữa cháy để đối chiếu khoảng cách di chuyển tối đa, bề rộng cửa ra và bán kính quay xe.', caption: 'Bước 2: Soát khoảng cách thoát nạn & đường xe CC' }
        ]
      },
      {
        id: 'metrics', chapter: '04 · Mốc QCVN 06',
        lines: [
          { voice: 'Bốn con số không được quên: đường xe chữa cháy rộng tối thiểu ba phẩy năm mét, trên hai mươi tám mét cần thang không nhiễm khói, trên năm mươi mét cần thang chữa cháy và trên một trăm mét phải có tầng lánh nạn.', caption: '4 mốc vàng: Đường ≥3,5m · >28m · >50m · >100m' }
        ]
      },
      {
        id: 'value', chapter: '05 · Lợi ích',
        lines: [
          { voice: 'Mọi điều khoản đã cập nhật theo Luật PCCC 55 năm 2024 và Nghị định 105 năm 2025, giúp bạn soát bản vẽ nhanh và chuẩn ngay từ bước cơ sở.', caption: 'Cập nhật Luật 55/2024 & NĐ 105/2025 · Chuẩn từ TKCS' }
        ]
      },
      {
        id: 'cta', chapter: '06 · Dùng ngay',
        lines: [
          { voice: 'Lưu video và bấm link miễn phí ở mô tả hoặc bình luận ghim để tự kiểm tra hồ sơ PCCC trên Design Hub ngay nhé!', caption: 'Bấm link ở mô tả / bình luận ghim để soát PCCC ngay 👇' }
        ]
      }
    ]
  },

  parking: {
    brandHeader: 'DESIGN HUB · BÃI ĐỖ XE & SẠC XE ĐIỆN EV',
    hookTag: 'QUY ĐỊNH MỚI HIỆU LỰC 12/2026',
    hookTitle: 'Thiết kế bãi đỗ xe & chỗ sạc EV theo QCVN mới 2026!',
    hookSub: 'Tra kích thước ô đỗ, độ dốc ram hầm & yêu cầu sạc xe điện.',
    codes: ['QCVN 04 SĐ 01:2026', 'QCVN 07-11:2026', 'QCVN 13:2018/BXD'],
    uiShots: [
      { tab: 'layout', badge: 'BƯỚC 1 · BỐ TRÍ Ô ĐỖ XE & LÀN XE CHẠY', focus: { sx: 0.0, sy: 0.05, sw: 1.0, sh: 0.62, ex: 0.04, ey: 0.14, ew: 0.90, eh: 0.56 } },
      { tab: 'acc', badge: 'BƯỚC 2 · KIỂM TRA CHỖ SẠC EV & NGƯỜI KHUYẾT TẬT', focus: { sx: 0.0, sy: 0.07, sw: 1.0, sh: 0.64, ex: 0.05, ey: 0.16, ew: 0.88, eh: 0.55 } }
    ],
    metricsTitle: 'Thông số vàng thiết kế tầng hầm đỗ xe',
    metricsCode: 'QCVN 04 SĐ 2026 · QCVN 07-11',
    metrics: [
      { val: '2,5 × 5,0 m', label: 'Ô đỗ ô tô tiêu chuẩn', sub: 'Làn xe quay đầu rộng ≥ 5,5–6,0 m', color: '#0469a8' },
      { val: '≤ 15–18%', label: 'Độ dốc ram hầm thẳng', sub: 'Ram cong tối đa ≤ 13% · đoạn chuyển dốc', color: '#b45f06' },
      { val: '20–25 m²', label: 'Định mức đỗ xe chung cư', sub: '20 m²/100 m² sàn căn hộ (QCVN 04)', color: '#1d6b3f' },
      { val: '15/12/2026', label: 'Bắt buộc quy định EV', sub: 'Khu sạc & đổi pin xe điện + ngăn cháy', color: '#c8191e' }
    ],
    tableTitle: '4 hạng mục dễ bị thiếu khi duyệt hầm xe',
    tableRows: [
      ['Ô đỗ & làn xe', 'Bố trí vuông góc 90° vs xiên 45°'],
      ['Ram dốc & bán kính quay', 'Chống cạ gầm tại đỉnh & chân ram'],
      ['Chỗ đỗ xe máy & xe đạp', 'Tách luồng giao thông an toàn'],
      ['Khu sạc xe điện EV', 'Tách khoang cháy & thông gió riêng']
    ],
    benefits: [
      'Tự tính tổng diện tích đỗ xe yêu cầu cho toàn dự án',
      'Cập nhật sẵn QCVN 04 SĐ 01:2026 & QCVN 07-11:2026',
      'Kiểm tra nhanh ram dốc, bán kính quay xe & khu sạc EV'
    ],
    beats: [
      {
        id: 'hook', chapter: '01 · Hook',
        lines: [
          { voice: 'Từ ngày mười lăm tháng mười hai năm 2026, chung cư phải thiết kế chỗ sạc xe điện EV và bãi đỗ xe theo quy chuẩn mới như thế nào?', caption: 'Từ 15/12/2026: Thiết kế bãi đỗ xe & sạc EV thế nào?' }
        ]
      },
      {
        id: 'ui1', chapter: '02 · Bố trí ô đỗ',
        lines: [
          { voice: 'Mở trang Thiết kế bãi đỗ xe trên Design Hub để tính ngay nhu cầu chỗ đỗ và bố cục tầng hầm.', caption: 'Mở trang Thiết kế bãi đỗ xe trên Design Hub' },
          { voice: 'Bước một, chọn góc đỗ xe và nhập diện tích sàn dự án để xem kích thước ô đỗ, bề rộng làn xe và số chỗ ô tô, xe máy yêu cầu.', caption: 'Bước 1: Tính số chỗ đỗ & kích thước làn xe tự động' }
        ]
      },
      {
        id: 'ui2', chapter: '03 · Sạc EV & Ram',
        lines: [
          { voice: 'Bước hai, mở tab Chỗ đỗ xe điện và Ram dốc để kiểm tra độ dốc tối đa chống cạ gầm và các yêu cầu ngăn cháy cho khu vực sạc EV.', caption: 'Bước 2: Kiểm tra độ dốc ram hầm & quy định sạc EV' }
        ]
      },
      {
        id: 'metrics', chapter: '04 · Quy chuẩn 2026',
        lines: [
          { voice: 'Bốn thông số cốt lõi cần nhớ: ô ô tô hai phẩy năm nhân năm mét, ram thẳng không quá mười lăm đến mười tám phần trăm, định mức hai mươi mét vuông trên một trăm mét vuông sàn căn hộ và tuân thủ sửa đổi EV của QCVN 04.', caption: 'Ô 2,5×5m · Ram ≤15–18% · 20m²/100m² · Chuẩn EV 2026' }
        ]
      },
      {
        id: 'value', chapter: '05 · Lợi ích',
        lines: [
          { voice: 'Bạn vừa tính đủ chỗ đỗ ngay từ bước concept, vừa cập nhật sớm QCVN 07-11 sắp có hiệu lực năm 2027 để khỏi phải sửa kết cấu tầng hầm.', caption: 'Đủ chỗ đỗ từ concept · Đón đầu QCVN 07-11:2026' }
        ]
      },
      {
        id: 'cta', chapter: '06 · Dùng ngay',
        lines: [
          { voice: 'Bấm ngay link ở phần mô tả hoặc bình luận ghim để dùng miễn phí công cụ Thiết kế bãi đỗ xe trên Design Hub!', caption: 'Bấm link ở mô tả / bình luận ghim để tính bãi đỗ xe 👇' }
        ]
      }
    ]
  },

  'unit-design': {
    brandHeader: 'DESIGN HUB · TIÊU CHUẨN CĂN HỘ CHUNG CƯ',
    hookTag: 'SOÁT MẶT BẰNG CĂN HỘ QCVN 04',
    hookTitle: '4 kích thước bắt buộc của căn hộ chung cư theo QCVN 04!',
    hookSub: 'Kiểm tra diện tích thông thủy, phòng ngủ, lô gia & điểm M&E.',
    codes: ['QCVN 04:2021/BXD', 'NĐ 100/2024 NOXH', 'QCVN 06:2022/BXD'],
    uiShots: [
      { tab: 'plan', badge: 'BƯỚC 1 · XEM MẶT BẰNG CĂN HỘ & KÍCH THƯỚC', focus: { sx: 0.0, sy: 0.05, sw: 1.0, sh: 0.62, ex: 0.05, ey: 0.14, ew: 0.88, eh: 0.56 } },
      { tab: 'list', badge: 'BƯỚC 2 · ĐỐI CHIẾU CHECKLIST QCVN 04', focus: { sx: 0.0, sy: 0.07, sw: 1.0, sh: 0.64, ex: 0.05, ey: 0.16, ew: 0.88, eh: 0.56 } }
    ],
    metricsTitle: '4 kích thước bắt buộc trong căn hộ',
    metricsCode: 'QCVN 04:2021/BXD',
    metrics: [
      { val: '≥ 25 m²', label: 'Diện tích sử dụng căn hộ', sub: 'Căn < 45 m² không quá 25% tổng số căn', color: '#0469a8' },
      { val: '≥ 2,6 m', label: 'Chiều cao thông thủy phòng ở', sub: 'Bếp, WC & hành lang tối thiểu ≥ 2,3 m', color: '#1d6b3f' },
      { val: '≥ 9 m²', label: 'Phòng ngủ & chiếu sáng tự nhiên', sub: 'Mọi phòng ngủ phải tiếp giáp ánh sáng', color: '#b45f06' },
      { val: '1,4 m', label: 'Lan can lô gia & cửa cứu nạn', sub: 'Không lô gia: cửa mở ≥ 600×600 mm', color: '#c8191e' }
    ],
    tableTitle: 'Kiểm tra trọn gói trong 1 trang',
    tableRows: [
      ['Mặt bằng 1PN – 2PN – 3PN', 'Diện tích thông thủy & cơ cấu căn'],
      ['Bếp, sân phơi & phòng tắm', 'Khoảng trống thao tác & thông gió'],
      ['Cửa đi, cửa sổ & lô gia', 'Chốt an toàn trẻ em & bậu 1,4 m'],
      ['Điểm chờ M&E', 'Cấp thoát nước, ổ cắm & điều hòa']
    ],
    benefits: [
      'Gom đủ 14 mục thiết kế căn hộ từ tổng thể đến chi tiết M&E',
      'Có sẵn checklist kiểm tra nhanh từng phòng theo QCVN 04',
      'Tránh lỗi thiếu sáng phòng ngủ, sai lan can & sai diện tích'
    ],
    beats: [
      {
        id: 'hook', chapter: '01 · Hook',
        lines: [
          { voice: 'Vẽ mặt bằng căn hộ chung cư ở Việt Nam, nếu bỏ sót bốn kích thước bắt buộc này theo QCVN 04 thì rất dễ bị loại khi thẩm định!', caption: '4 kích thước bắt buộc của căn hộ theo QCVN 04!' }
        ]
      },
      {
        id: 'ui1', chapter: '02 · Mặt bằng mẫu',
        lines: [
          { voice: 'Mở trang Tiêu chuẩn căn hộ chung cư trên Design Hub để đối chiếu trực tiếp ngay trên mặt bằng.', caption: 'Mở trang Tiêu chuẩn căn hộ trên Design Hub' },
          { voice: 'Bước một, xem mẫu mặt bằng căn hộ, tỷ lệ diện tích thông thủy và vị trí các điểm chờ cơ điện cho phòng khách, bếp, ngủ và lô gia.', caption: 'Bước 1: Xem mặt bằng mẫu, thông thủy & điểm M&E' }
        ]
      },
      {
        id: 'ui2', chapter: '03 · Checklist QCVN 04',
        lines: [
          { voice: 'Bước hai, mở tab Danh mục kiểm tra quy chuẩn để tick rà soát từng hạng mục từ cửa đi, sân phơi đến chiếu sáng tự nhiên.', caption: 'Bước 2: Rà soát nhanh theo Checklist QCVN 04' }
        ]
      },
      {
        id: 'metrics', chapter: '04 · 4 con số vàng',
        lines: [
          { voice: 'Nhớ nhanh bốn con số vàng: căn hộ tối thiểu hai mươi lăm mét vuông, phòng ở cao thông thủy từ hai phẩy sáu mét, phòng ngủ từ chín mét vuông có ánh sáng tự nhiên và lan can cao một phẩy bốn mét.', caption: '≥25m² · Thông thủy ≥2,6m · Ngủ ≥9m² · Lan can 1,4m' }
        ]
      },
      {
        id: 'value', chapter: '05 · Lợi ích',
        lines: [
          { voice: 'Kiến trúc sư và sinh viên có ngay chuẩn đối chiếu đầy đủ từ kiến trúc đến M&E, giảm sai sót bàn giao và rút ngắn thời gian duyệt phương án.', caption: 'Chuẩn kiến trúc + M&E · Duyệt phương án nhanh hơn' }
        ]
      },
      {
        id: 'cta', chapter: '06 · Dùng ngay',
        lines: [
          { voice: 'Bấm ngay link miễn phí ở mô tả hoặc bình luận ghim để mở trọn bộ Tiêu chuẩn căn hộ chung cư trên Design Hub nhé!', caption: 'Bấm link ở mô tả / bình luận ghim để mở checklist 👇' }
        ]
      }
    ]
  }
};

function startStaticServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      let rel = decodeURIComponent(u.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const fp = path.join(ROOT, rel.replace(/^\/+/, ''));
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { this.ws.close(); }
}

async function waitForDebugger(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Chrome debugger did not start');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function buildCanvasStageHtml(payload) {
  const safeJson = JSON.stringify(payload).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;overflow:hidden;background:#f6f8fa}
canvas{display:block;width:1080px;height:1920px}
</style></head>
<body>
<canvas id="c" width="1080" height="1920"></canvas>
<script>
const P = ${safeJson};
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 1080, H = 1920;

const IMGS = [];
function loadImg(src) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

window.__ready = Promise.all(P.shots.map(loadImg)).then((arr) => {
  arr.forEach((im, i) => IMGS[i] = im);
  return true;
});

function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
function easeOutCubic(t) { t = clamp(t); return 1 - Math.pow(1 - t, 3); }
function easeInOutQuad(t) { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(text, maxW, font) {
  ctx.font = font;
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawGridBg() {
  ctx.fillStyle = '#F6F8FA';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#E6ECF2';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  /* Subtle warm architectural highlight gradient at top */
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 420);
}

function drawHeader(beatIdx, beatProg, chapterText) {
  /* Top clean white header strip */
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.fillRect(0, 0, W, 178);
  ctx.fillStyle = '#D5DBE2';
  ctx.fillRect(0, 178, W, 2);

  /* Brand title left (matching architecture-design/video/overview-vi.mp4) */
  ctx.font = '900 28px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#C8191E';
  ctx.textAlign = 'left';
  ctx.fillText(P.spec.brandHeader, 52, 108);

  /* Chapter pill right */
  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  const cw = ctx.measureText(chapterText).width + 34;
  rr(W - 52 - cw, 76, cw, 44, 22);
  ctx.fillStyle = '#E2F0FA';
  ctx.fill();
  ctx.fillStyle = '#0469A8';
  ctx.textAlign = 'center';
  ctx.fillText(chapterText, W - 52 - cw / 2, 106);

  /* 6-segment progress bar directly underneath */
  const n = P.timeline.length;
  const barX = 52, barW = W - 104, gap = 10;
  const segW = (barW - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const sx = barX + i * (segW + gap);
    rr(sx, 142, segW, 10, 5);
    ctx.fillStyle = '#DCE3EA';
    ctx.fill();
    if (i < beatIdx) {
      rr(sx, 142, segW, 10, 5);
      ctx.fillStyle = '#C8191E';
      ctx.fill();
    } else if (i === beatIdx) {
      const fw = Math.max(10, segW * clamp(beatProg));
      rr(sx, 142, fw, 10, 5);
      ctx.fillStyle = '#C8191E';
      ctx.fill();
    }
  }
}

function drawSafeSubtitle(t) {
  let active = '';
  for (const b of P.timeline) {
    for (const s of b.subtitles) {
      if (t >= s.start - 0.08 && t <= s.end + 0.18) { active = s.caption; break; }
    }
    if (active) break;
  }
  if (!active) return;

  /* Strictly inside 9:16 safe zone: left >= 48, right <= 920 (160px right margin > 140px), bottom <= 1650 (270px bottom margin > 220px) */
  const boxX = 48, boxW = 872;
  const font = '800 35px "Segoe UI", Arial, sans-serif';
  const lines = wrapLines(active, boxW - 56, font);
  const lineH = 46;
  const padY = 22;
  const boxH = lines.length * lineH + padY * 2;
  const boxY = 1648 - boxH;

  ctx.save();
  ctx.shadowColor = 'rgba(20,24,31,0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rr(boxX, boxY, boxW, boxH, 20);
  ctx.fillStyle = 'rgba(20,24,31,0.93)';
  ctx.fill();
  ctx.restore();

  /* Crimson accent bar on left */
  rr(boxX + 10, boxY + 14, 8, boxH - 28, 4);
  ctx.fillStyle = '#C8191E';
  ctx.fill();

  ctx.font = font;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, boxX + 34, boxY + padY + 34 + idx * lineH);
  });
}

function drawHook(localT, dur) {
  const prog = clamp(localT / Math.max(0.1, dur));
  const zoom = 1.24 + 0.16 * easeInOutQuad(prog);
  const punch = 1 + 0.06 * easeOutCubic(1 - clamp(localT / 0.25));

  /* 1. FULL-BLEED ZOOMED VISUAL HOOK (no plain white background!) */
  const im = IMGS[0];
  if (im) {
    const f = (P.spec.uiShots && P.spec.uiShots[0] && P.spec.uiShots[0].focus) || { sx: 0.0, sy: 0.06, sw: 1.0, sh: 0.62 };
    const cx = f.sx + f.sw * 0.5;
    const cy = f.sy + f.sh * 0.48;
    const cropW = im.width * clamp(f.sw / zoom, 0.42, 1.0);
    const cropH = im.height * clamp(f.sh / zoom, 0.35, 1.0);
    const sx = clamp(cx * im.width - cropW * 0.5, 0, Math.max(0, im.width - cropW));
    const sy = clamp(cy * im.height - cropH * 0.5, 0, Math.max(0, im.height - cropH));
    const scaleCover = Math.max(1080 / cropW, 1920 / cropH);
    const dw = cropW * scaleCover;
    const dh = cropH * scaleCover;
    ctx.drawImage(im, sx, sy, cropW, cropH, (1080 - dw) * 0.5, (1920 - dh) * 0.5, dw, dh);
  } else {
    ctx.fillStyle = '#14181F';
    ctx.fillRect(0, 0, 1080, 1920);
  }

  /* High-contrast dark vignette overlay for instant thumb-stopping readability */
  const grad = ctx.createLinearGradient(0, 0, 0, 1920);
  grad.addColorStop(0.0, 'rgba(15,20,28,0.62)');
  grad.addColorStop(0.30, 'rgba(15,20,28,0.72)');
  grad.addColorStop(0.55, 'rgba(15,20,28,0.82)');
  grad.addColorStop(1.0, 'rgba(15,20,28,0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  /* Crisp red corner frame accent */
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 172, 1024, 1520);

  /* 2. Instant high-contrast alert badge (visible right at frame 0) */
  ctx.save();
  ctx.translate(540, 620);
  ctx.scale(punch, punch);
  ctx.font = '900 30px "Segoe UI", Arial, sans-serif';
  const tagTxt = '⚠  ' + P.spec.hookTag;
  const tw = Math.min(920, ctx.measureText(tagTxt).width + 64);
  rr(-tw * 0.5, -38, tw, 72, 36);
  ctx.fillStyle = '#C8191E';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(tagTxt, 0, 9);
  ctx.restore();

  /* 3. Highlighted focal metric number right above headline */
  const heroMetric = P.spec.metrics && P.spec.metrics[0];
  if (heroMetric) {
    ctx.save();
    ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#FACC15';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 18;
    ctx.fillText(heroMetric.val, 540, 765);
    ctx.restore();
  }

  /* 4. Center Big Bold Hook Headline (frame 0 visible, zero slow fade!) */
  ctx.save();
  const hFont = '900 72px "Segoe UI", Arial, sans-serif';
  const hLines = wrapLines(P.spec.hookTitle, 900, hFont).slice(0, 3);
  ctx.font = hFont;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10,14,20,0.92)';
  ctx.fillStyle = '#FFFFFF';
  const startY = heroMetric ? 865 : 815;
  hLines.forEach((ln, i) => {
    const yy = startY + i * 92;
    ctx.strokeText(ln, 540, yy);
    ctx.fillText(ln, 540, yy);
  });

  const barY = startY + hLines.length * 92 - 20;
  rr(430, barY, 220, 10, 5);
  ctx.fillStyle = '#E11D48';
  ctx.fill();

  /* Short high-contrast sub-hook */
  const sFont = '700 34px "Segoe UI", Arial, sans-serif';
  const sLines = wrapLines(P.spec.hookSub, 860, sFont).slice(0, 2);
  ctx.font = sFont;
  ctx.fillStyle = '#E2E8F0';
  sLines.forEach((ln, i) => ctx.fillText(ln, 540, barY + 62 + i * 48));
  ctx.restore();

  /* Compact code pill row at lower-mid */
  const primaryCode = (P.spec.codes && P.spec.codes[0]) || 'QCVN / TCVN';
  ctx.save();
  ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
  const cw = Math.min(720, ctx.measureText(primaryCode).width + 54);
  rr(540 - cw * 0.5, 1280, cw, 54, 27);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(primaryCode, 540, 1316);
  ctx.restore();
}

function drawUiWalkthrough(shotIdx, localT, dur, activeLineIdx) {
  const shot = P.spec.uiShots[shotIdx];
  const im = IMGS[shotIdx];
  const enter = easeOutCubic(localT / 0.55);
  const pan = easeInOutQuad(localT / Math.max(0.1, dur));

  /* Step badge */
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate(0, (1 - enter) * 26);
  ctx.font = '900 26px "Segoe UI", Arial, sans-serif';
  const bw = ctx.measureText(shot.badge).width + 48;
  rr(52, 228, Math.min(890, bw), 54, 27);
  ctx.fillStyle = shotIdx === 0 ? '#0469A8' : '#1D6B3F';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText(shot.badge, 76, 264);
  ctx.restore();

  /* Sleek white browser window card containing real captured UI with smooth Ken Burns zoom/pan */
  const cardX = 52, cardY = 308, cardW = 890, cardH = 1130;
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate(0, (1 - enter) * 36);
  ctx.shadowColor = 'rgba(20,24,31,0.16)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  rr(cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  /* Browser chrome bar */
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate(0, (1 - enter) * 36);
  rr(cardX, cardY, cardW, 56, 24);
  ctx.fillStyle = '#EEF2F6';
  ctx.fill();
  ctx.fillRect(cardX, cardY + 32, cardW, 24);
  ['#C8191E', '#E0A400', '#1D6B3F'].forEach((col, i) => {
    ctx.beginPath(); ctx.arc(cardX + 32 + i * 24, cardY + 28, 7, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  });
  ctx.font = '700 20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#56606D';
  ctx.textAlign = 'left';
  ctx.fillText('hub.apcproject.com/' + P.slug + '/?lang=' + (P.lang || 'vi'), cardX + 114, cardY + 35);

  /* Viewport area anchored strictly to the active spoken line (switches at line.start) */
  const vpX = cardX + 6, vpY = cardY + 60, vpW = cardW - 12, vpH = cardH - 66;
  ctx.save();
  rr(vpX, vpY, vpW, vpH, 18);
  ctx.clip();
  const cutIdx = typeof activeLineIdx === 'number' && activeLineIdx >= 0 ? activeLineIdx : Math.floor(localT / 3.0);
  if (im) {
    const f = shot.focus;
    const cutModes = [
      { z: 1.04, ox: 0.00, oy: 0.00 },
      { z: 1.24, ox: 0.05, oy: 0.08 },
      { z: 1.16, ox: -0.04, oy: 0.14 }
    ];
    const mode = cutModes[cutIdx % cutModes.length];
    const fx = clamp(f.sx + (f.ex - f.sx) * pan + mode.ox, 0, 0.5);
    const fy = clamp(f.sy + (f.ey - f.sy) * pan + mode.oy, 0, 0.55);
    const dynamicZoom = mode.z + 0.05 * Math.sin(pan * Math.PI);
    const fw = clamp((f.sw + (f.ew - f.sw) * pan) / dynamicZoom, 0.42, 1.0);
    const fh = clamp((f.sh + (f.eh - f.sh) * pan) / dynamicZoom, 0.36, 1.0);
    const srcX = im.width * fx;
    const srcY = im.height * fy;
    const srcW = Math.min(im.width - srcX, im.width * fw);
    const srcH = Math.min(im.height - srcY, im.height * fh);
    const drawH = (srcH / srcW) * vpW;
    ctx.drawImage(im, srcX, srcY, srcW, srcH, vpX, vpY, vpW, Math.max(vpH, drawH));
  }
  /* Focus ring snapped directly to the active spoken line */
  const ringTargets = [[0.32, 0.34], [0.64, 0.44], [0.46, 0.56]];
  const rt = ringTargets[cutIdx % ringTargets.length];
  const rx = vpX + vpW * (rt[0] + 0.06 * Math.sin(localT * 1.6));
  const ry = vpY + vpH * (rt[1] + 0.04 * Math.cos(localT * 1.3));
  const pulse = 1 + 0.20 * Math.sin(localT * 7.5);
  ctx.beginPath();
  ctx.arc(rx, ry, 34 * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(200,25,30,0.85)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rx, ry, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#C8191E';
  ctx.fill();
  ctx.restore();

  rr(cardX, cardY, cardW, cardH, 24);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function drawMetricsAndTable(localT, dur, activeLineIdx) {
  const e0 = easeOutCubic(localT / 0.45);
  ctx.save();
  ctx.globalAlpha = e0;
  ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#14181F';
  ctx.textAlign = 'left';
  ctx.fillText(P.spec.metricsTitle, 52, 268);

  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#0469A8';
  ctx.fillText(P.spec.metricsCode, 52, 310);
  ctx.restore();

  /* 2x2 APC signature metric cards revealing sequentially */
  const cw = 432, ch = 224, gap = 24;
  P.spec.metrics.forEach((m, idx) => {
    const me = easeOutCubic((localT - 0.25 - idx * 0.35) / 0.5);
    if (me <= 0) return;
    const col = idx % 2, row = Math.floor(idx / 2);
    const x = 52 + col * (cw + gap);
    const y = 342 + row * (ch + gap);
    ctx.save();
    ctx.globalAlpha = me;
    ctx.translate(0, (1 - me) * 28);
    ctx.shadowColor = 'rgba(20,24,31,0.08)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    rr(x, y, cw, ch, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = me;
    ctx.translate(0, (1 - me) * 28);
    rr(x, y, cw, ch, 18);
    ctx.strokeStyle = '#D5DBE2';
    ctx.lineWidth = 2;
    ctx.stroke();
    /* Colored top stripe */
    rr(x, y, cw, 10, 5);
    ctx.fillStyle = m.color;
    ctx.fill();

    ctx.font = '900 50px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = m.color;
    ctx.textAlign = 'left';
    ctx.fillText(m.val, x + 24, y + 84);

    ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#14181F';
    ctx.fillText(m.label, x + 24, y + 132);

    const subLines = wrapLines(m.sub, cw - 48, '600 22px "Segoe UI", Arial, sans-serif');
    ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#56606D';
    subLines.forEach((ln, li) => ctx.fillText(ln, x + 24, y + 170 + li * 30));
    ctx.restore();
  });

  /* Row-by-row animated comparison table (matching architecture-design/video/overview-vi.mp4) */
  const tblY = 860;
  const te0 = easeOutCubic((localT - 1.7) / 0.45);
  if (te0 > 0) {
    ctx.save();
    ctx.globalAlpha = te0;
    ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#14181F';
    ctx.textAlign = 'left';
    ctx.fillText(P.spec.tableTitle, 52, tblY);
    ctx.restore();

    P.spec.tableRows.forEach((r, idx) => {
      const re = easeOutCubic((localT - 2.0 - idx * 0.45) / 0.45);
      if (re <= 0) return;
      const ry = tblY + 26 + idx * 124;
      ctx.save();
      ctx.globalAlpha = re;
      ctx.translate((1 - re) * 32, 0);
      rr(52, ry, 888, 106, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#D5DBE2';
      ctx.lineWidth = 2;
      ctx.stroke();

      rr(52, ry, 10, 106, 5);
      ctx.fillStyle = idx % 2 === 0 ? '#0469A8' : '#C8191E';
      ctx.fill();

      ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#14181F';
      ctx.textAlign = 'left';
      ctx.fillText(r[0], 82, ry + 44);

      ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#56606D';
      ctx.fillText(r[1], 82, ry + 84);
      ctx.restore();
    });
  }
}

function drawValue(localT) {
  const e0 = easeOutCubic(localT / 0.45);
  ctx.save();
  ctx.globalAlpha = e0;
  ctx.font = '900 50px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#14181F';
  ctx.textAlign = 'left';
  ctx.fillText('KẾT QUẢ & GIÁ TRỊ THỰC TẾ', 52, 290);
  rr(52, 316, 140 * e0, 9, 4);
  ctx.fillStyle = '#1D6B3F';
  ctx.fill();
  ctx.restore();

  P.spec.benefits.forEach((b, idx) => {
    const be = easeOutCubic((localT - 0.35 - idx * 0.55) / 0.5);
    if (be <= 0) return;
    const by = 385 + idx * 240;
    ctx.save();
    ctx.globalAlpha = be;
    ctx.translate(0, (1 - be) * 36);
    ctx.shadowColor = 'rgba(20,24,31,0.09)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    rr(52, by, 888, 200, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = be;
    ctx.translate(0, (1 - be) * 36);
    rr(52, by, 888, 200, 22);
    ctx.strokeStyle = '#1D6B3F';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    /* Green checkmark circle */
    ctx.beginPath(); ctx.arc(118, by + 100, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#E6F6EC'; ctx.fill();
    ctx.strokeStyle = '#1D6B3F'; ctx.lineWidth = 4; ctx.stroke();
    ctx.font = '900 42px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#1D6B3F';
    ctx.textAlign = 'center';
    ctx.fillText('✓', 118, by + 115);

    const bLines = wrapLines(b, 710, '800 34px "Segoe UI", Arial, sans-serif');
    ctx.font = '800 34px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#14181F';
    ctx.textAlign = 'left';
    const startY = by + 108 - ((bLines.length - 1) * 44) / 2;
    bLines.forEach((ln, li) => ctx.fillText(ln, 184, startY + li * 46));
    ctx.restore();
  });

  /* Subtle 3-language support badge */
  const le = easeOutCubic((localT - 2.1) / 0.5);
  if (le > 0) {
    ctx.save();
    ctx.globalAlpha = le;
    rr(52, 1140, 888, 96, 18);
    ctx.fillStyle = '#E2F0FA';
    ctx.fill();
    ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#0469A8';
    ctx.textAlign = 'center';
    ctx.fillText('81 trang tra cứu · Tiếng Việt / English / 中文 · Miễn phí 100%', 496, 1199);
    ctx.restore();
  }
}

function drawOutro(localT) {
  const e1 = easeOutCubic(localT / 0.55);
  const e2 = easeOutCubic((localT - 0.4) / 0.55);
  const e3 = easeOutCubic((localT - 0.85) / 0.55);

  /* Signature red rounded-square APC badge (from hub/video/intro-vi.mp4) */
  ctx.save();
  ctx.globalAlpha = e1;
  ctx.translate(496, 440);
  const sc = 0.85 + 0.15 * e1;
  ctx.scale(sc, sc);
  rr(-96, -96, 192, 192, 36);
  ctx.fillStyle = '#C8191E';
  ctx.fill();
  ctx.font = '900 68px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText('APC', 0, 24);
  ctx.restore();

  /* Title & tagline */
  ctx.save();
  ctx.globalAlpha = e2;
  ctx.translate(0, (1 - e2) * 28);
  ctx.font = '900 58px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#14181F';
  ctx.textAlign = 'center';
  ctx.fillText('DESIGN HUB', 496, 628);

  ctx.font = '800 34px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#0469A8';
  ctx.fillText('@apcdesignhub', 496, 682);

  ctx.font = '700 32px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#56606D';
  ctx.fillText('Miễn phí · Trực quan · Cập nhật 2026–2027', 496, 742);

  /* 8 group color dots (from hub/video/intro-vi.mp4) */
  const dots = ['#0469A8','#5B3FA6','#B45F06','#C8191E','#8A5A00','#0B7D86','#1D6B3F','#6B5A3A'];
  dots.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(316 + i * 52, 804, 13, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });
  ctx.restore();

  /* Big Red CTA Pill */
  ctx.save();
  ctx.globalAlpha = e3;
  const bounce = Math.sin(localT * 4.5) * 6;
  ctx.shadowColor = 'rgba(200,25,30,0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  rr(96, 874 + bounce * 0.4, 800, 114, 57);
  ctx.fillStyle = '#C8191E';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = e3;
  ctx.font = '900 36px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText('MỞ CÔNG CỤ MIỄN PHÍ NGAY ↓', 496, 944 + bounce * 0.4);

  /* Circle Link Next-in-Series Card */
  rr(86, 1054, 820, 180, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#0469A8';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = '800 24px "Segoe UI", "Microsoft YaHei", Arial, sans-serif';
  ctx.fillStyle = '#0469A8';
  ctx.textAlign = 'center';
  ctx.fillText(P.circleLabel || '🔁 CHUỖI LIÊN KẾT VÒNG TRÒN · TIẾP THEO', 496, 1112);

  ctx.font = '900 34px "Segoe UI", "Microsoft YaHei", Arial, sans-serif';
  ctx.fillStyle = '#14181F';
  ctx.fillText((P.nextTitle || P.nextTitleVi) + ' →', 496, 1168);

  ctx.font = '600 24px "Segoe UI", "Microsoft YaHei", Arial, sans-serif';
  ctx.fillStyle = '#56606D';
  ctx.fillText(P.utmHint || 'Link UTM ở phần mô tả & bình luận ghim', 496, 1212);
  ctx.restore();
}

window.__renderFrame = function(t) {
  drawGridBg();
  let beatIdx = P.timeline.length - 1;
  for (let i = 0; i < P.timeline.length; i++) {
    if (t >= P.timeline[i].start && t < P.timeline[i].end) { beatIdx = i; break; }
  }
  const b = P.timeline[beatIdx];
  const localT = Math.max(0, t - b.start);
  const dur = Math.max(0.1, b.end - b.start);
  const prog = localT / dur;
  let activeLineIdx = 0;
  const bLines = b.subtitles || b.lines || [];
  if (bLines.length) {
    for (let li = 0; li < bLines.length; li++) {
      if (t >= bLines[li].start && t <= bLines[li].end) { activeLineIdx = li; break; }
      if (t > bLines[li].end) activeLineIdx = li;
    }
  }

  /* Smooth crossfade at end of each beat */
  const fadeOut = beatIdx < P.timeline.length - 1 && (b.end - t) < 0.25 ? clamp((b.end - t) / 0.25) : 1;

  ctx.save();
  ctx.globalAlpha = fadeOut;
  if (b.id === 'hook') drawHook(localT, dur);
  else if (b.id === 'ui1') drawUiWalkthrough(0, localT, dur, activeLineIdx);
  else if (b.id === 'ui2') drawUiWalkthrough(1, localT, dur, activeLineIdx);
  else if (b.id === 'metrics') drawMetricsAndTable(localT, dur, activeLineIdx);
  else if (b.id === 'value') drawValue(localT);
  else drawOutro(localT);
  ctx.restore();

  drawHeader(beatIdx, prog, b.chapter);
  drawSafeSubtitle(t);
  return canvas.toDataURL('image/jpeg', 0.90);
};
</script>
</body></html>`;
}

function localizeSpecForLang(slug, baseSpec, pageEntry, lang) {
  /* Hand-authored trilingual spec (tools/shorts-specs/<slug>.json -> { vi, en, zh }) takes priority */
  const extPath = path.join(__dirname, 'shorts-specs', slug + '.json');
  if (fs.existsSync(extPath)) {
    const ext = JSON.parse(fs.readFileSync(extPath, 'utf8'));
    if (ext[lang]) return ext[lang];
  }
  if (lang === 'vi' && baseSpec) return baseSpec;
  const title = (pageEntry.title && (pageEntry.title[lang] || pageEntry.title.en)) || slug;
  const hook = (pageEntry.hook3s && (pageEntry.hook3s[lang] || pageEntry.hook3s.en)) || title;
  const desc = (pageEntry.summary && (pageEntry.summary[lang] || pageEntry.summary.en)) || '';
  const codes = (pageEntry.codes && pageEntry.codes.length ? pageEntry.codes.slice(0, 3) : (baseSpec && baseSpec.codes) || ['QCVN / TCVN 2026']);
  const uiShotsBase = (baseSpec && baseSpec.uiShots) || [
    { tab: '', badge: '', focus: { sx: 0.0, sy: 0.06, sw: 1.0, sh: 0.62, ex: 0.04, ey: 0.14, ew: 0.90, eh: 0.56 } },
    { tab: '', badge: '', focus: { sx: 0.0, sy: 0.25, sw: 1.0, sh: 0.62, ex: 0.05, ey: 0.32, ew: 0.88, eh: 0.54 } }
  ];

  if (lang === 'en') {
    return {
      brandHeader: `DESIGN HUB · ${title.toUpperCase().slice(0, 34)}`,
      hookTag: 'STOP DIGGING THROUGH STATIC PDFs',
      hookTitle: hook,
      hookSub: desc || 'Check Vietnam QCVN & TCVN rules live in 30 seconds.',
      codes,
      uiShots: uiShotsBase.map((s, i) => ({ ...s, badge: i === 0 ? 'STEP 1 · PICK PROJECT PARAMETERS' : 'STEP 2 · VERIFY DRAWINGS & CODE' })),
      metricsTitle: 'Key code checks at a glance',
      metricsCode: codes[0] || 'Vietnam QCVN / TCVN',
      metrics: (baseSpec && baseSpec.metrics) || [
        { val: '30 sec', label: 'Instant code check', sub: 'Interactive sliders & tables', color: '#0469a8' },
        { val: 'EN/VI/ZH', label: '3-language switch', sub: 'Syncs with ?lang= link', color: '#c8191e' },
        { val: '2026–27', label: 'Updated standards', sub: codes[0] || 'QCVN / TCVN', color: '#1d6b3f' },
        { val: 'Free', label: 'Open in browser', sub: 'Desktop, mobile & iframe', color: '#b45f06' }
      ],
      tableTitle: 'Quick workflow summary',
      tableRows: [
        ['1. Input', 'Select dimensions, height & project class'],
        ['2. Verify', `Compare live numbers with ${codes[0] || 'QCVN'}`],
        ['3. Drawings', 'Check scaled section & plan diagrams'],
        ['4. Share', 'Copy exact ?lang= link for your team']
      ],
      benefits: [
        'Check Vietnam building codes 10x faster before CAD drafting',
        'Reduce permit review errors with live QCVN / TCVN references',
        'Switch EN / VI / ZH anytime and share links with clients'
      ],
      beats: [
        { id: 'hook', chapter: '01 · Hook', lines: [{ voice: hook, caption: hook }] },
        { id: 'ui1', chapter: '02 · Live Tool', lines: [
          { voice: `Open the ${title} explorer on Design Hub — completely free in your browser.`, caption: `Open ${title} on Design Hub (free)` },
          { voice: 'Step one: adjust the sliders and project inputs to match your exact site and building parameters.', caption: 'Step 1: Adjust live sliders & project inputs' }
        ]},
        { id: 'ui2', chapter: '03 · Drawings', lines: [
          { voice: 'Step two: switch to the scaled diagrams and summary tables to verify every dimension visually.', caption: 'Step 2: Verify scaled drawings & tables' }
        ]},
        { id: 'metrics', chapter: '04 · Codes', lines: [
          { voice: `Every threshold is cross-checked against ${codes.join(', ')}, helping you avoid costly permit revisions.`, caption: `Cross-checked with ${codes[0]}` }
        ]},
        { id: 'value', chapter: '05 · Value', lines: [
          { voice: 'Verify early, align architects and engineers faster, and copy the exact section link straight into your brief.', caption: 'Check 10x faster · Avoid permit errors' }
        ]},
        { id: 'cta', chapter: '06 · Try Free', lines: [
          { voice: 'Tap the free link in the description or pinned comment to try Design Hub right now!', caption: 'Tap the link in description / pinned comment 👇' }
        ]}
      ]
    };
  }

  /* zh */
  return {
    brandHeader: `DESIGN HUB · ${title.slice(0, 20)}`,
    hookTag: '告别翻找厚重 PDF 规范',
    hookTitle: hook,
    hookSub: desc || '30秒实时核对越南 QCVN / TCVN 建筑规范与比例图纸！',
    codes,
    uiShots: uiShotsBase.map((s, i) => ({ ...s, badge: i === 0 ? '第 1 步 · 拖动参数滑块' : '第 2 步 · 核对图纸与规范条款' })),
    metricsTitle: '核心规范指标一览',
    metricsCode: codes[0] || '越南 QCVN / TCVN',
    metrics: (baseSpec && baseSpec.metrics) || [
      { val: '30秒', label: '快速核对指标', sub: '实时交互滑块与表格', color: '#0469a8' },
      { val: '中/英/越', label: '三语一键切换', sub: '支持 ?lang= 链接分享', color: '#c8191e' },
      { val: '2026–27', label: '最新越南规范', sub: codes[0] || 'QCVN / TCVN', color: '#1d6b3f' },
      { val: '免费', label: '浏览器即开即用', sub: '电脑与手机自适应', color: '#b45f06' }
    ],
    tableTitle: '三步高效查规范流程',
    tableRows: [
      ['1. 选参数', '输入地块宽度、层高与建筑类型'],
      ['2. 核规范', `对照 ${codes[0] || 'QCVN'} 实时验证`],
      ['3. 看图纸', '核查比例剖面与平面示意'],
      ['4. 分享', '复制带 ?lang=zh 链接发给团队']
    ],
    benefits: [
      '画图前 30 秒先核对关键限值，方案定型快 10 倍',
      '实时对照越南最新 QCVN / TCVN，大幅减少报建退审风险',
      '支持中文 / 英文 / 越南语无缝切换，方便跨国团队协作'
    ],
    beats: [
      { id: 'hook', chapter: '01 · 痛点', lines: [{ voice: hook, caption: hook }] },
      { id: 'ui1', chapter: '02 · 实操', lines: [
        { voice: `马上打开 Design Hub 上的「${title}」免费交互工具，直接在浏览器里使用。`, caption: `打开 Design Hub「${title}」（免费）` },
        { voice: '第一步，拖动滑块输入项目尺寸和层数，规范数值与比例图会立即同步更新。', caption: '第 1 步：拖动滑块输入项目参数' }
      ]},
      { id: 'ui2', chapter: '03 · 图纸', lines: [
        { voice: '第二步，切换查看比例图纸与对照表，一眼看清合规边界。', caption: '第 2 步：核对比例图纸与规范明细' }
      ]},
      { id: 'metrics', chapter: '04 · 规范', lines: [
        { voice: `所有关键数据均对照 ${codes.join('、')} 核验，帮你提前避开报建常见错误。`, caption: `同步核对 ${codes[0]}` }
      ]},
      { id: 'value', chapter: '05 · 价值', lines: [
        { voice: '画图前先查清规范，不仅效率提升十倍，还能一键复制中文链接发给团队协同确认。', caption: '效率提升 10 倍 · 避开报建退审' }
      ]},
      { id: 'cta', chapter: '06 · 免费用', lines: [
        { voice: '点击简介或置顶评论中的免费链接，马上在 Design Hub 亲自试一试吧！', caption: '点击简介 / 置顶评论链接免费体验 👇' }
      ]}
    ]
  };
}

async function captureRealUiShots(cdp, origin, slug, shots, lang) {
  const dataUrls = [];
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: 'light' }]
  });
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 920, height: 1280, deviceScaleFactor: 1.5, mobile: false
  });
  for (const s of shots) {
    const hash = s.tab ? `#${s.tab}` : '';
    const url = `${origin}/${slug}/?lang=${lang || 'vi'}${hash}`;
    await cdp.send('Page.navigate', { url });
    await sleep(1100);
    if (s.tab) {
      await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const b = document.querySelector('nav.tabs button[data-tab="${s.tab}"]');
          if (b) b.click();
          const sec = document.getElementById('${s.tab}');
          if (sec) sec.scrollIntoView({ behavior: 'auto', block: 'start' });
        })()`
      });
    }
    await sleep(450);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    dataUrls.push('data:image/jpeg;base64,' + shot.data);
  }
  return dataUrls;
}

async function renderOneShort({ slug, lang, manifest, cdp, origin, ffmpeg, ttsOpts }) {
  const pageEntry = manifest.pages.find((p) => p.slug === slug);
  if (!pageEntry) throw new Error(`Slug not found in video-manifest.json: ${slug}`);
  const spec = localizeSpecForLang(slug, BATCH_SPECS[slug], pageEntry, lang);
  if (!spec) throw new Error(`No script spec defined for slug: ${slug}`);

  const workDir = path.join(os.tmpdir(), `apc-short-${slug}-${lang}-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });

  try {
    /* 1. Generate trilingual neural TTS + subtle ambient pad + exact beat timestamps */
    const specJson = path.join(workDir, 'tts-spec.json');
    const audioM4a = path.join(workDir, 'master.m4a');
    const metaJson = path.join(workDir, 'timeline.json');
    fs.writeFileSync(specJson, JSON.stringify({ beats: spec.beats }, null, 2), 'utf8');
    const ttsArgs = [path.join(__dirname, 'tts-helper.py'), specJson, workDir, audioM4a, metaJson, `--lang=${lang}`];
    if (ttsOpts && ttsOpts.engine) ttsArgs.push(`--engine=${ttsOpts.engine}`);
    if (ttsOpts && ttsOpts.voice) ttsArgs.push(`--voice=${ttsOpts.voice}`);
    if (ttsOpts && ttsOpts.tempo) ttsArgs.push(`--tempo=${ttsOpts.tempo}`);
    execFileSync('python', ttsArgs, {
      cwd: ROOT, stdio: 'inherit'
    });
    const { duration, timeline } = JSON.parse(fs.readFileSync(metaJson, 'utf8'));

    /* 2. Capture real localized UI screenshots of the live tool */
    const shots = await captureRealUiShots(cdp, origin, slug, spec.uiShots, lang);

    /* 3. Load deterministic 1080x1920 Canvas Stage in Chrome */
    const nextTitle = lang === 'en' ? pageEntry.circleLink.nextTitleEn
      : (lang === 'zh' ? pageEntry.circleLink.nextTitleZh : pageEntry.circleLink.nextTitleVi);
    const circleLabel = lang === 'en' ? '🔁 CIRCLE LINK · NEXT IN SERIES'
      : (lang === 'zh' ? '🔁 闭环专题导航 · 下一站' : '🔁 CHUỖI LIÊN KẾT VÒNG TRÒN · TIẾP THEO');
    const utmHint = lang === 'en' ? 'Free UTM link in description & pinned comment'
      : (lang === 'zh' ? '简介与置顶评论附免费 UTM 直达链接' : 'Link UTM ở phần mô tả & bình luận ghim');
    const html = buildCanvasStageHtml({
      slug,
      lang,
      spec,
      timeline,
      shots,
      nextTitle,
      nextTitleVi: pageEntry.circleLink.nextTitleVi,
      circleLabel,
      utmHint
    });
    const stagePath = path.join(workDir, 'stage.html');
    fs.writeFileSync(stagePath, html, 'utf8');

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false
    });
    await cdp.send('Page.navigate', { url: 'file:///' + stagePath.replace(/\\/g, '/') });
    await sleep(450);
    await cdp.send('Runtime.evaluate', { expression: 'window.__ready', awaitPromise: true });

    /* 4. Pipe 24fps frames directly into ffmpeg H.264 + AAC */
    const outDir = path.join(ROOT, slug, 'video');
    fs.mkdirSync(outDir, { recursive: true });
    const outMp4 = path.join(outDir, `short-${lang}.mp4`);
    const outPoster = path.join(outDir, `short-poster-${lang}.jpg`);
    const auditRows = [];
    for (const tb of timeline) {
      const spBeat = spec.beats.find((x) => x.id === tb.id) || {};
      (tb.subtitles || tb.lines || []).forEach((ln, li) => {
        const anchor = tb.id === 'hook' ? `Hook crop (${spec.uiShots[0]?.tab || 'default'})`
          : tb.id === 'ui1' ? `Tab "${spec.uiShots[0]?.tab}" · zoom quadrant #${li + 1}`
          : tb.id === 'ui2' ? `Tab "${spec.uiShots[1]?.tab}" · zoom quadrant #${li + 1}`
          : tb.id === 'metrics' ? `Highlight metric/row group #${li + 1} (${spec.metricsCode})`
          : tb.id === 'value' ? 'Benefits cards'
          : 'Outro CTA & Circle Link';
        auditRows.push({
          beat: tb.id,
          chapter: tb.chapter,
          lineIndex: li,
          start: ln.start,
          end: ln.end,
          caption: ln.caption,
          voice: spBeat.lines && spBeat.lines[li] ? spBeat.lines[li].voice : ln.caption,
          visualAnchor: anchor
        });
      });
    }
    fs.writeFileSync(path.join(outDir, `sync-audit-9x16-${lang}.json`), JSON.stringify({ slug, format: '9:16', lang, duration, anchors: auditRows }, null, 2) + '\n', 'utf8');
    const fps = 24;
    const totalFrames = Math.ceil(duration * fps);
    const posterFrame = Math.min(totalFrames - 1, Math.round(2.0 * fps));

    const ff = spawn(ffmpeg, [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-framerate', String(fps),
      '-i', 'pipe:0',
      '-i', audioM4a,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '27',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'copy',
      '-movflags', '+faststart',
      '-shortest',
      outMp4
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });

    for (let f = 0; f < totalFrames; f++) {
      const t = f / fps;
      const r = await cdp.send('Runtime.evaluate', {
        expression: `window.__renderFrame(${t.toFixed(4)})`,
        returnByValue: true
      });
      const dataUrl = r.result.value;
      const b64 = dataUrl.slice('data:image/jpeg;base64,'.length);
      const buf = Buffer.from(b64, 'base64');
      if (f === posterFrame) fs.writeFileSync(outPoster, buf);
      if (!ff.stdin.write(buf)) {
        await new Promise((res) => ff.stdin.once('drain', res));
      }
    }
    ff.stdin.end();
    await new Promise((res, rej) => {
      ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}: ${ffErr.slice(-800)}`))));
    });

    /* Size guard: Shorts must stay <= 5 MB; re-encode video stream with higher CRF if needed */
    for (const crf of [30, 33, 36]) {
      if (fs.statSync(outMp4).size <= 4.9 * 1024 * 1024) break;
      const tmp = outMp4 + '.tmp.mp4';
      execFileSync(ffmpeg, ['-y', '-i', outMp4, '-c:v', 'libx264', '-preset', 'fast', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', tmp], { stdio: 'ignore' });
      fs.renameSync(tmp, outMp4);
    }
    const szMB = (fs.statSync(outMp4).size / (1024 * 1024)).toFixed(2);
    console.log(`[render-batch-shorts] DONE ${slug} -> ${path.relative(ROOT, outMp4)} (${duration.toFixed(1)}s, ${totalFrames} frames, ${szMB} MB) + poster`);
    return { slug, duration, outMp4, outPoster, sizeMB: szMB };
  } finally {
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
  }
}

async function main() {
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const langArg = process.argv.find((a) => a.startsWith('--lang='));
  const engineArg = process.argv.find((a) => a.startsWith('--engine='));
  const voiceArg = process.argv.find((a) => a.startsWith('--voice='));
  const tempoArg = process.argv.find((a) => a.startsWith('--tempo='));
  const rawLang = langArg ? langArg.slice(7).trim().toLowerCase() : 'vi';
  const langs = rawLang === 'all' ? ['vi', 'en', 'zh'] : rawLang.split(',').map((s) => s.trim()).filter((s) => ['vi', 'en', 'zh'].includes(s));
  if (!langs.length) langs.push('vi');
  const ttsOpts = {
    engine: engineArg ? engineArg.slice(9).trim() : 'auto',
    voice: voiceArg ? voiceArg.slice(8).trim() : '',
    tempo: tempoArg ? tempoArg.slice(8).trim() : ''
  };
  const slugs = onlyArg
    ? onlyArg.slice(7).split(',').map((s) => s.trim()).filter(Boolean)
    : ['setback', 'far', 'fire', 'parking', 'unit-design'];
  console.log(`[render-batch-shorts] langs=${langs.join(',')}, engine=${ttsOpts.engine}${ttsOpts.voice ? `, voice="${ttsOpts.voice}"` : ''}${ttsOpts.tempo ? `, tempo=${ttsOpts.tempo}x` : ''}`);

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const ffmpeg = getFfmpegPath();
  const srvObj = await startStaticServer();
  const origin = `http://127.0.0.1:${srvObj.port}`;
  const portArg = process.argv.find((a) => a.startsWith('--port='));
  const dbgPort = portArg ? Number(portArg.slice(7)) : (9322 + (process.pid % 500) + Math.floor(Math.random() * 200));
  const userDataDir = path.join(os.tmpdir(), `apc-render-chrome-${process.pid}-${Date.now()}`);

  const chrome = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: 'ignore' });

  try {
    const wsUrl = await waitForDebugger(dbgPort);
    const cdp = new CDP(wsUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const outputs = [];
    for (const slug of slugs) {
      for (const lang of langs) {
        outputs.push(await renderOneShort({ slug, lang, manifest, cdp, origin, ffmpeg, ttsOpts }));
      }
    }
    cdp.close();
    console.log(`\n=== RENDERED ${outputs.length} SHORTS SUCCESSFULLY ===`);
  } finally {
    chrome.kill();
    srvObj.srv.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[render-batch-shorts ERROR]', e); process.exit(1); });
