/* APC explorers: Shared Light Video Guide, 3-Step Visual Explainer, 82-Page Circle Link & UTM Traffic Kit.
   Standalone module — does not modify apc-nav.js, apc-lang.js, apc.css, or apc-related.js.
   Mounts right before #apcrel (or before <footer> / #apcfoot), supports EN / VI / ZH synced with ?lang=,
   lazy-loads YouTube (youtube-nocookie.com facade) & local MP4/Shorts with IntersectionObserver fallback,
   provides closed-loop Circle Link navigation (Prev -> Current -> Next -> Hub) with UTM parameters,
   respects prefers-reduced-motion + WCAG 2.2.2 pause control, and stays safe inside Google Sites iframes. */
(function(){
if(window.APCVideoKit||!document.body)return;

var slug=(location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/)||[])[1]||'';
if(!slug||slug==='hub'||slug==='tools'||slug==='docs')return;

var BASE_URL='https://hub.apcproject.com/';

/* Central social channel URLs — update once here to apply across all 81 explorer pages */
var CHANNELS={
 youtube:'https://www.youtube.com/@apcdesignhub',
 tiktok:'https://www.tiktok.com/@apcdesignconsultant',
 reels:'https://www.instagram.com/apcdesignconsultant/',
 linkedin:'https://www.linkedin.com/in/sontran-apc'
};

/* AUTO:YOUTUBE_IDS:START */
var YOUTUBE_IDS={"guidelines":"LgsK86tMnek","design-checklist":"woJHLPeF6To","architecture-design":"uzxUQXhoLcw","density":"xxv0tgBI2OI","components":"dB3Tm4nhcoY","civil-engineering":"_bCwDfslx4o","structure-components":"Mo-lvwuaIuM","flat-slab":"rCmP_iZCl1Y"};
var DRAFT_YOUTUBE_IDS={"hub":"eHSnHmlyKog","setback":"ATLO79Osnfg","far":"CArXvHP7jR8","ventilation":"NCVNEzNS02U","foundation":"dAQjC_tiS4Q","isolated-footing":"dr4a_MePmAI","mep-services":"zxfK1wSECUE","mep-electrical":"kKY-22rT0lQ","mep-sewerage":"vJCY2yFkZCI","mep-solar":"3xdKKQvVroo","mep-solar-cells":"Vd-gpJWt-TY","mep-solar-homes":"guljmY8xQQ8","mep-hvac-plant":"bxqiWEyQLH0","mep-vrv":"DcHh8X0Z-lU","mep-lamps":"Deb2lkCH9zw","mep-smoke":"AECehgoVwoY","mep-substation":"F72NdQj1k8s","mep-water":"SjhFPoc96f8","unit-design":"YpqPZIwu_lI","bedroom":"BnQGW--t_T4","kitchen":"Ji3T76Jn5ME","lowrise":"7TGG9qOioRY","bathroom":"7V0nfflKYM4","parking":"6Sg4i0NmD1I","masterplan":"dC0pi5XRnWk","basement":"MYdNByvKzgs","refuge-room":"w3_owiBdAhE","lighting":"rpflfdDbilE","acoustics":"jQXfpMvrVNM","materials":"784gYJRqFMc","tiles-flooring":"2-ex9TElziU","terrazzo-mosaic":"WwDl6Xt_e4Y","curtain":"7ZzVZsFtUEM","green-roof":"fvNi8xDI1B0","garden":"iw_esx2i9cU","plants":"21hx34qsvvs","water-features":"tDtqDdHKqC4","facades":"sZjtXjlB5TY","overhang":"3a-AKMS0IZ0","thermal":"DRmx35nFEK0","heat-transfer":"g_HuK5u0-fU","windows":"OlBN-3f4waU","microclimate":"jnlgfyR5J4g","office":"590pSl5TM1E","podium":"KWRIDjoIVvA","hospital":"puOaptocuBI","education":"6qFux5wpG78","social-housing":"2ZctL-Kotn4","affordable-house":"SU0glLB6h9E","staircase":"UbOEBAszg_Q","elevator":"agR4vZu_7O8"};
/* AUTO:YOUTUBE_IDS:END */

/* AUTO:LOCAL_SHORTS:START */
var LOCAL_SHORTS={"guidelines":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Project execution guidelines (Law 135/2025/QH) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Hướng dẫn triển khai dự án (Law 135/2025/QH) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「项目实施指南」(Law 135/2025/QH)核心指标！"]},"design-checklist":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Design review checklists (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Checklist rà soát hồ sơ thiết kế (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「设计审查清单」(QCVN 06:2022)核心指标！"]},"setback":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Building setback (QCVN 01:2021) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Khoảng lùi công trình (QCVN 01:2021) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑退线」(QCVN 01:2021)核心指标！"]},"density":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Building density (QCVN 01:2021) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Mật độ xây dựng (QCVN 01:2021) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑密度」(QCVN 01:2021)核心指标！"]},"far":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Flexible FAR (QCVN 01:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Hệ số sử dụng đất (FAR) (QCVN 01:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「弹性容积率 (FAR)」(QCVN 01:2026)核心指标！"]},"ventilation":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Ventilation & orientation (QCVN 04-3:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thông gió & hướng nhà (QCVN 04-3:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「通风与朝向」(QCVN 04-3:2026)核心指标！"]},"components":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Building components (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Cấu kiện công trình (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑构件」(QCVN 06:2022)核心指标！"]},"structure-components":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Structural components (Circular 34/2026/TT-BXD) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Cấu kiện kết cấu (Circular 34/2026/TT-BXD) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「结构构件」(Circular 34/2026/TT-BXD)核心指标！"]},"flat-slab":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Flat slab design (TCVN 5574:2018) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế sàn phẳng (TCVN 5574:2018) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「无梁楼板设计」(TCVN 5574:2018)核心指标！"]},"foundation":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Foundation design (TCVN 9362:2012) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế móng (TCVN 9362:2012) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「基础设计」(TCVN 9362:2012)核心指标！"]},"isolated-footing":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Isolated footing design (TCVN 5574:2018) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế móng đơn (TCVN 5574:2018) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「独立基础设计」(TCVN 5574:2018)核心指标！"]},"rebar":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Rebar detailing (TCVN 5574:2018) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Bố trí cốt thép (TCVN 5574:2018) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「钢筋构造」(TCVN 5574:2018)核心指标！"]},"construction-method":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Construction method & QA/QC (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Biện pháp thi công & QA/QC (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「施工方法与 QA/QC」(QCVN / TCVN)核心指标！"]},"mep-services":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check M&E building services (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Hệ thống cơ điện (M&E) tòa nhà (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑机电设备 (M&E)」(QCVN 06:2022)核心指标！"]},"mep-electrical":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Electrical & smart building (QCVN 12:2014) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Điện & tòa nhà thông minh (QCVN 12:2014) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「电气与智能建筑」(QCVN 12:2014)核心指标！"]},"mep-electrical-fixtures":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Electrical fixtures & fittings (TCVN 9207:2012) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết bị và phụ kiện điện (TCVN 9207:2012) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「电气器具与配件」(TCVN 9207:2012)核心指标！"]},"mep-sewerage":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Sewerage & drainage (TCVN 4474:1987) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thoát nước thải (TCVN 4474:1987) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「污水与排水」(TCVN 4474:1987)核心指标！"]},"mep-solar":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Solar energy systems (Nghị định 58/2025/NĐ-CP) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Hệ thống điện mặt trời (Nghị định 58/2025/NĐ-CP) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「太阳能系统」(Nghị định 58/2025/NĐ-CP)核心指标！"]},"mep-solar-cells":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Solar cells & modules (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Pin và tấm pin mặt trời (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「太阳能电池片与组件」(QCVN / TCVN)核心指标！"]},"mep-solar-homes":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Solar for homes & apartments (Nghị định 58/2025/NĐ-CP) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Điện mặt trời cho nhà ở và chung cư (Nghị định 58/2025/NĐ-CP) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「住宅与公寓太阳能」(Nghị định 58/2025/NĐ-CP)核心指标！"]},"mep-hvac-plant":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check HVAC plant & space planning (TCVN 5687:2024) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Phòng máy HVAC và bố trí không gian (TCVN 5687:2024) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「暖通机房与空间规划」(TCVN 5687:2024)核心指标！"]},"mep-vrv":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check VRV / VRF systems (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Hệ thống VRV / VRF (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「VRV / VRF 多联机系统」(QCVN / TCVN)核心指标！"]},"mep-hvac-design":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check HVAC design guidelines (TCVN 5687:2024) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Hướng dẫn thiết kế HVAC (TCVN 5687:2024) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「暖通设计指南」(TCVN 5687:2024)核心指标！"]},"mep-hvac-terms":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check HVAC terminology (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thuật ngữ HVAC (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「暖通术语」(QCVN / TCVN)核心指标！"]},"mep-lamps":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Lamp types (TCVN 11844:2017) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Các loại đèn (TCVN 11844:2017) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「灯具类型」(TCVN 11844:2017)核心指标！"]},"mep-smoke":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Smoke control of exits (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Chống khói lối thoát nạn (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「疏散通道防烟」(QCVN 06:2022)核心指标！"]},"mep-substation":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Substations & switchrooms (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Trạm biến áp và phòng tủ điện (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「变电站与配电室」(QCVN / TCVN)核心指标！"]},"mep-water":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Water supply & plumbing (TCVN 4513:1988) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Cấp nước và thiết bị vệ sinh (TCVN 4513:1988) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「给水与卫生设备」(TCVN 4513:1988)核心指标！"]},"unit-design":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Apartment unit standard (QCVN 04:2021) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Tiêu chuẩn căn hộ chung cư (QCVN 04:2021) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「住宅公寓户型标准」(QCVN 04:2021)核心指标！"]},"bedroom":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Bedroom design (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế phòng ngủ (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「卧室设计」(QCVN / TCVN)核心指标！"]},"kitchen":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Kitchen design (QCVN 04:2021) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế bếp (QCVN 04:2021) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「厨房设计」(QCVN 04:2021)核心指标！"]},"lowrise":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Low-rise building (TCVN 13967:2024) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Nhà thấp tầng (TCVN 13967:2024) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「低层住宅」(TCVN 13967:2024)核心指标！"]},"bathroom":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Toilet & bathroom (QCVN 10:2024) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Vệ sinh & phòng tắm (QCVN 10:2024) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「卫生间与浴室」(QCVN 10:2024)核心指标！"]},"gym-yoga":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Gym & yoga room (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Phòng gym & yoga (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「健身与瑜伽室」(QCVN / TCVN)核心指标！"]},"siteplan":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Site plan & site analysis (QCVN 01:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Tổng mặt bằng & phân tích hiện trạng (QCVN 01:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「总平面与场地分析」(QCVN 01:2026)核心指标！"]},"parking":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Parking design (QCVN 13:2018) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế bãi đỗ xe (QCVN 13:2018) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「停车设计」(QCVN 13:2018)核心指标！"]},"masterplan":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Urban master planning (Law 47/2024/QH) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Quy hoạch đô thị (Law 47/2024/QH) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「城市总体规划」(Law 47/2024/QH)核心指标！"]},"basement":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Basement design (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế tầng hầm (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「地下室设计」(QCVN 06:2022)核心指标！"]},"fire":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Fire protection (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Phòng cháy chữa cháy (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「消防设计」(QCVN 06:2022)核心指标！"]},"refuge-room":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Refuge floor & area (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Tầng & gian lánh nạn (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「避难层与避难区」(QCVN 06:2022)核心指标！"]},"lighting":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Architectural lighting (TCVN 7114-1:2008) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Chiếu sáng kiến trúc (TCVN 7114-1:2008) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑照明」(TCVN 7114-1:2008)核心指标！"]},"acoustics":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Architectural acoustics (QCVN 26:2025/BNNMT) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Âm học kiến trúc (QCVN 26:2025/BNNMT) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑声学」(QCVN 26:2025/BNNMT)核心指标！"]},"architecture-styles":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Architectural styles (Law 45/2024/QH) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Phong cách kiến trúc (Law 45/2024/QH) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑风格」(Law 45/2024/QH)核心指标！"]},"amenities":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Amenities design (QCVN 04:2021) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế tiện ích (QCVN 04:2021) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「配套设施设计」(QCVN 04:2021)核心指标！"]},"materials":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Architectural materials (QCVN 16:2023) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Vật liệu kiến trúc (QCVN 16:2023) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑材料」(QCVN 16:2023)核心指标！"]},"floor-finishes":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Floor finishes (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Vật liệu hoàn thiện sàn (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「地面饰面」(QCVN / TCVN)核心指标！"]},"tiles-flooring":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Tiles & stone cladding (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Gạch & đá ốp lát (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「瓷砖与石材铺贴」(QCVN / TCVN)核心指标！"]},"terrazzo-mosaic":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Terrazzo & mosaic (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Đá mài terrazzo & mosaic (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「水磨石与马赛克」(QCVN / TCVN)核心指标！"]},"curtain":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Curtains & window treatments (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Rèm cửa & che nắng cửa sổ (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「窗帘与窗饰」(QCVN / TCVN)核心指标！"]},"landscape-utilities":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Landscape utilities (QCVN 07:2023) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Tiện ích cảnh quan (QCVN 07:2023) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「景观市政设施」(QCVN 07:2023)核心指标！"]},"landscape":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Landscape design (QCVN 01:2021) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế cảnh quan (QCVN 01:2021) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「景观设计」(QCVN 01:2021)核心指标！"]},"landscape-elements":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Landscape elements (QCVN 10:2024) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thành phần cảnh quan (QCVN 10:2024) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「景观元素」(QCVN 10:2024)核心指标！"]},"green-roof":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Green roof (TCVN 2737:2023) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Mái xanh (TCVN 2737:2023) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「屋顶绿化」(TCVN 2737:2023)核心指标！"]},"garden":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Garden types (Decree 258/2025/NĐ-CP) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Các loại sân vườn (Decree 258/2025/NĐ-CP) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「庭园类型」(Decree 258/2025/NĐ-CP)核心指标！"]},"plants":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Plants & trees (Decree 258/2025/NĐ-CP) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Cây xanh (Decree 258/2025/NĐ-CP) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「植物与乔木」(Decree 258/2025/NĐ-CP)核心指标！"]},"water-features":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Water features (QCVN 01:2021) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Mặt nước cảnh quan (QCVN 01:2021) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「水景」(QCVN 01:2021)核心指标！"]},"facades":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Facade design (QCVN 04-3:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế mặt đứng (QCVN 04-3:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「立面设计」(QCVN 04-3:2026)核心指标！"]},"overhang":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Door & window overhang (QCVN 04-3:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Ô văng cửa đi & cửa sổ (QCVN 04-3:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「门窗雨篷」(QCVN 04-3:2026)核心指标！"]},"thermal":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Thermal envelope (QCVN 09:2017) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Vỏ bao che nhiệt (QCVN 09:2017) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「热工围护结构」(QCVN 09:2017)核心指标！"]},"heat-transfer":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Heat transfer (QCVN 04-3:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Truyền nhiệt (QCVN 04-3:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「传热」(QCVN 04-3:2026)核心指标！"]},"windows":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Window design (QCVN 04-3:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế cửa sổ (QCVN 04-3:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「窗户设计」(QCVN 04-3:2026)核心指标！"]},"microclimate":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Microclimate design (QCVN 01:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế vi khí hậu (QCVN 01:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「微气候设计」(QCVN 01:2026)核心指标！"]},"sustainable":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Sustainable architecture (QCVN 09:2017) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Kiến trúc bền vững (QCVN 09:2017) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「可持续建筑」(QCVN 09:2017)核心指标！"]},"sustainable-design":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Sustainable design (QCVN 04-3:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế bền vững (QCVN 04-3:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「可持续设计」(QCVN 04-3:2026)核心指标！"]},"office":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Office building design (Decree 155/2025/NĐ-CP) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế tòa nhà văn phòng (Decree 155/2025/NĐ-CP) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「办公楼设计」(Decree 155/2025/NĐ-CP)核心指标！"]},"podium":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Podium design (QCVN 01:2026) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế khối đế (QCVN 01:2026) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「裙楼设计」(QCVN 01:2026)核心指标！"]},"resort":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Resort design (TCVN 4391:2015) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế khu nghỉ dưỡng (TCVN 4391:2015) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「度假村设计」(TCVN 4391:2015)核心指标！"]},"space":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Architectural space (QCVN 04:2021) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Không gian kiến trúc (QCVN 04:2021) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「建筑空间」(QCVN 04:2021)核心指标！"]},"retail":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Retail & tenancy fit-out (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Bán lẻ & hoàn thiện mặt bằng thuê (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「零售与租户装修」(QCVN 06:2022)核心指标！"]},"hospital":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Hospital & healthcare (TCVN 4470:2012) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Bệnh viện & y tế (TCVN 4470:2012) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「医院与医疗」(TCVN 4470:2012)核心指标！"]},"education":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Education & schools (Circular 13/2020/TT-BGDĐT) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Giáo dục & trường học (Circular 13/2020/TT-BGDĐT) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「教育与学校」(Circular 13/2020/TT-BGDĐT)核心指标！"]},"social-housing":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Social housing (Decree 100/2024) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Nhà ở xã hội (Decree 100/2024) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「社会住房」(Decree 100/2024)核心指标！"]},"affordable-house":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Affordable house design (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế nhà ở giá rẻ (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「经济型住宅设计」(QCVN / TCVN)核心指标！"]},"staircase":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Staircase & fire exits (QCVN 06:2022) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Cầu thang & thang thoát hiểm (QCVN 06:2022) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「楼梯与疏散楼梯」(QCVN 06:2022)核心指标！"]},"elevator":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Elevator design (TCVN 6395:2008) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Thiết kế thang máy (TCVN 6395:2008) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「电梯设计」(TCVN 6395:2008)核心指标！"]},"signage":{"file":"video/short-vi.mp4","poster":"video/short-poster-vi.jpg","langs":["vi","en","zh"],"hook":["Stop digging through PDFs — check Signage & wayfinding (QCVN / TCVN) live in 30 seconds!","Đừng lục PDF nữa — tra nhanh Biển báo & chỉ dẫn (QCVN / TCVN) trực quan trong 30 giây!","告别翻找PDF——30秒实时查清「标识与导视」(QCVN / TCVN)核心指标！"]}};
/* AUTO:LOCAL_SHORTS:END */

/* AUTO:CIRCLE_LINKS:START */
var CIRCLE_TOTAL=82;
var CIRCLE_MAP={"hub":[1,"signage","guidelines","APC Design Knowledge Hub (81 Explorers)","Trung tâm kiến thức thiết kế APC (81 trang)","APC 越南建筑设计知识中心（81个专题）"],"guidelines":[2,"hub","design-checklist","Project execution guidelines","Hướng dẫn triển khai dự án","项目实施指南"],"design-checklist":[3,"guidelines","architecture-design","Design review checklists","Checklist rà soát hồ sơ thiết kế","设计审查清单"],"architecture-design":[4,"design-checklist","setback","Architecture design","Thiết kế kiến trúc","建筑设计"],"setback":[5,"architecture-design","density","Building setback","Khoảng lùi công trình","建筑退线"],"density":[6,"setback","far","Building density","Mật độ xây dựng","建筑密度"],"far":[7,"density","ventilation","Flexible FAR","Hệ số sử dụng đất (FAR)","弹性容积率 (FAR)"],"ventilation":[8,"far","components","Ventilation & orientation","Thông gió & hướng nhà","通风与朝向"],"components":[9,"ventilation","civil-engineering","Building components","Cấu kiện công trình","建筑构件"],"civil-engineering":[10,"components","structure-components","Civil engineering","Kỹ thuật xây dựng","土木工程"],"structure-components":[11,"civil-engineering","flat-slab","Structural components","Cấu kiện kết cấu","结构构件"],"flat-slab":[12,"structure-components","foundation","Flat slab design","Thiết kế sàn phẳng","无梁楼板设计"],"foundation":[13,"flat-slab","isolated-footing","Foundation design","Thiết kế móng","基础设计"],"isolated-footing":[14,"foundation","rebar","Isolated footing design","Thiết kế móng đơn","独立基础设计"],"rebar":[15,"isolated-footing","construction-method","Rebar detailing","Bố trí cốt thép","钢筋构造"],"construction-method":[16,"rebar","mep-services","Construction method & QA/QC","Biện pháp thi công & QA/QC","施工方法与 QA/QC"],"mep-services":[17,"construction-method","mep-fbp-system","M&E building services","Hệ thống cơ điện (M&E) tòa nhà","建筑机电设备 (M&E)"],"mep-fbp-system":[18,"mep-services","mep-electrical","MEP & FBP master spec","Tiêu chí kỹ thuật chung MEP & PCCC","机电与消防总规范"],"mep-electrical":[19,"mep-fbp-system","mep-electrical-fixtures","Electrical & smart building","Điện & tòa nhà thông minh","电气与智能建筑"],"mep-electrical-fixtures":[20,"mep-electrical","mep-sewerage","Electrical fixtures & fittings","Thiết bị và phụ kiện điện","电气器具与配件"],"mep-sewerage":[21,"mep-electrical-fixtures","mep-solar","Sewerage & drainage","Thoát nước thải","污水与排水"],"mep-solar":[22,"mep-sewerage","mep-solar-cells","Solar energy systems","Hệ thống điện mặt trời","太阳能系统"],"mep-solar-cells":[23,"mep-solar","mep-solar-homes","Solar cells & modules","Pin và tấm pin mặt trời","太阳能电池片与组件"],"mep-solar-homes":[24,"mep-solar-cells","mep-hvac-plant","Solar for homes & apartments","Điện mặt trời cho nhà ở và chung cư","住宅与公寓太阳能"],"mep-hvac-plant":[25,"mep-solar-homes","mep-vrv","HVAC plant & space planning","Phòng máy HVAC và bố trí không gian","暖通机房与空间规划"],"mep-vrv":[26,"mep-hvac-plant","mep-hvac-design","VRV / VRF systems","Hệ thống VRV / VRF","VRV / VRF 多联机系统"],"mep-hvac-design":[27,"mep-vrv","mep-hvac-terms","HVAC design guidelines","Hướng dẫn thiết kế HVAC","暖通设计指南"],"mep-hvac-terms":[28,"mep-hvac-design","mep-lamps","HVAC terminology","Thuật ngữ HVAC","暖通术语"],"mep-lamps":[29,"mep-hvac-terms","mep-smoke","Lamp types","Các loại đèn","灯具类型"],"mep-smoke":[30,"mep-lamps","mep-substation","Smoke control of exits","Chống khói lối thoát nạn","疏散通道防烟"],"mep-substation":[31,"mep-smoke","mep-water","Substations & switchrooms","Trạm biến áp và phòng tủ điện","变电站与配电室"],"mep-water":[32,"mep-substation","unit-design","Water supply & plumbing","Cấp nước và thiết bị vệ sinh","给水与卫生设备"],"unit-design":[33,"mep-water","bedroom","Apartment unit standard","Tiêu chuẩn căn hộ chung cư","住宅公寓户型标准"],"bedroom":[34,"unit-design","kitchen","Bedroom design","Thiết kế phòng ngủ","卧室设计"],"kitchen":[35,"bedroom","lowrise","Kitchen design","Thiết kế bếp","厨房设计"],"lowrise":[36,"kitchen","design-research","Low-rise building","Nhà thấp tầng","低层住宅"],"design-research":[37,"lowrise","bathroom","Low-rise design research","Nghiên cứu thiết kế nhà thấp tầng","低层住宅设计研究"],"bathroom":[38,"design-research","gym-yoga","Toilet & bathroom","Vệ sinh & phòng tắm","卫生间与浴室"],"gym-yoga":[39,"bathroom","siteplan","Gym & yoga room","Phòng gym & yoga","健身与瑜伽室"],"siteplan":[40,"gym-yoga","parking","Site plan & site analysis","Tổng mặt bằng & phân tích hiện trạng","总平面与场地分析"],"parking":[41,"siteplan","masterplan","Parking design","Thiết kế bãi đỗ xe","停车设计"],"masterplan":[42,"parking","basement","Urban master planning","Quy hoạch đô thị","城市总体规划"],"basement":[43,"masterplan","fire","Basement design","Thiết kế tầng hầm","地下室设计"],"fire":[44,"basement","refuge-room","Fire protection","Phòng cháy chữa cháy","消防设计"],"refuge-room":[45,"fire","lighting","Refuge floor & area","Tầng & gian lánh nạn","避难层与避难区"],"lighting":[46,"refuge-room","acoustics","Architectural lighting","Chiếu sáng kiến trúc","建筑照明"],"acoustics":[47,"lighting","architecture-styles","Architectural acoustics","Âm học kiến trúc","建筑声学"],"architecture-styles":[48,"acoustics","highrise","Architectural styles","Phong cách kiến trúc","建筑风格"],"highrise":[49,"architecture-styles","amenities","High-rise residential","Nhà ở cao tầng","高层住宅"],"amenities":[50,"highrise","materials","Amenities design","Thiết kế tiện ích","配套设施设计"],"materials":[51,"amenities","floor-finishes","Architectural materials","Vật liệu kiến trúc","建筑材料"],"floor-finishes":[52,"materials","tiles-flooring","Floor finishes","Vật liệu hoàn thiện sàn","地面饰面"],"tiles-flooring":[53,"floor-finishes","terrazzo-mosaic","Tiles & stone cladding","Gạch & đá ốp lát","瓷砖与石材铺贴"],"terrazzo-mosaic":[54,"tiles-flooring","curtain","Terrazzo & mosaic","Đá mài terrazzo & mosaic","水磨石与马赛克"],"curtain":[55,"terrazzo-mosaic","landscape-utilities","Curtains & window treatments","Rèm cửa & che nắng cửa sổ","窗帘与窗饰"],"landscape-utilities":[56,"curtain","landscape","Landscape utilities","Tiện ích cảnh quan","景观市政设施"],"landscape":[57,"landscape-utilities","landscape-elements","Landscape design","Thiết kế cảnh quan","景观设计"],"landscape-elements":[58,"landscape","green-roof","Landscape elements","Thành phần cảnh quan","景观元素"],"green-roof":[59,"landscape-elements","garden","Green roof","Mái xanh","屋顶绿化"],"garden":[60,"green-roof","plants","Garden types","Các loại sân vườn","庭园类型"],"plants":[61,"garden","water-features","Plants & trees","Cây xanh","植物与乔木"],"water-features":[62,"plants","facades","Water features","Mặt nước cảnh quan","水景"],"facades":[63,"water-features","overhang","Facade design","Thiết kế mặt đứng","立面设计"],"overhang":[64,"facades","thermal","Door & window overhang","Ô văng cửa đi & cửa sổ","门窗雨篷"],"thermal":[65,"overhang","heat-transfer","Thermal envelope","Vỏ bao che nhiệt","热工围护结构"],"heat-transfer":[66,"thermal","windows","Heat transfer","Truyền nhiệt","传热"],"windows":[67,"heat-transfer","microclimate","Window design","Thiết kế cửa sổ","窗户设计"],"microclimate":[68,"windows","sustainable","Microclimate design","Thiết kế vi khí hậu","微气候设计"],"sustainable":[69,"microclimate","sustainable-design","Sustainable architecture","Kiến trúc bền vững","可持续建筑"],"sustainable-design":[70,"sustainable","office","Sustainable design","Thiết kế bền vững","可持续设计"],"office":[71,"sustainable-design","podium","Office building design","Thiết kế tòa nhà văn phòng","办公楼设计"],"podium":[72,"office","resort","Podium design","Thiết kế khối đế","裙楼设计"],"resort":[73,"podium","space","Resort design","Thiết kế khu nghỉ dưỡng","度假村设计"],"space":[74,"resort","retail","Architectural space","Không gian kiến trúc","建筑空间"],"retail":[75,"space","hospital","Retail & tenancy fit-out","Bán lẻ & hoàn thiện mặt bằng thuê","零售与租户装修"],"hospital":[76,"retail","education","Hospital & healthcare","Bệnh viện & y tế","医院与医疗"],"education":[77,"hospital","social-housing","Education & schools","Giáo dục & trường học","教育与学校"],"social-housing":[78,"education","affordable-house","Social housing","Nhà ở xã hội","社会住房"],"affordable-house":[79,"social-housing","staircase","Affordable house design","Thiết kế nhà ở giá rẻ","经济型住宅设计"],"staircase":[80,"affordable-house","elevator","Staircase & fire exits","Cầu thang & thang thoát hiểm","楼梯与疏散楼梯"],"elevator":[81,"staircase","signage","Elevator design","Thiết kế thang máy","电梯设计"],"signage":[82,"elevator","hub","Signage & wayfinding","Biển báo & chỉ dẫn","标识与导视"]};
/* AUTO:CIRCLE_LINKS:END */

/* Pages that ship local 16:9 multilingual overview MP4 clips in <slug>/video/overview-{en,vi,zh}.mp4 */
var LOCAL_VIDEOS={
 'architecture-design':1,
 'civil-engineering':1,
 'design-research':1,
 'highrise':1,
 'mep-fbp-system':1
};

var UI={
 en:{
  aria:'Video guide, quick 3-step workflow, Circle Link navigation and social channels',
  eyebrow:'Video guide & quick workflow',
  title:'Use this explorer in 30 seconds',
  sub:'Follow 3 steps to check Vietnamese codes, watch visual walkthroughs, or continue along the Circle Link series.',
  pause:'⏸ Pause motion',
  play:'▶ Play motion',
  step1Tag:'Step 01',step1Title:'Pick parameters',step1Desc:'Choose inputs, sliders or topic tabs for your project.',
  step2Tag:'Step 02',step2Title:'Verify Vietnam code',step2Desc:'Check live numbers against QCVN / TCVN clauses and drawings.',
  step3Tag:'Step 03',step3Title:'Copy link & apply',step3Desc:'Share the exact section URL (?lang=) into your design brief.',
  ytWatch:'Play YouTube walkthrough',
  ytOpen:'Open on YouTube ↗',
  ytBack:'Show 3-step visual guide',
  ytTheater:'⛶ Expand frame',
  ytCompact:'↙ Compact frame',
  ytIframeHint:'Inside an embedded frame? Open directly on YouTube if playback is blocked.',
  vidReady:'1-minute multilingual overview video available on this page',
  vidJump:'Jump to video ↑',
  vidCap:'With voiceover & captions · switches automatically with EN / VI / 中文.',
  shortBadge:'▶ 57s Shorts walkthrough · Design Hub',
  shortCap:'Vertical 9:16 video guide with live UI walkthrough & safe-zone captions (Design Hub @apcdesignhub).',
  shortSpecs:['9:16 Shorts · 57s','High-contrast captions','Live QCVN / TCVN UI'],
  shortExpand:'⛶ Expand frame',
  shortCollapse:'↙ Compact view',
  shortFullscreen:'⛶ Fullscreen',
  shortModal:'⤢ Cinema popup',
  modalClose:'Close video',
  ovExpand:'⛶ Wide view',
  ovCollapse:'↙ Normal width',
  shortJump:'Jump to 57s video ↑',
  shortReady:'57-second 9:16 visual guide is ready at the top of Tab 01',
  shortUtm:'3-step guide & UTM ↓',
  shortChannel:'Watch on @apcdesignhub ↗',
  channelsTitle:'Design Hub media channels',
  ytSub:'@apcdesignhub Shorts',
  ttSub:'30s code hooks',
  igSub:'Visual checklists',
  liSub:'2026–2027 QCVN notes',
  utmLabel:'Copy return link with UTM (for YouTube / Shorts / TikTok / Reels / LinkedIn)',
  copyUtm:'Copy UTM link',
  copied:'UTM link copied',
  manual:'Select & press Ctrl+C',
  allHub:'All 81 explorers →',
  circleBadge:'Circle Link series',
  circlePrev:'Previous in loop',
  circleNext:'Next page in loop',
  circleHub:'Design Hub (All 81)'
 },
 vi:{
  aria:'Hướng dẫn video, quy trình 3 bước, điều hướng vòng tròn và kênh mạng xã hội',
  eyebrow:'Video & hướng dẫn nhanh',
  title:'Dùng trang tra cứu này trong 30 giây',
  sub:'Thực hiện 3 bước để đối chiếu quy chuẩn Việt Nam, xem video hướng dẫn hoặc đi tiếp trong chuỗi liên kết vòng tròn.',
  pause:'⏸ Tạm dừng hiệu ứng',
  play:'▶ Chạy hiệu ứng',
  step1Tag:'Bước 01',step1Title:'Chọn thông số',step1Desc:'Nhập kích thước, kéo thanh trượt hoặc mở tab chủ đề của dự án.',
  step2Tag:'Bước 02',step2Title:'Đối chiếu quy chuẩn',step2Desc:'Kiểm tra ngay kết quả theo điều khoản QCVN / TCVN và bản vẽ.',
  step3Tag:'Bước 03',step3Title:'Sao chép link & áp dụng',step3Desc:'Gửi link đúng mục (?lang=) cho nhóm thiết kế hoặc hồ sơ xin phép.',
  ytWatch:'Phát video YouTube hướng dẫn',
  ytOpen:'Mở trên YouTube ↗',
  ytBack:'Xem hướng dẫn 3 bước',
  ytTheater:'⛶ Mở rộng khung',
  ytCompact:'↙ Thu gọn khung',
  ytIframeHint:'Đang xem trong iframe? Bấm Mở trên YouTube nếu trình duyệt chặn phát nhúng.',
  vidReady:'Trang này đã có video tổng quan 1 phút đa ngôn ngữ ở phần trên',
  vidJump:'Lên xem video ↑',
  vidCap:'Có giọng đọc & phụ đề · tự đổi theo nút EN / VI / 中文.',
  shortBadge:'▶ Video hướng dẫn 57s · 9:16 Shorts',
  shortCap:'Video dọc 9:16 quay thao tác thực tế, giọng đọc tiếng Việt chuẩn nhịp & phụ đề vùng an toàn (Design Hub @apcdesignhub).',
  shortSpecs:['Dọc 9:16 · 57 giây','Phụ đề tiếng Việt rõ nét','Thao tác trực tiếp QCVN'],
  shortExpand:'⛶ Mở rộng khung',
  shortCollapse:'↙ Thu gọn khung',
  shortFullscreen:'⛶ Toàn màn hình',
  shortModal:'⤢ Xem khung nổi',
  modalClose:'Đóng khung video',
  ovExpand:'⛶ Mở rộng khung ngang',
  ovCollapse:'↙ Thu gọn khung',
  shortJump:'Lên xem video 57s ↑',
  shortReady:'Video hướng dẫn 57 giây (9:16) đã gắn sẵn ngay đầu mục 01',
  shortUtm:'Hướng dẫn 3 bước & UTM ↓',
  shortChannel:'Xem trên @apcdesignhub ↗',
  channelsTitle:'Kênh truyền thông Design Hub',
  ytSub:'Kênh @apcdesignhub',
  ttSub:'Clip 30s tra quy chuẩn',
  igSub:'Sơ đồ & checklist nhanh',
  liSub:'Cập nhật QCVN 2026–2027',
  utmLabel:'Sao chép link UTM kéo khách về trang (gắn YouTube / Shorts / TikTok / Reels / LinkedIn)',
  copyUtm:'Sao chép link UTM',
  copied:'Đã sao chép link UTM',
  manual:'Chọn và nhấn Ctrl+C',
  allHub:'Tất cả 81 trang →',
  circleBadge:'Chuỗi liên kết vòng tròn',
  circlePrev:'Trang trước trong chuỗi',
  circleNext:'Trang tiếp theo trong chuỗi',
  circleHub:'Về Hub trung tâm (81 trang)'
 },
 zh:{
  aria:'视频指南、3步速查流程、闭环导航与社媒频道',
  eyebrow:'视频与快速指南',
  title:'30秒上手本专题工具',
  sub:'按3步核对越南规范、观看演示视频，或沿全站闭环继续浏览下一专题。',
  pause:'⏸ 暂停动画',
  play:'▶ 播放动画',
  step1Tag:'第 01 步',step1Title:'输入项目参数',step1Desc:'选择地块、层数、尺寸滑块或对应功能标签页。',
  step2Tag:'第 02 步',step2Title:'核对越南规范',step2Desc:'对照 QCVN / TCVN 条款与比例图纸即时验证结果。',
  step3Tag:'第 03 步',step3Title:'复制链接并应用',step3Desc:'复制带 ?lang= 的精准章节链接用于团队评审或报建。',
  ytWatch:'播放 YouTube 演示视频',
  ytOpen:'在 YouTube 打开 ↗',
  ytBack:'返回3步可视化指南',
  ytTheater:'⛶ 放大播放器',
  ytCompact:'↙ 恢复紧凑视图',
  ytIframeHint:'当前位于嵌入框架中？若无法播放请点击“在 YouTube 打开”。',
  vidReady:'本页上方已内置 1 分钟多语言概览视频',
  vidJump:'跳转到视频 ↑',
  vidCap:'含语音解说与字幕 · 自动跟随 EN / VI / 中文 切换。',
  shortBadge:'▶ 57秒竖屏短视频指南 · Design Hub',
  shortCap:'9:16 竖屏实操视频，含真实界面演示与安全区字幕（Design Hub @apcdesignhub）。',
  shortSpecs:['9:16 竖屏 · 57秒','高清安全区字幕','实操核对越南规范'],
  shortExpand:'⛶ 放大视频框',
  shortCollapse:'↙ 收起视图',
  shortFullscreen:'⛶ 全屏观看',
  shortModal:'⤢ 弹窗影院视图',
  modalClose:'关闭视频窗口',
  ovExpand:'⛶ 宽屏放大视图',
  ovCollapse:'↙ 恢复常规宽度',
  shortJump:'返回顶部看 57s 视频 ↑',
  shortReady:'57秒 9:16 实操导览视频已置顶于第 01 节',
  shortUtm:'3步指南与 UTM ↓',
  shortChannel:'前往 @apcdesignhub ↗',
  channelsTitle:'Design Hub 视频频道',
  ytSub:'@apcdesignhub 频道',
  ttSub:'30秒规范速览',
  igSub:'图纸与核对清单',
  liSub:'2026–2027 规范动态',
  utmLabel:'复制带 UTM 回流链接（用于 YouTube / Shorts / TikTok / Reels / LinkedIn 简介）',
  copyUtm:'复制 UTM 链接',
  copied:'已复制 UTM 链接',
  manual:'选中并按 Ctrl+C 复制',
  allHub:'全部 81 个专题 →',
  circleBadge:'闭环专题导航',
  circlePrev:'上一专题',
  circleNext:'下一专题（闭环）',
  circleHub:'返回 Design Hub 中心'
 }
};

var st=document.createElement('style');st.id='apcvk-css';st.textContent=
'#apcvk{clear:both;width:100%;max-width:100%;overflow-x:clip;container-type:inline-size;container-name:apcvk;margin:26px 0 0;padding:18px clamp(12px,3vw,48px) 20px;border-top:2px solid var(--line,#d5dde3);background:var(--bg,#ffffff);color:var(--ink,#14181f);font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;--vk-bg:var(--bg,#ffffff);--vk-paper:var(--paper,#f6f8fa);--vk-ink:var(--ink,#14181f);--vk-mute:var(--mute,#56606d);--vk-line:var(--line,#d5dde3);--vk-red:var(--red,#c8191e);--vk-blue:var(--blue,#0469a8);--vk-bluebg:var(--bluebg,#e2f0fa);--vk-redbg:var(--redbg,#fde5e5);--vk-ok:#1d6b3f;--vk-okbg:#e6f6ec}'+
'@supports(color:light-dark(#000,#fff)){#apcvk{--vk-ok:light-dark(#1d6b3f,#6fd39b);--vk-okbg:light-dark(#e6f6ec,#112d1e)}}'+
'#apcvk *{box-sizing:border-box;min-width:0}'+
'#apcvk.apcvk-zh *{font-style:normal!important}'+
'#apcvk .vk-in{max-width:1280px;margin:0 auto;padding:16px 18px;border:1.5px solid var(--vk-line);border-top:5px solid var(--vk-blue);border-radius:16px;background:var(--vk-paper);box-shadow:0 4px 16px rgba(20,24,31,.05);display:grid;gap:16px}'+
'@media(min-width:900px){#apcvk .vk-in{grid-template-columns:minmax(0,1.25fr) minmax(0,.95fr);align-items:start;gap:20px}}'+
'@supports(container-type:inline-size){@media(min-width:900px){#apcvk .vk-in{grid-template-columns:1fr}}@container apcvk (min-width:860px){#apcvk .vk-in{grid-template-columns:minmax(0,1.25fr) minmax(0,.95fr);align-items:start;gap:20px}}}'+
'#apcvk .vk-in.vk-theater{grid-template-columns:1fr!important}'+
'#apcvk .vk-col{display:grid;gap:11px}'+
'#apcvk .vk-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}'+
'#apcvk .vk-ey{display:inline-block;font:800 11.5px/1.15 Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--vk-blue)}'+
'#apcvk .vk-head h2{margin:2px 0 0;font:800 clamp(1.0625rem,.95rem + .4vw,1.25rem)/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.025em;color:var(--vk-ink)}'+
'#apcvk .vk-sub{margin:0;font:italic 13.5px/1.45 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-ctl{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:6px 13px;border:1.5px solid var(--vk-line);border-radius:999px;background:var(--vk-bg);color:var(--vk-ink);font:700 12.5px/1 Arial,sans-serif;cursor:pointer;transition:border-color .15s,color .15s,background .15s}'+
'#apcvk .vk-ctl:hover{border-color:var(--vk-blue);color:var(--vk-blue);background:var(--vk-bluebg)}'+
'#apcvk .vk-ctl:focus-visible,#apcvk .vk-step:focus-visible,#apcvk .vk-ch:focus-visible,#apcvk .vk-pill:focus-visible,#apcvk .vk-cp:focus-visible,#apcvk .vk-btn:focus-visible,#apcvk .vk-cl-a:focus-visible,#apcvk .vk-yt-bar button:focus-visible,#apcvk .vk-yt-bar a:focus-visible{outline:3px solid #e0782a;outline-offset:2px}'+
'#apcvk .vk-media{border:1.5px solid var(--vk-line);border-radius:12px;background:var(--vk-bg);overflow:hidden}'+
'#apcvk .vk-yt-fac{position:relative;display:grid;place-items:center;gap:10px;padding:24px 16px;min-height:180px;background:linear-gradient(135deg,var(--vk-bg) 0%,var(--vk-bluebg) 100%);text-align:center}'+
'#apcvk .vk-yt-play{display:inline-flex;align-items:center;gap:9px;min-height:48px;padding:10px 20px;border:0;border-radius:999px;background:var(--vk-red);color:#fff;font:800 14.5px/1 Arial,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(200,25,30,.28);transition:transform .14s}'+
'#apcvk .vk-yt-play:hover{transform:translateY(-1px)}'+
'#apcvk .vk-yt-meta{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;align-items:center;font:12.5px/1.35 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-yt-meta a{color:var(--vk-blue);font-weight:700;text-decoration:none;border-bottom:1px dotted currentColor}'+
'#apcvk .vk-yt-stage{padding:10px;background:var(--vk-paper)}'+
'#apcvk .vk-yt-frame{position:relative;width:min(100%,1100px,calc(min(80vh,80dvh,760px) * 16 / 9));max-width:min(92vw,1100px);aspect-ratio:16/9;max-height:min(80vh,80dvh,760px);margin:0 auto;border-radius:10px;overflow:hidden;background:#0f141a}'+
'#apcvk .vk-yt-frame.is-short{width:min(100%,480px,calc(min(82vh,82dvh,840px) * 9 / 16));aspect-ratio:9/16;max-height:min(82vh,82dvh,840px)}'+
'#apcvk .vk-in.vk-theater .vk-yt-frame.is-short{width:min(100%,540px,calc(min(84vh,84dvh,880px) * 9 / 16));max-height:min(84vh,84dvh,880px)}'+
'#apcvk .vk-in.vk-theater .vk-yt-frame:not(.is-short){width:min(100%,1100px,calc(min(84vh,84dvh,800px) * 16 / 9));max-width:min(92vw,1100px);max-height:min(84vh,84dvh,800px)}'+
'#apcvk .vk-yt-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}'+
'#apcvk .vk-yt-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-top:1px solid var(--vk-line);background:var(--vk-paper);font:12.5px/1.35 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-yt-bar a,#apcvk .vk-yt-bar button{min-height:42px;padding:6px 12px;border:1px solid var(--vk-line);border-radius:8px;background:var(--vk-bg);color:var(--vk-ink);font:700 12.5px/1 Arial,sans-serif;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center;gap:5px}'+
'#apcvk .vk-yt-bar button[aria-pressed=true]{border-color:var(--vk-blue);background:var(--vk-bluebg);color:var(--vk-blue)}'+
'#apcvk .vk-vidbox{padding:12px;background:var(--vk-bg)}'+
'#apcvk .vk-vidbox video{display:block;width:min(100%,1100px,calc(min(82vh,82dvh,760px) * 16 / 9));max-width:min(92vw,1100px);margin:0 auto;height:auto;max-height:min(82vh,82dvh,760px);aspect-ratio:16/9;object-fit:contain;border-radius:10px;background:#0f141a}'+
'#apcvk .vk-vidbox p{margin:8px 2px 0;font:italic 12.5px/1.4 Arial,sans-serif;color:var(--vk-mute);text-align:center}'+
'#apcvk .vk-shortbox{display:grid;gap:14px;padding:12px;background:var(--vk-bg);align-items:center}'+
'@media(min-width:768px){#apcvk .vk-shortbox{grid-template-columns:minmax(280px,min(42%,440px)) minmax(0,1fr);gap:20px}}'+
'@container apcvk (min-width:700px){#apcvk .vk-shortbox{grid-template-columns:minmax(280px,min(42cqi,440px)) minmax(0,1fr);gap:20px}}'+
'#apcvk .vk-shortbox video{display:block;width:min(100%,460px,calc(min(82vh,82dvh,820px) * 9 / 16));margin:0 auto;height:auto;max-height:min(82vh,82dvh,820px);aspect-ratio:9/16;object-fit:contain;border-radius:12px;border:1.5px solid var(--vk-line);background:#0f141a;box-shadow:0 4px 14px rgba(20,24,31,.09)}'+
'#apcvk .vk-short-meta{display:grid;gap:7px}'+
'#apcvk .vk-short-pill{display:inline-flex;align-items:center;gap:5px;width:fit-content;padding:4px 10px;border-radius:999px;background:var(--vk-redbg);color:var(--vk-red);font:800 11.5px/1.1 Arial,sans-serif;text-transform:uppercase;letter-spacing:.05em}'+
'#apcvk .vk-short-meta p{margin:0;font:italic 13px/1.45 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-inline-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1.5px solid var(--vk-line);border-left:4px solid var(--vk-red);border-radius:10px;background:var(--vk-bg)}'+
'#apcvk .vk-inline-bar span{font:700 13.5px/1.35 Arial,sans-serif;color:var(--vk-ink)}'+
'#apcvk .vk-btn{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:7px 14px;border:1.5px solid var(--vk-red);border-radius:9px;background:var(--vk-redbg);color:var(--vk-red);font:800 13px/1 Arial,sans-serif;cursor:pointer;text-decoration:none;transition:background .15s,color .15s}'+
'#apcvk .vk-btn:hover{background:var(--vk-red);color:#fff}'+
'#apcvk .vk-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}'+
'#apcvk .vk-step{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:10px 11px;min-height:44px;text-align:left;border:1.5px solid var(--vk-line);border-top:4px solid var(--vk-line);border-radius:10px;background:var(--vk-bg);color:var(--vk-ink);cursor:pointer;font:inherit;transition:border-color .18s,background .18s,transform .18s}'+
'#apcvk .vk-step:hover{border-color:var(--vk-blue)}'+
'#apcvk .vk-step.on{border-color:var(--vk-blue);border-top-color:var(--vk-red);background:var(--vk-bluebg)}'+
'@media(prefers-reduced-motion:no-preference){#apcvk:not(.paused) .vk-step.on{transform:translateY(-2px)}}'+
'#apcvk .vk-step i{font:900 11.5px/1 Arial,sans-serif;font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:var(--vk-red)}'+
'#apcvk .vk-step b{font:800 14px/1.2 Arial,sans-serif;color:var(--vk-ink)}'+
'#apcvk .vk-step small{font:12.5px/1.35 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-prog{height:5px;border-radius:999px;background:var(--vk-line);overflow:hidden}'+
'#apcvk .vk-prog i{display:block;height:100%;width:33.333%;background:var(--vk-red);border-radius:999px;transform-origin:left center;transition:transform .28s ease}'+
'#apcvk .vk-circle{grid-column:1/-1;padding:12px 14px;border:1.5px solid var(--vk-line);border-left:5px solid var(--vk-red);border-radius:12px;background:var(--vk-bg);display:grid;gap:9px}'+
'#apcvk .vk-cl-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px}'+
'#apcvk .vk-cl-head b{font:800 13px/1.2 Arial,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--vk-red)}'+
'#apcvk .vk-cl-head small{font:700 12px/1.2 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-cl-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}'+
'#apcvk .vk-cl-a{display:flex;flex-direction:column;gap:3px;min-height:52px;padding:9px 11px;border:1.5px solid var(--vk-line);border-radius:10px;background:var(--vk-paper);color:var(--vk-ink);text-decoration:none;transition:border-color .15s,transform .12s,background .15s}'+
'#apcvk .vk-cl-a:hover{border-color:var(--vk-blue);background:var(--vk-bluebg);transform:translateY(-1px)}'+
'#apcvk .vk-cl-a.next{border-color:var(--vk-red);background:var(--vk-redbg)}'+
'#apcvk .vk-cl-a.next:hover{border-color:var(--vk-red);filter:brightness(.98)}'+
'#apcvk .vk-cl-a span{font:800 11px/1.15 Arial,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--vk-mute)}'+
'#apcvk .vk-cl-a.next span{color:var(--vk-red)}'+
'#apcvk .vk-cl-a strong{font:800 13.5px/1.25 Arial,sans-serif;color:var(--vk-ink);overflow-wrap:break-word}'+
'#apcvk .vk-soc{padding:13px 14px;border:1.5px solid var(--vk-line);border-radius:12px;background:var(--vk-bg);display:grid;gap:10px}'+
'#apcvk .vk-soc-h{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}'+
'#apcvk .vk-soc-h b{font:800 14px/1.2 Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--vk-ink)}'+
'#apcvk .vk-soc-h a{font:700 12.5px/1 Arial,sans-serif;color:var(--vk-blue);text-decoration:none;min-height:36px;display:inline-flex;align-items:center}'+
'#apcvk .vk-soc-h a:hover{text-decoration:underline}'+
'#apcvk .vk-ch-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}'+
'#apcvk .vk-ch{display:flex;align-items:center;gap:8px;min-height:46px;padding:8px 10px;border:1.5px solid var(--vk-line);border-left:4px solid var(--sc,#0469a8);border-radius:9px;background:var(--vk-paper);color:var(--vk-ink);text-decoration:none;transition:transform .12s,border-color .15s,background .15s}'+
'#apcvk .vk-ch:hover{transform:translateY(-1px);border-color:var(--sc,#0469a8);background:var(--vk-bg)}'+
'#apcvk .vk-ch svg{width:18px;height:18px;flex:none;color:var(--sc,#0469a8)}'+
'#apcvk .vk-ch span{min-width:0;flex:1}'+
'#apcvk .vk-ch strong{display:block;font:800 13px/1.15 Arial,sans-serif;color:var(--vk-ink)}'+
'#apcvk .vk-ch small{display:block;margin-top:2px;font:11.5px/1.25 Arial,sans-serif;color:var(--vk-mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'#apcvk .vk-utm{padding-top:9px;border-top:1px dashed var(--vk-line);display:grid;gap:7px}'+
'#apcvk .vk-utm-l{font:800 11.5px/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--vk-mute)}'+
'#apcvk .vk-pills{display:flex;flex-wrap:wrap;gap:5px}'+
'#apcvk .vk-pill{min-height:36px;padding:4px 10px;border:1.5px solid var(--vk-line);border-radius:999px;background:var(--vk-paper);color:var(--vk-ink);font:700 12px/1 Arial,sans-serif;cursor:pointer;transition:all .15s}'+
'#apcvk .vk-pill[aria-pressed=true]{background:var(--vk-blue);border-color:var(--vk-blue);color:#fff}'+
'#apcvk .vk-cp-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}'+
'#apcvk .vk-cp{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:7px 14px;border:1.5px solid var(--vk-blue);border-radius:9px;background:var(--vk-bg);color:var(--vk-blue);font:800 13px/1 Arial,sans-serif;cursor:pointer;transition:background .15s,color .15s,border-color .15s}'+
'#apcvk .vk-cp:hover{background:var(--vk-blue);color:#fff}'+
'#apcvk .vk-cp.ok{border-color:var(--vk-ok);background:var(--vk-okbg);color:var(--vk-ok)}'+
'#apcvk .vk-cp svg{width:15px;height:15px;flex:none}'+
'#apcvk .vk-st{font:700 12.5px/1.3 Arial,sans-serif;color:var(--vk-ok)}'+
'#apcvk .vk-st:empty{display:none}'+
'#apcvk .vk-fb{display:flex;align-items:center;gap:6px}'+
'#apcvk .vk-fb[hidden]{display:none}'+
'#apcvk .vk-fb input{width:100%;min-height:42px;padding:6px 10px;border:1.5px solid var(--vk-line);border-radius:8px;background:var(--vk-paper);color:var(--vk-ink);font:14px Arial,sans-serif}'+
'@media(max-width:767px){#apcvk{padding:14px 10px 16px}#apcvk .vk-in{padding:12px;gap:12px}#apcvk .vk-steps,#apcvk .vk-cl-grid{grid-template-columns:1fr}#apcvk .vk-ch-grid{grid-template-columns:1fr}#apcvk .vk-cp,#apcvk .vk-btn{width:100%;justify-content:center}#apcvk .vk-fb input{font-size:16px}#apcvk #vk-yt-exp{display:none}#apcvk .vk-yt-stage,#apcvk .vk-vidbox,#apcvk .vk-shortbox{padding:8px}#apcvk .vk-yt-frame,#apcvk .vk-yt-frame.is-short,#apcvk .vk-vidbox video,#apcvk .vk-shortbox video{width:100%;max-width:100%;max-height:min(82vh,82dvh,760px)}}'+
'@container apcvk (max-width:640px){#apcvk .vk-steps,#apcvk .vk-cl-grid,#apcvk .vk-ch-grid{grid-template-columns:1fr}#apcvk #vk-yt-exp{display:none}#apcvk .vk-yt-frame,#apcvk .vk-yt-frame.is-short,#apcvk .vk-vidbox video,#apcvk .vk-shortbox video{width:100%;max-width:100%}}'+
'#apcvk-top-wrap{width:100%;max-width:100%;overflow-x:clip;container-type:inline-size;container-name:apcvk-top;margin:14px 0 22px}'+
'#apcvk-top{width:100%;max-width:100%;padding:16px 18px;border:1.5px solid var(--line,#d5dde3);border-top:5px solid var(--red,#c8191e);border-radius:16px;background:var(--bg,#ffffff);color:var(--ink,#14181f);box-shadow:0 6px 20px rgba(20,24,31,.06);font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr);gap:18px;align-items:center}'+
'#apcvk-top *{box-sizing:border-box;min-width:0}'+
'#apcvk-top.apcvk-zh *{font-style:normal!important}'+
'@media(min-width:768px){#apcvk-top{grid-template-columns:minmax(310px,min(44%,480px)) minmax(0,1fr);gap:clamp(20px,2.6vw,32px);padding:20px 24px}}'+
'@supports(container-type:inline-size){@media(min-width:768px){#apcvk-top{grid-template-columns:minmax(0,1fr);gap:16px;padding:14px}}@container apcvk-top (min-width:700px){#apcvk-top{grid-template-columns:minmax(300px,min(44cqi,480px)) minmax(0,1fr);gap:clamp(20px,2.6cqi,32px);padding:20px 24px}}}'+
'#apcvk-top.vkt-theater{grid-template-columns:minmax(0,1fr)!important;justify-items:center;text-align:center;background:var(--paper,#f6f8fa);padding:16px 20px 22px;max-width:min(92vw,1100px);margin:0 auto}'+
'#apcvk-top .vkt-tbar{display:none;width:100%;max-width:680px;align-items:center;justify-content:space-between;gap:10px;padding:0 0 8px;border-bottom:1px solid var(--line,#d5dde3)}'+
'#apcvk-top.vkt-theater .vkt-tbar{display:flex}'+
'#apcvk-top .vkt-tbar strong{font:800 13px/1.25 Arial,sans-serif;color:var(--ink,#14181f);text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'#apcvk-top .vkt-x{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:44px;min-height:44px;padding:6px 12px;border:1.5px solid var(--line,#d5dde3);border-radius:10px;background:var(--bg,#ffffff);color:var(--ink,#14181f);font:800 14px/1 Arial,sans-serif;cursor:pointer;flex:none}'+
'#apcvk-top .vkt-x:hover{border-color:var(--red,#c8191e);color:var(--red,#c8191e);background:var(--redbg,#fde5e5)}'+
'#apcvk-top .vkt-v{width:100%;max-width:100%;margin:0 auto;display:grid;gap:8px;justify-items:center}'+
'@media(min-width:768px){#apcvk-top:not(.vkt-theater) .vkt-v{width:min(100%,470px,calc(min(82vh,82dvh,840px) * 9 / 16))}}'+
'@container apcvk-top (min-width:700px){#apcvk-top:not(.vkt-theater) .vkt-v{width:min(100%,470px,calc(min(82vh,82dvh,840px) * 9 / 16))}}'+
'#apcvk-top.vkt-theater .vkt-v{width:min(100%,540px,calc(min(84vh,84dvh,880px) * 9 / 16))}'+
'#apcvk-top video{display:block;width:100%;max-width:100%;height:auto;max-height:min(82vh,82dvh,840px);aspect-ratio:9/16;object-fit:contain;border-radius:14px;border:1.5px solid var(--line,#d5dde3);background:#0f141a;box-shadow:0 6px 20px rgba(20,24,31,.12)}'+
'#apcvk-top.vkt-theater video{max-height:min(84vh,84dvh,880px)}'+
'#apcvk-top .vkt-qbar{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:100%}'+
'#apcvk-top .vkt-qbtn{display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:1 1 auto;min-height:42px;padding:6px 11px;border:1.5px solid var(--line,#d5dde3);border-radius:9px;background:var(--paper,#f6f8fa);color:var(--ink,#14181f);font:700 12.5px/1.15 Arial,sans-serif;cursor:pointer;transition:border-color .15s,background .15s,color .15s}'+
'#apcvk-top .vkt-qbtn:hover{border-color:var(--blue,#0469a8);color:var(--blue,#0469a8);background:var(--bluebg,#e2f0fa)}'+
'#apcvk-top .vkt-b{display:grid;gap:11px;width:100%;max-width:680px}'+
'#apcvk-top.vkt-theater .vkt-b{justify-items:center}'+
'#apcvk-top .vkt-pill{display:inline-flex;align-items:center;gap:6px;width:fit-content;padding:4px 11px;border-radius:999px;background:var(--redbg,#fde5e5);color:var(--red,#c8191e);font:800 12px/1.15 Arial,sans-serif;text-transform:uppercase;letter-spacing:.06em}'+
'#apcvk-top h3{margin:0;font:800 clamp(1.125rem,1rem + .85vw,1.5rem)/1.25 Arial,sans-serif;color:var(--ink,#14181f);text-wrap:balance}'+
'#apcvk-top p{margin:0;font:italic 14.5px/1.5 Arial,sans-serif;color:var(--mute,#56606d)}'+
'#apcvk-top .vkt-specs{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}'+
'#apcvk-top.vkt-theater .vkt-specs,#apcvk-top.vkt-theater .vkt-acts{justify-content:center}'+
'#apcvk-top .vkt-specs li{padding:4px 10px;border-radius:999px;border:1px solid var(--line,#d5dde3);background:var(--paper,#f6f8fa);color:var(--ink,#14181f);font:700 12px/1.2 Arial,sans-serif}'+
'#apcvk-top.vkt-theater .vkt-specs li{background:var(--bg,#ffffff)}'+
'#apcvk-top .vkt-acts{display:flex;flex-wrap:wrap;gap:8px;padding-top:2px}'+
'#apcvk-top .vkt-acts a,#apcvk-top .vkt-acts button{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:8px 14px;border:1.5px solid var(--line,#d5dde3);border-radius:10px;background:var(--paper,#f6f8fa);color:var(--ink,#14181f);text-decoration:none;font:700 13.5px/1.15 Arial,sans-serif;cursor:pointer;transition:border-color .15s,background .15s,color .15s}'+
'#apcvk-top.vkt-theater .vkt-acts a:not(.vkt-pri),#apcvk-top.vkt-theater .vkt-acts button{background:var(--bg,#ffffff)}'+
'#apcvk-top .vkt-acts button[aria-pressed=true]{border-color:var(--blue,#0469a8);background:var(--bluebg,#e2f0fa);color:var(--blue,#0469a8)}'+
'#apcvk-top .vkt-acts a:hover,#apcvk-top .vkt-acts button:hover{border-color:var(--blue,#0469a8);color:var(--blue,#0469a8);background:var(--bluebg,#e2f0fa)}'+
'#apcvk-top .vkt-acts a.vkt-pri{background:var(--red,#c8191e);border-color:var(--red,#c8191e);color:#fff}'+
'#apcvk-top .vkt-acts a.vkt-pri:hover{filter:brightness(1.06);background:var(--red,#c8191e);color:#fff}'+
'#apcvk-top .vkt-acts a:focus-visible,#apcvk-top .vkt-acts button:focus-visible,#apcvk-top .vkt-qbtn:focus-visible,#apcvk-top .vkt-x:focus-visible{outline:3px solid #e0782a;outline-offset:2px}'+
'@media(max-width:767px){#apcvk-top{padding:12px;gap:14px}#apcvk-top .vkt-v,#apcvk-top.vkt-theater .vkt-v{width:100%;max-width:100%}#apcvk-top video{width:100%;max-width:100%;max-height:min(82vh,82dvh,760px)}#apcvk-top #vkt-exp{display:none}#apcvk-top .vkt-acts{display:grid;grid-template-columns:1fr 1fr;width:100%}#apcvk-top .vkt-acts a.vkt-pri{grid-column:1/-1}#apcvk-top .vkt-acts a,#apcvk-top .vkt-acts button{width:100%;justify-content:center;text-align:center;padding:8px 10px;font-size:13px}}'+
'@container apcvk-top (max-width:699px){#apcvk-top .vkt-v,#apcvk-top.vkt-theater .vkt-v{width:100%;max-width:100%}#apcvk-top #vkt-exp{display:none}}'+
/* Shared responsive upgrade for inline 16:9 overview videos (.vbox / .vb-frame) across explorer pages */
'main .vbox,section.tab .vbox{max-width:100%;box-sizing:border-box}'+
'main .vbox.vk-ov-wide,section.tab .vbox.vk-ov-wide{grid-template-columns:minmax(0,1fr)!important;max-width:min(92vw,1140px);margin-left:auto;margin-right:auto}'+
'main .vbox .vb-frame,section.tab .vbox .vb-frame{width:100%;max-width:min(92vw,1100px);max-height:min(82vh,82dvh,760px);height:auto;aspect-ratio:16/9;margin:0 auto;background:#0f141a}'+
'main .vbox.vk-ov-wide .vb-frame,section.tab .vbox.vk-ov-wide .vb-frame{width:min(100%,1100px,calc(min(84vh,84dvh,800px) * 16 / 9));max-height:min(84vh,84dvh,800px)}'+
'main .vbox:not(#ad-showcase) video,section.tab .vbox:not(#ad-showcase) video{display:block;width:min(100%,1100px,calc(min(82vh,82dvh,760px) * 16 / 9));max-width:min(92vw,1100px);max-height:min(82vh,82dvh,760px);height:auto;aspect-ratio:16/9;object-fit:contain;margin:0 auto;background:#0f141a}'+
'main .vbox#ad-showcase video,section.tab .vbox#ad-showcase video{width:100%;height:100%;object-fit:contain;background:#0f141a}'+
'.vk-ov-bar{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:8px}'+
'.vk-ov-bar button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:6px 13px;border:1.5px solid var(--line,#d5dde3);border-radius:9px;background:var(--bg,#ffffff);color:var(--ink,#14181f);font:700 13px/1.15 Arial,sans-serif;cursor:pointer;transition:border-color .15s,background .15s,color .15s}'+
'.vk-ov-bar button:hover,.vk-ov-bar button[aria-pressed=true]{border-color:var(--blue,#0469a8);color:var(--blue,#0469a8);background:var(--bluebg,#e2f0fa)}'+
'@media(max-width:767px){main .vbox .vb-frame,section.tab .vbox .vb-frame,main .vbox:not(#ad-showcase) video,section.tab .vbox:not(#ad-showcase) video{width:100%;max-width:100%;max-height:min(80vh,80dvh)}#ad-showcase .vk-ov-wide-btn{display:none}.vk-ov-bar{justify-content:stretch}.vk-ov-bar button{flex:1 1 auto}}'+
/* Cinema Lightbox Modal (#apcvk-modal) — unobstructed top close bar + responsive 82-85vh / 100% mobile stage */
'#apcvk-modal{position:fixed;inset:0;z-index:2147483000;width:100%;max-width:100%;height:100%;max-height:100dvh;margin:0;padding:16px;border:0;background:rgba(15,20,26,.78);backdrop-filter:blur(4px);box-sizing:border-box;overflow-y:auto;overflow-x:clip;display:none;place-items:center}'+
'#apcvk-modal[open]{display:grid}'+
'#apcvk-modal::backdrop{background:transparent}'+
'#apcvk-modal *{box-sizing:border-box;min-width:0}'+
'#apcvk-modal .vkm-card{width:min(92vw,1100px);max-width:100%;max-height:min(94vh,94dvh);border:1.5px solid var(--line,#d5dde3);border-top:4px solid var(--red,#c8191e);border-radius:16px;background:var(--bg,#ffffff);color:var(--ink,#14181f);box-shadow:0 16px 48px rgba(0,0,0,.42);display:flex;flex-direction:column;overflow:hidden;font-family:Arial,Helvetica,sans-serif}'+
'#apcvk-modal .vkm-card.is-short{width:min(92vw,560px)}'+
'#apcvk-modal .vkm-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line,#d5dde3);background:var(--paper,#f6f8fa);flex:none}'+
'#apcvk-modal .vkm-title{font:800 13.5px/1.25 Arial,sans-serif;color:var(--ink,#14181f);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}'+
'#apcvk-modal .vkm-hbtns{display:flex;align-items:center;gap:8px;flex:none}'+
'#apcvk-modal .vkm-fs,#apcvk-modal .vkm-close{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;padding:6px 12px;border:1.5px solid var(--line,#d5dde3);border-radius:10px;background:var(--bg,#ffffff);color:var(--ink,#14181f);font:800 13px/1 Arial,sans-serif;cursor:pointer;transition:border-color .15s,background .15s,color .15s}'+
'#apcvk-modal .vkm-close{min-width:44px;font-size:16px;border-color:var(--red,#c8191e);color:var(--red,#c8191e);background:var(--redbg,#fde5e5)}'+
'#apcvk-modal .vkm-fs:hover{border-color:var(--blue,#0469a8);color:var(--blue,#0469a8);background:var(--bluebg,#e2f0fa)}'+
'#apcvk-modal .vkm-close:hover{background:var(--red,#c8191e);color:#fff}'+
'#apcvk-modal .vkm-fs:focus-visible,#apcvk-modal .vkm-close:focus-visible{outline:3px solid #e0782a;outline-offset:2px}'+
'#apcvk-modal .vkm-stage{padding:12px;background:#0f141a;display:grid;place-items:center;flex:1;min-height:0}'+
'#apcvk-modal .vkm-card.is-wide .vkm-media{width:min(100%,1076px,calc(min(82vh,82dvh,780px) * 16 / 9));aspect-ratio:16/9;max-height:min(82vh,82dvh,780px)}'+
'#apcvk-modal .vkm-card.is-short .vkm-media{width:min(100%,520px,calc(min(83vh,83dvh,860px) * 9 / 16));aspect-ratio:9/16;max-height:min(83vh,83dvh,860px)}'+
'#apcvk-modal.is-tall-iframe .vkm-card.is-short .vkm-media{width:min(100%,360px);max-height:640px}'+
'#apcvk-modal.is-tall-iframe .vkm-card.is-wide .vkm-media{width:min(100%,1020px,calc(600px * 16 / 9));max-height:600px}'+
'#apcvk-modal .vkm-media{position:relative;margin:0 auto}'+
'#apcvk-modal .vkm-media video,#apcvk-modal .vkm-media iframe{display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;border:0;border-radius:8px;background:#0f141a}'+
'@media(max-width:767px){#apcvk-modal{padding:8px}#apcvk-modal .vkm-card,#apcvk-modal .vkm-card.is-short{width:100%;max-width:100%;max-height:calc(min(100vh,100dvh) - 16px);border-radius:14px}#apcvk-modal .vkm-head{padding:8px 10px}#apcvk-modal .vkm-fs span{display:none}#apcvk-modal .vkm-stage{padding:6px}#apcvk-modal .vkm-card.is-wide .vkm-media:not(.is-yt),#apcvk-modal .vkm-card.is-short .vkm-media:not(.is-yt){width:100%;max-width:100%;aspect-ratio:auto;height:auto;max-height:none}#apcvk-modal .vkm-card.is-wide .vkm-media video{width:100%;height:auto;aspect-ratio:16/9;max-height:calc(min(94vh,94dvh) - 78px)}#apcvk-modal .vkm-card.is-short .vkm-media video{width:100%;height:auto;aspect-ratio:9/16;max-height:calc(min(94vh,94dvh) - 78px)}#apcvk-modal .vkm-card.is-short .vkm-media.is-yt{width:min(100%,calc((min(94vh,94dvh) - 78px) * 9 / 16));max-height:calc(min(94vh,94dvh) - 78px)}}'+
'@media print{#apcvk,#apcvk-top-wrap,#apcvk-top,#apcvk-modal,.vk-ov-bar{display:none!important}}';
document.head.appendChild(st);

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

function curLang(){
 if(window.APCLang&&window.APCLang.lang)return window.APCLang.lang;
 var q=(location.search.match(/[?&]lang=(vi|en|zh)\b/)||[])[1];
 if(q)return q;
 try{var s=localStorage.getItem('apc-lang');if(s==='vi'||s==='zh'||s==='en')return s}catch(e){}
 var hl=(document.documentElement.getAttribute('lang')||'en').slice(0,2).toLowerCase();
 return hl==='vi'||hl==='zh'?hl:'en';
}

function getYoutubeId(l){
 var meta=document.querySelector('meta[name="apc-youtube"]');
 if(meta&&meta.content)return meta.content.trim();
 var sc=document.querySelector('script[src*="apc-video-kit.js"][data-yt]');
 if(sc&&sc.dataset.yt)return sc.dataset.yt.trim();
 var entry=YOUTUBE_IDS[slug];
 if(!entry)return '';
 if(typeof entry==='string')return entry;
 return entry[l]||entry.en||entry.vi||'';
}

function existingVideo(){
 return document.querySelector('#apcvk-top video, main video, section.tab video, header video');
}

function utmUrl(net,lang){
 var med=(net==='youtube_shorts'||net==='tiktok'||net==='instagram_reels')?'short_video':'social_video';
 var active=document.querySelector('nav.tabs button[aria-selected="true"]');
 var hash=(active&&active.dataset.tab)?'#'+active.dataset.tab:'';
 return BASE_URL+slug+'/?lang='+encodeURIComponent(lang)+'&utm_source='+encodeURIComponent(net)+'&utm_medium='+med+'&utm_campaign=apc_video_'+encodeURIComponent(slug.replace(/-/g,'_'))+hash;
}

function circleHref(targetSlug,lang,role){
 var dir=targetSlug==='hub'?'../hub/':'../'+targetSlug+'/';
 return dir+'?lang='+encodeURIComponent(lang)+'&utm_source=apc_circle&utm_medium=web_'+encodeURIComponent(role)+'&utm_campaign=circle_'+encodeURIComponent(slug.replace(/-/g,'_'));
}

function channelHref(net){
 var base=CHANNELS[net]||CHANNELS.youtube;
 var sep=base.indexOf('?')>=0?'&':'?';
 return base+sep+'utm_source=apc_explorers&utm_medium=page_video_kit&utm_campaign=apc_video_'+encodeURIComponent(slug.replace(/-/g,'_'))+'&utm_content='+encodeURIComponent(net);
}

function fallbackCopy(text){
 try{
  var ta=document.createElement('textarea');
  ta.value=text;
  ta.setAttribute('readonly','');
  ta.style.cssText='position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0';
  document.body.appendChild(ta);
  try{ta.focus({preventScroll:true})}catch(e){ta.focus()}
  ta.select();
  try{ta.setSelectionRange(0,text.length)}catch(e){}
  var ok=false;
  try{ok=!!document.execCommand('copy')}catch(e){ok=false}
  document.body.removeChild(ta);
  return ok;
 }catch(e){return false}
}

var YT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/></svg>';
var TT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4v11.5a3.5 3.5 0 1 1-2.5-3.35"/><path d="M14 4c1.2 2.4 3.2 3.8 6 4"/></svg>';
var IG_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>';
var LI_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 8v.1M12 16v-3.2a2 2 0 0 1 4 0V16M12 10.5V16"/></svg>';
var LINK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
var OK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

var box=document.createElement('aside');
box.id='apcvk';
box.setAttribute('translate','no');
box.className='notranslate';

var rmq=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
var curStep=0,paused=!!rmq.matches,stepTimer=null,utmNet='youtube_shorts',ytLoaded=false,ytTheater=false,topTheater=false,cpTimer=null;

function attachLazyMediaFallback(root){
 if(typeof HTMLMediaElement==='undefined'||Object.hasOwn(HTMLMediaElement.prototype,'loading')||!('IntersectionObserver' in window))return;
 var vids=root.querySelectorAll('video[loading="lazy"]');
 if(!vids.length)return;
 var io=new IntersectionObserver(function(entries,obs){
  entries.forEach(function(en){
   if(!en.isIntersecting)return;
   var v=en.target;
   if(v.dataset.poster){v.poster=v.dataset.poster;delete v.dataset.poster}
   if(v.dataset.preload){v.preload=v.dataset.preload;delete v.dataset.preload}
   var srcs=v.querySelectorAll('source[data-src]');
   srcs.forEach(function(s){s.src=s.dataset.src;delete s.dataset.src});
   if(srcs.length)v.load();
   obs.unobserve(v);
  });
 },{rootMargin:'200px 0px'});
 vids.forEach(function(v){
  if(v.hasAttribute('poster')){v.dataset.poster=v.getAttribute('poster');v.removeAttribute('poster')}
  var src=v.querySelector('source[src]');
  if(src){src.dataset.src=src.getAttribute('src');src.removeAttribute('src')}
  io.observe(v);
 });
}

function paintStep(){
 var steps=box.querySelectorAll('.vk-step'),bar=box.querySelector('.vk-prog i');
 steps.forEach(function(b,i){b.classList.toggle('on',i===curStep)});
 if(bar)bar.style.transform='scaleX('+((curStep+1)/3)+')';
}

function startTimer(){
 clearInterval(stepTimer);
 if(!paused)stepTimer=setInterval(function(){curStep=(curStep+1)%3;paintStep()},3400);
}

function renderCircleNav(l,u){
 var entry=CIRCLE_MAP[slug];
 if(!entry)return '';
 var idx=entry[0],prevSlug=entry[1],nextSlug=entry[2];
 var li=l==='vi'?4:(l==='zh'?5:3);
 var prevMeta=CIRCLE_MAP[prevSlug],nextMeta=CIRCLE_MAP[nextSlug];
 var prevTitle=(prevMeta&&prevMeta[li])||prevSlug;
 var nextTitle=(nextMeta&&nextMeta[li])||nextSlug;
 return '<nav class="vk-circle" aria-label="'+esc(u.circleBadge)+'">'+
  '<div class="vk-cl-head"><b>🔁 '+esc(u.circleBadge)+'</b><small>#'+idx+' / '+CIRCLE_TOTAL+'</small></div>'+
  '<div class="vk-cl-grid">'+
   '<a class="vk-cl-a" href="'+esc(circleHref(prevSlug,l,'prev'))+'" data-circle="prev"><span>← '+esc(u.circlePrev)+'</span><strong>'+esc(prevTitle)+'</strong></a>'+
   '<a class="vk-cl-a next" href="'+esc(circleHref(nextSlug,l,'next'))+'" data-circle="next"><span>'+esc(u.circleNext)+' →</span><strong>'+esc(nextTitle)+'</strong></a>'+
   '<a class="vk-cl-a" href="'+esc(circleHref('hub',l,'hub'))+'" data-circle="hub"><span>⌂ Hub</span><strong>'+esc(u.circleHub)+'</strong></a>'+
  '</div>'+
 '</nav>';
}

function resolveShortMedia(shortMeta,l){
 var langs=shortMeta.langs&&shortMeta.langs.length?shortMeta.langs:['vi'];
 var pick=langs.indexOf(l)>=0?l:(langs.indexOf('vi')>=0?'vi':langs[0]);
 return {
  lang:pick,
  langs:langs,
  file:'video/short-'+pick+'.mp4',
  poster:shortMeta.poster?'video/short-poster-'+pick+'.jpg':''
 };
}

var modalEl=null,modalState=null;

function getVideoSrc(v){
 if(!v)return '';
 var s=v.querySelector('source');
 return (s&&(s.getAttribute('src')||s.dataset.src))||v.getAttribute('src')||v.currentSrc||'';
}

function getVideoPoster(v){
 if(!v)return '';
 return v.getAttribute('poster')||v.dataset.poster||'';
}

function isPortraitVideo(v){
 if(!v)return false;
 if(v.videoWidth&&v.videoHeight)return v.videoHeight>v.videoWidth;
 var w=Number(v.getAttribute('width')||0),h=Number(v.getAttribute('height')||0);
 return w>0&&h>w;
}

function requestNativeFullscreen(targetEl,fallbackFn){
 if(!targetEl){if(fallbackFn)fallbackFn();return}
 try{
  var fn=targetEl.requestFullscreen||targetEl.webkitRequestFullscreen||targetEl.msRequestFullscreen;
  if(fn){
   var p=fn.call(targetEl);
   if(p&&typeof p.catch==='function'){
    p.catch(function(){
     if(typeof targetEl.webkitEnterFullscreen==='function'){
      try{targetEl.webkitEnterFullscreen();return}catch(e2){}
     }
     if(fallbackFn)fallbackFn();
    });
   }
   return;
  }
  if(typeof targetEl.webkitEnterFullscreen==='function'){
   targetEl.webkitEnterFullscreen();
   return;
  }
 }catch(e){}
 if(fallbackFn)fallbackFn();
}

function closeVideoModal(){
 if(!modalEl||!modalEl.hasAttribute('open'))return;
 var mv=modalEl.querySelector('video');
 if(mv){
  var t=mv.currentTime||0;
  try{mv.pause()}catch(e){}
  if(modalState&&modalState.srcVideo&&t>0){
   try{modalState.srcVideo.currentTime=t}catch(e){}
  }
 }
 var stage=modalEl.querySelector('.vkm-media');
 if(stage)stage.innerHTML='';
 try{if(typeof modalEl.close==='function')modalEl.close();else modalEl.removeAttribute('open')}catch(e){modalEl.removeAttribute('open')}
 modalEl.classList.remove('is-tall-iframe');
 modalEl.style.alignItems='';
 modalEl.style.paddingTop='';
 var trig=modalState&&modalState.triggerEl;
 modalState=null;
 if(trig&&typeof trig.focus==='function'){try{trig.focus({preventScroll:true})}catch(e){}}
}

function ensureModal(){
 if(modalEl)return modalEl;
 modalEl=document.createElement('dialog');
 modalEl.id='apcvk-modal';
 modalEl.className='notranslate';
 modalEl.setAttribute('translate','no');
 modalEl.innerHTML='<div class="vkm-card is-wide" role="document">'+
  '<div class="vkm-head">'+
   '<strong class="vkm-title" id="vkm-title"></strong>'+
   '<div class="vkm-hbtns">'+
    '<button type="button" class="vkm-fs" id="vkm-fs">⛶ <span id="vkm-fs-lbl"></span></button>'+
    '<button type="button" class="vkm-close" id="vkm-close" aria-label="Close">✕</button>'+
   '</div>'+
  '</div>'+
  '<div class="vkm-stage"><div class="vkm-media" id="vkm-media"></div></div>'+
 '</div>';
 document.body.appendChild(modalEl);
 modalEl.querySelector('#vkm-close').addEventListener('click',closeVideoModal);
 modalEl.querySelector('#vkm-fs').addEventListener('click',function(){
  var mediaEl=modalEl.querySelector('.vkm-media video, .vkm-media iframe')||modalEl.querySelector('.vkm-card');
  requestNativeFullscreen(mediaEl,null);
 });
 modalEl.addEventListener('click',function(e){
  if(e.target===modalEl)closeVideoModal();
 });
 modalEl.addEventListener('cancel',function(e){
  e.preventDefault();
  closeVideoModal();
 });
 document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&modalEl&&modalEl.hasAttribute('open'))closeVideoModal();
 });
 return modalEl;
}

function openVideoModal(opts){
 var l=curLang(),u=UI[l]||UI.en;
 var dlg=ensureModal();
 var card=dlg.querySelector('.vkm-card');
 var mediaBox=dlg.querySelector('#vkm-media');
 var isShort=!!opts.isShort;
 card.classList.toggle('is-short',isShort);
 card.classList.toggle('is-wide',!isShort);
 mediaBox.classList.toggle('is-yt',!!opts.ytId);
 dlg.querySelector('#vkm-title').textContent=opts.title||u.title;
 dlg.querySelector('#vkm-fs-lbl').textContent=u.shortFullscreen.replace(/^⛶\s*/,'');
 dlg.querySelector('#vkm-fs').setAttribute('aria-label',u.shortFullscreen);
 dlg.querySelector('#vkm-close').setAttribute('aria-label',u.modalClose);
 dlg.querySelector('#vkm-close').setAttribute('title',u.modalClose);

 var startAt=0;
 if(opts.srcVideo){
  startAt=opts.srcVideo.currentTime||0;
  try{opts.srcVideo.pause()}catch(e){}
 }
 modalState=opts;

 if(opts.ytId){
  mediaBox.innerHTML='<iframe width="'+(isShort?'1080':'1280')+'" height="'+(isShort?'1920':'720')+'" src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(opts.ytId)+'?rel=0&amp;modestbranding=1&amp;autoplay=1" title="'+esc(opts.title||u.title)+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
 }else{
  var src=opts.src||getVideoSrc(opts.srcVideo);
  var poster=opts.poster||getVideoPoster(opts.srcVideo);
  mediaBox.innerHTML='<video controls autoplay playsinline width="'+(isShort?'1080':'1280')+'" height="'+(isShort?'1920':'720')+'"'+(poster?' poster="'+esc(poster)+'"':'')+' aria-label="'+esc(opts.title||u.title)+'"><source src="'+esc(src)+'" type="video/mp4"></video>';
  var mv=mediaBox.querySelector('video');
  if(mv&&startAt>0){
   mv.addEventListener('loadedmetadata',function(){try{mv.currentTime=startAt}catch(e){}},{once:true});
  }
 }

 /* In tall Google Sites iframes (>1050px), anchor modal at top of video/trigger & cap height to fit outer screen */
 var anchorEl=opts.srcVideo||opts.triggerEl;
 if(window.self!==window.top&&window.innerHeight>1050&&anchorEl&&anchorEl.getBoundingClientRect){
  var r=anchorEl.getBoundingClientRect();
  var topPad=Math.max(12,Math.min(window.innerHeight-720,Math.round(r.top-8)));
  dlg.classList.add('is-tall-iframe');
  dlg.style.alignItems='start';
  dlg.style.paddingTop=topPad+'px';
 }else{
  dlg.classList.remove('is-tall-iframe');
  dlg.style.alignItems='';
  dlg.style.paddingTop='';
 }

 try{
  if(typeof dlg.showModal==='function'&&!dlg.hasAttribute('open'))dlg.showModal();
  else dlg.setAttribute('open','');
 }catch(e){dlg.setAttribute('open','')}
 setTimeout(function(){
  var cl=dlg.querySelector('#vkm-close');
  if(cl){try{cl.focus({preventScroll:true})}catch(e){}}
 },30);
}

function enhanceInlineOverviewVideos(l,u){
 var vids=document.querySelectorAll('main .vbox video:not(#apcvk-top-vid), section.tab .vbox video:not(#apcvk-top-vid)');
 vids.forEach(function(v){
  var vbox=v.closest('.vbox');
  if(!vbox)return;
  var anchor=v.closest('.vb-frame')||v;
  var bar=vbox.querySelector('.vk-ov-bar');
  var isTwoCol=vbox.id==='ad-showcase';
  if(!bar){
   bar=document.createElement('div');
   bar.className='vk-ov-bar notranslate';
   bar.setAttribute('translate','no');
   bar.innerHTML=(isTwoCol?'<button type="button" class="vk-ov-wide-btn" aria-pressed="false"></button>':'')+
    '<button type="button" class="vk-ov-modal-btn"></button>'+
    '<button type="button" class="vk-ov-fs-btn"></button>';
   if(anchor.nextSibling)anchor.parentNode.insertBefore(bar,anchor.nextSibling);
   else anchor.parentNode.appendChild(bar);
   var wb=bar.querySelector('.vk-ov-wide-btn');
   if(wb)wb.addEventListener('click',function(){
    var wide=!vbox.classList.contains('vk-ov-wide');
    vbox.classList.toggle('vk-ov-wide',wide);
    wb.setAttribute('aria-pressed',wide?'true':'false');
    var cu=UI[curLang()]||UI.en;
    wb.textContent=wide?cu.ovCollapse:cu.ovExpand;
   });
   var mb=bar.querySelector('.vk-ov-modal-btn');
   if(mb)mb.addEventListener('click',function(){
    var hEl=vbox.querySelector('h3');
    openVideoModal({srcVideo:v,isShort:isPortraitVideo(v),title:(hEl&&hEl.textContent)||u.title,triggerEl:mb});
   });
   var fb=bar.querySelector('.vk-ov-fs-btn');
   if(fb)fb.addEventListener('click',function(){
    var hEl=vbox.querySelector('h3');
    requestNativeFullscreen(v,function(){
     openVideoModal({srcVideo:v,isShort:isPortraitVideo(v),title:(hEl&&hEl.textContent)||u.title,triggerEl:fb});
    });
   });
  }
  var wbEl=bar.querySelector('.vk-ov-wide-btn');
  if(wbEl){
   var isW=vbox.classList.contains('vk-ov-wide');
   wbEl.setAttribute('aria-pressed',isW?'true':'false');
   wbEl.textContent=isW?u.ovCollapse:u.ovExpand;
  }
  var mbEl=bar.querySelector('.vk-ov-modal-btn');
  if(mbEl)mbEl.textContent=u.shortModal;
  var fbEl=bar.querySelector('.vk-ov-fs-btn');
  if(fbEl)fbEl.textContent=u.shortFullscreen;
 });
}

var topWrap=null,topCard=null;
function renderTopShort(l,u){
 var shortMeta=LOCAL_SHORTS[slug]||null;
 if(!shortMeta)return;
 var firstBtn=document.querySelector('nav.tabs button[aria-selected="true"]')||document.querySelector('nav.tabs button');
 var firstSec=(firstBtn&&firstBtn.dataset&&firstBtn.dataset.tab&&document.getElementById(firstBtn.dataset.tab))||document.querySelector('section.tab.on')||document.querySelector('section.tab');
 if(!firstSec)return;
 /* Skip if page already authored its own inline <video> outside #apcvk-top */
 if(document.querySelector('main video:not(#apcvk-top-vid):not([data-film]), header video'))return;
 var media=resolveShortMedia(shortMeta,l);
 if(!topCard){
  topWrap=document.createElement('div');
  topWrap.id='apcvk-top-wrap';
  topCard=document.createElement('section');
  topCard.id='apcvk-top';
  topCard.setAttribute('translate','no');
  topCard.className='notranslate';
  topWrap.appendChild(topCard);
  var lead=firstSec.querySelector('p.lead')||firstSec.querySelector('.apchead');
  if(lead&&lead.parentNode)lead.after(topWrap);
  else firstSec.insertBefore(topWrap,firstSec.firstChild);
 }
 topCard.setAttribute('aria-label',u.shortBadge);
 topCard.classList.toggle('apcvk-zh',l==='zh');
 topCard.classList.toggle('vkt-theater',topTheater);
 var li=l==='vi'?1:(l==='zh'?2:0);
 var hook=(shortMeta.hook&&shortMeta.hook[li])||u.title;
 var entry=CIRCLE_MAP[slug],nextSlug=entry&&entry[2],nextMeta=nextSlug&&CIRCLE_MAP[nextSlug];
 var cli=l==='vi'?4:(l==='zh'?5:3);
 var nextTitle=(nextMeta&&nextMeta[cli])||nextSlug||'';
 var ytPub=getYoutubeId(l);
 var ytHref=ytPub?'https://www.youtube.com/watch?v='+encodeURIComponent(ytPub):channelHref('youtube');
 var prevVid=topCard.querySelector('#apcvk-top-vid');
 function toggleTopTheater(nextVal){
  topTheater=typeof nextVal==='boolean'?nextVal:!topTheater;
  topCard.classList.toggle('vkt-theater',topTheater);
  var cu=UI[curLang()]||UI.en;
  var eb=topCard.querySelector('#vkt-exp');
  if(eb){eb.setAttribute('aria-pressed',topTheater?'true':'false');eb.textContent=topTheater?cu.shortCollapse:cu.shortExpand}
 }
 if(!prevVid){
  topCard.innerHTML='<div class="vkt-tbar"><strong id="vkt-tbar-h"></strong><button type="button" class="vkt-x" id="vkt-x">✕</button></div>'+
   '<div class="vkt-v">'+
    '<video id="apcvk-top-vid" controls preload="none" playsinline width="1080" height="1920" data-l="'+esc(media.lang)+'"'+(media.poster?' poster="'+esc(media.poster)+'"':'')+' aria-label="'+esc(hook)+'"><source src="'+esc(media.file)+'" type="video/mp4"></video>'+
    '<div class="vkt-qbar">'+
     '<button type="button" class="vkt-qbtn" id="vkt-modal"></button>'+
     '<button type="button" class="vkt-qbtn" id="vkt-fs"></button>'+
    '</div>'+
   '</div>'+
   '<div class="vkt-b">'+
    '<span class="vkt-pill" id="vkt-pill"></span>'+
    '<h3 id="vkt-h"></h3>'+
    '<p id="vkt-p"></p>'+
    '<ul class="vkt-specs" id="vkt-specs"></ul>'+
    '<div class="vkt-acts">'+
     '<a class="vkt-pri" id="vkt-next" href="#"></a>'+
     '<button type="button" id="vkt-exp" aria-pressed="false"></button>'+
     '<a id="vkt-yt" href="#" target="_blank" rel="noopener noreferrer"></a>'+
     '<button type="button" id="vkt-down"></button>'+
    '</div>'+
   '</div>';
  var expBtn=topCard.querySelector('#vkt-exp');
  if(expBtn)expBtn.addEventListener('click',function(){toggleTopTheater()});
  var xBtn=topCard.querySelector('#vkt-x');
  if(xBtn)xBtn.addEventListener('click',function(){toggleTopTheater(false)});
  var modBtn=topCard.querySelector('#vkt-modal');
  if(modBtn)modBtn.addEventListener('click',function(){
   var vidEl=topCard.querySelector('#apcvk-top-vid');
   var hTxt=(topCard.querySelector('#vkt-h')&&topCard.querySelector('#vkt-h').textContent)||u.title;
   openVideoModal({srcVideo:vidEl,isShort:true,title:hTxt,triggerEl:modBtn});
  });
  var fsBtn=topCard.querySelector('#vkt-fs');
  if(fsBtn)fsBtn.addEventListener('click',function(){
   var vidEl=topCard.querySelector('#apcvk-top-vid');
   var hTxt=(topCard.querySelector('#vkt-h')&&topCard.querySelector('#vkt-h').textContent)||u.title;
   requestNativeFullscreen(vidEl,function(){
    openVideoModal({srcVideo:vidEl,isShort:true,title:hTxt,triggerEl:fsBtn});
   });
  });
  var downBtn=topCard.querySelector('#vkt-down');
  if(downBtn)downBtn.addEventListener('click',function(){try{box.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){box.scrollIntoView()}});
 }else if(prevVid.dataset.l!==media.lang){
  prevVid.dataset.l=media.lang;
  if(media.poster)prevVid.setAttribute('poster',media.poster);
  var srcEl=prevVid.querySelector('source');
  if(srcEl)srcEl.setAttribute('src',media.file);
  prevVid.setAttribute('aria-label',hook);
  try{prevVid.load()}catch(e){}
 }
 var tbarH=topCard.querySelector('#vkt-tbar-h');
 if(tbarH)tbarH.textContent=u.shortBadge;
 var xEl=topCard.querySelector('#vkt-x');
 if(xEl){xEl.setAttribute('aria-label',u.shortCollapse);xEl.setAttribute('title',u.shortCollapse)}
 var modEl=topCard.querySelector('#vkt-modal');
 if(modEl)modEl.textContent=u.shortModal;
 var fsEl=topCard.querySelector('#vkt-fs');
 if(fsEl)fsEl.textContent=u.shortFullscreen;
 topCard.querySelector('#vkt-pill').textContent=u.shortBadge;
 topCard.querySelector('#vkt-h').textContent=hook;
 topCard.querySelector('#vkt-p').textContent=u.shortCap;
 var specsUl=topCard.querySelector('#vkt-specs');
 if(specsUl&&u.shortSpecs)specsUl.innerHTML=u.shortSpecs.map(function(s){return '<li>'+esc(s)+'</li>'}).join('');
 var nxA=topCard.querySelector('#vkt-next');
 if(nextSlug){nxA.href=circleHref(nextSlug,l,'top_next');nxA.textContent=u.circleNext+': '+nextTitle+' →';nxA.hidden=false}else nxA.hidden=true;
 var expB=topCard.querySelector('#vkt-exp');
 if(expB){expB.setAttribute('aria-pressed',topTheater?'true':'false');expB.textContent=topTheater?u.shortCollapse:u.shortExpand}
 var ytA=topCard.querySelector('#vkt-yt');
 ytA.href=ytHref;ytA.textContent=u.shortChannel;
 topCard.querySelector('#vkt-down').textContent=u.shortUtm;
}

function render(){
 var l=curLang(),u=UI[l]||UI.en;
 renderTopShort(l,u);
 enhanceInlineOverviewVideos(l,u);
 if(modalEl&&modalEl.hasAttribute('open')&&modalState){
  modalEl.querySelector('#vkm-fs-lbl').textContent=u.shortFullscreen.replace(/^⛶\s*/,'');
  modalEl.querySelector('#vkm-fs').setAttribute('aria-label',u.shortFullscreen);
  modalEl.querySelector('#vkm-close').setAttribute('aria-label',u.modalClose);
  modalEl.querySelector('#vkm-close').setAttribute('title',u.modalClose);
  if(modalState.srcVideo){
   var mv=modalEl.querySelector('.vkm-media video');
   var newSrc=getVideoSrc(modalState.srcVideo);
   if(mv&&newSrc&&getVideoSrc(mv)!==newSrc){
    var t0=mv.currentTime||0;
    var post=getVideoPoster(modalState.srcVideo);
    if(post)mv.setAttribute('poster',post);
    var ms=mv.querySelector('source');
    if(ms)ms.setAttribute('src',newSrc);else mv.setAttribute('src',newSrc);
    try{mv.load();if(t0>0)mv.addEventListener('loadedmetadata',function(){try{mv.currentTime=t0}catch(e){}},{once:true});mv.play().catch(function(){})}catch(e){}
   }
  }
 }
 box.setAttribute('aria-label',u.aria);
 box.classList.toggle('apcvk-zh',l==='zh');
 box.classList.toggle('paused',paused);

 var ytId=getYoutubeId(l);
 var hasInline=!!existingVideo();
 var shortMeta=LOCAL_SHORTS[slug]||null;
 var hasLocal=!hasInline&&!!LOCAL_VIDEOS[slug];
 var inFrame=window.self!==window.top;
 var hubHref=circleHref('hub',l,'hub');

 var mediaHtml='';
 if(ytId){
  if(ytLoaded){
   var isShortYt=!!shortMeta;
   mediaHtml='<div class="vk-media">'+
    '<div class="vk-yt-stage"><div class="vk-yt-frame'+(isShortYt?' is-short':'')+'"><iframe loading="lazy" width="'+(isShortYt?'1080':'1280')+'" height="'+(isShortYt?'1920':'720')+'" src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(ytId)+'?rel=0&amp;modestbranding=1&amp;autoplay=1" title="'+esc(u.title)+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div>'+
    '<div class="vk-yt-bar"><span>'+(inFrame?esc(u.ytIframeHint):esc(u.vidCap))+'</span><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" id="vk-yt-modal">'+esc(u.shortModal)+'</button><button type="button" id="vk-yt-exp" aria-pressed="'+(ytTheater?'true':'false')+'">'+esc(ytTheater?u.ytCompact:u.ytTheater)+'</button><a href="https://www.youtube.com/watch?v='+encodeURIComponent(ytId)+'" target="_blank" rel="noopener noreferrer">'+esc(u.ytOpen)+'</a><button type="button" id="vk-yt-close">✕ '+esc(u.ytBack)+'</button></div></div>'+
   '</div>';
  }else{
   mediaHtml='<div class="vk-media"><div class="vk-yt-fac">'+
    '<button type="button" class="vk-yt-play" id="vk-yt-load">▶ '+esc(u.ytWatch)+'</button>'+
    '<div class="vk-yt-meta"><a href="https://www.youtube.com/watch?v='+encodeURIComponent(ytId)+'" target="_blank" rel="noopener noreferrer">'+esc(u.ytOpen)+'</a>'+(inFrame?'<span>· '+esc(u.ytIframeHint)+'</span>':'')+'</div>'+
   '</div></div>';
  }
 }else if(hasInline&&shortMeta){
  mediaHtml='<div class="vk-inline-bar"><span>▶ '+esc(u.shortReady)+'</span><button type="button" class="vk-btn" id="vk-jump">'+esc(u.shortJump)+'</button></div>';
 }else if(shortMeta){
  var sm=resolveShortMedia(shortMeta,l);
  mediaHtml='<div class="vk-media"><div class="vk-shortbox">'+
   '<video controls loading="lazy" preload="none" playsinline width="1080" height="1920"'+(sm.poster?' poster="'+esc(sm.poster)+'"':'')+' aria-label="'+esc(u.title)+'"><source src="'+esc(sm.file)+'" type="video/mp4"></video>'+
   '<div class="vk-short-meta"><span class="vk-short-pill">'+esc(u.shortBadge)+'</span><p>'+esc(u.shortCap)+'</p></div>'+
  '</div></div>';
 }else if(hasLocal){
  mediaHtml='<div class="vk-media"><div class="vk-vidbox">'+
   '<video controls loading="lazy" preload="none" playsinline width="1280" height="720" poster="video/poster-'+l+'.jpg" aria-label="'+esc(u.title)+'"><source src="video/overview-'+l+'.mp4" type="video/mp4"></video>'+
   '<p>'+esc(u.vidCap)+'</p></div></div>';
 }else if(hasInline){
  mediaHtml='<div class="vk-inline-bar"><span>▶ '+esc(u.vidReady)+'</span><button type="button" class="vk-btn" id="vk-jump">'+esc(u.vidJump)+'</button></div>';
 }

 box.innerHTML='<div class="vk-in'+(ytLoaded&&ytTheater?' vk-theater':'')+'">'+
  '<div class="vk-col">'+
   '<div class="vk-head">'+
    '<div><span class="vk-ey">'+esc(u.eyebrow)+'</span><h2>'+esc(u.title)+'</h2></div>'+
    '<button type="button" class="vk-ctl" id="vk-toggle">'+esc(paused?u.play:u.pause)+'</button>'+
   '</div>'+
   '<p class="vk-sub">'+esc(u.sub)+'</p>'+
   mediaHtml+
   '<div class="vk-prog" aria-hidden="true"><i></i></div>'+
   '<div class="vk-steps" role="group" aria-label="'+esc(u.eyebrow)+'">'+
    '<button type="button" class="vk-step" data-s="0"><i>'+esc(u.step1Tag)+'</i><b>'+esc(u.step1Title)+'</b><small>'+esc(u.step1Desc)+'</small></button>'+
    '<button type="button" class="vk-step" data-s="1"><i>'+esc(u.step2Tag)+'</i><b>'+esc(u.step2Title)+'</b><small>'+esc(u.step2Desc)+'</small></button>'+
    '<button type="button" class="vk-step" data-s="2"><i>'+esc(u.step3Tag)+'</i><b>'+esc(u.step3Title)+'</b><small>'+esc(u.step3Desc)+'</small></button>'+
   '</div>'+
  '</div>'+
  '<div class="vk-soc">'+
   '<div class="vk-soc-h"><b>'+esc(u.channelsTitle)+'</b><a href="'+esc(hubHref)+'">'+esc(u.allHub)+'</a></div>'+
   '<div class="vk-ch-grid">'+
    '<a class="vk-ch" href="'+esc(channelHref('youtube'))+'" target="_blank" rel="noopener noreferrer" style="--sc:#c8191e">'+YT_SVG+'<span><strong>YouTube</strong><small>'+esc(u.ytSub)+'</small></span></a>'+
    '<a class="vk-ch" href="'+esc(channelHref('tiktok'))+'" target="_blank" rel="noopener noreferrer" style="--sc:#0469a8">'+TT_SVG+'<span><strong>TikTok / Shorts</strong><small>'+esc(u.ttSub)+'</small></span></a>'+
    '<a class="vk-ch" href="'+esc(channelHref('reels'))+'" target="_blank" rel="noopener noreferrer" style="--sc:#b45f06">'+IG_SVG+'<span><strong>Instagram / Reels</strong><small>'+esc(u.igSub)+'</small></span></a>'+
    '<a class="vk-ch" href="'+esc(channelHref('linkedin'))+'" target="_blank" rel="noopener noreferrer" style="--sc:#1d6b3f">'+LI_SVG+'<span><strong>LinkedIn</strong><small>'+esc(u.liSub)+'</small></span></a>'+
   '</div>'+
   '<div class="vk-utm">'+
    '<span class="vk-utm-l">'+esc(u.utmLabel)+'</span>'+
    '<div class="vk-pills" role="group" aria-label="UTM platform">'+
     '<button type="button" class="vk-pill" data-net="youtube_shorts" aria-pressed="'+(utmNet==='youtube_shorts'?'true':'false')+'">Shorts</button>'+
     '<button type="button" class="vk-pill" data-net="youtube" aria-pressed="'+(utmNet==='youtube'?'true':'false')+'">YouTube</button>'+
     '<button type="button" class="vk-pill" data-net="tiktok" aria-pressed="'+(utmNet==='tiktok'?'true':'false')+'">TikTok</button>'+
     '<button type="button" class="vk-pill" data-net="instagram_reels" aria-pressed="'+(utmNet==='instagram_reels'?'true':'false')+'">Reels</button>'+
     '<button type="button" class="vk-pill" data-net="linkedin" aria-pressed="'+(utmNet==='linkedin'?'true':'false')+'">LinkedIn</button>'+
    '</div>'+
    '<div class="vk-cp-row">'+
     '<button type="button" class="vk-cp" id="vk-cp">'+LINK_SVG+'<span>'+esc(u.copyUtm)+'</span></button>'+
     '<span class="vk-st" id="vk-st" role="status" aria-live="polite"></span>'+
    '</div>'+
    '<div class="vk-fb" id="vk-fb" hidden><input type="text" readonly aria-label="UTM URL"></div>'+
   '</div>'+
  '</div>'+
  renderCircleNav(l,u)+
 '</div>';

 paintStep();
 attachLazyMediaFallback(box);

 var tog=box.querySelector('#vk-toggle');
 if(tog)tog.addEventListener('click',function(){
  paused=!paused;
  box.classList.toggle('paused',paused);
  var cu=UI[curLang()]||UI.en;
  tog.textContent=paused?cu.play:cu.pause;
  if(paused)clearInterval(stepTimer);else startTimer();
 });

 box.querySelectorAll('.vk-step').forEach(function(b,i){
  b.addEventListener('click',function(){curStep=i;paintStep();if(!paused)startTimer()});
 });

 var ytLoadBtn=box.querySelector('#vk-yt-load');
 if(ytLoadBtn)ytLoadBtn.addEventListener('click',function(){ytLoaded=true;render()});
 var ytExpBtn=box.querySelector('#vk-yt-exp');
 if(ytExpBtn)ytExpBtn.addEventListener('click',function(){
  ytTheater=!ytTheater;
  var vkIn=box.querySelector('.vk-in');
  if(vkIn)vkIn.classList.toggle('vk-theater',ytTheater);
  ytExpBtn.setAttribute('aria-pressed',ytTheater?'true':'false');
  var cu=UI[curLang()]||UI.en;
  ytExpBtn.textContent=ytTheater?cu.ytCompact:cu.ytTheater;
 });
 var ytModalBtn=box.querySelector('#vk-yt-modal');
 if(ytModalBtn)ytModalBtn.addEventListener('click',function(){
  openVideoModal({ytId:ytId,isShort:!!shortMeta,title:u.title,triggerEl:ytModalBtn});
 });
 var ytCloseBtn=box.querySelector('#vk-yt-close');
 if(ytCloseBtn)ytCloseBtn.addEventListener('click',function(){ytLoaded=false;ytTheater=false;render()});

 var jumpBtn=box.querySelector('#vk-jump');
 if(jumpBtn)jumpBtn.addEventListener('click',function(){
  var v=existingVideo();
  if(!v)return;
  var sec=v.closest&&v.closest('section.tab');
  if(sec&&sec.id){
   var tb=document.querySelector('nav.tabs button[data-tab="'+sec.id+'"]');
   if(tb&&tb.getAttribute('aria-selected')!=='true')tb.click();
  }
  setTimeout(function(){try{v.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){v.scrollIntoView()}},60);
 });

 box.querySelectorAll('.vk-pill').forEach(function(p){
  p.addEventListener('click',function(){
   utmNet=p.dataset.net;
   box.querySelectorAll('.vk-pill').forEach(function(x){x.setAttribute('aria-pressed',x===p?'true':'false')});
  });
 });

 var cpBtn=box.querySelector('#vk-cp'),stEl=box.querySelector('#vk-st'),fbWrap=box.querySelector('#vk-fb');
 function showOk(cu){
  clearTimeout(cpTimer);
  cpBtn.classList.add('ok');
  cpBtn.innerHTML=OK_SVG+'<span>'+esc(cu.copied)+'</span>';
  stEl.textContent=cu.copied;
  cpTimer=setTimeout(function(){
   var ul=UI[curLang()]||UI.en;
   cpBtn.classList.remove('ok');
   cpBtn.innerHTML=LINK_SVG+'<span>'+esc(ul.copyUtm)+'</span>';
   stEl.textContent='';
  },2600);
 }
 function showMan(url,cu){
  fbWrap.hidden=false;
  var inp=fbWrap.querySelector('input');
  inp.value=url;
  try{inp.focus({preventScroll:true})}catch(e){inp.focus()}
  inp.select();
  stEl.textContent=cu.manual;
 }
 if(cpBtn)cpBtn.addEventListener('click',function(){
  var cl=curLang(),cu=UI[cl]||UI.en,url=utmUrl(utmNet,cl);
  fbWrap.hidden=true;
  if(window.self!==window.top&&fallbackCopy(url)){showOk(cu);return}
  if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
   try{
    var p=navigator.clipboard.writeText(url);
    if(p&&typeof p.then==='function'){
     p.then(function(){showOk(cu)}).catch(function(){
      if(fallbackCopy(url))showOk(cu);else showMan(url,cu);
     });
     return;
    }
   }catch(e){}
  }
  if(fallbackCopy(url))showOk(cu);else showMan(url,cu);
 });
}

function mount(){
 var target=document.getElementById('apcrel')||document.querySelector('body > footer:not(#apcfoot)')||document.getElementById('apcfoot')||document.querySelector('footer');
 if(target&&target.parentNode)target.parentNode.insertBefore(box,target);
 else document.body.appendChild(box);
}

render();
mount();
startTimer();

if(rmq.addEventListener){
 rmq.addEventListener('change',function(e){
  if(e.matches){
   paused=true;clearInterval(stepTimer);
   box.classList.add('paused');
   var tog=box.querySelector('#vk-toggle'),cu=UI[curLang()]||UI.en;
   if(tog)tog.textContent=cu.play;
  }
 });
}

var lastLang=curLang();
function syncLang(){var l=curLang();if(l!==lastLang){lastLang=l;render()}}
document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('.apclang')){setTimeout(syncLang,60);setTimeout(syncLang,280)}});
if(window.MutationObserver){
 new MutationObserver(syncLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
setTimeout(syncLang,250);
setTimeout(syncLang,800);

window.APCVideoKit={version:'1.2.0',slug:slug,channels:CHANNELS,youtubeIds:YOUTUBE_IDS,draftYoutubeIds:DRAFT_YOUTUBE_IDS,circleMap:CIRCLE_MAP,openModal:openVideoModal,closeModal:closeVideoModal,getUtmUrl:function(net,l){return utmUrl(net||'youtube_shorts',l||curLang())}};
})();
