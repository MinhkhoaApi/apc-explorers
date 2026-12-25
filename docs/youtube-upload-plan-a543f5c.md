# Kế hoạch Upload YouTube — từ commit `a543f5c` (Ưu tiên bản Tiếng Việt `vi`)

Ngày cập nhật: `2026-12-25` · Nguồn metadata: `tools/video-manifest.json` & `tools/youtube-registry.json`  
Lưu ý: **Không commit/push metadata local** và **không đụng vào `.secrets/`**.

## Trạng thái đã lên lịch / đã upload
| Format | Slug / Key | Video ID | Trạng thái / Giờ đăng (GMT+7) | Video liên quan (`public`) |
| --- | --- | --- | --- | --- |
| `9:16` | `social-housing` | `2ZctL-Kotn4` | `scheduled` · `2026-12-25 11:45` | `hub` (`eHSnHmlyKog`) |
| `9:16` | `masterplan` | `dC0pi5XRnWk` | `scheduled` · `2026-12-25 20:00` | `guidelines` (`LgsK86tMnek`) |
| `9:16` | `affordable-house` | `SU0glLB6h9E` | `scheduled` · `2026-12-26 11:45` | `architecture-design` (`uzxUQXhoLcw`) |
| `9:16` | `bedroom` | `DNzPGI8lV8Y` | `scheduled` · `2026-12-26 20:00` | `ventilation` (`CbEPxZqIOeY`) |
| `16:9` | `affordable-house:vi` | `c8oJNlmn5Hk` | `private` | `architecture-design` (`uzxUQXhoLcw`) |
| `16:9` | `affordable-house:en` | `U1XvsN3HzEk` | `private` | `architecture-design` (`uzxUQXhoLcw`) |
| `16:9` | `affordable-house:zh` | `t6bh6MH5PYc` | `private` | `architecture-design` (`uzxUQXhoLcw`) |
| `16:9` | `unit-design:vi` | `jNujDS3H8Nk` | `private` | `ventilation` (`CbEPxZqIOeY`) |
| `16:9` | `unit-design:en` | `aryOid2P4_E` | `private` | `ventilation` (`CbEPxZqIOeY`) |

## 1. Phần còn lại — 5 Shorts `9:16` Tiếng Việt (`vi`, `scheduled`, 2 video/ngày · `11:45` & `20:00` GMT+7)
*(Đã bỏ qua `unit-design` `9:16` — giữ nguyên draft cũ `jDu2B3M6Uy0`)*

| Ngày | Giờ đăng (GMT+7) | Slug | Cụm | Video liên quan (`public`) | File video |
| --- | --- | --- | --- | --- | --- |
| 2026-12-27 | 11:45 | `curtain` | `interior` | `ventilation` (`CbEPxZqIOeY`) | `curtain/video/short-vi.mp4` |
| 2026-12-27 | 20:00 | `gym-yoga` | `interior` | `ventilation` (`CbEPxZqIOeY`) | `gym-yoga/video/short-vi.mp4` |
| 2026-12-28 | 11:45 | `tiles-flooring` | `materials` | `flat-slab` (`rCmP_iZCl1Y`) | `tiles-flooring/video/short-vi.mp4` |
| 2026-12-28 | 20:00 | `floor-finishes` | `materials` | `structure-components` (`Mo-lvwuaIuM`) | `floor-finishes/video/short-vi.mp4` |
| 2026-12-29 | 11:45 | `terrazzo-mosaic` | `materials` | `structure-components` (`Mo-lvwuaIuM`) | `terrazzo-mosaic/video/short-vi.mp4` |

## 2. Phần còn lại — 19 video ngang `16:9` (Tách ưu tiên toàn bộ bản `vi` lên đầu!)

### Đợt 2 (ƯU TIÊN — toàn bộ 6 bản `vi` còn lại, duyệt & mở lịch trước)
| Slug | Ngôn ngữ | Trạng thái upload | File video | Poster | Video liên quan (`public`) |
| --- | --- | --- | --- | --- | --- |
| `bedroom` | **`vi`** | `private` → duyệt mở lịch | `bedroom/video/wide-vi.mp4` | `bedroom/video/wide-poster-vi.jpg` | `ventilation` (`CbEPxZqIOeY`) |
| `curtain` | **`vi`** | `private` → duyệt mở lịch | `curtain/video/wide-vi.mp4` | `curtain/video/wide-poster-vi.jpg` | `ventilation` (`CbEPxZqIOeY`) |
| `gym-yoga` | **`vi`** | `private` → duyệt mở lịch | `gym-yoga/video/wide-vi.mp4` | `gym-yoga/video/wide-poster-vi.jpg` | `ventilation` (`CbEPxZqIOeY`) |
| `tiles-flooring` | **`vi`** | `private` → duyệt mở lịch | `tiles-flooring/video/wide-vi.mp4` | `tiles-flooring/video/wide-poster-vi.jpg` | `flat-slab` (`rCmP_iZCl1Y`) |
| `floor-finishes` | **`vi`** | `private` → duyệt mở lịch | `floor-finishes/video/wide-vi.mp4` | `floor-finishes/video/wide-poster-vi.jpg` | `structure-components` (`Mo-lvwuaIuM`) |
| `terrazzo-mosaic` | **`vi`** | `private` → duyệt mở lịch | `terrazzo-mosaic/video/wide-vi.mp4` | `terrazzo-mosaic/video/wide-poster-vi.jpg` | `structure-components` (`Mo-lvwuaIuM`) |

### Đợt 3–4 (Xếp sau — 6 bản `en`, giữ `private` chờ duyệt riêng)
- `bedroom:en`, `curtain:en`, `gym-yoga:en`, `tiles-flooring:en`, `floor-finishes:en`, `terrazzo-mosaic:en`

### Đợt 5 (Xếp cuối — 7 bản `zh`, giữ `private` chờ duyệt riêng)
- `unit-design:zh`, `bedroom:zh`, `curtain:zh`, `gym-yoga:zh`, `tiles-flooring:zh`, `floor-finishes:zh`, `terrazzo-mosaic:zh`
