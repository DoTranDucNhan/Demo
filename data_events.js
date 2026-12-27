/* ==========================================================================
   PHẦN 3b: KHOA KỸ, SỰ KIỆN LỊCH SỬ, TẤU CHƯƠNG TRIỀU ĐÌNH, NHIỆM VỤ & TÊN NGẪU NHIÊN
   ========================================================================== */

/* Cây Khoa Kỹ Quốc Gia (4 Nhánh x 4 Cấp = 16 Quốc Sách) */
const TECH_TREE_DATA = [
  {
    id: "agri_1",
    branch: "Nông Thương",
    name: "Đồn Điền Chế",
    cost: 80,
    req: null,
    bonus: { foodRate: 0.18 },
    desc: "Tổ chức quân dân khẩn hoang đồn điền, sản lượng Lương thực toàn quốc +18%."
  },
  {
    id: "agri_2",
    branch: "Nông Thương",
    name: "Thủy Lợi Đô Giang",
    cost: 160,
    req: "agri_1",
    bonus: { foodRate: 0.22, disasterResist: 0.35 },
    desc: "Đắp đê đào kênh tưới tiêu, sản lượng Lương thực +22% và giảm 35% thiệt hại lũ lụt."
  },
  {
    id: "agri_3",
    branch: "Nông Thương",
    name: "Quan Diêm Thiết Ty",
    cost: 260,
    req: "agri_2",
    bonus: { goldRate: 0.25 },
    desc: "Nhà nước quản lý muối sắt và tuyến buôn 13 Châu, thu nhập Ngân lượng +25%."
  },
  {
    id: "agri_4",
    branch: "Nông Thương",
    name: "Mộc Ngưu Lưu Mã",
    cost: 400,
    req: "agri_3",
    bonus: { supplySave: 0.35 },
    desc: "Xe vận lương cơ quan tinh xảo, giảm 35% tiêu hao lương thảo khi đại quân viễn chinh."
  },

  {
    id: "mil_1",
    branch: "Binh Chế",
    name: "Tinh Giáp Bách Luyện",
    cost: 90,
    req: null,
    bonus: { infPower: 0.15 },
    desc: "Rèn giáp thép trăm lần tôi lửa, sức chiến đấu Bộ binh & thủ thành +15%."
  },
  {
    id: "mil_2",
    branch: "Binh Chế",
    name: "Tây Lương Mã Khải",
    cost: 180,
    req: "mil_1",
    bonus: { cavPower: 0.2 },
    desc: "Trang bị giáp ngựa và bàn đạp sắt, sức xung kích Kỵ binh +20%."
  },
  {
    id: "mil_3",
    branch: "Binh Chế",
    name: "Nguyên Nhung Liên Nỗ",
    cost: 280,
    req: "mil_2",
    bonus: { arcPower: 0.22 },
    desc: "Nỏ bắn tên liên hoàn mười mũi một lúc, uy lực Cung binh +22%."
  },
  {
    id: "mil_4",
    branch: "Binh Chế",
    name: "Lâu Thuyền Đại Hạm",
    cost: 420,
    req: "mil_3",
    bonus: { navPower: 0.28, siegePower: 0.25 },
    desc: "Đóng chiến hạm nhiều tầng và máy bắn đá Phát Thạch Xa (+28% Thủy quân, +25% Công thành)."
  },

  {
    id: "strat_1",
    branch: "Mưu Lược",
    name: "Tế Tác Mật Võng",
    cost: 85,
    req: null,
    bonus: { spyBonus: 0.2 },
    desc: "Thiết lập mạng lưới mật thám khắp các châu, tỷ lệ gián điệp thành công +20%."
  },
  {
    id: "strat_2",
    branch: "Mưu Lược",
    name: "Hỏa Dầu Lưu Huỳnh",
    cost: 175,
    req: "strat_1",
    bonus: { firePower: 0.25 },
    desc: "Tinh chế dầu lửa và tên tẩm diêm tiêu, sát thương chiến thuật Hỏa công +25%."
  },
  {
    id: "strat_3",
    branch: "Mưu Lược",
    name: "Chiêu Hiền Quán",
    cost: 270,
    req: "strat_2",
    bonus: { recruitBonus: 0.22 },
    desc: "Dựng đài chiêu hiền đãi sĩ như Đồng Tước Đài, tỷ lệ thuyết phục danh tướng +22%."
  },
  {
    id: "strat_4",
    branch: "Mưu Lược",
    name: "Bát Trận Kỳ Môn",
    cost: 420,
    req: "strat_3",
    bonus: { ambushPower: 0.28, moraleMax: 15 },
    desc: "Trận đồ biến hóa khôn lường, Phục kích +28% và giới hạn Sĩ khí toàn quân +15."
  },

  {
    id: "emp_1",
    branch: "Đế Đạo",
    name: "Thái Học Viện",
    cost: 95,
    req: null,
    bonus: { techRate: 0.25, childExp: 0.3 },
    desc: "Mở trường Thái Học bồi dưỡng nhân tài, điểm Khoa kỹ +25% và con cái học tập nhanh +30%."
  },
  {
    id: "emp_2",
    branch: "Đế Đạo",
    name: "Cửu Phẩm Tuyển Quan",
    cost: 190,
    req: "emp_1",
    bonus: { autoGovEff: 0.25, loyaltyBase: 5 },
    desc: "Chuẩn hóa quan chế, hiệu suất Ủy nhiệm Thái thú +25% và Trung thành toàn triều +5."
  },
  {
    id: "emp_3",
    branch: "Đế Đạo",
    name: "Thái Y Thái Thường Tự",
    cost: 300,
    req: "emp_2",
    bonus: { lifespanAll: 4 },
    desc: "Lập viện Thái Y chăm sóc hoàng tộc và bá quan, thọ mệnh toàn bộ tướng phe ta +4 năm."
  },
  {
    id: "emp_4",
    branch: "Đế Đạo",
    name: "Thiên Mệnh Đại Thống",
    cost: 480,
    req: "emp_3",
    bonus: { prestigeGain: 0.35, surrenderBonus: 0.25 },
    desc: "Uy đức vang dội bốn biển, điểm Uy danh tăng +35% và chư hầu dễ dàng xin quy hàng."
  }
];

/* Chuỗi Sự Kiện Lịch Sử Bám Sát Dòng Thời Gian Từ Năm 189 */
const HISTORICAL_EVENTS_DATA = [
  {
    id: "ev_189_dongtrac",
    year: 189,
    month: 4,
    title: "Đổng Trác Chuyên Quyền Phế Lập Tại Lạc Dương",
    desc: "Mùa hạ năm 189, Đổng Trác ỷ thế thiết kỵ Tây Lương phế truất Hán Thiếu Đế, lập Trần Lưu Vương Lưu Hiệp lên ngôi (Hán Hiến Đế). Trăm quan kinh hãi, hào kiệt bốn phương sục sôi phẫn nộ.",
    choices: [
      { label: "Khảng khái thề dẹp loạn tặc, cứu muôn dân (+35 Uy danh, +5 Mị lực)", effect: { prestige: 35, cha: 5 } },
      { label: "Âm thầm tích trữ tài lực chờ thời cơ (+150 Vàng, +3 Trí tuệ)", effect: { gold: 150, int: 3 } }
    ]
  },
  {
    id: "ev_190_coalition",
    year: 190,
    month: 2,
    title: "Hịch Văn Thảo Đổng — Mười Tám Lộ Chư Hầu Hội Minh",
    desc: "Tào Tháo phát hịch văn đi khắp 13 Châu, tôn Viên Thiệu làm Minh chủ hội quân trước ải Hổ Lao Quan cùng chinh phạt Đổng Trác. Hoa Hùng và Lữ Bố liên tiếp ra trận khiêu chiến!",
    choices: [
      { label: "Hưởng ứng nghĩa quân thảo tặc (+60 Uy danh, +30 Thân binh, +3 Võ lực)", effect: { prestige: 60, troops: 30, war: 3 } },
      { label: "Tận dụng chiến sự buôn vận lương thảo kiếm lời (+260 Vàng, +120 Lương)", effect: { gold: 260, food: 120 } }
    ]
  },
  {
    id: "ev_191_seal",
    year: 191,
    month: 3,
    title: "Đổng Trác Thiêu Hủy Lạc Dương — Ngọc Tỷ Truyền Quốc Xuất Hiện!",
    desc: "Sau khi Đổng Trác buộc triều đình rời Lạc Dương, Ngọc Tỷ được cho là rơi vào tay Tôn Kiên trong chiến dịch tại Kinh Châu. Tôn Kiên tử trận năm 191; tới đầu 196, báu vật đang nằm trong tay Tôn Sách.",
    worldAction: "spawn_imperial_seal",
    choices: [
      { label: "Cử người dò la tung tích Ngọc Tỷ (+45 Uy danh, +30 Khoa kỹ)", effect: { prestige: 45, tech: 30 } },
      {
        label: "Cứu giúp lưu dân Lạc Dương chạy loạn (-80 Lương, +70 Uy danh, +40 Thân binh)",
        effect: { food: -80, prestige: 70, troops: 40 }
      }
    ]
  },
  {
    id: "ev_192_diaochan",
    year: 192,
    month: 5,
    title: "Mỹ Nhân Liên Hoàn Kế — Lữ Bố Tru Sát Đổng Trác",
    desc: "Tư đồ Vương Doãn cùng tuyệt sắc Điêu Thuyền thi hành Liên Hoàn Kế tại Trường An. Lữ Bố vì hồng nhan vung Phương Thiên Họa Kích đâm chết Đổng Trác ở cửa Bắc Dịch, cục diện Quan Trung đại biến!",
    worldAction: "fall_of_dong_trac",
    choices: [{ label: "Thời thế xoay vần, chuẩn bị chiêu nạp cựu bộ Tây Lương (+50 Uy danh)", effect: { prestige: 50 } }]
  },
  {
    id: "ev_196_lubu_xiapi",
    year: 196,
    month: 9,
    title: "Lữ Bố Chiếm Hạ Bì — Lưu Bị Lùi Về Tiểu Bái",
    desc: "Trong lúc Lưu Bị giao chiến với Viên Thuật, biến động ở Hạ Bì mở đường cho Lữ Bố chiếm thành và cắt đứt quyền kiểm soát Từ Châu của Lưu Bị. Lưu Bị phải lui về Tiểu Bái, mở đầu thế giằng co mới ở miền đông.",
    worldAction: "lu_bu_seizes_xiapi",
    choices: [
      { label: "Củng cố thành trì, giữ quân chờ thời (+40 Uy danh, +100 Lương)", effect: { prestige: 40, food: 100 } },
      { label: "Điều quân cứu viện Tiểu Bái (+30 Thân binh, +3 Thống soái)", effect: { troops: 30, lead: 3 } }
    ]
  },
  {
    id: "ev_196_xuchang",
    year: 196,
    month: 10,
    title: "Nghênh Thiên Tử Về Hứa Xương",
    desc: "Sau khi đưa Hán Hiến Đế rời Lạc Dương đổ nát, Tào Tháo dời triều đình về Hứa Xương vào cuối năm Kiến An thứ nhất. Từ đây, ông nắm danh nghĩa triều đình để ban chiếu lệnh chư hầu.",
    worldAction: "court_moves_to_xuchang",
    choices: [
      { label: "Ủng hộ triều đình, củng cố chính danh (+50 Khoa kỹ, +200 Lương)", effect: { tech: 50, food: 200 } },
      { label: "Giữ khoảng cách, âm thầm tích lũy thế lực (+65 Uy danh)", effect: { prestige: 65 } }
    ]
  },
  {
    id: "ev_200_guandu",
    year: 200,
    month: 9,
    title: "Đại Chiến Quan Độ — Lửa Cháy Ô Sào",
    desc: "Bắc phương nổ ra trận quyết chiến lịch sử giữa Viên Thiệu và Tào Tháo dọc bờ Hoàng Hà. Kho lương Ô Sào bốc cháy ngút trời, cán cân quyền lực Hà Bắc rung chuyển dữ dội.",
    choices: [
      { label: "Nghiên cứu chiến lệ dĩ thiểu thắng đa (+4 Thống soái, +60 Khoa kỹ)", effect: { lead: 4, tech: 60 } },
      { label: "Tăng cường bảo vệ kho lương và tuyển tinh binh (+300 Lương, +50 Uy danh)", effect: { food: 300, prestige: 50 } }
    ]
  },
  {
    id: "ev_207_longzhong",
    year: 207,
    month: 1,
    title: "Ngọa Long Xuất Sơn — Long Trung Đối Sách",
    desc: "Tại thảo lư Long Trung xứ Kinh Châu, bậc kỳ tài Gia Cát Lượng (Khổng Minh) chính thức bước ra thế sự. Danh sĩ khắp thiên hạ truyền tụng bài Long Trung Đối phân định giang sơn ba phần!",
    choices: [{ label: "Trọng vọng hiền tài, mở rộng cửa đón mưu sĩ (+60 Uy danh, +4 Mị lực)", effect: { prestige: 60, cha: 4 } }]
  },
  {
    id: "ev_208_chibi",
    year: 208,
    month: 11,
    title: "Gió Đông Xích Bích — Hỏa Thiêu Chiến Thuyền",
    desc: "Mùa đông năm Kiến An thứ 13, trên mặt sông Trường Giang cuồn cuộn sóng vỗ, ngọn gió Đông nổi lên giữa đêm sương mù. Lửa đỏ rực trời Xích Bích mở ra thời đại chân vạc hùng cứ!",
    choices: [{ label: "Chú trọng luyện tập Thủy quân và Hỏa kế (+80 Khoa kỹ, +60 Uy danh)", effect: { tech: 80, prestige: 60 } }]
  },
  {
    id: "ev_219_hanzhong",
    year: 219,
    month: 7,
    title: "Phong Vân Hán Trung — Kỷ Nguyên Chư Vương",
    desc: "Sau hàng loạt đại chiến giành giật cửa ngõ Định Quân Sơn và Tương Phàn, các đại chư hầu lần lượt tiến phong tước Vương, chuẩn bị cho bước cuối cùng tranh đoạt ngôi vị Cửu Ngũ Chí Tôn.",
    choices: [{ label: "Hướng tới đại nghiệp thống nhất 13 Châu! (+100 Uy danh, +60 Khoa kỹ)", effect: { prestige: 100, tech: 60 } }]
  }
];

/* Tấu Chương Triều Chính & Biến Cố Ngẫu Nhiên Theo Mùa */
const COURT_MEMORIALS_DATA = [
  {
    id: "mem_flood",
    season: "summer",
    title: "🌊 Tấu Chương Khẩn: Mưa Lớn Vỡ Đê Vùng Sông",
    desc: "Mưa lớn kéo dài suốt mùa Hạ khiến nước sông dâng cao ngập lụt ruộng đồng tại một số quận huyện, bách tính kêu cứu.",
    choices: [
      {
        label: "Mở kho lương và ngân khố đắp đê cứu dân (-220 Vàng, -250 Lương, +12 Dân tâm, +35 Uy danh)",
        effect: { gold: -220, food: -250, order: 12, prestige: 35 }
      },
      { label: "Huy động dân phu tự khắc phục (+0 chi phí, -10 Dân tâm)", effect: { order: -10 } }
    ]
  },
  {
    id: "mem_plague",
    season: "summer",
    title: "⚕️ Tấu Chương Khẩn: Dịch Bệnh Mùa Hạ Lan Rộng",
    desc: "Thời tiết oi bức ẩm thấp làm phát sinh ôn dịch trong dân gian và doanh trại.",
    choices: [
      {
        label: "Mời danh y lập trạm phát thuốc miễn phí (-200 Vàng, +10 Dân tâm, +25 Khoa kỹ)",
        effect: { gold: -200, order: 10, tech: 25 }
      },
      { label: "Phong tỏa cổng thành chờ dịch tự lui (-8 Dân tâm, -5% quân đồn trú)", effect: { order: -8, troopLossPct: 0.05 } }
    ]
  },
  {
    id: "mem_harvest",
    season: "autumn",
    title: "🌾 Tin Mừng Vụ Thu: Lúa Chín Đầy Đồng",
    desc: "Mùa Thu mưa thuận gió hòa, lúa mạch trĩu bông khắp các Nông điền trên lãnh thổ!",
    choices: [
      { label: "Thu nạp vào kho quân lương dự trữ (+480 Lương thảo)", effect: { food: 480 } },
      {
        label: "Miễn giảm một phần tô thuế cho bách tính (+220 Lương thảo, +10 Dân tâm, +25 Uy danh)",
        effect: { food: 220, order: 10, prestige: 25 }
      }
    ]
  },
  {
    id: "mem_caravan",
    season: "any",
    title: "🐪 Thương Đoàn Tây Vực Ghé Thăm",
    desc: "Một đoàn lạc đà chở đầy kỳ trân dị bảo, chiến mã và bí kíp từ Tây Vực xin phép thông thương tại thành của ngài.",
    choices: [
      { label: "Đãi tiệc trọng thể và thu thuế thông thương (+280 Vàng, +20 Khoa kỹ)", effect: { gold: 280, tech: 20 } },
      { label: "Dùng 450 Vàng mua lại bảo vật hiếm trong đoàn!", effect: { gold: -450, randomTreasure: true } }
    ]
  },
  {
    id: "mem_corrupt",
    season: "any",
    title: "⚖️ Ngự Sử Đàn Hặc: Quan Lại Địa Phương Tham Nhũng",
    desc: "Mật báo phát hiện một viên quan coi kho lén biển thủ quân lương và sách nhiễu thương nhân.",
    choices: [
      {
        label: "Trảm lập quyết, tịch biên tài sản sung công (+240 Vàng, +10 Dân tâm, +20 Uy danh)",
        effect: { gold: 240, order: 10, prestige: 20 }
      },
      { label: "Phạt bổng lộc cảnh cáo để giữ hòa khí (+80 Vàng, -4 Dân tâm)", effect: { gold: 80, order: -4 } }
    ]
  },
  {
    id: "mem_hermit",
    season: "spring",
    title: "🎋 Ẩn Sĩ Sơn Lâm Hiến Sách Trị Quốc",
    desc: "Tiết xuân ấm áp, một vị lão nho ẩn cư trên núi cảm mến danh tiếng của ngài nên tìm đến đàm đạo thế sự suốt ba ngày đêm.",
    choices: [
      { label: "Lắng nghe chỉ giáo và ban lễ hậu tạ (-100 Vàng, +55 Khoa kỹ, +3 Chính trị)", effect: { gold: -100, tech: 55, pol: 3 } },
      { label: "Đàm luận binh cơ chiến trận (+40 Khoa kỹ, +3 Thống soái)", effect: { tech: 40, lead: 3 } }
    ]
  },
  {
    id: "mem_winter_snow",
    season: "winter",
    title: "❄️ Tuyết Lớn Mùa Đông Phủ Trắng Biên Ải",
    desc: "Gió bấc gào thét, tuyết rơi dày ba thước khiến tướng sĩ canh giữ tường thành rét buốt.",
    choices: [
      {
        label: "Ban phát áo bông và rượu nóng cho toàn quân (-160 Vàng, +12 Sĩ khí & Dân tâm, +25 Uy danh)",
        effect: { gold: -160, order: 12, prestige: 25 }
      },
      { label: "Tiết kiệm ngân khố qua mùa đông (-6 Dân tâm)", effect: { order: -6 } }
    ]
  }
];

/* 8 Nhiệm Vụ Kiếm Sống & Tích Lũy Ở Giai Đoạn 1 (Quan Phủ & Tửu Quán) */
const WANDERER_QUESTS_DATA = [
  {
    id: "q_bandit",
    name: "Tiễu Trừ Sơn Tặc Quấy Nhiễu",
    icon: "⚔️",
    stat: "war",
    diff: 62,
    goldReward: [110, 190],
    prestigeReward: 18,
    statGain: { war: 1 },
    desc: "Quan phủ treo thưởng tiêu diệt toán cướp núi đang chặn đường thương buôn ngoài cổng thành."
  },
  {
    id: "q_escort",
    name: "Áp Tiêu Thương Đoàn Đường Xa",
    icon: "🛡️",
    stat: "lead",
    diff: 58,
    goldReward: [120, 210],
    prestigeReward: 15,
    statGain: { lead: 1 },
    desc: "Hộ tống đoàn xe chở lụa và muối vượt qua vùng rừng rậm an toàn."
  },
  {
    id: "q_poem",
    name: "Nhã Tập Bình Thơ Luận Thế Sự",
    icon: "🖌️",
    stat: "int",
    diff: 60,
    goldReward: [85, 150],
    prestigeReward: 22,
    techReward: 15,
    statGain: { int: 1 },
    desc: "Đối đáp văn chương và bàn luận thiên hạ đại thế cùng các danh sĩ tại lầu rượu."
  },
  {
    id: "q_relief",
    name: "Giúp Quan Phủ Phát Cháo Cứu Dân",
    icon: "🍚",
    stat: "cha",
    diff: 52,
    goldReward: [70, 125],
    prestigeReward: 26,
    statGain: { cha: 1 },
    desc: "Tổ chức trật tự và chăm lo lưu dân tị nạn, tiếng lành đồn xa khắp vùng."
  },
  {
    id: "q_judge",
    name: "Phân Xử Tranh Chấp Huyện Nha",
    icon: "⚖️",
    stat: "pol",
    diff: 58,
    goldReward: [95, 165],
    prestigeReward: 18,
    statGain: { pol: 1 },
    desc: "Giúp Huyện lệnh minh xét vụ kiện hóc búa giữa hai hào tộc địa phương."
  },
  {
    id: "q_tiger",
    name: "Săn Mãnh Hổ Trừ Hại Thôn Trang",
    icon: "🐅",
    stat: "war",
    diff: 72,
    goldReward: [150, 250],
    prestigeReward: 28,
    statGain: { war: 2 },
    desc: "Một con hổ dữ xuất hiện ở sườn núi làm dân làng khiếp vía, cần tráng sĩ ra tay."
  }
];

/* Ngân Hàng Họ Tên Cổ Phong Hán Việt (Cho Ngẫu Nhiên, Sinh Con & Tạo Tướng Địa Phương) */
const NAME_POOL = {
  surnames: [
    "Lưu",
    "Tào",
    "Tôn",
    "Tư Mã",
    "Gia Cát",
    "Triệu",
    "Quan",
    "Trương",
    "Mã",
    "Hoàng",
    "Chu",
    "Lục",
    "Đặng",
    "Khương",
    "Lý",
    "Trần",
    "Vương",
    "Hạ Hầu",
    "Tuân",
    "Quách",
    "Bàng",
    "Từ",
    "Văn",
    "Dương",
    "Đỗ",
    "Lâm",
    "Hàn",
    "Trịnh",
    "Ngô",
    "Phạm"
  ],
  maleGiven: [
    "Thiên Mệnh",
    "Vân Long",
    "Minh Viễn",
    "Chấn Hoa",
    "Bá Khiêm",
    "Đình Kiên",
    "Trọng Đạt",
    "Khánh Vân",
    "Hoàng Vũ",
    "Kiến Quốc",
    "Thế Kiệt",
    "Hạo Nhiên",
    "Vĩnh Xương",
    "Kính Trung",
    "Tuấn Kiệt",
    "Huyền Minh",
    "Thừa Nghiệp",
    "Chí Viễn",
    "Quang Vũ",
    "Tĩnh An"
  ],
  femaleGiven: [
    "Nguyệt Hoa",
    "Nhược Lan",
    "Thanh Tuyết",
    "Tử Liên",
    "Ngân Bình",
    "Uyển Nhi",
    "Minh Châu",
    "Cẩm Vân",
    "Phương Nghi",
    "Lạc Nhạn",
    "Thu Thủy",
    "Hồng Ngọc",
    "Bích Dao",
    "Tố Tâm",
    "Mộng Điệp",
    "Tĩnh Thư"
  ],
  maleCourtesy: [
    "Tử Minh",
    "Bá Phù",
    "Văn Viễn",
    "Trọng Mưu",
    "Huyền Đức",
    "Công Cẩn",
    "Sĩ Nguyên",
    "Nguyên Nhượng",
    "Thúc Tử",
    "Bá Ước",
    "Mạnh Khởi",
    "Tử Long",
    "Đức Khuê",
    "Chính Tắc",
    "Cảnh Minh"
  ],
  femaleCourtesy: ["Uyển Trinh", "Thanh Cơ", "Linh Quân", "Tố Nga", "Nhã Cầm", "Minh Tâm", "Phương Hoa", "Ngọc Dung", "Huệ Tâm", "Dao Cơ"]
};
