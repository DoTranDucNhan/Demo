/* ==========================================================================
   PHẦN 2: DỮ LIỆU BẢN ĐỒ TRUNG NGUYÊN 13 CHÂU & 128 THÀNH TRÌ / QUAN ẢI
   Hệ tọa độ thế giới: 2400 x 1750
   ========================================================================== */

const MAP_CONFIG = {
  width: 4800,
  height: 3500,
  minZoom: 0.23,
  maxZoom: 3.0,
  defaultZoom: 0.56
};

/* 13 Châu Lịch Sử Thời Đông Hán - Tam Quốc */
const PROVINCES_DATA = [
  {
    id: "tu_le",
    name: "Tư Lệ",
    hanzi: "司隸",
    color: "#d97706",
    labelX: 1105,
    labelY: 720,
    specialty: "silk",
    desc: "Trung tâm Đế đô Lạc Dương và Trường An, có Hổ Lao Quan và Đồng Quan trấn giữ hiểm yếu."
  },
  {
    id: "du_chau",
    name: "Dự Châu",
    hanzi: "豫州",
    color: "#ca8a04",
    labelX: 1365,
    labelY: 855,
    specialty: "grain",
    desc: "Trái tim đồng bằng Trung Nguyên màu mỡ, nơi hội tụ nhân tài học sĩ Dĩnh Xuyên - Hứa Xương."
  },
  {
    id: "duyen_chau",
    name: "Duyện Châu",
    hanzi: "兗州",
    color: "#b45309",
    labelX: 1445,
    labelY: 675,
    specialty: "iron",
    desc: "Vùng tứ chiến kẹp giữa Hoàng Hà và Tế Thủy, chiến trường Quan Độ quyết định vận mệnh phương Bắc."
  },
  {
    id: "ky_chau",
    name: "Ký Châu",
    hanzi: "冀州",
    color: "#eab308",
    labelX: 1455,
    labelY: 455,
    specialty: "grain",
    desc: "Châu giàu mạnh và đông dân bậc nhất Hà Bắc, vựa lúa khổng lồ nuôi vạn đại quân."
  },
  {
    id: "thanh_chau",
    name: "Thanh Châu",
    hanzi: "青州",
    hanziSub: "Đông Hải",
    color: "#0d9488",
    labelX: 1735,
    labelY: 565,
    specialty: "salt",
    desc: "Bán đảo Sơn Đông giáp biển Đông Hải, giàu nguồn muối biển và tinh binh Thanh Châu."
  },
  {
    id: "tu_chau",
    name: "Từ Châu",
    hanzi: "徐州",
    color: "#16a34a",
    labelX: 1685,
    labelY: 790,
    specialty: "silk",
    desc: "Ngã tư giao thương nối Giang Hoài với Trung Nguyên, đất tơ lụa trù phú nhưng dễ bề công phá."
  },
  {
    id: "u_chau",
    name: "U Châu",
    hanzi: "幽州",
    color: "#3b82f6",
    labelX: 1665,
    labelY: 250,
    specialty: "horse",
    desc: "Biên cương Đông Bắc giá lạnh kéo dài tới Liêu Đông, nổi danh với Bạch Mã Nghĩa Tòng thiện xạ."
  },
  {
    id: "tinh_chau",
    name: "Tinh Châu",
    hanzi: "并州",
    color: "#6366f1",
    labelX: 1215,
    labelY: 410,
    specialty: "horse",
    desc: "Cao nguyên Sơn Tây hiểm trở chắn giữ Hung Nô, cái nôi của thiết kỵ Tinh Châu dũng mãnh."
  },
  {
    id: "luong_chau",
    name: "Lương Châu",
    hanzi: "涼州",
    color: "#a16207",
    labelX: 520,
    labelY: 525,
    specialty: "horse",
    desc: "Hành lang Hà Tây nối liền Con đường Tơ lụa Tây Vực, sản sinh kỵ binh Tây Lương bách chiến."
  },
  {
    id: "ich_chau",
    name: "Ích Châu",
    hanzi: "益州",
    color: "#15803d",
    labelX: 690,
    labelY: 1095,
    specialty: "tea",
    desc: "Thiên phủ chi quốc bốn bề núi dựng đứng, Thục đạo nan với Kiếm Các một người giữ vạn người khôn qua."
  },
  {
    id: "kinh_chau",
    name: "Kinh Châu",
    hanzi: "荊州",
    color: "#0f766e",
    labelX: 1215,
    labelY: 1135,
    specialty: "wine",
    desc: "Yết hầu thông Bắc đạt Nam dọc sông Trường Giang và Hán Thủy, nơi diễn ra đại chiến Xích Bích."
  },
  {
    id: "duong_chau",
    name: "Dương Châu",
    hanzi: "揚州",
    color: "#0284c7",
    labelX: 1715,
    labelY: 1145,
    specialty: "tea",
    desc: "Giang Đông lục tỉnh sông ngòi chằng chịt, chiến thuyền Đông Ngô xưng bá vùng Trường Giang hạ lưu."
  },
  {
    id: "giao_chau",
    name: "Giao Châu",
    hanzi: "交州",
    color: "#dc2626",
    labelX: 1185,
    labelY: 1555,
    specialty: "herb",
    desc: "Vùng đất phương Nam trù phú yên bình dưới thời Sĩ Nhiếp, giàu hương liệu, dược thảo và ngọc trai."
  }
];

/* 16 Thế Lực Lịch Sử Khởi Đầu Năm 189 */
const FACTIONS_DATA = [
  {
    id: "dong_trac",
    name: "Đổng Trác",
    banner: "ĐỔNG",
    color: "#991b1b",
    textColor: "#fef2f2",
    rulerId: "dong_trac",
    capital: "lac_duong",
    desc: "Thừa tướng chuyên quyền kiểm soát Lạc Dương - Trường An cùng đại quân Tây Lương."
  },
  {
    id: "vien_thieu",
    name: "Viên Thiệu",
    banner: "VIÊN",
    color: "#eab308",
    textColor: "#1c1917",
    rulerId: "vien_thieu",
    capital: "nam_pi",
    desc: "Minh chủ Hà Bắc nắm Ký Châu và đối đầu Công Tôn Toản ở phương Bắc."
  },
  {
    id: "tao_thao",
    name: "Tào Tháo",
    banner: "TÀO",
    color: "#2563eb",
    textColor: "#eff6ff",
    rulerId: "tao_thao",
    capital: "tran_luu",
    desc: "Tào Tháo đã nghênh đón Hán Hiến Đế về Hứa Xương trong năm Kiến An thứ nhất."
  },
  {
    id: "ton_kien",
    name: "Tôn Sách",
    banner: "TÔN",
    color: "#dc2626",
    textColor: "#fff1f2",
    rulerId: "ton_sach",
    capital: "kien_nghiep",
    desc: "Tiểu Bá Vương kế tục phụ thân Tôn Kiên, đang mở rộng thế lực Giang Đông năm 196."
  },
  {
    id: "luu_bi",
    name: "Lưu Bị",
    banner: "LƯU",
    color: "#16a34a",
    textColor: "#f0fdf4",
    rulerId: "luu_bi",
    capital: "binh_nguyen",
    desc: "Hoàng thúc nhân nghĩa cùng Quan Vũ, Trương Phi lập nghiệp từ thảo dã."
  },
  {
    id: "luu_bieu",
    name: "Lưu Biểu",
    banner: "BIỂU",
    color: "#0d9488",
    textColor: "#f0fdfa",
    rulerId: "luu_bieu",
    capital: "tuong_duong",
    desc: "Lưu Biểu trấn Kinh Châu với thủ phủ Tương Dương và quân lực thủy bộ."
  },
  {
    id: "luu_yen",
    name: "Lưu Yên",
    banner: "YÊN",
    color: "#15803d",
    textColor: "#f0fdf4",
    rulerId: "luu_yen",
    capital: "thanh_do",
    desc: "Châu mục Ích Châu nắm giữ vùng đất Thiên phủ Ba Thục hiểm cố."
  },
  {
    id: "vien_thuat",
    name: "Viên Thuật",
    banner: "THUẬT",
    color: "#d97706",
    textColor: "#fffbeb",
    rulerId: "vien_thuat",
    capital: "nam_duong",
    desc: "Thế lực họ Viên đóng tại Nam Dương, đang tranh giành vùng Hoài Nam với các đối thủ."
  },
  {
    id: "ma_dang",
    name: "Mã Đằng",
    banner: "MÃ",
    color: "#92400e",
    textColor: "#fef3c7",
    rulerId: "ma_dang",
    capital: "vu_uy",
    desc: "Thủ lĩnh thiết kỵ Tây Lương tung hoành miền biên viễn."
  },
  {
    id: "cong_ton_toan",
    name: "Công Tôn Toản",
    banner: "TOẢN",
    color: "#0284c7",
    textColor: "#f0f9ff",
    rulerId: "cong_ton_toan",
    capital: "bac_binh",
    desc: "Công Tôn Toản trấn giữ U Châu, giao tranh kéo dài với Viên Thiệu."
  },
  {
    id: "han_phuc",
    name: "Hàn Phức",
    banner: "HÀN",
    color: "#a16207",
    textColor: "#fefce8",
    rulerId: "han_phuc",
    capital: "nghiep_thanh",
    desc: "Châu mục Ký Châu nắm kho lương Nghiệp Thành nhưng tính tình do dự."
  },
  {
    id: "dao_khiem",
    name: "Đào Khiêm",
    banner: "ĐÀO",
    color: "#65a30d",
    textColor: "#f7fee7",
    rulerId: "dao_khiem",
    capital: "ha_bi",
    desc: "Châu mục Từ Châu đã mất; cục diện đang tranh chấp giữa Lưu Bị và Lữ Bố."
  },
  {
    id: "khong_dung",
    name: "Khổng Dung",
    banner: "KHỔNG",
    color: "#0891b2",
    textColor: "#ecfeff",
    rulerId: "khong_dung",
    capital: "bac_hai",
    desc: "Hậu duệ Khổng Tử cai quản Bắc Hải, trọng danh sĩ văn chương."
  },
  {
    id: "truong_lo",
    name: "Trương Lỗ",
    banner: "TRƯƠNG",
    color: "#7c3aed",
    textColor: "#f5f3ff",
    rulerId: "truong_lo",
    capital: "han_trung",
    desc: "Giáo chủ Ngũ Đấu Mễ Đạo cát cứ Hán Trung bằng chính sách nghĩa xá."
  },
  {
    id: "si_nhiep",
    name: "Sĩ Nhiếp",
    banner: "SĨ",
    color: "#be123c",
    textColor: "#fff1f2",
    rulerId: "si_nhiep",
    capital: "long_bien",
    desc: "Nam Giao Học Tổ cai trị Giao Châu thịnh trị suốt nhiều thập kỷ."
  },
  {
    id: "luu_do",
    name: "Lưu Do",
    banner: "DO",
    color: "#0d9488",
    textColor: "#f0fdfa",
    rulerId: "luu_do",
    capital: "kien_nghiep",
    desc: "Dương Châu Thứ Sử tông thất nhà Hán trấn giữ vùng Giang Đông hạ lưu Trường Giang."
  },
  {
    id: "han_trieu",
    name: "Quận Huyện Hán Triều",
    banner: "HÁN",
    color: "#57534e",
    textColor: "#e7e5e4",
    rulerId: null,
    capital: "hua_xuong",
    desc: "Các thái thú, huyện lệnh địa phương còn treo cờ nhà Đông Hán hoặc sơn trại tự trị."
  }
];

/* 8 Mặt Hàng Giao Thương Chênh Lệch Giá Giữa 13 Châu */
const TRADE_GOODS = [
  {
    id: "grain",
    name: "Lương Thảo Tinh Tuyển",
    icon: "🌾",
    basePrice: 18,
    cheapIn: ["ky_chau", "du_chau"],
    dearIn: ["luong_chau", "u_chau", "tinh_chau"]
  },
  {
    id: "salt",
    name: "Muối Quan Đông Hải",
    icon: "🧂",
    basePrice: 32,
    cheapIn: ["thanh_chau", "tu_chau"],
    dearIn: ["ich_chau", "kinh_chau", "tinh_chau"]
  },
  {
    id: "silk",
    name: "Tơ Lụa Cẩm Đoạn",
    icon: "👘",
    basePrice: 68,
    cheapIn: ["tu_chau", "duong_chau", "ich_chau"],
    dearIn: ["luong_chau", "u_chau", "giao_chau"]
  },
  {
    id: "iron",
    name: "Thiết Khoáng Tinh Luyện",
    icon: "⚒️",
    basePrice: 54,
    cheapIn: ["duyen_chau", "tu_le", "tinh_chau"],
    dearIn: ["giao_chau", "duong_chau"]
  },
  {
    id: "horse",
    name: "Tuấn Mã Biên Thùy",
    icon: "🐎",
    basePrice: 125,
    cheapIn: ["luong_chau", "tinh_chau", "u_chau"],
    dearIn: ["duong_chau", "kinh_chau", "giao_chau", "ich_chau"]
  },
  {
    id: "tea",
    name: "Danh Trà Giang Nam",
    icon: "🍵",
    basePrice: 46,
    cheapIn: ["ich_chau", "duong_chau"],
    dearIn: ["ky_chau", "tinh_chau", "u_chau", "luong_chau"]
  },
  {
    id: "wine",
    name: "Mỹ Tửu Trần Niên",
    icon: "🍶",
    basePrice: 40,
    cheapIn: ["kinh_chau", "du_chau"],
    dearIn: ["luong_chau", "giao_chau"]
  },
  {
    id: "herb",
    name: "Linh Dược Nam Phương",
    icon: "🌿",
    basePrice: 88,
    cheapIn: ["giao_chau", "ich_chau"],
    dearIn: ["tu_le", "ky_chau", "duyen_chau", "u_chau"]
  }
];

/* Đường bờ biển Trung Hoa cổ đại & đảo lớn để vẽ nền bản đồ thủy mặc */
const LANDMASS_OUTLINE = [
  [40, 120],
  [980, 70],
  [1680, 65],
  [2180, 125],
  [2110, 295],
  [1910, 325],
  [1810, 385],
  [1765, 455],
  [1965, 490],
  [2020, 560],
  [1870, 640],
  [1855, 795],
  [1975, 935],
  [2065, 1055],
  [2040, 1210],
  [1935, 1375],
  [1760, 1510],
  [1510, 1615],
  [1295, 1655],
  [1160, 1715],
  [980, 1715],
  [820, 1620],
  [420, 1560],
  [80, 1420],
  [40, 820]
];

/* Hệ thống Đại Giang (Hoàng Hà, Trường Giang, Hoài Thủy, Hán Thủy, Vị Thủy, Châu Giang) */
const RIVERS_DATA = [
  {
    name: "Hoàng Hà",
    width: 7,
    points: [
      [350, 635],
      [560, 585],
      [735, 515],
      [845, 345],
      [1065, 335],
      [1085, 645],
      [1145, 695],
      [1310, 680],
      [1485, 625],
      [1645, 520],
      [1795, 465]
    ]
  },
  {
    name: "Vị Thủy",
    width: 4,
    points: [
      [680, 695],
      [845, 725],
      [995, 725],
      [1085, 695]
    ]
  },
  {
    name: "Hoài Thủy",
    width: 4.5,
    points: [
      [1275, 895],
      [1465, 895],
      [1645, 875],
      [1865, 855]
    ]
  },
  {
    name: "Hán Thủy",
    width: 4.5,
    points: [
      [825, 885],
      [1015, 920],
      [1175, 985],
      [1325, 1065]
    ]
  },
  {
    name: "Trường Giang",
    width: 8.5,
    points: [
      [485, 1265],
      [695, 1215],
      [865, 1145],
      [1025, 1115],
      [1185, 1125],
      [1335, 1105],
      [1495, 1095],
      [1665, 1025],
      [1835, 985],
      [1995, 980]
    ]
  },
  {
    name: "Châu Giang",
    width: 5,
    points: [
      [895, 1485],
      [1125, 1515],
      [1365, 1535],
      [1545, 1575]
    ]
  }
];

/* Các Dãy Núi Hiểm Trở (Tần Lĩnh, Thái Hàng, Kỳ Liên, Kiếm Môn, Vũ Di, Ngũ Lĩnh) */
const MOUNTAINS_DATA = [
  {
    name: "Kỳ Liên Sơn",
    peaks: [
      [280, 490],
      [360, 525],
      [445, 560],
      [530, 595]
    ]
  },
  {
    name: "Âm Sơn",
    peaks: [
      [930, 250],
      [1030, 240],
      [1140, 245],
      [1250, 250]
    ]
  },
  {
    name: "Thái Hàng Sơn",
    peaks: [
      [1295, 360],
      [1285, 440],
      [1270, 520],
      [1250, 595]
    ]
  },
  {
    name: "Tần Lĩnh",
    peaks: [
      [785, 795],
      [875, 805],
      [965, 800],
      [1055, 795]
    ]
  },
  {
    name: "Đại Ba - Kiếm Môn",
    peaks: [
      [715, 915],
      [795, 945],
      [885, 965],
      [965, 1005]
    ]
  },
  {
    name: "Hoành Đoạn Sơn",
    peaks: [
      [455, 1050],
      [465, 1155],
      [480, 1260],
      [510, 1365]
    ]
  },
  {
    name: "Vũ Di Sơn",
    peaks: [
      [1710, 1270],
      [1670, 1340],
      [1620, 1405]
    ]
  },
  {
    name: "Ngũ Lĩnh",
    peaks: [
      [1135, 1405],
      [1235, 1410],
      [1335, 1405],
      [1435, 1400]
    ]
  }
];

/* ==========================================================================
   128 THÀNH TRÌ & QUAN ẢI LỊCH SỬ TRẢI KHẮP 13 CHÂU
   Phân cấp:
   - tier 1: Hoàng thành (Lạc Dương, Trường An)
   - tier 2: Châu phủ trọng trấn
   - tier 3: Quận thành
   - tier 4: Huyện thành & Quan ải hiểm yếu (isPass: true)
   ========================================================================== */
const CITIES_DATA = [
  /* -------------------- 1. TƯ LỆ (11 thành/ải) -------------------- */
  {
    id: "lac_duong",
    name: "Lạc Dương",
    province: "tu_le",
    tier: 1,
    x: 1185,
    y: 715,
    owner: "dong_trac",
    isPass: false,
    isNaval: false,
    links: ["ham_coc_quan", "ha_noi", "ho_lao_quan", "bac_vong_pha"]
  },
  {
    id: "truong_an",
    name: "Trường An",
    province: "tu_le",
    tier: 1,
    x: 935,
    y: 725,
    owner: "dong_trac",
    isPass: false,
    isNaval: false,
    links: ["phu_phong", "dong_quan", "kinh_trieu", "bao_tich"]
  },
  {
    id: "ho_lao_quan",
    name: "Hổ Lao Quan",
    province: "tu_le",
    tier: 4,
    x: 1265,
    y: 710,
    owner: "dong_trac",
    isPass: true,
    isNaval: false,
    links: ["ho_quan", "nghiep_thanh", "o_sao", "dinh_xuyen", "bach_ma", "lac_duong", "ha_noi"]
  },
  {
    id: "ham_coc_quan",
    name: "Hàm Cốc Quan",
    province: "tu_le",
    tier: 4,
    x: 1095,
    y: 720,
    owner: "dong_trac",
    isPass: true,
    isNaval: false,
    links: ["ha_dong", "ha_noi", "lac_duong", "hoang_nong"]
  },
  {
    id: "dong_quan",
    name: "Đồng Quan",
    province: "tu_le",
    tier: 4,
    x: 1015,
    y: 715,
    owner: "dong_trac",
    isPass: true,
    isNaval: false,
    links: ["phung_duc", "hoang_nong", "kinh_trieu", "truong_an"]
  },
  {
    id: "vu_quan",
    name: "Vũ Quan",
    province: "tu_le",
    tier: 4,
    x: 1025,
    y: 815,
    owner: "dong_trac",
    isPass: true,
    isNaval: false,
    links: ["kinh_trieu", "hoang_nong", "thuong_dung"]
  },
  {
    id: "ha_noi",
    name: "Hà Nội",
    province: "tu_le",
    tier: 3,
    x: 1245,
    y: 635,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["ha_dong", "ho_quan", "ho_lao_quan", "lac_duong", "ham_coc_quan"]
  },
  {
    id: "ha_dong",
    name: "Hà Đông",
    province: "tu_le",
    tier: 3,
    x: 1115,
    y: 625,
    owner: "dong_trac",
    isPass: false,
    isNaval: false,
    links: ["tay_ha", "ha_noi", "ham_coc_quan"]
  },
  {
    id: "hoang_nong",
    name: "Hoằng Nông",
    province: "tu_le",
    tier: 3,
    x: 1125,
    y: 785,
    owner: "dong_trac",
    isPass: false,
    isNaval: false,
    links: ["dong_quan", "ham_coc_quan", "bac_vong_pha", "nam_duong", "vu_quan"]
  },
  {
    id: "phu_phong",
    name: "Phù Phong",
    province: "tu_le",
    tier: 3,
    x: 835,
    y: 715,
    owner: "dong_trac",
    isPass: false,
    isNaval: false,
    links: ["nhai_dinh", "an_dinh", "truong_an", "bao_tich", "tran_thuong"]
  },
  {
    id: "phung_duc",
    name: "Phùng Dực",
    province: "tu_le",
    tier: 3,
    x: 965,
    y: 645,
    owner: "dong_trac",
    isPass: false,
    isNaval: false,
    links: ["tay_ha", "dong_quan", "an_dinh"]
  },
  {
    id: "kinh_trieu",
    name: "Kinh Triệu",
    province: "tu_le",
    tier: 4,
    x: 925,
    y: 795,
    owner: "dong_trac",
    isPass: false,
    isNaval: false,
    links: ["truong_an", "dong_quan", "vu_quan"]
  },

  /* -------------------- 2. DỰ CHÂU (9 thành/huyện) -------------------- */
  {
    id: "hua_xuong",
    name: "Hứa Xương",
    province: "du_chau",
    tier: 2,
    x: 1335,
    y: 805,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["quan_do", "dinh_xuyen", "tran_luu", "tran_quan", "nhu_nam", "tan_da"]
  },
  {
    id: "nhu_nam",
    name: "Nhữ Nam",
    province: "du_chau",
    tier: 2,
    x: 1395,
    y: 905,
    owner: "vien_thuat",
    isPass: false,
    isNaval: false,
    links: ["tan_da", "hua_xuong", "tran_quan", "tan_thai", "giang_ha"]
  },
  {
    id: "dinh_xuyen",
    name: "Dĩnh Xuyên",
    province: "du_chau",
    tier: 3,
    x: 1265,
    y: 785,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["bach_ma", "ho_lao_quan", "o_sao", "boc_duong", "dien_tan", "tran_luu", "hua_xuong", "quan_do"]
  },
  {
    id: "tran_quan",
    name: "Trần Quận",
    province: "du_chau",
    tier: 3,
    x: 1425,
    y: 815,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["hua_xuong", "tran_luu", "tieu_quan", "nhu_am", "tan_thai", "nhu_nam"]
  },
  {
    id: "tieu_quan",
    name: "Tiêu Quận",
    province: "du_chau",
    tier: 3,
    x: 1515,
    y: 825,
    owner: "tao_thao",
    isPass: false,
    isNaval: false,
    links: ["tran_luu", "luong_quoc", "banh_thanh", "nhu_am", "tran_quan"]
  },
  {
    id: "luong_quoc",
    name: "Lương Quốc",
    province: "du_chau",
    tier: 3,
    x: 1485,
    y: 755,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["dien_tan", "son_duong", "tieu_bai", "banh_thanh", "tieu_quan"]
  },
  {
    id: "lo_quan",
    name: "Lỗ Quận",
    province: "du_chau",
    tier: 3,
    x: 1585,
    y: 715,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["thai_son", "lam_truy", "bac_hai", "lang_gia", "dam_huyen", "nhiem_thanh"]
  },
  {
    id: "tan_thai",
    name: "Tân Thái",
    province: "du_chau",
    tier: 4,
    x: 1345,
    y: 955,
    owner: "vien_thuat",
    isPass: false,
    isNaval: false,
    links: ["nhu_nam", "tran_quan", "nhu_am", "lu_giang", "giang_ha"]
  },
  {
    id: "nhu_am",
    name: "Nhữ Âm",
    province: "du_chau",
    tier: 4,
    x: 1485,
    y: 905,
    owner: "vien_thuat",
    isPass: false,
    isNaval: false,
    links: ["tran_quan", "tieu_quan", "banh_thanh", "tho_xuan", "tan_thai"]
  },

  /* -------------------- 3. DUYỆN CHÂU (10 thành/ải) -------------------- */
  {
    id: "tran_luu",
    name: "Trần Lưu",
    province: "duyen_chau",
    tier: 2,
    x: 1365,
    y: 735,
    owner: "tao_thao",
    isPass: false,
    isNaval: false,
    links: ["dinh_xuyen", "dien_tan", "tieu_quan", "tran_quan", "hua_xuong"]
  },
  {
    id: "boc_duong",
    name: "Bộc Dương",
    province: "duyen_chau",
    tier: 2,
    x: 1435,
    y: 635,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["trieu_quoc", "dong_quan_dc", "son_duong", "dien_tan", "dinh_xuyen", "o_sao"]
  },
  {
    id: "quan_do",
    name: "Quan Độ",
    province: "duyen_chau",
    tier: 4,
    x: 1330,
    y: 690,
    owner: "tao_thao",
    isPass: true,
    isNaval: false,
    links: ["bach_ma", "dinh_xuyen", "hua_xuong"]
  },
  {
    id: "bach_ma",
    name: "Bạch Mã",
    province: "duyen_chau",
    tier: 4,
    x: 1345,
    y: 625,
    owner: "han_trieu",
    isPass: true,
    isNaval: false,
    links: ["ho_lao_quan", "dinh_xuyen", "quan_do"]
  },
  {
    id: "dien_tan",
    name: "Diên Tân",
    province: "duyen_chau",
    tier: 4,
    x: 1305,
    y: 655,
    owner: "han_trieu",
    isPass: true,
    isNaval: false,
    links: ["dinh_xuyen", "boc_duong", "son_duong", "luong_quoc", "tran_luu"]
  },
  {
    id: "dong_quan_dc",
    name: "Đông Quận",
    province: "duyen_chau",
    tier: 3,
    x: 1505,
    y: 605,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["trieu_quoc", "gioi_kieu", "thanh_ha", "te_bac", "boc_duong"]
  },
  {
    id: "son_duong",
    name: "Sơn Dương",
    province: "duyen_chau",
    tier: 3,
    x: 1465,
    y: 695,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["boc_duong", "te_bac", "nhiem_thanh", "tieu_bai", "luong_quoc", "dien_tan"]
  },
  {
    id: "nhiem_thanh",
    name: "Nhiệm Thành",
    province: "duyen_chau",
    tier: 3,
    x: 1535,
    y: 685,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["te_bac", "lo_quan", "dam_huyen", "tieu_bai", "son_duong"]
  },
  {
    id: "te_bac",
    name: "Tế Bắc",
    province: "duyen_chau",
    tier: 3,
    x: 1565,
    y: 625,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["dong_quan_dc", "thanh_ha", "thai_son", "nhiem_thanh", "son_duong"]
  },
  {
    id: "thai_son",
    name: "Thái Sơn",
    province: "duyen_chau",
    tier: 4,
    x: 1635,
    y: 645,
    owner: "han_trieu",
    isPass: true,
    isNaval: false,
    links: ["thanh_ha", "te_quoc", "lam_truy", "lo_quan", "te_bac"]
  },

  /* -------------------- 4. KÝ CHÂU (11 thành/ải) -------------------- */
  {
    id: "nghiep_thanh",
    name: "Nghiệp Thành",
    province: "ky_chau",
    tier: 2,
    x: 1365,
    y: 545,
    owner: "han_phuc",
    isPass: false,
    isNaval: false,
    links: ["thuong_dang", "cu_loc", "trieu_quoc", "o_sao", "ho_lao_quan", "ho_quan"]
  },
  {
    id: "nam_pi",
    name: "Nam Bì",
    province: "ky_chau",
    tier: 2,
    x: 1575,
    y: 455,
    owner: "vien_thieu",
    isPass: false,
    isNaval: false,
    links: ["ha_gian", "bac_binh", "nhac_an", "te_quoc", "binh_nguyen"]
  },
  {
    id: "o_sao",
    name: "Ô Sào",
    province: "ky_chau",
    tier: 4,
    x: 1415,
    y: 580,
    owner: "han_phuc",
    isPass: true,
    isNaval: false,
    links: ["ho_lao_quan", "nghiep_thanh", "boc_duong", "dinh_xuyen"]
  },
  {
    id: "thanh_ha",
    name: "Thanh Hà",
    province: "ky_chau",
    tier: 3,
    x: 1485,
    y: 535,
    owner: "han_phuc",
    isPass: false,
    isNaval: false,
    links: ["gioi_kieu", "binh_nguyen", "te_quoc", "thai_son", "te_bac", "dong_quan_dc"]
  },
  {
    id: "tin_do",
    name: "Tín Đô",
    province: "ky_chau",
    tier: 3,
    x: 1495,
    y: 465,
    owner: "han_phuc",
    isPass: false,
    isNaval: false,
    links: ["trung_son", "ha_gian", "binh_nguyen", "gioi_kieu", "cu_loc", "thuong_son"]
  },
  {
    id: "cu_loc",
    name: "Cự Lộc",
    province: "ky_chau",
    tier: 3,
    x: 1415,
    y: 455,
    owner: "han_phuc",
    isPass: false,
    isNaval: false,
    links: ["thuong_son", "tin_do", "gioi_kieu", "trieu_quoc", "nghiep_thanh"]
  },
  {
    id: "trieu_quoc",
    name: "Triệu Quốc",
    province: "ky_chau",
    tier: 3,
    x: 1355,
    y: 490,
    owner: "han_phuc",
    isPass: false,
    isNaval: false,
    links: ["cu_loc", "gioi_kieu", "dong_quan_dc", "boc_duong", "nghiep_thanh"]
  },
  {
    id: "thuong_son",
    name: "Thường Sơn",
    province: "ky_chau",
    tier: 3,
    x: 1365,
    y: 395,
    owner: "han_phuc",
    isPass: false,
    isNaval: false,
    links: ["nhan_mon_quan", "trung_son", "tin_do", "cu_loc", "tan_duong"]
  },
  {
    id: "trung_son",
    name: "Trung Sơn",
    province: "ky_chau",
    tier: 3,
    x: 1435,
    y: 365,
    owner: "han_phuc",
    isPass: false,
    isNaval: false,
    links: ["nhan_mon_quan", "dai_quan", "trac_quan", "ha_gian", "tin_do", "thuong_son"]
  },
  {
    id: "ha_gian",
    name: "Hà Gian",
    province: "ky_chau",
    tier: 3,
    x: 1525,
    y: 390,
    owner: "vien_thieu",
    isPass: false,
    isNaval: false,
    links: ["trac_quan", "ke_thanh", "nam_pi", "binh_nguyen", "tin_do", "trung_son"]
  },
  {
    id: "gioi_kieu",
    name: "Giới Kiều",
    province: "ky_chau",
    tier: 4,
    x: 1585,
    y: 375,
    owner: "vien_thieu",
    isPass: true,
    isNaval: false,
    links: ["cu_loc", "tin_do", "binh_nguyen", "thanh_ha", "dong_quan_dc", "trieu_quoc"]
  },

  /* -------------------- 5. THANH CHÂU (8 thành) -------------------- */
  {
    id: "lam_truy",
    name: "Lâm Truy",
    province: "thanh_chau",
    tier: 2,
    x: 1715,
    y: 585,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["te_quoc", "nhac_an", "dong_lai", "bac_hai", "lo_quan", "thai_son"]
  },
  {
    id: "bac_hai",
    name: "Bắc Hải",
    province: "thanh_chau",
    tier: 3,
    x: 1795,
    y: 605,
    owner: "khong_dung",
    isPass: false,
    isNaval: true,
    links: ["lam_truy", "dong_lai", "tuc_mac", "lang_gia", "lo_quan"]
  },
  {
    id: "binh_nguyen",
    name: "Bình Nguyên",
    province: "thanh_chau",
    tier: 3,
    x: 1585,
    y: 545,
    owner: "luu_bi",
    isPass: false,
    isNaval: false,
    links: ["tin_do", "ha_gian", "nam_pi", "te_quoc", "thanh_ha", "gioi_kieu"]
  },
  {
    id: "nhac_an",
    name: "Nhạc An",
    province: "thanh_chau",
    tier: 3,
    x: 1665,
    y: 520,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["nam_pi", "lam_truy", "te_quoc"]
  },
  {
    id: "te_quoc",
    name: "Tề Quốc",
    province: "thanh_chau",
    tier: 3,
    x: 1665,
    y: 615,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["binh_nguyen", "nam_pi", "nhac_an", "lam_truy", "thai_son", "thanh_ha"]
  },
  {
    id: "dong_lai",
    name: "Đông Lai",
    province: "thanh_chau",
    tier: 3,
    x: 1895,
    y: 545,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["bong_lai", "tuc_mac", "bac_hai", "lam_truy"]
  },
  {
    id: "bong_lai",
    name: "Bồng Lai",
    province: "thanh_chau",
    tier: 4,
    x: 1965,
    y: 515,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["tuc_mac", "dong_lai"]
  },
  {
    id: "tuc_mac",
    name: "Tức Mặc",
    province: "thanh_chau",
    tier: 4,
    x: 1875,
    y: 625,
    owner: "khong_dung",
    isPass: false,
    isNaval: true,
    links: ["dong_lai", "bong_lai", "bac_hai"]
  },

  /* -------------------- 6. TỪ CHÂU (9 thành) -------------------- */
  {
    id: "ha_bi",
    name: "Hạ Bì",
    province: "tu_chau",
    tier: 2,
    x: 1685,
    y: 805,
    owner: "dao_khiem",
    isPass: false,
    isNaval: false,
    links: ["tieu_bai", "dam_huyen", "dong_hai", "hoai_am", "huu_thai", "banh_thanh"]
  },
  {
    id: "banh_thanh",
    name: "Bành Thành",
    province: "tu_chau",
    tier: 2,
    x: 1605,
    y: 795,
    owner: "dao_khiem",
    isPass: false,
    isNaval: false,
    links: ["luong_quoc", "tieu_bai", "ha_bi", "huu_thai", "tho_xuan", "nhu_am", "tieu_quan"]
  },
  {
    id: "tieu_bai",
    name: "Tiểu Bái",
    province: "tu_chau",
    tier: 3,
    x: 1555,
    y: 765,
    owner: "dao_khiem",
    isPass: false,
    isNaval: false,
    links: ["son_duong", "nhiem_thanh", "dam_huyen", "ha_bi", "banh_thanh", "luong_quoc"]
  },
  {
    id: "lang_gia",
    name: "Lang Gia",
    province: "tu_chau",
    tier: 3,
    x: 1715,
    y: 695,
    owner: "dao_khiem",
    isPass: false,
    isNaval: false,
    links: ["lo_quan", "bac_hai", "dong_hai", "dam_huyen"]
  },
  {
    id: "dong_hai",
    name: "Đông Hải",
    province: "tu_chau",
    tier: 3,
    x: 1795,
    y: 735,
    owner: "dao_khiem",
    isPass: false,
    isNaval: true,
    links: ["dam_huyen", "lang_gia", "hoai_am", "ha_bi"]
  },
  {
    id: "dam_huyen",
    name: "Đàm Huyện",
    province: "tu_chau",
    tier: 4,
    x: 1725,
    y: 750,
    owner: "dao_khiem",
    isPass: false,
    isNaval: false,
    links: ["nhiem_thanh", "lo_quan", "lang_gia", "dong_hai", "ha_bi", "tieu_bai"]
  },
  {
    id: "hoai_am",
    name: "Hoài Âm",
    province: "tu_chau",
    tier: 4,
    x: 1765,
    y: 845,
    owner: "dao_khiem",
    isPass: false,
    isNaval: true,
    links: ["ha_bi", "dong_hai", "quang_lang", "huu_thai"]
  },
  {
    id: "huu_thai",
    name: "Hữu Thai",
    province: "tu_chau",
    tier: 4,
    x: 1655,
    y: 875,
    owner: "dao_khiem",
    isPass: false,
    isNaval: false,
    links: ["banh_thanh", "ha_bi", "hoai_am", "quang_lang", "kien_nghiep", "tho_xuan"]
  },
  {
    id: "quang_lang",
    name: "Quảng Lăng",
    province: "tu_chau",
    tier: 3,
    x: 1785,
    y: 925,
    owner: "dao_khiem",
    isPass: false,
    isNaval: true,
    links: ["huu_thai", "hoai_am", "khuc_a", "kien_nghiep"]
  },

  /* -------------------- 7. U CHÂU (10 thành/ải) -------------------- */
  {
    id: "ke_thanh",
    name: "Kế Thành",
    province: "u_chau",
    tier: 2,
    x: 1555,
    y: 275,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["thuong_coc", "cu_dung_quan", "ngu_duong", "bac_binh", "ha_gian", "trac_quan"]
  },
  {
    id: "bac_binh",
    name: "Bắc Bình",
    province: "u_chau",
    tier: 3,
    x: 1675,
    y: 305,
    owner: "cong_ton_toan",
    isPass: false,
    isNaval: false,
    links: ["ngu_duong", "son_hai_quan", "nam_pi", "ke_thanh"]
  },
  {
    id: "trac_quan",
    name: "Trác Quận",
    province: "u_chau",
    tier: 3,
    x: 1525,
    y: 330,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["dai_quan", "thuong_coc", "ke_thanh", "ha_gian", "trung_son"]
  },
  {
    id: "cu_dung_quan",
    name: "Cư Dung Quan",
    province: "u_chau",
    tier: 4,
    x: 1475,
    y: 255,
    owner: "han_trieu",
    isPass: true,
    isNaval: false,
    links: ["ngu_duong", "ke_thanh", "thuong_coc"]
  },
  {
    id: "thuong_coc",
    name: "Thượng Cốc",
    province: "u_chau",
    tier: 3,
    x: 1435,
    y: 205,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["cu_dung_quan", "ke_thanh", "trac_quan", "dai_quan"]
  },
  {
    id: "dai_quan",
    name: "Đại Quận",
    province: "u_chau",
    tier: 3,
    x: 1365,
    y: 285,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["dinh_tuong", "thuong_coc", "trac_quan", "trung_son", "nhan_mon_quan"]
  },
  {
    id: "ngu_duong",
    name: "Ngư Dương",
    province: "u_chau",
    tier: 3,
    x: 1615,
    y: 225,
    owner: "cong_ton_toan",
    isPass: false,
    isNaval: false,
    links: ["cu_dung_quan", "bac_binh", "ke_thanh"]
  },
  {
    id: "lieu_tay",
    name: "Liêu Tây",
    province: "u_chau",
    tier: 3,
    x: 1765,
    y: 255,
    owner: "cong_ton_toan",
    isPass: false,
    isNaval: false,
    links: ["lieu_dong", "son_hai_quan"]
  },
  {
    id: "son_hai_quan",
    name: "Sơn Hải Quan",
    province: "u_chau",
    tier: 4,
    x: 1845,
    y: 275,
    owner: "han_trieu",
    isPass: true,
    isNaval: true,
    links: ["lieu_tay", "bac_binh"]
  },
  {
    id: "lieu_dong",
    name: "Liêu Đông",
    province: "u_chau",
    tier: 3,
    x: 1985,
    y: 225,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["lieu_tay"]
  },

  /* -------------------- 8. TINH CHÂU (9 thành/ải) -------------------- */
  {
    id: "tan_duong",
    name: "Tấn Dương",
    province: "tinh_chau",
    tier: 2,
    x: 1215,
    y: 445,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["ngu_nguyen", "nhan_mon", "nhan_mon_quan", "thuong_son", "thuong_dang", "tay_ha"]
  },
  {
    id: "thuong_dang",
    name: "Thượng Đảng",
    province: "tinh_chau",
    tier: 3,
    x: 1235,
    y: 555,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["tay_ha", "tan_duong", "nghiep_thanh", "ho_quan"]
  },
  {
    id: "ho_quan",
    name: "Hồ Quan",
    province: "tinh_chau",
    tier: 4,
    x: 1295,
    y: 545,
    owner: "han_trieu",
    isPass: true,
    isNaval: false,
    links: ["tay_ha", "thuong_dang", "nghiep_thanh", "ho_lao_quan", "ha_noi"]
  },
  {
    id: "tay_ha",
    name: "Tây Hà",
    province: "tinh_chau",
    tier: 3,
    x: 1105,
    y: 505,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["tan_duong", "thuong_dang", "ho_quan", "ha_dong", "phung_duc"]
  },
  {
    id: "dinh_tuong",
    name: "Định Tương",
    province: "tinh_chau",
    tier: 3,
    x: 1185,
    y: 365,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["dai_quan", "nhan_mon", "van_trung"]
  },
  {
    id: "nhan_mon",
    name: "Nhạn Môn",
    province: "tinh_chau",
    tier: 3,
    x: 1285,
    y: 325,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["van_trung", "dinh_tuong", "nhan_mon_quan", "tan_duong"]
  },
  {
    id: "nhan_mon_quan",
    name: "Nhạn Môn Quan",
    province: "tinh_chau",
    tier: 4,
    x: 1265,
    y: 385,
    owner: "han_trieu",
    isPass: true,
    isNaval: false,
    links: ["nhan_mon", "dai_quan", "trung_son", "thuong_son", "tan_duong"]
  },
  {
    id: "van_trung",
    name: "Vân Trung",
    province: "tinh_chau",
    tier: 3,
    x: 1135,
    y: 295,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["ngu_nguyen", "dinh_tuong", "nhan_mon"]
  },
  {
    id: "ngu_nguyen",
    name: "Ngũ Nguyên",
    province: "tinh_chau",
    tier: 4,
    x: 1005,
    y: 315,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["van_trung", "tan_duong"]
  },

  /* -------------------- 9. LƯƠNG CHÂU (12 thành/ải) -------------------- */
  {
    id: "vu_uy",
    name: "Vũ Uy",
    province: "luong_chau",
    tier: 2,
    x: 585,
    y: 485,
    owner: "ma_dang",
    isPass: false,
    isNaval: false,
    links: ["truong_dich", "kim_thanh", "tay_binh"]
  },
  {
    id: "thien_thuy",
    name: "Thiên Thủy",
    province: "luong_chau",
    tier: 2,
    x: 715,
    y: 695,
    owner: "ma_dang",
    isPass: false,
    isNaval: false,
    links: ["kim_thanh", "nhai_dinh", "tran_thuong", "ky_son"]
  },
  {
    id: "kim_thanh",
    name: "Kim Thành",
    province: "luong_chau",
    tier: 3,
    x: 595,
    y: 605,
    owner: "ma_dang",
    isPass: false,
    isNaval: false,
    links: ["tay_binh", "vu_uy", "thien_thuy"]
  },
  {
    id: "tay_binh",
    name: "Tây Bình",
    province: "luong_chau",
    tier: 3,
    x: 475,
    y: 615,
    owner: "ma_dang",
    isPass: false,
    isNaval: false,
    links: ["vu_uy", "kim_thanh"]
  },
  {
    id: "truong_dich",
    name: "Trương Dịch",
    province: "luong_chau",
    tier: 3,
    x: 455,
    y: 435,
    owner: "ma_dang",
    isPass: false,
    isNaval: false,
    links: ["tuu_tuyen", "vu_uy"]
  },
  {
    id: "tuu_tuyen",
    name: "Tửu Tuyền",
    province: "luong_chau",
    tier: 3,
    x: 335,
    y: 375,
    owner: "ma_dang",
    isPass: false,
    isNaval: false,
    links: ["don_hoang", "truong_dich"]
  },
  {
    id: "don_hoang",
    name: "Đôn Hoàng",
    province: "luong_chau",
    tier: 3,
    x: 205,
    y: 345,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["tuu_tuyen"]
  },
  {
    id: "an_dinh",
    name: "An Định",
    province: "luong_chau",
    tier: 3,
    x: 785,
    y: 615,
    owner: "dong_trac",
    isPass: false,
    isNaval: false,
    links: ["phung_duc", "phu_phong", "nhai_dinh"]
  },
  {
    id: "nhai_dinh",
    name: "Nhai Đình",
    province: "luong_chau",
    tier: 4,
    x: 770,
    y: 675,
    owner: "ma_dang",
    isPass: true,
    isNaval: false,
    links: ["an_dinh", "phu_phong", "tran_thuong", "thien_thuy"]
  },
  {
    id: "tran_thuong",
    name: "Trần Thương",
    province: "luong_chau",
    tier: 4,
    x: 795,
    y: 745,
    owner: "dong_trac",
    isPass: true,
    isNaval: false,
    links: ["thien_thuy", "nhai_dinh", "phu_phong", "bao_tich", "duong_binh_quan"]
  },
  {
    id: "ky_son",
    name: "Kỳ Sơn",
    province: "luong_chau",
    tier: 4,
    x: 695,
    y: 775,
    owner: "ma_dang",
    isPass: true,
    isNaval: false,
    links: ["thien_thuy", "duong_binh_quan", "kiem_cac", "vu_do"]
  },
  {
    id: "vu_do",
    name: "Vũ Đô",
    province: "luong_chau",
    tier: 3,
    x: 655,
    y: 845,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["ky_son", "kiem_cac"]
  },

  /* -------------------- 10. ÍCH CHÂU (15 thành/ải) -------------------- */
  {
    id: "thanh_do",
    name: "Thành Đô",
    province: "ich_chau",
    tier: 2,
    x: 665,
    y: 1125,
    owner: "luu_yen",
    isPass: false,
    isNaval: false,
    links: ["mien_truc_quan", "quang_han", "viet_tuan"]
  },
  {
    id: "han_trung",
    name: "Hán Trung",
    province: "ich_chau",
    tier: 3,
    x: 845,
    y: 885,
    owner: "truong_lo",
    isPass: false,
    isNaval: false,
    links: ["duong_binh_quan", "bao_tich", "thuong_dung", "dinh_quan_son"]
  },
  {
    id: "bao_tich",
    name: "Bao Tà Đạo",
    province: "ich_chau",
    tier: 4,
    x: 855,
    y: 825,
    owner: "truong_lo",
    isPass: true,
    isNaval: false,
    links: ["tran_thuong", "phu_phong", "truong_an", "han_trung", "duong_binh_quan"]
  },
  {
    id: "duong_binh_quan",
    name: "Dương Bình Quan",
    province: "ich_chau",
    tier: 4,
    x: 765,
    y: 875,
    owner: "truong_lo",
    isPass: true,
    isNaval: false,
    links: ["ky_son", "tran_thuong", "bao_tich", "han_trung", "dinh_quan_son", "kiem_cac"]
  },
  {
    id: "dinh_quan_son",
    name: "Định Quân Sơn",
    province: "ich_chau",
    tier: 4,
    x: 785,
    y: 935,
    owner: "truong_lo",
    isPass: true,
    isNaval: false,
    links: ["duong_binh_quan", "han_trung", "kiem_cac"]
  },
  {
    id: "kiem_cac",
    name: "Kiếm Các",
    province: "ich_chau",
    tier: 4,
    x: 725,
    y: 975,
    owner: "luu_yen",
    isPass: true,
    isNaval: false,
    links: ["vu_do", "ky_son", "duong_binh_quan", "dinh_quan_son", "tu_dong"]
  },
  {
    id: "tu_dong",
    name: "Tử Đồng",
    province: "ich_chau",
    tier: 3,
    x: 715,
    y: 1030,
    owner: "luu_yen",
    isPass: false,
    isNaval: false,
    links: ["kiem_cac", "ba_tay", "quang_han", "mien_truc_quan"]
  },
  {
    id: "mien_truc_quan",
    name: "Miên Trúc Quan",
    province: "ich_chau",
    tier: 4,
    x: 685,
    y: 1075,
    owner: "luu_yen",
    isPass: true,
    isNaval: false,
    links: ["tu_dong", "quang_han", "thanh_do"]
  },
  {
    id: "quang_han",
    name: "Quảng Hán",
    province: "ich_chau",
    tier: 3,
    x: 745,
    y: 1095,
    owner: "luu_yen",
    isPass: false,
    isNaval: false,
    links: ["mien_truc_quan", "tu_dong", "giang_chau", "thanh_do"]
  },
  {
    id: "ba_tay",
    name: "Ba Tây",
    province: "ich_chau",
    tier: 3,
    x: 825,
    y: 1035,
    owner: "luu_yen",
    isPass: false,
    isNaval: false,
    links: ["tu_dong", "vinh_an", "giang_chau"]
  },
  {
    id: "giang_chau",
    name: "Giang Châu",
    province: "ich_chau",
    tier: 3,
    x: 845,
    y: 1145,
    owner: "luu_yen",
    isPass: false,
    isNaval: true,
    links: ["quang_han", "ba_tay", "vinh_an", "gia_man", "kien_ninh"]
  },
  {
    id: "vinh_an",
    name: "Vĩnh An",
    province: "ich_chau",
    tier: 3,
    x: 975,
    y: 1115,
    owner: "luu_yen",
    isPass: true,
    isNaval: true,
    links: ["ba_tay", "thuong_dung", "phong_lang", "mach_thanh", "gia_man", "giang_chau"]
  },
  {
    id: "thuong_dung",
    name: "Thượng Dung",
    province: "ich_chau",
    tier: 3,
    x: 995,
    y: 905,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["han_trung", "vu_quan", "phong_lang", "vinh_an"]
  },
  {
    id: "gia_man",
    name: "Phù Lăng",
    province: "ich_chau",
    tier: 4,
    x: 795,
    y: 1225,
    owner: "luu_yen",
    isPass: false,
    isNaval: false,
    links: ["vinh_an", "giang_chau"]
  },
  {
    id: "viet_tuan",
    name: "Việt Tuấn",
    province: "ich_chau",
    tier: 3,
    x: 615,
    y: 1255,
    owner: "luu_yen",
    isPass: false,
    isNaval: false,
    links: ["thanh_do", "kien_ninh", "van_nam"]
  },
  {
    id: "kien_ninh",
    name: "Kiến Ninh",
    province: "ich_chau",
    tier: 3,
    x: 695,
    y: 1355,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["van_nam", "viet_tuan", "giang_chau", "giao_chi"]
  },
  {
    id: "van_nam",
    name: "Vân Nam",
    province: "ich_chau",
    tier: 3,
    x: 565,
    y: 1415,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["viet_tuan", "kien_ninh"]
  },

  /* -------------------- 11. KINH CHÂU (14 thành/ải) -------------------- */
  {
    id: "tuong_duong",
    name: "Tương Dương",
    province: "kinh_chau",
    tier: 2,
    x: 1185,
    y: 1005,
    owner: "luu_bieu",
    isPass: false,
    isNaval: true,
    links: ["phong_lang", "nam_duong", "tan_da", "giang_ha", "mach_thanh"]
  },
  {
    id: "giang_lang",
    name: "Giang Lăng",
    province: "kinh_chau",
    tier: 2,
    x: 1165,
    y: 1125,
    owner: "luu_bieu",
    isPass: false,
    isNaval: true,
    links: ["mach_thanh", "xich_bich", "hoa_dung", "vu_lang"]
  },
  {
    id: "nam_duong",
    name: "Nam Dương",
    province: "kinh_chau",
    tier: 3,
    x: 1195,
    y: 875,
    owner: "vien_thuat",
    isPass: false,
    isNaval: false,
    links: ["hoang_nong", "bac_vong_pha", "tan_da", "tuong_duong", "phong_lang"]
  },
  {
    id: "bac_vong_pha",
    name: "Bác Vọng Pha",
    province: "kinh_chau",
    tier: 4,
    x: 1225,
    y: 925,
    owner: "vien_thuat",
    isPass: true,
    isNaval: false,
    links: ["hoang_nong", "lac_duong", "tan_da", "nam_duong"]
  },
  {
    id: "tan_da",
    name: "Tân Dã",
    province: "kinh_chau",
    tier: 3,
    x: 1265,
    y: 955,
    owner: "luu_bieu",
    isPass: false,
    isNaval: false,
    links: ["nam_duong", "bac_vong_pha", "hua_xuong", "nhu_nam", "tuong_duong"]
  },
  {
    id: "phong_lang",
    name: "Phòng Lăng",
    province: "kinh_chau",
    tier: 4,
    x: 1065,
    y: 995,
    owner: "luu_bieu",
    isPass: true,
    isNaval: false,
    links: ["thuong_dung", "nam_duong", "tuong_duong", "mach_thanh", "vinh_an"]
  },
  {
    id: "mach_thanh",
    name: "Mạch Thành",
    province: "kinh_chau",
    tier: 4,
    x: 1175,
    y: 1065,
    owner: "luu_bieu",
    isPass: true,
    isNaval: false,
    links: ["vinh_an", "phong_lang", "tuong_duong", "giang_lang"]
  },
  {
    id: "hoa_dung",
    name: "Hoa Dung",
    province: "kinh_chau",
    tier: 4,
    x: 1245,
    y: 1115,
    owner: "luu_bieu",
    isPass: true,
    isNaval: true,
    links: ["giang_lang", "xich_bich", "truong_sa", "vu_lang"]
  },
  {
    id: "giang_ha",
    name: "Giang Hạ",
    province: "kinh_chau",
    tier: 3,
    x: 1345,
    y: 1065,
    owner: "luu_bieu",
    isPass: false,
    isNaval: true,
    links: ["tuong_duong", "nhu_nam", "tan_thai", "lu_giang", "sai_tang", "xich_bich"]
  },
  {
    id: "xich_bich",
    name: "Xích Bích",
    province: "kinh_chau",
    tier: 4,
    x: 1335,
    y: 1135,
    owner: "luu_bieu",
    isPass: true,
    isNaval: true,
    links: ["giang_lang", "giang_ha", "sai_tang", "du_chuong", "hoa_dung"]
  },
  {
    id: "truong_sa",
    name: "Trường Sa",
    province: "kinh_chau",
    tier: 3,
    x: 1245,
    y: 1245,
    owner: "ton_kien",
    isPass: false,
    isNaval: true,
    links: ["vu_lang", "hoa_dung", "du_chuong", "que_duong", "linh_lang"]
  },
  {
    id: "vu_lang",
    name: "Vũ Lăng",
    province: "kinh_chau",
    tier: 3,
    x: 1085,
    y: 1215,
    owner: "luu_bieu",
    isPass: false,
    isNaval: false,
    links: ["giang_lang", "hoa_dung", "truong_sa"]
  },
  {
    id: "linh_lang",
    name: "Linh Lăng",
    province: "kinh_chau",
    tier: 3,
    x: 1145,
    y: 1335,
    owner: "ton_kien",
    isPass: false,
    isNaval: false,
    links: ["truong_sa", "que_duong", "thuong_ngo"]
  },
  {
    id: "que_duong",
    name: "Quế Dương",
    province: "kinh_chau",
    tier: 3,
    x: 1285,
    y: 1355,
    owner: "ton_kien",
    isPass: false,
    isNaval: false,
    links: ["linh_lang", "truong_sa", "phien_ngung", "thuong_ngo"]
  },

  /* -------------------- 12. DƯƠNG CHÂU (13 thành/ải) -------------------- */
  {
    id: "kien_nghiep",
    name: "Kiến Nghiệp",
    province: "duong_chau",
    tier: 2,
    x: 1745,
    y: 1005,
    owner: "luu_do",
    isPass: false,
    isNaval: true,
    links: ["tho_xuan", "huu_thai", "quang_lang", "khuc_a", "dan_duong", "nhu_tu_khau"]
  },
  {
    id: "tho_xuan",
    name: "Thọ Xuân",
    province: "duong_chau",
    tier: 2,
    x: 1585,
    y: 925,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["nhu_am", "banh_thanh", "huu_thai", "kien_nghiep", "hop_phi"]
  },
  {
    id: "hop_phi",
    name: "Hợp Phì",
    province: "duong_chau",
    tier: 4,
    x: 1625,
    y: 985,
    owner: "han_trieu",
    isPass: true,
    isNaval: true,
    links: ["tho_xuan", "nhu_tu_khau", "lu_giang"]
  },
  {
    id: "nhu_tu_khau",
    name: "Nhu Tu Khẩu",
    province: "duong_chau",
    tier: 4,
    x: 1685,
    y: 1020,
    owner: "han_trieu",
    isPass: true,
    isNaval: true,
    links: ["hop_phi", "kien_nghiep", "dan_duong"]
  },
  {
    id: "lu_giang",
    name: "Lư Giang",
    province: "duong_chau",
    tier: 3,
    x: 1515,
    y: 1035,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["tan_thai", "hop_phi", "sai_tang", "giang_ha"]
  },
  {
    id: "sai_tang",
    name: "Sài Tang",
    province: "duong_chau",
    tier: 3,
    x: 1455,
    y: 1135,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["xich_bich", "giang_ha", "lu_giang", "ba_duong", "du_chuong"]
  },
  {
    id: "du_chuong",
    name: "Dự Chương",
    province: "duong_chau",
    tier: 3,
    x: 1465,
    y: 1235,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["xich_bich", "sai_tang", "ba_duong", "truong_sa"]
  },
  {
    id: "ba_duong",
    name: "Bà Dương",
    province: "duong_chau",
    tier: 3,
    x: 1585,
    y: 1175,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["sai_tang", "tan_do", "kien_an_dc", "du_chuong"]
  },
  {
    id: "dan_duong",
    name: "Đan Dương",
    province: "duong_chau",
    tier: 3,
    x: 1715,
    y: 1085,
    owner: "luu_do",
    isPass: false,
    isNaval: true,
    links: ["nhu_tu_khau", "kien_nghiep", "khuc_a", "coi_ke", "tan_do"]
  },
  {
    id: "khuc_a",
    name: "Khúc A",
    province: "duong_chau",
    tier: 4,
    x: 1825,
    y: 1025,
    owner: "luu_do",
    isPass: false,
    isNaval: true,
    links: ["kien_nghiep", "quang_lang", "ngo_quan", "dan_duong"]
  },
  {
    id: "ngo_quan",
    name: "Ngô Quận",
    province: "duong_chau",
    tier: 3,
    x: 1905,
    y: 1065,
    owner: "luu_do",
    isPass: false,
    isNaval: true,
    links: ["khuc_a", "coi_ke"]
  },
  {
    id: "tan_do",
    name: "Tân Đô",
    province: "duong_chau",
    tier: 4,
    x: 1745,
    y: 1165,
    owner: "han_trieu",
    isPass: false,
    isNaval: false,
    links: ["dan_duong", "coi_ke", "kien_an_dc", "ba_duong"]
  },
  {
    id: "coi_ke",
    name: "Cối Kê",
    province: "duong_chau",
    tier: 3,
    x: 1915,
    y: 1175,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["dan_duong", "ngo_quan", "tan_do"]
  },
  {
    id: "kien_an_dc",
    name: "Kiến An",
    province: "duong_chau",
    tier: 3,
    x: 1765,
    y: 1335,
    owner: "han_trieu",
    isPass: false,
    isNaval: true,
    links: ["ba_duong", "tan_do"]
  },

  /* -------------------- 13. GIAO CHÂU (9 thành/ải) -------------------- */
  {
    id: "long_bien",
    name: "Long Biên",
    province: "giao_chau",
    tier: 2,
    x: 1035,
    y: 1565,
    owner: "si_nhiep",
    isPass: false,
    isNaval: true,
    links: ["giao_chi", "quy_mon_quan", "cuu_chan"]
  },
  {
    id: "giao_chi",
    name: "Mê Linh",
    province: "giao_chau",
    tier: 3,
    x: 915,
    y: 1525,
    owner: "si_nhiep",
    isPass: false,
    isNaval: false,
    links: ["kien_ninh", "long_bien"]
  },
  {
    id: "quy_mon_quan",
    name: "Quỷ Môn Quan",
    province: "giao_chau",
    tier: 4,
    x: 1085,
    y: 1495,
    owner: "si_nhiep",
    isPass: true,
    isNaval: false,
    links: ["uat_lam", "hop_pho", "long_bien"]
  },
  {
    id: "uat_lam",
    name: "Uất Lâm",
    province: "giao_chau",
    tier: 3,
    x: 1065,
    y: 1425,
    owner: "si_nhiep",
    isPass: false,
    isNaval: false,
    links: ["thuong_ngo", "hop_pho", "quy_mon_quan"]
  },
  {
    id: "thuong_ngo",
    name: "Thương Ngô",
    province: "giao_chau",
    tier: 3,
    x: 1215,
    y: 1455,
    owner: "si_nhiep",
    isPass: false,
    isNaval: true,
    links: ["linh_lang", "que_duong", "phien_ngung", "uat_lam"]
  },
  {
    id: "phien_ngung",
    name: "Phiên Ngưng",
    province: "giao_chau",
    tier: 3,
    x: 1415,
    y: 1515,
    owner: "si_nhiep",
    isPass: false,
    isNaval: true,
    links: ["thuong_ngo", "que_duong"]
  },
  {
    id: "hop_pho",
    name: "Hợp Phố",
    province: "giao_chau",
    tier: 3,
    x: 1215,
    y: 1565,
    owner: "si_nhiep",
    isPass: false,
    isNaval: true,
    links: ["quy_mon_quan", "uat_lam"]
  },
  {
    id: "cuu_chan",
    name: "Cửu Chân",
    province: "giao_chau",
    tier: 3,
    x: 1015,
    y: 1645,
    owner: "si_nhiep",
    isPass: false,
    isNaval: true,
    links: ["long_bien", "nhat_nam"]
  },
  {
    id: "nhat_nam",
    name: "Nhật Nam",
    province: "giao_chau",
    tier: 4,
    x: 1085,
    y: 1705,
    owner: "si_nhiep",
    isPass: false,
    isNaval: true,
    links: ["cuu_chan"]
  }
];

/* Chuẩn hóa đối xứng 2 chiều cho toàn bộ đường hành quân */
(function normalizeRoadGraph() {
  const byId = new Map(CITIES_DATA.map((c) => [c.id, c]));
  for (const city of CITIES_DATA) {
    city.links = Array.from(new Set(city.links.filter((id) => byId.has(id) && id !== city.id)));
  }
  for (const city of CITIES_DATA) {
    for (const targetId of city.links) {
      const target = byId.get(targetId);
      if (target && !target.links.includes(city.id)) {
        target.links.push(city.id);
      }
    }
  }
})();
