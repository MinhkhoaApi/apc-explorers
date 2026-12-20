/* APC explorers: Related topics strip + Quick copy-link pill for all explorer pages.
   Standalone module (does not alter apc-nav.js / apc-lang.js / apc.css).
   Supports curated per-topic mappings across all groups with automatic same-group / core fallback,
   3 languages (EN / VI / ZH) preserving ?lang=, crisp light/dark adaptation, and 3-tier
   zero-error clipboard fallback safe inside Google Sites iframes. */
(function(){
if(window.APCRelated||!document.body)return;window.APCRelated=1;

var slug=(location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/)||[])[1]||'';
if(!slug||slug==='hub'||slug==='tools')return;

var ICONS={"basement":"<path d=\"M2 10h20M5 10V4h14v6M6 21v-8h12v8M12 14v5M9.5 16.5L12 19l2.5-2.5\"/>","bath":"<path d=\"M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V5a2 2 0 0 1 4 0M7 20l-1 2M17 20l1 2\"/>","bench":"<path d=\"M3 11h18M4 15h16M5 15v5M19 15v5M5 11V7h14v4\"/>","book":"<path d=\"M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6M20 4v14h-6\"/>","brick":"<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\"/><path d=\"M3 9.3h18M3 14.6h18M9 4v5.3M15 4v5.3M6 9.3v5.3M12 9.3v5.3M18 9.3v5.3M9 14.6V20M15 14.6V20\"/>","bulb":"<path d=\"M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z\"/>","check":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8 12l3 3 5-6\"/>","column":"<path d=\"M4 4h16M5 7h14M3 21h18M5 18h14M7 7v11M10 7v11M14 7v11M17 7v11\"/>","density":"<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\"/><rect x=\"6\" y=\"6\" width=\"7\" height=\"7\"/><path d=\"M15 15h3v3\"/>","drop":"<path d=\"M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12z\"/>","facade":"<rect x=\"4\" y=\"2\" width=\"16\" height=\"20\"/><path d=\"M4 7h16M4 12h16M4 17h16M9.5 2v20M14.5 2v20\"/>","far":"<path d=\"M5 21V9h14v12M8 21V5h8v4M5 13h14M5 17h14M3 21h18\"/>","fire":"<path d=\"M12 22c4 0 7-3 7-7 0-5-4-7-5-12-2 2-3 4-3 6-1-1-2-2-2-4-2 2-4 5-4 10 0 4 3 7 7 7z\"/><path d=\"M12 22c-2 0-3-1.5-3-3.5 0-2 3-4 3-6 0 2 3 4 3 6S14 22 12 22z\"/>","flower":"<circle cx=\"12\" cy=\"9\" r=\"2.5\"/><path d=\"M12 6.5C12 4 10 3 9 4s0 3.5 3 5c3-1.5 4-4 3-5s-3 0-3 2.5M9.5 9C7 9 6 11 7 12s3.5 0 5-3M14.5 9c2.5 0 3.5 2 2.5 3s-3.5 0-5-3M12 11.5V21M12 17c-2-2-4-2-5-1M12 18c2-2 4-2 5-1\"/>","globe":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18\"/>","grid":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\"/>","heat":"<path d=\"M4 20h16M7 16c-2-3 2-5 0-8M12 16c-2-3 2-5 0-8M17 16c-2-3 2-5 0-8\"/>","hospital":"<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"3\"/><path d=\"M12 7v10M7 12h10\"/>","house":"<path d=\"M3 11l9-7 9 7M5 9.5V21h14V9.5M10 21v-6h4v6\"/>","kitchen":"<path d=\"M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM2 11h20M9 7c0-1 1-1.5 1-3M14 7c0-1 1-1.5 1-3\"/>","layers":"<path d=\"M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5\"/>","leaf":"<path d=\"M5 19C5 10 10 4 20 4c0 10-6 15-15 15zM5 19l8-8\"/>","lift":"<rect x=\"5\" y=\"2\" width=\"14\" height=\"20\" rx=\"1\"/><path d=\"M12 2v20M8.5 9l-1.5 2h3zM15.5 13l1.5-2h-3z\"/>","map":"<path d=\"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14\"/>","office":"<rect x=\"4\" y=\"3\" width=\"16\" height=\"18\"/><path d=\"M8 7h8M8 11h8M8 15h8M11 21v-3h2v3\"/>","overhang":"<path d=\"M3 5h18v3H3zM6 8v13M18 8v13M9 11h6v10H9z\"/>","parking":"<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"3\"/><path d=\"M9 17V7h4a3 3 0 0 1 0 6H9\"/>","people":"<circle cx=\"8\" cy=\"8\" r=\"3\"/><circle cx=\"16\" cy=\"8\" r=\"3\"/><path d=\"M2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5\"/>","pipe":"<path d=\"M3 8h8v8h10M3 5v6M21 13v6\"/><circle cx=\"7\" cy=\"8\" r=\"1\"/>","plan":"<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\"/><path d=\"M3 11h8V3M11 15v6M15 11h6M15 11v4\"/>","podium":"<path d=\"M3 21v-7h18v7M9 14V3h6v11M2 21h20\"/>","pool":"<path d=\"M2 18c2 0 2-1.5 4-1.5S8 18 10 18s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 14V5a2 2 0 0 1 4 0M16 14V5a2 2 0 0 1 4 0M8 8h8M8 11h8\"/>","refuge":"<path d=\"M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z\"/><path d=\"M8.5 12l2.5 2.5 4.5-5\"/>","resort":"<path d=\"M12 21V9M12 9C9 5 5 6 4 8M12 9c3-4 7-3 8-1M12 9c-1-3-4-5-6-5M12 9c1-3 4-5 6-5M3 21h18\"/>","roof":"<path d=\"M2 12l10-7 10 7M5 10v11h14V10M7 10c1-2 2-2 3 0M11 10c1-2 2-2 3 0\"/>","school":"<path d=\"M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6\"/>","setback":"<path d=\"M3 3v18M21 3v18\"/><rect x=\"8\" y=\"7\" width=\"8\" height=\"10\"/><path d=\"M3 12h5M16 12h5\"/>","shop":"<path d=\"M4 10v11h16V10M3 4h18l1 5c0 1.5-1.5 2-2.5 2S17 10 17 9c0 1-1 2-2.5 2S12 10 12 9c0 1-1 2-2.5 2S7 10 7 9c0 1-1 2-2.5 2S2 10.5 2 9zM10 21v-5h4v5\"/>","site":"<path d=\"M3 20l3-14h12l3 14z\"/><rect x=\"9\" y=\"10\" width=\"6\" height=\"5\"/>","solar":"<path d=\"M3 20l3-10h12l3 10zM4.5 15h15M9 10l-1 10M15 10l1 10M12 2v3M6 4l1.5 2M18 4l-1.5 2\"/>","sound":"<path d=\"M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12\"/>","space":"<path d=\"M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8\"/>","stairs":"<path d=\"M3 21h4v-4h4v-4h4V9h4V5h2\"/><path d=\"M3 21V17\"/>","sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2\"/>","thermo":"<path d=\"M10 14V4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0zM12 9v8\"/>","tower":"<path d=\"M7 21V3h10v18M4 21h16M10 7h1M13 7h1M10 11h1M13 11h1M10 15h1M13 15h1\"/>","tree":"<path d=\"M12 22v-7M12 15c-4 0-7-2-7-5a4 4 0 0 1 3-4 4 4 0 0 1 8 0 4 4 0 0 1 3 4c0 3-3 5-7 5z\"/>","unit":"<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\"/><path d=\"M12 4v7H3M12 15v5M16 11h5\"/>","wind":"<path d=\"M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8\"/>","window":"<rect x=\"4\" y=\"3\" width=\"16\" height=\"18\"/><path d=\"M12 3v18M4 12h16\"/>"};

/* [colorGroup(1-8), iconKey, [enTitle, enSub], [viTitle, viSub], [zhTitle, zhSub]] */
var TOPICS={
 "guidelines":[1,"book",["Project execution guidelines","Series index · design stages · reading list"],["Hướng dẫn triển khai dự án","Mục lục · giai đoạn thiết kế · tài liệu đọc"],["项目实施指南","系列目录 · 设计阶段 · 阅读清单"]],
 "design-checklist":[1,"check",["Design review checklists","8 lists · 376 checks · basic design to as-built"],["Checklist rà soát hồ sơ thiết kế","8 danh sách · 376 mục · từ thiết kế cơ sở đến hoàn công"],["设计审查清单","8份清单 · 376项 · 从基础设计到竣工"]],
 "architecture-design":[3,"plan",["Architecture design","20 design topics · apartment map"],["Thiết kế kiến trúc","20 chủ đề thiết kế · sơ đồ căn hộ"],["建筑设计","20 个设计主题 · 公寓图"]],
 "setback":[1,"setback",["Building setback","Red line · construction line · balcony projections"],["Khoảng lùi công trình","Chỉ giới đường đỏ · CGXD · độ vươn ban công"],["建筑退线","道路红线 · 建筑控制线 · 阳台外挑"]],
 "density":[1,"density",["Building density","Net vs gross density · interpolation · QCVN 01:2026"],["Mật độ xây dựng","Mật độ thuần & gộp · nội suy · QCVN 01:2026"],["建筑密度","净密度与毛密度 · 内插计算 · QCVN 01:2026"]],
 "far":[1,"far",["Flexible FAR","Floor area ratio · TOD · bonus FAR · QCVN 01:2026"],["Hệ số sử dụng đất (FAR)","FAR linh hoạt · TOD · thưởng sàn · QCVN 01:2026"],["弹性容积率 (FAR)","容积率 · TOD 奖励 · QCVN 01:2026"]],
 "ventilation":[5,"wind",["Ventilation & orientation","Orientation · sun · airflow"],["Thông gió & hướng nhà","Hướng nhà · nắng · luồng gió"],["通风与朝向","朝向 · 日照 · 气流"]],
 "components":[3,"layers",["Building components","Walls · stairs · slabs · roofs"],["Cấu kiện công trình","Tường · cầu thang · sàn · mái"],["建筑构件","墙 · 楼梯 · 楼板 · 屋面"]],
 "civil-engineering":[3,"column",["Civil engineering","Frame · piles · tanks · exit stairs"],["Kỹ thuật xây dựng","Khung · cọc · bể · thang thoát nạn"],["土木工程","框架 · 桩 · 水箱 · 疏散楼梯"]],
 "structure-components":[3,"column",["Structural components","Piles · basement · frame · tanks"],["Cấu kiện kết cấu","Cọc · tầng hầm · khung · bể"],["结构构件","桩 · 地下室 · 框架 · 水箱"]],
 "flat-slab":[3,"column",["Flat slab design","Flat plate · drop panel · punching shear"],["Thiết kế sàn phẳng","Sàn phẳng · mũ cột · chọc thủng"],["无梁楼板设计","平板 · 柱帽 · 冲切"]],
 "foundation":[3,"layers",["Foundation design","Footings · raft · piles · bearing"],["Thiết kế móng","Móng đơn · móng bè · cọc · sức chịu tải"],["基础设计","基础 · 筏板 · 桩 · 承载力"]],
 "isolated-footing":[3,"column",["Isolated footing design","Pad · punching · rebar · sizing"],["Thiết kế móng đơn","Bản móng · chọc thủng · cốt thép · kích thước"],["独立基础设计","底板 · 冲切 · 配筋 · 尺寸"]],
 "rebar":[3,"column",["Rebar detailing","Stirrups · laps · joints · stilt columns"],["Bố trí cốt thép","Cốt đai · nối chồng · nút khung · cột tầng trệt trống"],["钢筋构造","箍筋 · 搭接 · 节点 · 架空层柱"]],
 "construction-method":[3,"check",["Construction method & QA/QC","Finishing phases · painting · ITP checks"],["Biện pháp thi công & QA/QC","Các giai đoạn hoàn thiện · sơn · kiểm tra ITP"],["施工方法与 QA/QC","装修阶段 · 涂装 · ITP 检验"]],
 "mep-services":[8,"pipe",["M&E building services","Plant rooms · shafts · risers · core types"],["Hệ thống cơ điện (M&E) tòa nhà","Phòng kỹ thuật · hộp gen · trục đứng · kiểu lõi"],["建筑机电设备 (M&E)","机房 · 管井 · 立管 · 核心筒类型"]],
 "mep-fbp-system":[8,"fire",["MEP & FBP master spec","Power reserve · genset · telecom · garbage · lifts"],["Tiêu chí kỹ thuật chung MEP & PCCC","Dự phòng công suất · máy phát · viễn thông · phòng rác · thang máy"],["机电与消防总规范","电力裕量 · 发电机 · 通信 · 垃圾房 · 电梯"]],
 "mep-electrical":[8,"bulb",["Electrical & smart building","Lux targets · sockets · lift traffic · lightning · EV"],["Điện & tòa nhà thông minh","Độ rọi · ổ cắm · lưu lượng thang máy · chống sét · xe điện"],["电气与智能建筑","照度 · 插座 · 电梯交通 · 防雷 · 电动车"]],
 "mep-electrical-fixtures":[8,"bulb",["Electrical fixtures & fittings","Fans · sockets · lampholders · ceiling roses"],["Thiết bị và phụ kiện điện","Quạt · ổ cắm · đui đèn · hoa trần"],["电气器具与配件","风扇 · 插座 · 灯座 · 吊线盒"]],
 "mep-sewerage":[8,"drop",["Sewerage & drainage","Stacks · vents · traps · refuse chutes · septic"],["Thoát nước thải","Ống đứng · thông hơi · xi phông · ống đổ rác · bể tự hoại"],["污水与排水","立管 · 通气 · 存水弯 · 垃圾井道 · 化粪池"]],
 "mep-solar":[8,"solar",["Solar energy systems","PV · inverter · battery · series/parallel · yield"],["Hệ thống điện mặt trời","Pin PV · biến tần · ắc quy · nối tiếp/song song · sản lượng"],["太阳能系统","光伏 · 逆变器 · 电池 · 串联/并联 · 发电量"]],
 "mep-solar-cells":[8,"solar",["Solar cells & modules","Cell types · soldering · CIGS · BIPV"],["Pin và tấm pin mặt trời","Loại cell · hàn cell · CIGS · BIPV"],["太阳能电池片与组件","电池类型 · 焊接 · CIGS · BIPV"]],
 "mep-solar-homes":[8,"solar",["Solar for homes & apartments","Rooftop · payback · hot water · backup"],["Điện mặt trời cho nhà ở và chung cư","Áp mái · hoàn vốn · nước nóng · dự phòng"],["住宅与公寓太阳能","屋顶 · 回收期 · 热水 · 备用电源"]],
 "mep-hvac-plant":[8,"wind",["HVAC plant & space planning","Chiller room · cooling towers · AHU rooms · TES · water"],["Phòng máy HVAC và bố trí không gian","Phòng chiller · tháp giải nhiệt · phòng AHU · trữ lạnh · nước"],["暖通机房与空间规划","冷水机房 · 冷却塔 · 空调机房 · 蓄冷 · 水"]],
 "mep-vrv":[8,"wind",["VRV / VRF systems","Heat pump vs recovery · compressors · piping · tests"],["Hệ thống VRV / VRF","Bơm nhiệt và hồi nhiệt · máy nén · đường ống · thử nghiệm"],["VRV / VRF 多联机系统","热泵与热回收 · 压缩机 · 管路 · 试验"]],
 "mep-hvac-design":[8,"wind",["HVAC design guidelines","W/m² loads · air changes · stair pressure · tech rooms"],["Hướng dẫn thiết kế HVAC","Tải lạnh W/m² · bội số trao đổi gió · tạo áp thang · phòng kỹ thuật"],["暖通设计指南","单位面积冷负荷 · 换气次数 · 楼梯加压 · 设备房"]],
 "mep-hvac-terms":[8,"book",["HVAC terminology","Psychrometrics · COP/EER · ERV · GWP/ODP · A–Z"],["Thuật ngữ HVAC","Trắc ẩm · COP/EER · ERV · GWP/ODP · A–Z"],["暖通术语","焓湿 · COP/EER · 热回收 · GWP/ODP · A–Z"]],
 "mep-lamps":[8,"bulb",["Lamp types","Incandescent · fluorescent · HID · LED · lm/W"],["Các loại đèn","Sợi đốt · huỳnh quang · cao áp · LED · lm/W"],["灯具类型","白炽灯 · 荧光灯 · 高强度气体放电灯 · LED · lm/W"]],
 "mep-smoke":[8,"fire",["Smoke control of exits","Stair +50 Pa · lobby · multi-point · fire alarm sequence"],["Chống khói lối thoát nạn","Thang +50 Pa · sảnh · cấp gió nhiều điểm · trình tự báo cháy"],["疏散通道防烟","楼梯 +50 Pa · 前室 · 多点送风 · 火警联动"]],
 "mep-substation":[8,"bulb",["Substations & switchrooms","Siting · oil vs dry · clearances · room size by kVA"],["Trạm biến áp và phòng tủ điện","Vị trí · dầu hay khô · khoảng cách · diện tích theo kVA"],["变电站与配电室","选址 · 油浸与干式 · 净距 · 按 kVA 的面积"]],
 "mep-water":[8,"drop",["Water supply & plumbing","Demand · tanks · PRV zones · pipes · fixtures"],["Cấp nước và thiết bị vệ sinh","Nhu cầu · bể chứa · vùng áp PRV · đường ống · thiết bị"],["给水与卫生设备","用水量 · 水箱 · 减压分区 · 管道 · 洁具"]],
 "unit-design":[3,"unit",["Apartment unit standard","Unit plans · NFA area · M&E points · QCVN 04"],["Tiêu chuẩn căn hộ chung cư","Mặt bằng căn hộ · diện tích thông thủy · QCVN 04"],["住宅公寓户型标准","户型平面 · 套内面积 · 机电点位 · QCVN 04"]],
 "bedroom":[3,"unit",["Bedroom design","Bed layouts · planner · 3D · feng shui"],["Thiết kế phòng ngủ","Bố cục giường · mặt bằng · 3D · phong thủy"],["卧室设计","床位布局 · 平面 · 三维 · 风水"]],
 "kitchen":[3,"kitchen",["Kitchen design","Layouts · clearances · gas"],["Thiết kế bếp","Bố cục · khoảng trống · gas"],["厨房设计","布局 · 净距 · 燃气"]],
 "lowrise":[2,"house",["Low-rise building","Townhouse · villa · section calculator"],["Nhà thấp tầng","Nhà phố · biệt thự · tính mặt cắt"],["低层住宅","联排住宅 · 别墅 · 剖面计算"]],
 "design-research":[2,"house",["Low-rise design research","19 HCMC townships · 130 house models · benchmarks"],["Nghiên cứu thiết kế nhà thấp tầng","19 khu đô thị TP.HCM · 130 mẫu nhà · đối chuẩn"],["低层住宅设计研究","胡志明市19个住区 · 130种户型 · 对标"]],
 "bathroom":[3,"bath",["Toilet & bathroom","Fixtures · heights · drainage"],["Vệ sinh & phòng tắm","Thiết bị vệ sinh · cao độ lắp · thoát nước"],["卫生间与浴室","洁具 · 安装高度 · 排水"]],
 "gym-yoga":[3,"space",["Gym & yoga room","Room plan · 3D · lighting · floors"],["Phòng gym & yoga","Mặt bằng · 3D · ánh sáng · sàn"],["健身与瑜伽室","平面 · 三维 · 照明 · 地面"]],
 "siteplan":[1,"site",["Site plan & site analysis","Site builder · fire access · stormwater"],["Tổng mặt bằng & phân tích hiện trạng","Dựng tổng mặt bằng · đường chữa cháy · thoát nước mưa"],["总平面与场地分析","场地生成 · 消防通道 · 雨水"]],
 "parking":[1,"parking",["Parking design","Car & motorbike bays · ramps · EV · QCVN 07-11"],["Thiết kế bãi đỗ xe","Ô đỗ xe · ram dốc · sạc xe điện EV · QCVN 07-11"],["停车设计","汽车与摩托车位 · 坡道 · EV 充电位"]],
 "masterplan":[1,"map",["Urban master planning","Planning levels · road grid · approvals"],["Quy hoạch đô thị","Cấp quy hoạch · mạng lưới đường · phê duyệt"],["城市总体规划","规划层级 · 路网 · 审批"]],
 "basement":[3,"basement",["Basement design","Depth · ramps · smoke · waterproofing"],["Thiết kế tầng hầm","Độ sâu · ram dốc · khói · chống thấm"],["地下室设计","深度 · 坡道 · 排烟 · 防水"]],
 "fire":[4,"fire",["Fire protection","Escape routes · compartments · QCVN 06:2022"],["Phòng cháy chữa cháy","Lối thoát nạn · khoang cháy · QCVN 06:2022"],["消防设计","疏散路径 · 防火分区 · QCVN 06:2022"]],
 "refuge-room":[4,"refuge",["Refuge floor & area","Sizing · openings · access"],["Tầng & gian lánh nạn","Kích thước · lỗ mở · tiếp cận"],["避难层与避难区","面积 · 开口 · 通达"]],
 "lighting":[5,"bulb",["Architectural lighting","Lux · daylight · emergency"],["Chiếu sáng kiến trúc","Lux · ánh sáng tự nhiên · sự cố"],["建筑照明","照度 · 天然采光 · 应急"]],
 "acoustics":[5,"sound",["Architectural acoustics","Reverberation · insulation · noise"],["Âm học kiến trúc","Âm vang · cách âm · tiếng ồn"],["建筑声学","混响 · 隔声 · 噪声"]],
 "architecture-styles":[7,"column",["Architectural styles","Classical orders · timeline · Vietnam"],["Phong cách kiến trúc","Thức cột cổ điển · dòng thời gian · Việt Nam"],["建筑风格","古典柱式 · 时间线 · 越南"]],
 "highrise":[2,"tower",["High-rise residential","Floor plate · core · unit mix"],["Nhà ở cao tầng","Mặt bằng sàn · lõi · cơ cấu căn hộ"],["高层住宅","标准层平面 · 核心筒 · 户型配比"]],
 "amenities":[2,"pool",["Amenities design","Pools · sport courts · play areas"],["Thiết kế tiện ích","Hồ bơi · sân thể thao · khu vui chơi"],["配套设施设计","泳池 · 运动场 · 游乐区"]],
 "materials":[7,"brick",["Architectural materials","Finder · glass · metals · low-carbon"],["Vật liệu kiến trúc","Tìm vật liệu · kính · kim loại · phát thải thấp"],["建筑材料","查找 · 玻璃 · 金属 · 低碳"]],
 "floor-finishes":[7,"layers",["Floor finishes","Floor build-up · 12 materials · laying · cost"],["Vật liệu hoàn thiện sàn","Cấu tạo sàn · 12 vật liệu · lát · chi phí"],["地面饰面","地面构造 · 12 种材料 · 铺设 · 造价"]],
 "tiles-flooring":[7,"grid",["Tiles & stone cladding","Setting point · wall cladding · laying · cost"],["Gạch & đá ốp lát","Setting point · ốp tường · thi công · chi phí"],["瓷砖与石材铺贴","排砖起点 · 墙面铺贴 · 施工 · 造价"]],
 "terrazzo-mosaic":[7,"brick",["Terrazzo & mosaic","Compare · patterns · laying · life-cycle cost"],["Đá mài terrazzo & mosaic","So sánh · mẫu · thi công · chi phí vòng đời"],["水磨石与马赛克","比较 · 图案 · 施工 · 全寿命成本"]],
 "curtain":[7,"window",["Curtains & window treatments","Size calculator · 18 styles · fabrics · tracks"],["Rèm cửa & che nắng cửa sổ","Tính kích thước · 18 kiểu · vải · ray rèm"],["窗帘与窗饰","尺寸计算 · 18 种款式 · 面料 · 轨道"]],
 "landscape-utilities":[6,"pipe",["Landscape utilities","Utility corridors · drainage · irrigation"],["Tiện ích cảnh quan","Hành lang kỹ thuật · thoát nước · tưới"],["景观市政设施","管线走廊 · 排水 · 灌溉"]],
 "landscape":[6,"tree",["Landscape design","Principles · hardscape · green space"],["Thiết kế cảnh quan","Nguyên tắc · cảnh quan cứng · không gian xanh"],["景观设计","原则 · 硬景 · 绿地"]],
 "landscape-elements":[6,"bench",["Landscape elements","Steps · paving · walls · pergolas"],["Thành phần cảnh quan","Bậc · lát nền · tường · giàn hoa"],["景观元素","台阶 · 铺装 · 墙 · 花架"]],
 "green-roof":[6,"roof",["Green roof","Build-up · drainage · plants"],["Mái xanh","Cấu tạo lớp · thoát nước · cây trồng"],["屋顶绿化","构造层 · 排水 · 植物"]],
 "garden":[6,"flower",["Garden types","Formal · Japanese · roof gardens"],["Các loại sân vườn","Hình học · Nhật Bản · vườn mái"],["庭园类型","规则式 · 日式 · 屋顶花园"]],
 "plants":[6,"leaf",["Plants & trees","Plant finder · street trees · care"],["Cây xanh","Tìm cây · cây đường phố · chăm sóc"],["植物与乔木","植物查找 · 行道树 · 养护"]],
 "water-features":[6,"drop",["Water features","Pumps · safety · maintenance"],["Mặt nước cảnh quan","Bơm · an toàn · bảo trì"],["水景","水泵 · 安全 · 维护"]],
 "facades":[5,"facade",["Facade design","Composition · systems · maintenance"],["Thiết kế mặt đứng","Bố cục · hệ thống · bảo trì"],["立面设计","构图 · 系统 · 维护"]],
 "overhang":[5,"overhang",["Door & window overhang","Types · sizer · street rules"],["Ô văng cửa đi & cửa sổ","Loại · tính kích thước · quy định mặt phố"],["门窗雨篷","类型 · 尺寸计算 · 临街规定"]],
 "thermal":[5,"thermo",["Thermal envelope","U-value · sol-air · thermal mass"],["Vỏ bao che nhiệt","Hệ số U · nhiệt độ tổng · quán tính nhiệt"],["热工围护结构","传热系数 · 综合温度 · 热惰性"]],
 "heat-transfer":[5,"heat",["Heat transfer","Conduction · psychrometrics · heat balance"],["Truyền nhiệt","Dẫn nhiệt · trắc ẩm · cân bằng nhiệt"],["传热","导热 · 湿空气 · 热平衡"]],
 "windows":[5,"window",["Window design","Types · WWR · sun angles · glass"],["Thiết kế cửa sổ","Loại cửa · WWR · góc nắng · kính"],["窗户设计","类型 · 窗墙比 · 太阳角 · 玻璃"]],
 "microclimate":[5,"sun",["Microclimate design","Site heat · street canyon · strategies"],["Thiết kế vi khí hậu","Nhiệt khu đất · hẻm phố · giải pháp"],["微气候设计","场地热环境 · 街道峡谷 · 策略"]],
 "sustainable":[7,"globe",["Sustainable architecture","Energy ROI · rainwater · strategies"],["Kiến trúc bền vững","Hoàn vốn năng lượng · nước mưa · giải pháp"],["可持续建筑","能源回报 · 雨水 · 策略"]],
 "sustainable-design":[7,"solar",["Sustainable design","Rooftop solar · green ratings"],["Thiết kế bền vững","Điện mặt trời mái nhà · chứng chỉ xanh"],["可持续设计","屋顶光伏 · 绿色评级"]],
 "office":[2,"office",["Office building design","Space planner · lifts · grades"],["Thiết kế tòa nhà văn phòng","Bố trí không gian · thang máy · hạng"],["办公楼设计","空间规划 · 电梯 · 等级"]],
 "podium":[2,"podium",["Podium design","Massing · fire-truck reach · roof deck"],["Thiết kế khối đế","Khối tích · tầm với xe thang · sàn mái"],["裙楼设计","体量 · 消防车登高 · 屋顶平台"]],
 "resort":[2,"resort",["Resort design","Beach planner · guest rooms · cases"],["Thiết kế khu nghỉ dưỡng","Quy hoạch bãi biển · phòng khách · dự án mẫu"],["度假村设计","海滩规划 · 客房 · 案例"]],
 "space":[3,"space",["Architectural space","Organizing space · adjacency · proportion"],["Không gian kiến trúc","Tổ chức không gian · liên hệ · tỷ lệ"],["建筑空间","空间组织 · 邻接 · 比例"]],
 "retail":[2,"shop",["Retail & tenancy fit-out","Shopfront · signage · F&B"],["Bán lẻ & hoàn thiện mặt bằng thuê","Mặt tiền cửa hàng · biển hiệu · F&B"],["零售与租户装修","店面 · 招牌 · 餐饮"]],
 "hospital":[2,"hospital",["Hospital & healthcare","Zoning · clean/dirty flows · wards"],["Bệnh viện & y tế","Phân khu · luồng sạch/bẩn · khoa phòng"],["医院与医疗","分区 · 洁污流线 · 病房"]],
 "education":[2,"school",["Education & schools","Program · classrooms · playgrounds"],["Giáo dục & trường học","Nhiệm vụ · phòng học · sân chơi"],["教育与学校","任务书 · 教室 · 操场"]],
 "social-housing":[2,"people",["Social housing","Unit concepts · podium parking · cost"],["Nhà ở xã hội","Ý tưởng căn hộ · đỗ xe khối đế · chi phí"],["社会住房","户型构想 · 裙楼停车 · 造价"]],
 "affordable-house":[2,"house",["Affordable house design","Plot plan · permit dossier · 3D massing · cost"],["Thiết kế nhà ở giá rẻ","Mặt bằng lô đất · hồ sơ xin phép · khối 3D · chi phí"],["经济型住宅设计","地块平面 · 报建资料 · 三维体量 · 造价"]],
 "staircase":[4,"stairs",["Staircase & fire exits","Step calculator · exit widths · smokeproof stairs"],["Cầu thang & thang thoát hiểm","Tính bậc thang · bề rộng thoát nạn · buồng thang"],["楼梯与疏散楼梯","踏步计算 · 疏散宽度 · 防烟楼梯间"]],
 "elevator":[4,"lift",["Elevator design","Lift types · shaft · lift count"],["Thiết kế thang máy","Loại thang · giếng thang · số lượng thang"],["电梯设计","电梯类型 · 井道 · 数量"]],
 "signage":[4,"map",["Signage & wayfinding","Sign specs · 3D mounting · catalogue · cost"],["Biển báo & chỉ dẫn","Quy cách biển · lắp đặt 3D · danh mục · chi phí"],["标识与导视","标识规格 · 三维安装 · 目录 · 造价"]]
};

/* Thematic groups used for automatic fallback when a page has no explicit MAP entry */
var GROUPS={"planning":["far","density","setback","parking","siteplan","masterplan","guidelines","design-checklist"],"types":["highrise","podium","lowrise","design-research","social-housing","affordable-house","office","retail","hospital","education","resort","amenities"],"architecture":["unit-design","architecture-design","space","bedroom","kitchen","bathroom","gym-yoga","components"],"structure":["structure-components","flat-slab","foundation","isolated-footing","rebar","civil-engineering","construction-method","basement"],"fire":["fire","staircase","refuge-room","elevator","signage"],"mep":["mep-services","mep-fbp-system","mep-electrical","mep-electrical-fixtures","mep-substation","mep-lamps","mep-water","mep-sewerage","mep-hvac-design","mep-hvac-plant","mep-vrv","mep-hvac-terms","mep-smoke","mep-solar","mep-solar-cells","mep-solar-homes"],"climate":["facades","windows","overhang","ventilation","microclimate","thermal","heat-transfer","lighting","acoustics"],"landscape":["landscape","landscape-elements","landscape-utilities","garden","plants","green-roof","water-features"],"materials":["materials","floor-finishes","tiles-flooring","terrazzo-mosaic","curtain","architecture-styles","sustainable","sustainable-design"]};

var CORE_FALLBACK=['far','fire','unit-design','parking','staircase','density'];

/* Curated 3-topic links per explorer */
var MAP={
 "guidelines":["design-checklist","masterplan","architecture-design"],
 "design-checklist":["guidelines","fire","parking"],
 "architecture-design":["space","architecture-styles","guidelines"],
 "setback":["density","far","overhang"],
 "density":["far","setback","parking"],
 "far":["density","parking","unit-design"],
 "ventilation":["microclimate","windows","unit-design"],
 "components":["structure-components","materials","facades"],
 "civil-engineering":["foundation","structure-components","construction-method"],
 "structure-components":["flat-slab","foundation","rebar"],
 "flat-slab":["structure-components","rebar","basement"],
 "foundation":["isolated-footing","basement","civil-engineering"],
 "isolated-footing":["foundation","rebar","structure-components"],
 "rebar":["structure-components","flat-slab","isolated-footing"],
 "construction-method":["design-checklist","rebar","floor-finishes"],
 "mep-services":["mep-fbp-system","mep-electrical","mep-hvac-design"],
 "mep-fbp-system":["mep-services","mep-water","fire"],
 "mep-electrical":["mep-substation","mep-electrical-fixtures","mep-lamps"],
 "mep-electrical-fixtures":["mep-electrical","mep-lamps","unit-design"],
 "mep-sewerage":["mep-water","bathroom","landscape-utilities"],
 "mep-solar":["mep-solar-cells","mep-solar-homes","sustainable-design"],
 "mep-solar-cells":["mep-solar","mep-solar-homes","facades"],
 "mep-solar-homes":["mep-solar","lowrise","sustainable-design"],
 "mep-hvac-plant":["mep-hvac-design","mep-vrv","mep-hvac-terms"],
 "mep-vrv":["mep-hvac-design","mep-hvac-plant","office"],
 "mep-hvac-design":["mep-hvac-plant","mep-vrv","mep-smoke"],
 "mep-hvac-terms":["mep-hvac-design","mep-hvac-plant","thermal"],
 "mep-lamps":["lighting","mep-electrical-fixtures","mep-electrical"],
 "mep-smoke":["fire","staircase","mep-hvac-design"],
 "mep-substation":["mep-electrical","siteplan","basement"],
 "mep-water":["mep-sewerage","mep-fbp-system","bathroom"],
 "unit-design":["far","staircase","fire"],
 "bedroom":["unit-design","curtain","acoustics"],
 "kitchen":["unit-design","bathroom","ventilation"],
 "lowrise":["design-research","setback","affordable-house"],
 "design-research":["lowrise","affordable-house","unit-design"],
 "bathroom":["unit-design","kitchen","mep-water"],
 "gym-yoga":["amenities","floor-finishes","acoustics"],
 "siteplan":["setback","parking","landscape"],
 "parking":["far","fire","density"],
 "masterplan":["siteplan","density","far"],
 "basement":["parking","foundation","mep-smoke"],
 "fire":["staircase","parking","far"],
 "refuge-room":["fire","highrise","staircase"],
 "lighting":["mep-lamps","windows","space"],
 "acoustics":["materials","bedroom","education"],
 "architecture-styles":["facades","architecture-design","materials"],
 "highrise":["podium","refuge-room","elevator"],
 "amenities":["gym-yoga","podium","landscape"],
 "materials":["components","floor-finishes","tiles-flooring"],
 "floor-finishes":["tiles-flooring","terrazzo-mosaic","materials"],
 "tiles-flooring":["floor-finishes","terrazzo-mosaic","bathroom"],
 "terrazzo-mosaic":["tiles-flooring","floor-finishes","materials"],
 "curtain":["windows","bedroom","lighting"],
 "landscape-utilities":["landscape","mep-sewerage","lighting"],
 "landscape":["landscape-elements","plants","siteplan"],
 "landscape-elements":["landscape","garden","water-features"],
 "green-roof":["sustainable","landscape","thermal"],
 "garden":["landscape","plants","green-roof"],
 "plants":["landscape","garden","microclimate"],
 "water-features":["landscape-elements","resort","microclimate"],
 "facades":["windows","thermal","overhang"],
 "overhang":["windows","setback","facades"],
 "thermal":["heat-transfer","facades","windows"],
 "heat-transfer":["thermal","facades","sustainable"],
 "windows":["overhang","facades","ventilation"],
 "microclimate":["ventilation","landscape","green-roof"],
 "sustainable":["sustainable-design","green-roof","microclimate"],
 "sustainable-design":["sustainable","mep-solar","thermal"],
 "office":["elevator","facades","mep-hvac-design"],
 "podium":["highrise","retail","parking"],
 "resort":["landscape","water-features","microclimate"],
 "space":["architecture-design","unit-design","lighting"],
 "retail":["podium","signage","parking"],
 "hospital":["fire","mep-hvac-design","elevator"],
 "education":["staircase","ventilation","acoustics"],
 "social-housing":["unit-design","affordable-house","parking"],
 "affordable-house":["lowrise","social-housing","design-research"],
 "staircase":["fire","unit-design","parking"],
 "elevator":["highrise","hospital","fire"],
 "signage":["fire","parking","retail"]
};

function inferGroup(s){
 for(var g in GROUPS){if(GROUPS[g].indexOf(s)>=0)return g}
 if(/^mep-/.test(s))return 'mep';
 if(/fire|smoke|stair|refuge|lift|elevator|sign/.test(s))return 'fire';
 if(/slab|foot|rebar|found|struct|civil|base|construct/.test(s))return 'structure';
 if(/land|garden|plant|green-roof|water-feat/.test(s))return 'landscape';
 if(/tile|floor|terrazzo|mat|curtain|style|sustain/.test(s))return 'materials';
 if(/facade|window|overhang|therm|heat|light|acoust|ventil|micro/.test(s))return 'climate';
 if(/plan|setback|density|far|park|guide|check/.test(s))return 'planning';
 if(/unit|bed|kitchen|bath|gym|space|arch|comp/.test(s))return 'architecture';
 return '';
}

function resolveRelated(s){
 var picks=[];
 function add(cand){
  if(cand&&cand!==s&&TOPICS[cand]&&picks.indexOf(cand)<0&&picks.length<3)picks.push(cand);
 }
 if(MAP[s])MAP[s].forEach(add);
 if(picks.length<3){
  var g=inferGroup(s);
  if(g&&GROUPS[g])GROUPS[g].forEach(add);
 }
 if(picks.length<3)CORE_FALLBACK.forEach(add);
 return picks;
}

var rel=resolveRelated(slug);
if(!rel.length)return;

var UI={
 en:{
  title:'Related topics',
  sub:'Continue exploring connected design guides, rules and calculators',
  copy:'Copy link',
  copied:'Link copied',
  manual:'Select & press Ctrl+C',
  aria:'Related topics and quick share'
 },
 vi:{
  title:'Xem thêm chủ đề liên quan',
  sub:'Tiếp tục tra cứu các hướng dẫn thiết kế, quy chuẩn và công cụ tính liên kết',
  copy:'Sao chép link',
  copied:'Đã sao chép liên kết',
  manual:'Chọn và nhấn Ctrl+C',
  aria:'Chủ đề liên quan và sao chép liên kết'
 },
 zh:{
  title:'延伸阅读 · 相关主题',
  sub:'继续查阅相关设计指南、规范与计算工具',
  copy:'复制链接',
  copied:'已复制链接',
  manual:'选中并按 Ctrl+C 复制',
  aria:'相关主题与快速分享'
 }
};

var st=document.createElement('style');st.id='apcrel-css';st.textContent=
'#apcrel{clear:both;width:100%;max-width:100%;overflow-x:clip;margin:26px 0 0;padding:18px clamp(14px,3vw,48px) 22px;border-top:2px solid var(--line,#d5dde3);background:var(--paper,#f6f8fa);color:var(--ink,#14181f);font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;--rc1:#0469a8;--rc2:#5b3fa6;--rc3:#b45f06;--rc4:#c8191e;--rc5:#0b7d86;--rc6:#1d6b3f;--rc7:#6b5a3a;--rc8:#8a5a00}'+
'@supports(color:light-dark(#000,#fff)){#apcrel{--rc1:light-dark(#0469a8,#4fb3f0);--rc2:light-dark(#5b3fa6,#a993f0);--rc3:light-dark(#b45f06,#f0a53a);--rc4:light-dark(#c8191e,#ff5a5f);--rc5:light-dark(#0b7d86,#4fd3dc);--rc6:light-dark(#1d6b3f,#6fd39b);--rc7:light-dark(#6b5a3a,#cdb88f);--rc8:light-dark(#8a5a00,#e0b04a)}}'+
'#apcrel *{box-sizing:border-box;min-width:0}'+
'#apcrel .apcr-in{max-width:1280px;margin:0 auto;display:grid;gap:12px}'+
'#apcrel .apcr-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px}'+
'#apcrel .apcr-t h2{margin:0;font:800 17px/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--ink,#14181f)}'+
'#apcrel .apcr-t p{margin:3px 0 0;font:italic 13.5px/1.4 Arial,sans-serif;color:var(--mute,#56606d)}'+
'#apcrel .apcr-act{display:flex;flex-wrap:wrap;align-items:center;gap:8px}'+
'#apcrel .apcr-cp{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:6px 16px;border:1.5px solid var(--line,#d5dde3);border-radius:999px;background:var(--bg,#ffffff);color:var(--ink,#14181f);font:700 13.5px/1 Arial,sans-serif;cursor:pointer;transition:border-color .15s,color .15s,background .15s}'+
'#apcrel .apcr-cp:hover{border-color:var(--blue,#0469a8);color:var(--blue,#0469a8)}'+
'#apcrel .apcr-cp:focus-visible{outline:3px solid #e0782a;outline-offset:2px}'+
'#apcrel .apcr-cp.ok{border-color:#1d6b3f;color:#1d6b3f;background:#e6f6ec}'+
'#apcrel .apcr-cp svg{width:16px;height:16px;flex:none}'+
'#apcrel .apcr-st{font:700 13px/1.3 Arial,sans-serif;color:#1d6b3f;min-height:1em}'+
'@supports(color:light-dark(#000,#fff)){#apcrel .apcr-cp.ok{border-color:light-dark(#1d6b3f,#6fd39b);color:light-dark(#1d6b3f,#6fd39b);background:light-dark(#e6f6ec,#112d1e)}#apcrel .apcr-st{color:light-dark(#1d6b3f,#6fd39b)}}'+
'#apcrel .apcr-st:empty{display:none}'+
'#apcrel .apcr-fb{display:flex;align-items:center;gap:6px;width:100%;max-width:480px}'+
'#apcrel .apcr-fb[hidden]{display:none}'+
'#apcrel .apcr-fb input{flex:1;min-width:0;min-height:44px;padding:6px 12px;border:1.5px solid var(--line,#d5dde3);border-radius:8px;background:var(--bg,#ffffff);color:var(--ink,#14181f);font:14px Arial,sans-serif}'+
'#apcrel .apcr-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}'+
'#apcrel .apcr-card{display:flex;align-items:center;gap:12px;padding:12px 14px;min-height:66px;border:1.5px solid var(--line,#d5dde3);border-left:5px solid var(--rc,#0469a8);border-radius:12px;background:var(--bg,#ffffff);color:var(--ink,#14181f);text-decoration:none;box-shadow:0 1px 3px rgba(0,0,0,.05);transition:transform .12s,box-shadow .12s,border-color .12s}'+
'#apcrel .apcr-card[data-g="1"]{--rc:var(--rc1)}#apcrel .apcr-card[data-g="2"]{--rc:var(--rc2)}#apcrel .apcr-card[data-g="3"]{--rc:var(--rc3)}#apcrel .apcr-card[data-g="4"]{--rc:var(--rc4)}#apcrel .apcr-card[data-g="5"]{--rc:var(--rc5)}#apcrel .apcr-card[data-g="6"]{--rc:var(--rc6)}#apcrel .apcr-card[data-g="7"]{--rc:var(--rc7)}#apcrel .apcr-card[data-g="8"]{--rc:var(--rc8)}'+
'#apcrel .apcr-card:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(0,0,0,.09);border-color:var(--rc,#0469a8)}'+
'#apcrel .apcr-card:focus-visible{outline:3px solid #e0782a;outline-offset:2px}'+
'#apcrel .apcr-ic{width:38px;height:38px;padding:7px;border-radius:10px;flex:none;background:var(--paper,#f6f8fa);color:var(--rc,#0469a8);border:1px solid var(--line,#d5dde3)}'+
'#apcrel .apcr-meta{flex:1;min-width:0;overflow-wrap:break-word}'+
'#apcrel .apcr-meta b{display:block;font:800 14.5px/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em;color:var(--ink,#14181f)}'+
'#apcrel .apcr-meta small{display:block;margin-top:3px;font:italic 12.5px/1.35 Arial,sans-serif;color:var(--mute,#56606d)}'+
'#apcrel .apcr-go{flex:none;font:800 18px Arial,sans-serif;color:var(--rc,#0469a8)}'+
'#apcrel.apcr-zh *{font-style:normal!important}'+
'@media(max-width:760px){#apcrel{padding:14px 12px 18px}#apcrel .apcr-grid{grid-template-columns:1fr;gap:8px}#apcrel .apcr-card{padding:11px 12px;min-height:58px}#apcrel .apcr-t h2{font-size:15.5px}#apcrel .apcr-t p{font-size:12.5px}#apcrel .apcr-fb input{font-size:16px}}'+
'@media print{#apcrel{display:none!important}}';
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

function linkHref(targetSlug,lang){
 var hasQ=/[?&]lang=(vi|en|zh)\b/.test(location.search);
 var q=(lang==='vi'||lang==='zh')?'?lang='+lang:(hasQ?'?lang=en':'');
 return '../'+targetSlug+'/'+q;
}

function shareUrl(lang){
 var base=location.origin+location.pathname;
 var hasQ=/[?&]lang=(vi|en|zh)\b/.test(location.search);
 var q=(lang==='vi'||lang==='zh')?'?lang='+lang:(hasQ?'?lang=en':'');
 var active=document.querySelector('nav.tabs button[aria-selected="true"]');
 var h=(active&&active.dataset.tab)?'#'+active.dataset.tab:location.hash;
 return base+q+(h||'');
}

var LINK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
var OK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

var box=document.createElement('aside');
box.id='apcrel';
box.setAttribute('translate','no');
box.className='notranslate';

var copyTimer=null;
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

function showCopied(btn,stEl,u){
 clearTimeout(copyTimer);
 btn.classList.add('ok');
 btn.innerHTML=OK_SVG+'<span>'+esc(u.copied)+'</span>';
 stEl.textContent=u.copied;
 copyTimer=setTimeout(function(){
  var ul=UI[curLang()]||UI.en;
  btn.classList.remove('ok');
  btn.innerHTML=LINK_SVG+'<span>'+esc(ul.copy)+'</span>';
  stEl.textContent='';
 },2600);
}

function showManual(fbWrap,stEl,url,u){
 fbWrap.hidden=false;
 var inp=fbWrap.querySelector('input');
 inp.value=url;
 try{inp.focus({preventScroll:true})}catch(e){inp.focus()}
 inp.select();
 stEl.textContent=u.manual;
}

function render(){
 var l=curLang(),li=l==='vi'?3:(l==='zh'?4:2),u=UI[l]||UI.en;
 box.setAttribute('aria-label',u.aria);
 box.classList.toggle('apcr-zh',l==='zh');
 var cards=rel.map(function(s){
  var t=TOPICS[s];
  if(!t)return '';
  var info=t[li]||t[2],ic=ICONS[t[1]]||'';
  return '<a class="apcr-card" href="'+esc(linkHref(s,l))+'" data-rel="'+esc(s)+'" data-g="'+t[0]+'">'+
   '<svg class="apcr-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ic+'</svg>'+
   '<span class="apcr-meta"><b>'+esc(info[0])+'</b><small>'+esc(info[1])+'</small></span>'+
   '<span class="apcr-go" aria-hidden="true">→</span></a>';
 }).join('');
 box.innerHTML='<div class="apcr-in">'+
  '<div class="apcr-head">'+
   '<div class="apcr-t"><h2>'+esc(u.title)+'</h2><p>'+esc(u.sub)+'</p></div>'+
   '<div class="apcr-act">'+
    '<button type="button" class="apcr-cp" id="apcr-cp">'+LINK_SVG+'<span>'+esc(u.copy)+'</span></button>'+
    '<span class="apcr-st" id="apcr-st" role="status" aria-live="polite"></span>'+
   '</div>'+
  '</div>'+
  '<div class="apcr-fb" id="apcr-fb" hidden><input type="text" readonly aria-label="URL"></div>'+
  '<div class="apcr-grid">'+cards+'</div>'+
 '</div>';

 var btn=box.querySelector('#apcr-cp'),stEl=box.querySelector('#apcr-st'),fbWrap=box.querySelector('#apcr-fb');
 btn.addEventListener('click',function(){
  var cl=curLang(),cu=UI[cl]||UI.en,url=shareUrl(cl);
  fbWrap.hidden=true;
  /* Inside a cross-origin iframe (Google Sites), try synchronous execCommand first while user gesture is active to avoid Permissions-Policy errors */
  if(window.self!==window.top&&fallbackCopy(url)){showCopied(btn,stEl,cu);return}
  if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
   try{
    var p=navigator.clipboard.writeText(url);
    if(p&&typeof p.then==='function'){
     p.then(function(){showCopied(btn,stEl,cu)}).catch(function(){
      if(fallbackCopy(url))showCopied(btn,stEl,cu);else showManual(fbWrap,stEl,url,cu);
     });
     return;
    }
   }catch(e){}
  }
  if(fallbackCopy(url))showCopied(btn,stEl,cu);else showManual(fbWrap,stEl,url,cu);
 });
}

function mount(){
 var target=document.querySelector('body > footer:not(#apcfoot)')||document.getElementById('apcfoot')||document.querySelector('footer');
 if(target&&target.parentNode)target.parentNode.insertBefore(box,target);
 else document.body.appendChild(box);
}

render();
mount();

/* Keep language synced when user switches EN | VI | 中文 via apc-lang.js */
var lastLang=curLang();
function syncLang(){var l=curLang();if(l!==lastLang){lastLang=l;render()}}
document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('.apclang')){setTimeout(syncLang,60);setTimeout(syncLang,280)}});
window.addEventListener('storage',function(e){if(e&&e.key==='apc-lang')syncLang()});
if(window.MutationObserver){
 new MutationObserver(syncLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
setTimeout(syncLang,250);
setTimeout(syncLang,800);
})();
