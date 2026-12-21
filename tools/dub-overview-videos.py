#!/usr/bin/env python3
"""
APC Design Hub: Trilingual Voiceover Dubber for Existing 16:9 Overview & Hub Intro Videos.

Adds synchronized -16 LUFS neural voiceover + subtle (-22 dB relative) ambient pad to all
6 existing silent 16:9 videos across 3 languages (18 MP4 files total), preserving the original
H.264 video stream losslessly (-c:v copy) and keeping every MP4 <= 5.0 MB.

Unified voices (via tools/tts-helper.py):
  - vi: Minh Triết (VieNeu-TTS · Nam miền Nam · tempo=1.06x)
  - en: en-US-AndrewMultilingualNeural (Edge-TTS · US Male · tempo=1.04x)
  - zh: zh-CN-YunyangNeural (Edge-TTS · 普通话男声 · tempo=1.05x)

Usage (from repo root):
  python tools/dub-overview-videos.py
  python tools/dub-overview-videos.py --only=hub,architecture-design --lang=vi,en,zh
"""
import argparse
import importlib.util
import os
import shutil
import subprocess
import sys
import tempfile


def _load_tts_helper():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tts-helper.py")
    spec = importlib.util.spec_from_file_location("tts_helper", p)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

# Curated chapter-aligned voiceover scripts matching each existing 16:9 video's exact chapters & duration
OVERVIEW_SCRIPTS = {
    "hub": {
        "pattern": "hub/video/intro-{lang}.mp4",
        "bitrate": "64k",
        "channels": "2",
        "scripts": {
            "vi": [
                (0.5, "Chào mừng bạn đến với Trung tâm kiến thức thiết kế APC — tám mươi mốt trang tra cứu quy chuẩn Việt Nam trực quan."),
                (7.5, "Nhóm một: Quy hoạch và khu đất, giúp bạn kiểm tra khoảng lùi, mật độ xây dựng, hệ số FAR và thông gió tự nhiên."),
                (14.0, "Nhóm hai: Kết cấu và kỹ thuật xây dựng, từ móng đơn, sàn phẳng, bố trí cốt thép đến biện pháp thi công."),
                (20.5, "Nhóm ba: Hệ thống cơ điện MEP và phòng cháy chữa cháy, gồm cấp thoát nước, điện, HVAC và điện mặt trời."),
                (27.0, "Nhóm bốn: Thiết kế căn hộ và nhà thấp tầng, tối ưu phòng ngủ, bếp, vệ sinh và tiện ích cư dân."),
                (33.5, "Nhóm năm và sáu: Mặt đứng, vi khí hậu, kiến trúc bền vững cùng vật liệu hoàn thiện và cảnh quan."),
                (40.5, "Nhóm bảy và tám: Công trình thương mại, văn phòng, bệnh viện, trường học, thang máy và thoát nạn."),
                (47.0, "Mọi trang đều đổi ngay ba ngôn ngữ Anh, Việt, Trung. Bấm vào nhóm bạn cần để tra cứu miễn phí ngay hôm nay!"),
            ],
            "en": [
                (0.5, "Welcome to the APC Design Knowledge Hub — eighty-one interactive guides to Vietnamese building codes."),
                (7.5, "Group one covers planning and site layout: building setbacks, plot density, flexible FAR, and natural ventilation."),
                (14.0, "Group two focuses on civil and structural engineering: foundations, flat slabs, rebar detailing, and construction methods."),
                (20.5, "Group three brings together MEP and fire safety: electrical, plumbing, HVAC, smoke control, and solar energy."),
                (27.0, "Group four covers apartments and houses: unit standards, bedrooms, kitchens, bathrooms, and shared amenities."),
                (33.5, "Groups five and six explore facades, thermal envelopes, sustainable design, architectural materials, and landscape."),
                (40.5, "Groups seven and eight cover offices, retail, hospitals, schools, social housing, stairs, elevators, and wayfinding."),
                (47.0, "Every explorer switches seamlessly between English, Vietnamese, and Chinese. Pick your topic and start checking now!"),
            ],
            "zh": [
                (0.5, "欢迎来到 APC 越南建筑设计知识中心，这里汇集了八十一个交互式越南建筑规范速查专题。"),
                (7.5, "第一组涵盖规划与场地：包括建筑退线、建筑密度、弹性容积率以及自然通风与朝向。"),
                (14.0, "第二组聚焦土木与结构工程：覆盖基础设计、无梁楼板、钢筋构造与施工质量控制。"),
                (20.5, "第三组整合机电与消防系统：包含强弱电、给排水、暖通空调、防排烟以及太阳能系统。"),
                (27.0, "第四组面向住宅与公寓设计：详解户型面积标准、卧室、厨房、卫生间与社区配套设施。"),
                (33.5, "第五与第六组介绍建筑立面、热工节能、可持续设计、装饰材料以及景观园林元素。"),
                (40.5, "第七与第八组覆盖办公、商业、医院、学校、保障性住房、疏散楼梯、电梯与导视系统。"),
                (47.0, "所有专题均支持中、英、越三语一键切换。立即选择你需要的板块，高效核对越南规范！"),
            ],
        },
    },
    "architecture-design": {
        "pattern": "architecture-design/video/overview-{lang}.mp4",
        "bitrate": "64k",
        "channels": "2",
        "scripts": {
            "vi": [
                (0.5, "Khám phá trang Thiết kế kiến trúc trên Design Hub — tổng hợp hai mươi chủ đề cốt lõi trong tám tab trực quan."),
                (8.0, "Từ mục lục chủ đề, bạn dễ dàng lọc theo nhóm thiết kế, tìm nhanh điều khoản quy chuẩn và mở ngay trang chuyên sâu."),
                (15.5, "Sơ đồ căn hộ trực quan chỉ rõ từng không gian chức năng, diện tích tối thiểu và tiêu chuẩn thông thoáng theo QCVN 04."),
                (23.5, "Tiếp theo là biểu đồ các mốc chiều cao công trình, cho biết ngay ngưỡng kích hoạt tầng lánh nạn, thang máy chữa cháy và PCCC."),
                (31.5, "Bảng thông số vàng gom gọn các giới hạn quan trọng về khoảng lùi, hành lang, chiều cao thông thủy và chiếu sáng."),
                (39.0, "Công cụ kiểm tra nhanh giúp bạn đối chiếu ngay phương án thiết kế và so sánh quy định riêng giữa Thành phố Hồ Chí Minh và Hà Nội."),
                (47.5, "Mục đối chiếu nguồn tài liệu kiểm chứng từng yêu cầu với QCVN và TCVN hiện hành, giúp bạn tự tin nộp hồ sơ thẩm định."),
                (54.5, "Chuyển đổi linh hoạt ba ngôn ngữ Anh, Việt, Trung và áp dụng ngay cho dự án của bạn trên Design Hub!"),
            ],
            "en": [
                (0.5, "Welcome to the Architecture Design Explorer — twenty essential architectural topics organized across eight interactive tabs."),
                (8.0, "Filter topics by discipline, search any Vietnamese code number, and jump straight into dedicated calculators."),
                (15.5, "The interactive apartment map highlights minimum room dimensions, daylighting, and ventilation rules under QCVN 04."),
                (23.5, "Review key tower height thresholds to see exactly when refuge floors, fire lifts, and stricter fire ratings trigger."),
                (31.5, "The key numbers board summarizes critical limits for setbacks, corridors, clear ceiling heights, and egress widths."),
                (39.0, "Use the quick check tool to verify your layout and compare local regulations between Ho Chi Minh City and Hanoi."),
                (47.5, "Finally, the source check audits every reference against current Vietnamese QCVN and TCVN standards."),
                (54.5, "Switch effortlessly between English, Vietnamese, and Chinese to speed up your architectural design review!"),
            ],
            "zh": [
                (0.5, "欢迎浏览建筑设计专题工具，八个清晰标签页系统整合了二十个核心建筑设计主题。"),
                (8.0, "你可以按专业分组筛选主题、快速检索规范编号，并一键跳转至对应的深度计算工具。"),
                (15.5, "交互式公寓平面图直观标示各功能房间最小尺寸，以及越南 QCVN 04 采光与通风要求。"),
                (23.5, "高层建筑高度阈值图清晰呈现避难层、消防电梯及耐火等级的触发高度节点。"),
                (31.5, "核心指标速览表汇总了退线距离、走廊净宽、层高净空与疏散出口等关键限值。"),
                (39.0, "使用快速核查工具即时校验设计方案，并直接对比胡志明市与河内的地方补充规定。"),
                (47.5, "规范溯源核对表将每项要求与越南现行 QCVN 和 TCVN 逐条比对，降低报建退审风险。"),
                (54.5, "支持中、英、越三语实时切换，立即在 Design Hub 高效推进你的建筑设计！"),
            ],
        },
    },
    "civil-engineering": {
        "pattern": "civil-engineering/video/overview-{lang}.mp4",
        "bitrate": "64k",
        "channels": "2",
        "scripts": {
            "vi": [
                (0.5, "Tổng quan trang Kỹ thuật xây dựng và Kết cấu — mười sáu tab tra cứu trọn bộ thông số kết cấu và an toàn công trình."),
                (8.0, "Bắt đầu từ bảng thông số cốt lõi, bạn nắm ngay cấp công trình, tuổi thọ thiết kế và yêu cầu chịu lửa theo quy chuẩn Việt Nam."),
                (16.0, "Sơ đồ kết cấu chính minh họa trực quan hệ khung, vách lõi cứng, sàn, cột và đường truyền tải trọng từ mái xuống nền đất."),
                (24.0, "Quy trình tám bước thiết kế kết cấu giúp kỹ sư phối hợp nhịp nhàng từ giai đoạn ý tưởng, thiết kế cơ sở đến thẩm định."),
                (32.0, "Tra cứu nhanh phân cấp công trình, tải trọng gió, hoạt tải sàn và giới hạn chuyển vị ngang cho nhà cao tầng."),
                (40.5, "Chuyên mục kết cấu ngầm tổng hợp nguyên tắc thiết kế cọc, móng, tường vây và chống thấm tầng hầm."),
                (48.5, "Kiểm tra nhanh chiều dày sàn, lỗ mở kỹ thuật, hàm lượng cốt thép tối thiểu và cấu tạo cầu thang thoát hiểm."),
                (57.5, "Bảng kiểm tra hồ sơ kết cấu hỗ trợ soát lỗi trước khi nộp thẩm tra, giảm tối đa phát sinh chỉnh sửa khi thi công."),
                (66.5, "Mọi công thức và giới hạn đều dẫn chiếu rõ TCVN 5574, TCVN 2737 và QCVN 06 hiện hành."),
                (74.0, "Đổi nhanh ba ngôn ngữ Anh, Việt, Trung và áp dụng ngay trang Kỹ thuật xây dựng trên Design Hub!"),
            ],
            "en": [
                (0.5, "Welcome to the Civil Engineering Explorer — sixteen structured tabs covering structural design and building safety in Vietnam."),
                (8.0, "Start with key numbers to review building grades, design working life, and fire resistance requirements at a glance."),
                (16.0, "The main structure diagram illustrates frames, shear cores, slabs, columns, and clear load paths down to the soil."),
                (24.0, "Follow the eight-step structural workflow from concept and basic design through technical drawings and appraisal."),
                (32.0, "Check building classification, wind and live loads, and lateral drift limits for mid-rise and high-rise frames."),
                (40.5, "Below-ground chapters cover pile foundations, retaining walls, basement slabs, and waterproofing details."),
                (48.5, "Verify slab thickness ratios, service openings, minimum reinforcement, and escape stair geometry effortlessly."),
                (57.5, "Use the structural audit checklist to catch common drawing mistakes before independent verification and construction."),
                (66.5, "Every threshold links directly to current Vietnamese codes including TCVN 5574, TCVN 2737, and QCVN 06."),
                (74.0, "Switch seamlessly across English, Vietnamese, and Chinese and use this explorer free on Design Hub!"),
            ],
            "zh": [
                (0.5, "欢迎来到土木与结构工程专题，十六个交互标签页完整覆盖越南建筑结构设计与安全规范。"),
                (8.0, "从核心指标入手，一眼掌握越南规范下的建筑等级划分、设计使用年限与耐火极限要求。"),
                (16.0, "主体结构示意图直观展示框架、核心筒剪力墙、楼板与柱网的传力路径。"),
                (24.0, "八步结构设计流程帮助你从方案、初步设计到施工图与审图阶段高效衔接。"),
                (32.0, "快速核对建筑分类、风荷载、楼面活荷载以及高层建筑框架侧移限值。"),
                (40.5, "地下工程板块系统梳理桩基、基础设计、支护墙与地下室防水关键要点。"),
                (48.5, "轻松校验楼板厚跨比、机电穿板开洞、最小配筋率以及疏散楼梯几何尺寸。"),
                (57.5, "借助结构图纸审查清单提前排查常见错漏，大幅减少施工阶段变更返工。"),
                (66.5, "所有限值均清晰标注越南现行 TCVN 5574、TCVN 2737 与 QCVN 06 条款依据。"),
                (74.0, "支持中、英、越三语一键切换，立即在 Design Hub 免费使用土木结构速查工具！"),
            ],
        },
    },
    "design-research": {
        "pattern": "design-research/video/overview-{lang}.mp4",
        "bitrate": "40k",
        "channels": "1",
        "scripts": {
            "vi": [
                (1.0, "Chào mừng bạn đến với hướng dẫn Nghiên cứu thiết kế nhà thấp tầng — hành trình trọn vòng đời dự án từ khảo sát đến vận hành."),
                (16.0, "Chương một: Nghiên cứu hiện trạng và định vị dự án. Xác định rõ nhu cầu người ở, pháp lý khu đất, giao thông tiếp cận và khí hậu địa phương."),
                (34.0, "Kiểm tra sớm ranh đất, chỉ giới xây dựng, hướng nắng gió và hạ tầng kỹ thuật xung quanh để tránh rủi ro điều chỉnh quy hoạch về sau."),
                (52.0, "Chương hai: Lập kế hoạch thiết kế và phương án mặt bằng. Tổ chức giao thông đối nội hợp lý, tách bạch không gian sinh hoạt chung và khu vực riêng tư."),
                (72.0, "Tối ưu chiếu sáng tự nhiên, thông gió xuyên phòng, tỷ lệ cây xanh và sân vườn nhằm nâng cao chất lượng sống và tiết kiệm năng lượng."),
                (92.0, "Chương ba: Hồ sơ xin phép và thẩm định. Đối chiếu đầy đủ mật độ xây dựng, khoảng lùi, chiều cao tầng và phòng cháy chữa cháy theo quy chuẩn hiện hành."),
                (112.0, "Chương bốn: Triển khai thi công và kiểm soát chất lượng. Quản lý chặt vật liệu đầu vào, nghiệm thu từng hạng mục kết cấu, cơ điện và hoàn thiện."),
                (132.0, "Chương năm và sáu: Nghiệm thu bàn giao và vận hành bền vững. Lập hồ sơ hoàn công đầy đủ, hướng dẫn bảo trì định kỳ hệ thống điện nước và chống thấm."),
                (152.0, "Chương cuối: Bài học kinh nghiệm thực tế giúp chủ đầu tư và kiến trúc sư chốt phương án chuẩn ngay từ đầu. Khám phá chi tiết từng mục trên Design Hub!"),
            ],
            "en": [
                (1.0, "Welcome to Low-Rise Design Research — a complete lifecycle guide from initial site study to long-term building operation."),
                (16.0, "Chapter one covers site and user research: defining occupant needs, legal plot boundaries, road access, and local microclimate."),
                (34.0, "Verify setback lines, sun path, prevailing winds, and utility connections early to prevent costly redesigns later."),
                (52.0, "Chapter two focuses on the design plan: organizing clear circulation, separating public living spaces from private rooms, and balancing proportions."),
                (72.0, "Maximize natural daylight, cross-ventilation, green courtyards, and shading overhangs to lower cooling loads and boost comfort."),
                (92.0, "Chapter three walks through permit approval: checking building density, height limits, setbacks, and fire safety against Vietnam QCVN codes."),
                (112.0, "Chapter four addresses construction execution and quality control: coordinating structural, MEP, and finishing inspections on site."),
                (132.0, "Chapters five and six cover commissioning, handover, and building operation — complete as-built documentation and preventive maintenance schedules."),
                (152.0, "Finally, review real-world lessons learned so architects and owners make sharper decisions from day one. Explore every chapter on Design Hub!"),
            ],
            "zh": [
                (1.0, "欢迎观看低层住宅设计研究全流程指南，带你从前期调研一路走完设计、报建、施工与运维全周期。"),
                (16.0, "第一章聚焦场地与需求研究：明确居住者功能需求、地块红线法务条件、道路衔接与局部微气候。"),
                (34.0, "尽早核查建筑退线、日照朝向、主导风向及市政管网接口，避免后期出现返工修改。"),
                (52.0, "第二章进入设计规划与平面布局：合理组织动静分区、优化交通流线，并平衡立面比例与空间尺度。"),
                (72.0, "充分利用自然采光、穿堂通风、庭院绿化与遮阳挑檐，显著提升居住舒适度并降低空调能耗。"),
                (92.0, "第三章梳理报建与审批要点：严格对照越南现行规范核对建筑密度、退线、限高与消防条款。"),
                (112.0, "第四章关注施工落地与质量管控：统筹土建、机电与精装各节点隐蔽验收，确保图纸精准还原。"),
                (132.0, "第五与第六章涵盖竣工移交与长期运营：完善竣工资料归档，建立机电与防水定期维护计划。"),
                (152.0, "最后总结一线项目实战经验，帮助业主与建筑师从第一步就做出正确决策。立即在 Design Hub 深入浏览！"),
            ],
        },
    },
    "highrise": {
        "pattern": "highrise/video/overview-{lang}.mp4",
        "bitrate": "64k",
        "channels": "2",
        "scripts": {
            "vi": [
                (1.0, "Chào mừng bạn đến với hướng dẫn toàn diện về Nhà ở cao tầng — tám chương xuyên suốt từ chuẩn bị dự án đến vận hành tòa tháp."),
                (18.0, "Chương một: Tổ chức dự án và khung pháp lý. Xác định rõ mục tiêu đầu tư, cơ cấu căn hộ, tiêu chuẩn chất lượng và kế hoạch phối hợp các bộ môn."),
                (40.0, "Chương hai: Khu đất và quy hoạch tổng mặt bằng. Phân tích hướng nắng gió, lối tiếp cận xe chữa cháy, khoảng lùi công trình và không gian cảnh quan."),
                (64.0, "Chương ba: Ngân sách và hiệu quả khai thác. Cân đối tỷ lệ diện tích sàn thương phẩm, hệ số sử dụng đất FAR và chi phí vòng đời tòa nhà."),
                (88.0, "Chương bốn: Thiết kế kiến trúc, kết cấu và cơ điện. Tối ưu lõi thang máy, hành lang thông thoáng, căn hộ vuông vức, tầng lánh nạn và PCCC theo QCVN 04 và 06."),
                (114.0, "Chương năm: Thi công và kiểm soát chất lượng. Quản lý an toàn tầng hầm sâu, bê tông cốt thép, mặt dựng và tích hợp kiểm thử hệ thống MEP."),
                (138.0, "Chương sáu: Nghiệm thu và bàn giao cư dân. Hoàn tất nghiệm thu PCCC, chạy thử liên động thang máy, báo cháy và bàn giao căn hộ đúng chuẩn."),
                (160.0, "Chương bảy và tám: Bảo trì và vận hành thông minh. Quản lý thiết bị tiết kiệm năng lượng, an ninh ra vào và trải nghiệm sống tiện nghi lâu dài."),
                (180.0, "Khám phá đầy đủ sơ đồ tương tác và checklist nhà ở cao tầng bằng cả ba ngôn ngữ ngay trên Design Hub!"),
            ],
            "en": [
                (1.0, "Welcome to the High-Rise Residential Explorer — eight comprehensive chapters taking an apartment tower from initial setup to daily operation."),
                (18.0, "Chapter one covers project setup: aligning investment goals, unit mix, quality targets, and multidisciplinary design coordination."),
                (40.0, "Chapter two examines land and site planning: microclimate orientation, fire-truck access roads, setbacks, and shared open space."),
                (64.0, "Chapter three addresses budget and feasibility: optimizing sellable floor efficiency, flexible FAR limits, and lifecycle cost performance."),
                (88.0, "Chapter four dives into integrated design: efficient elevator cores, well-lit corridors, livable apartment plans, refuge floors, and QCVN 04 and 06 compliance."),
                (114.0, "Chapter five covers construction and QA/QC: deep basement excavation, structural frames, facade installation, and MEP commissioning."),
                (138.0, "Chapter six guides testing and handover: passing fire safety acceptance, integrated life-safety tests, and smooth resident move-in."),
                (160.0, "Chapters seven and eight focus on preventive maintenance and smart building operation — reliable security, energy savings, and lasting comfort."),
                (180.0, "Explore the interactive tower diagrams and Vietnamese code checklists in English, Vietnamese, and Chinese on Design Hub!"),
            ],
            "zh": [
                (1.0, "欢迎观看高层住宅建筑全周期导览，八大章节带你从项目立项一路梳理至大厦日常运营。"),
                (18.0, "第一章聚焦项目筹备：明确投资定位、户型配比、品质标准以及建筑、结构与机电多专业协同机制。"),
                (40.0, "第二章剖析用地与总图规划：把控日照通风朝向、消防车道与登高操作场地、退线距离及社区景观。"),
                (64.0, "第三章探讨预算与可行性：平衡可售面积得房率、容积率指标与建筑全生命周期建造成本。"),
                (88.0, "第四章深入综合设计：优化电梯核心筒、采光走廊、方正户型、避难层设置，并全面满足越南 QCVN 04 与 06 规范。"),
                (114.0, "第五章覆盖施工与质量管控：紧盯深基坑、主体结构、幕墙安装与机电系统联合调试。"),
                (138.0, "第六章梳理验收与交付：完成消防专项验收、电梯与报警系统联动测试以及住户高标准交房。"),
                (160.0, "第七与第八章面向维护与智慧运营：通过预防性维保、节能监控与智能安防持续提升居住体验。"),
                (180.0, "立即在 Design Hub 交互浏览高层住宅分层图解与三语越南规范核对清单！"),
            ],
        },
    },
    "mep-fbp-system": {
        "pattern": "mep-fbp-system/video/overview-{lang}.mp4",
        "bitrate": "64k",
        "channels": "2",
        "scripts": {
            "vi": [
                (0.5, "Tổng quan trang Tiêu chí kỹ thuật chung MEP và PCCC — nắm trọn hệ thống cơ điện tòa nhà cao tầng chỉ trong một phút."),
                (8.5, "Bắt đầu với sáu con số cốt lõi và quy trình thiết kế MEP chuẩn, giúp định hình ngay không gian phòng kỹ thuật và trục đứng."),
                (16.5, "Sơ đồ cây hệ thống phân tách rõ các nhánh chính: cấp điện, máy phát dự phòng, cấp thoát nước, điều hòa thông gió và chữa cháy."),
                (25.0, "Kiểm tra nhanh sơ đồ một sợi cấp điện, bộ chuyển nguồn tự động ATS và dùng công cụ ước tính công suất trạm biến áp trực tiếp."),
                (33.5, "Chuyên mục PCCC và cấp nước minh họa rõ nguyên tắc tách bể nước chữa cháy dự trữ bên dưới nước sinh hoạt hằng ngày."),
                (41.5, "Bố trí khoa học phòng viễn thông MDF, trục điện nhẹ tách riêng cáp động lực, phòng rác chống cháy và cụm thang máy chữa cháy."),
                (50.5, "Mọi thông số đều dẫn chiếu theo QCVN 06, TCVN 3890 và quy chuẩn điện nước Việt Nam. Dùng ngay miễn phí trên Design Hub!"),
            ],
            "en": [
                (0.5, "Welcome to the MEP and FBP Master Spec Explorer — a one-minute tour of every essential building service in a high-rise tower."),
                (8.5, "Start with six core numbers and the MEP design workflow to reserve plant rooms and vertical shafts early."),
                (16.5, "The system tree maps out main and life-safety branches: power, standby generators, water supply, HVAC, and fire protection."),
                (25.0, "Review single-line power schemes, automatic transfer switches, and estimate transformer and generator loads with the live sizer."),
                (33.5, "Fire and plumbing diagrams clearly show how dedicated fire water reserves stay protected below daily domestic supply."),
                (41.5, "Check telecom riser separation, fire-rated garbage rooms, and dedicated firefighters lifts with protected lobbies."),
                (50.5, "Every requirement references Vietnam QCVN 06, TCVN 3890, and MEP codes. Switch EN, VI, or ZH and explore free on Design Hub!"),
            ],
            "zh": [
                (0.5, "欢迎浏览机电与消防总规范专题，一分钟速览高层建筑全套机电与生命安全系统要点。"),
                (8.5, "先看六项核心指标与机电设计流程，在方案阶段提前锁定设备机房与竖向管井空间。"),
                (16.5, "系统树状图清晰划分供配电、备用发电机、给排水、暖通空调以及消防灭火各大子系统。"),
                (25.0, "查看供配电单线图与双电源自动切换逻辑，并直接使用在线估算器测算变压器与发电机容量。"),
                (33.5, "消防与给水示意图直观展示生活用水与消防储水如何分层隔离，确保应急水量万无一失。"),
                (41.5, "同时核对弱电强电桥架分离、耐火垃圾房布局以及带独立前室的消防电梯设计要求。"),
                (50.5, "全页对照越南 QCVN 06 与 TCVN 3890 规范，支持三语一键切换，马上在 Design Hub 体验！"),
            ],
        },
    },
}


def dub_one(th_mod, slug, lang, cfg):
    rel_mp4 = cfg["pattern"].format(lang=lang)
    mp4_path = os.path.join(ROOT, rel_mp4.replace("/", os.sep))
    if not os.path.exists(mp4_path):
        print(f"[dub-overview] SKIP missing {rel_mp4}")
        return None

    vid_dur = th_mod.probe_duration(mp4_path)
    lines = cfg["scripts"][lang]
    lg, eng, eff_voice, eff_tempo = th_mod.resolve_config(lang, "auto", "", None)
    print(f"[dub-overview] Dubbing {rel_mp4} ({vid_dur:.2f}s) | lang={lg} engine={eng} voice='{eff_voice}' tempo={eff_tempo:.2f}x")

    with tempfile.TemporaryDirectory(prefix=f"apc-dub-{slug}-{lang}-") as wd:
        placed = []
        for i, (start_t, text) in enumerate(lines):
            next_start = lines[i + 1][0] if i + 1 < len(lines) else (vid_dur - 0.6)
            max_slot = max(2.2, next_start - start_t - 0.28)
            raw_base = os.path.join(wd, f"c{i}_raw")
            wav_p = os.path.join(wd, f"c{i}.wav")
            th_mod.synth_line(text, raw_base, wav_p, lg, eng, eff_voice, eff_tempo)
            dur = th_mod.probe_duration(wav_p)
            if dur > max_slot:
                fit_wav = os.path.join(wd, f"c{i}_fit.wav")
                ratio = min(1.32, dur / max_slot)
                subprocess.run(
                    [th_mod.FFMPEG, "-y", "-i", wav_p, "-af", f"atempo={ratio:.4f}", "-ar", "44100", "-ac", "2", fit_wav],
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
                )
                wav_p = fit_wav
                dur = th_mod.probe_duration(wav_p)
            # Ensure no overlap with previous clip
            actual_start = start_t
            if placed and actual_start < placed[-1][1] + 0.15:
                actual_start = min(vid_dur - dur - 0.3, placed[-1][1] + 0.15)
            actual_start = max(0.2, actual_start)
            placed.append((wav_p, actual_start + dur, actual_start))

        ambient_wav = os.path.join(wd, "ambient.wav")
        th_mod.generate_ambient_wav(ambient_wav, vid_dur)

        mix_m4a = os.path.join(wd, "audio.m4a")
        cmd = [th_mod.FFMPEG, "-y", "-i", ambient_wav]
        for wav_p, _, _ in placed:
            cmd.extend(["-i", wav_p])

        filter_parts = [f"[0:a]volume=0.10,atrim=0:{vid_dur:.2f}[bg]"]
        labels = ["[bg]"]
        for i, (_, _, st) in enumerate(placed):
            dms = int(round(st * 1000))
            filter_parts.append(f"[{i+1}:a]volume=1.00,adelay={dms}|{dms}[v{i}]")
            labels.append(f"[v{i}]")
        filter_parts.append(
            "".join(labels)
            + f"amix=inputs={len(labels)}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[out]"
        )

        cmd.extend([
            "-filter_complex", ";".join(filter_parts),
            "-map", "[out]",
            "-c:a", "aac",
            "-b:a", cfg["bitrate"],
            "-ac", cfg["channels"],
            "-t", f"{vid_dur:.2f}",
            mix_m4a,
        ])
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="ignore")
        if res.returncode != 0:
            raise RuntimeError(f"Audio mix failed for {rel_mp4}:\n{res.stderr[-800:]}")

        out_tmp = os.path.join(wd, "muxed.mp4")
        mux = subprocess.run(
            [
                th_mod.FFMPEG, "-y",
                "-i", mp4_path,
                "-i", mix_m4a,
                "-map", "0:v:0",
                "-map", "1:a:0",
                "-c:v", "copy",
                "-c:a", "copy",
                "-movflags", "+faststart",
                "-shortest",
                out_tmp,
            ],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="ignore",
        )
        if mux.returncode != 0:
            raise RuntimeError(f"Mux failed for {rel_mp4}:\n{mux.stderr[-800:]}")

        shutil.copy2(out_tmp, mp4_path)
        sz = os.path.getsize(mp4_path) / (1024 * 1024)
        print(f"[dub-overview] DONE {rel_mp4} ({vid_dur:.2f}s, {sz:.2f} MB, voice='{eff_voice}')")
        return {"rel": rel_mp4, "sizeMB": round(sz, 2), "voice": eff_voice, "engine": eng}


def main():
    parser = argparse.ArgumentParser(description="Dub all 6 existing 16:9 overview videos in VI/EN/ZH")
    parser.add_argument("--only", default="", help="Comma-separated slugs (default: all 6)")
    parser.add_argument("--lang", default="vi,en,zh", help="Comma-separated langs (default: vi,en,zh)")
    args = parser.parse_args()

    th_mod = _load_tts_helper()
    slugs = [s.strip() for s in args.only.split(",") if s.strip()] if args.only else list(OVERVIEW_SCRIPTS.keys())
    langs = [l.strip() for l in args.lang.split(",") if l.strip() in ("vi", "en", "zh")]

    results = []
    for slug in slugs:
        cfg = OVERVIEW_SCRIPTS.get(slug)
        if not cfg:
            print(f"[dub-overview] Unknown slug: {slug}")
            continue
        for lg in langs:
            r = dub_one(th_mod, slug, lg, cfg)
            if r:
                results.append(r)

    print(f"\n=== DUBBED {len(results)} OVERVIEW VIDEOS SUCCESSFULLY ===")


if __name__ == "__main__":
    main()
