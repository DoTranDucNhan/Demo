/* Tam Quốc Đế Vương — data_geo_features.js
   Dữ liệu địa lý thật (Kinh/Vĩ độ): Phép chiếu d3-geo, Sông ngòi thật, Hồ, Dãy núi & 144 Thành trì/Quan ải */

const GEO_PROJECTION_CONFIG = {
  center: [108.5, 30.5],
  parallels: [22, 40],
  scale: 6450,
  translate: [2320, 1780]
};

function createThreeKingdomsProjection() {
  if (typeof d3 !== "undefined" && typeof d3.geoConicEqualArea === "function") {
    return d3
      .geoConicEqualArea()
      .parallels(GEO_PROJECTION_CONFIG.parallels)
      .rotate([-GEO_PROJECTION_CONFIG.center[0], 0])
      .center([0, GEO_PROJECTION_CONFIG.center[1]])
      .scale(GEO_PROJECTION_CONFIG.scale)
      .translate(GEO_PROJECTION_CONFIG.translate);
  }
  // Fallback tuyến tính nếu chạy trong môi trường không có d3 (chỉ dùng cho Node check)
  return ([lng, lat]) => [
    1630 + (lng - 108.5) * 88,
    1320 - (lat - 31.8) * 105
  ];
}

/* ---------------- SÔNG NGÒI THEO TỌA ĐỘ KINH/VĨ ĐỘ THẬT ---------------- */
const REAL_RIVERS_GEO = [
  {
    id: "hoang_ha",
    name: "Hoàng Hà",
    width: 6.2,
    major: true,
    coords: [
      [96.2, 34.9], [97.4, 34.7], [98.5, 34.4], [99.6, 34.2], [100.6, 34.5],
      [101.6, 34.1], [102.3, 33.8], [102.6, 34.4], [101.9, 35.1], [101.3, 35.8],
      [102.2, 36.0], [103.1, 36.0], [103.83, 36.06], [104.3, 36.6], [104.9, 37.3],
      [105.6, 37.5], [106.1, 38.0], [106.4, 38.6], [106.7, 39.2], [106.8, 39.8],
      [106.9, 40.3], [107.4, 40.7], [108.2, 40.85], [109.1, 40.7], [109.9, 40.55],
      [110.7, 40.35], [111.3, 40.15], [111.2, 39.5], [111.0, 38.8], [110.75, 38.1],
      [110.65, 37.4], [110.55, 36.7], [110.45, 36.0], [110.4, 35.3], [110.3, 34.62],
      [110.9, 34.72], [111.5, 34.82], [112.1, 34.92], [112.6, 34.95], [113.2, 34.92],
      [113.7, 34.93], [114.3, 34.94], [114.9, 35.02], [115.3, 35.35], [115.7, 35.75],
      [116.2, 36.15], [116.8, 36.6], [117.3, 36.95], [117.9, 37.3], [118.5, 37.65],
      [119.1, 37.82]
    ]
  },
  {
    id: "truong_giang",
    name: "Trường Giang",
    width: 7.4,
    major: true,
    coords: [
      [99.1, 29.8], [99.6, 28.4], [100.1, 27.2], [100.8, 26.5], [101.7, 26.6],
      [102.5, 26.9], [103.0, 27.6], [103.6, 28.3], [104.2, 28.7], [104.64, 28.77],
      [105.1, 28.85], [105.45, 28.9], [105.85, 29.05], [106.2, 29.25], [106.55, 29.56],
      [107.0, 29.75], [107.4, 29.88], [107.85, 30.25], [108.38, 30.82], [108.85, 30.95],
      [109.52, 31.02], [110.1, 31.04], [110.7, 30.98], [111.29, 30.7], [111.65, 30.42],
      [112.2, 30.33], [112.6, 30.05], [112.95, 29.75], [113.15, 29.45], [113.45, 29.72],
      [113.85, 29.92], [114.28, 30.58], [114.85, 30.45], [115.3, 30.15], [115.75, 29.82],
      [116.0, 29.73], [116.35, 29.92], [116.8, 30.25], [117.05, 30.52], [117.48, 30.75],
      [117.95, 31.05], [118.37, 31.34], [118.55, 31.72], [118.79, 32.06], [119.15, 32.2],
      [119.45, 32.22], [119.95, 32.1], [120.4, 32.02], [120.88, 31.95], [121.35, 31.65],
      [121.85, 31.35]
    ]
  },
  {
    id: "han_thuy",
    name: "Hán Thủy",
    width: 4.0,
    major: false,
    coords: [
      [106.35, 33.15], [106.75, 33.1], [107.03, 33.07], [107.5, 33.05], [108.05, 32.95],
      [108.55, 32.85], [109.02, 32.69], [109.6, 32.82], [110.2, 32.88], [110.75, 32.78],
      [111.15, 32.55], [111.65, 32.35], [112.14, 32.02], [112.35, 31.65], [112.55, 31.22],
      [112.7, 30.82], [113.05, 30.55], [113.5, 30.48], [113.9, 30.54], [114.28, 30.58]
    ]
  },
  {
    id: "hoai_ha",
    name: "Hoài Hà",
    width: 3.8,
    major: false,
    coords: [
      [113.3, 32.4], [113.8, 32.3], [114.3, 32.25], [114.8, 32.32], [115.3, 32.42],
      [115.8, 32.5], [116.3, 32.58], [116.78, 32.58], [117.15, 32.75], [117.42, 32.95],
      [117.85, 33.0], [118.3, 33.15], [118.75, 33.35], [119.05, 33.62], [119.55, 33.9],
      [120.2, 34.15]
    ]
  },
  {
    id: "vi_thuy",
    name: "Vị Thủy",
    width: 3.3,
    major: false,
    coords: [
      [104.2, 35.0], [104.8, 34.82], [105.4, 34.65], [105.85, 34.55], [106.45, 34.48],
      [107.15, 34.36], [107.75, 34.3], [108.35, 34.3], [108.94, 34.34], [109.55, 34.46],
      [110.05, 34.58], [110.3, 34.62]
    ]
  },
  {
    id: "tuong_giang",
    name: "Tương Giang",
    width: 3.0,
    major: false,
    coords: [
      [110.7, 25.6], [111.1, 26.05], [111.6, 26.45], [112.15, 26.75], [112.6, 26.92],
      [112.88, 27.35], [112.95, 27.85], [112.95, 28.22], [112.85, 28.75], [112.92, 29.25]
    ]
  },
  {
    id: "cam_giang",
    name: "Cám Giang",
    width: 2.8,
    major: false,
    coords: [
      [114.95, 25.85], [115.05, 26.4], [115.0, 27.1], [115.35, 27.75], [115.72, 28.35],
      [115.88, 28.68], [116.15, 29.15], [116.25, 29.65]
    ]
  },
  {
    id: "chau_giang",
    name: "Tây Giang",
    width: 3.4,
    major: false,
    coords: [
      [106.8, 23.85], [107.6, 23.55], [108.4, 23.2], [109.2, 23.15], [110.05, 23.45],
      [110.7, 23.48], [111.3, 23.48], [112.0, 23.15], [112.65, 23.08], [113.26, 23.1],
      [113.65, 22.75]
    ]
  },
  {
    id: "hong_ha",
    name: "Hồng Hà",
    width: 3.0,
    major: false,
    coords: [
      [102.5, 23.5], [103.5, 22.8], [104.1, 22.35], [104.85, 21.75], [105.45, 21.25],
      [105.85, 21.03], [106.25, 20.65], [106.58, 20.28]
    ]
  },
  {
    id: "hai_ha",
    name: "Hải Hà",
    width: 2.7,
    major: false,
    coords: [
      [114.6, 37.8], [115.3, 38.0], [116.1, 38.25], [116.75, 38.65], [117.2, 39.12],
      [117.7, 39.0]
    ]
  }
];

/* ---------------- CÁC HỒ LỚN THEO TỌA ĐỘ THẬT ---------------- */
const REAL_LAKES_GEO = [
  {
    name: "Động Đình Hồ",
    coords: [
      [112.15, 29.25], [112.55, 29.45], [113.05, 29.38], [113.15, 29.02],
      [112.75, 28.78], [112.25, 28.88], [112.15, 29.25]
    ]
  },
  {
    name: "Bà Dương Hồ",
    coords: [
      [116.08, 29.52], [116.45, 29.48], [116.65, 29.02], [116.38, 28.78],
      [116.05, 29.05], [116.08, 29.52]
    ]
  },
  {
    name: "Thái Hồ",
    coords: [
      [119.95, 31.38], [120.38, 31.42], [120.48, 31.02], [120.08, 30.95],
      [119.88, 31.18], [119.95, 31.38]
    ]
  }
];

/* ---------------- DÃY NÚI THỦY MẶC ĐÚNG VỊ TRÍ ĐỊA LÝ THẬT ---------------- */
const REAL_MOUNTAINS_GEO = [
  // Tần Lĩnh (giữa Quan Trung & Hán Trung)
  { name: "Tần Lĩnh", peaks: [[105.6, 34.1], [106.5, 34.0], [107.4, 33.9], [108.3, 33.85], [109.2, 33.82], [110.1, 33.85], [110.9, 33.95]] },
  // Thái Hành Sơn (giữa Tinh Châu & Ký Châu)
  { name: "Thái Hành Sơn", peaks: [[113.2, 35.5], [113.5, 36.2], [113.8, 37.0], [114.1, 37.8], [114.4, 38.6], [114.8, 39.4]] },
  // Yên Sơn & Trường Bạch (Bắc U Châu / Liêu Đông)
  { name: "Yên Sơn", peaks: [[115.6, 40.5], [116.8, 40.6], [118.0, 40.5], [119.3, 40.7], [120.6, 41.2], [124.2, 41.7], [125.6, 42.1]] },
  // Kỳ Liên Sơn (Lương Châu / Hà Tây)
  { name: "Kỳ Liên Sơn", peaks: [[96.2, 39.2], [97.8, 38.8], [99.3, 38.3], [100.8, 37.7], [102.2, 37.2]] },
  // Đại Ba Sơn & Mân Sơn (bao quanh Ba Thục / Ích Châu)
  { name: "Ba Thục Sơn", peaks: [[102.8, 31.8], [103.5, 32.6], [104.8, 32.7], [106.2, 32.4], [107.6, 32.1], [109.0, 31.8], [110.2, 31.5]] },
  // Hoành Đoạn / Vân Quý (Nam Ích Châu)
  { name: "Vân Quý Sơn", peaks: [[100.8, 26.8], [101.8, 25.8], [103.5, 25.5], [105.2, 26.2], [106.8, 26.8]] },
  // Nam Lĩnh & Vũ Di Sơn (giữa Kinh/Dương Châu & Giao Châu)
  { name: "Nam Lĩnh", peaks: [[110.4, 25.3], [111.8, 25.2], [113.2, 25.1], [114.6, 25.3], [116.2, 26.2], [117.5, 27.3], [118.6, 28.4]] },
  // Đại Biệt Sơn (giữa Dự Châu & Dương/Kinh Châu)
  { name: "Đại Biệt Sơn", peaks: [[114.6, 31.5], [115.4, 31.2], [116.2, 31.0]] },
  // Thái Sơn (Sơn Đông)
  { name: "Thái Sơn", peaks: [[117.1, 36.25], [117.7, 36.15]] }
];

/* ---------------- TỌA ĐỘ KINH ĐỘ / VĨ ĐỘ THẬT CỦA 144 THÀNH TRÌ & QUAN ẢI ---------------- */
const CITY_COORDS_LATLNG = {
  // TƯ LỆ
  lac_duong: [112.45, 34.62],
  truong_an: [108.94, 34.26],
  ho_lao_quan: [113.21, 34.81],
  ham_coc_quan: [110.95, 34.64],
  dong_quan: [110.24, 34.61],
  vu_quan: [110.48, 33.48],
  ha_noi: [112.95, 35.12],
  ha_dong: [111.01, 35.03],
  hoang_nong: [110.90, 34.52],
  phu_phong: [107.88, 34.37],
  phung_duc: [109.94, 34.80],
  kinh_trieu: [109.51, 34.50],

  // DỰ CHÂU
  hua_xuong: [113.85, 34.04],
  nhu_nam: [114.36, 33.01],
  dinh_xuyen: [113.48, 34.15],
  tran_quan: [114.88, 33.73],
  tieu_quan: [115.78, 33.86],
  luong_quoc: [115.65, 34.44],
  lo_quan: [116.99, 35.60],
  tan_thai: [114.97, 32.75],
  nhu_am: [115.81, 32.89],

  // DUYỆN CHÂU
  tran_luu: [114.52, 34.68],
  boc_duong: [115.03, 35.76],
  quan_do: [113.98, 34.72],
  bach_ma: [114.52, 35.58],
  dien_tan: [114.18, 35.18],
  dong_quan_dc: [115.48, 35.92],
  son_duong: [116.12, 35.18],
  nhiem_thanh: [116.59, 35.42],
  te_bac: [116.46, 36.28],
  thai_son: [117.12, 36.19],

  // KÝ CHÂU
  nghiep_thanh: [114.48, 36.25],
  nam_pi: [116.71, 38.04],
  o_sao: [114.42, 35.10],
  thanh_ha: [115.67, 37.07],
  tin_do: [115.57, 37.55],
  cu_loc: [115.03, 37.22],
  trieu_quoc: [114.49, 36.61],
  thuong_son: [114.57, 38.14],
  trung_son: [114.99, 38.51],
  ha_gian: [116.09, 38.44],
  gioi_kieu: [116.12, 37.75],

  // THANH CHÂU
  lam_truy: [118.31, 36.82],
  bac_hai: [119.16, 36.71],
  binh_nguyen: [116.43, 37.16],
  nhac_an: [118.12, 37.26],
  te_quoc: [117.12, 36.67],
  dong_lai: [120.38, 37.18],
  bong_lai: [120.76, 37.81],
  tuc_mac: [120.45, 36.39],

  // TỪ CHÂU
  ha_bi: [117.95, 34.31],
  banh_thanh: [117.18, 34.26],
  tieu_bai: [116.94, 34.73],
  lang_gia: [118.35, 35.10],
  dong_hai: [119.16, 34.60],
  dam_huyen: [118.36, 34.62],
  hoai_am: [119.02, 33.61],
  huu_thai: [118.52, 33.01],
  quang_lang: [119.42, 32.40],

  // U CHÂU
  ke_thanh: [116.38, 39.90],
  bac_binh: [118.18, 39.88],
  trac_quan: [115.97, 39.48],
  cu_dung_quan: [116.07, 40.29],
  thuong_coc: [115.53, 40.38],
  dai_quan: [114.56, 39.84],
  ngu_duong: [116.84, 40.37],
  lieu_tay: [119.55, 40.25],
  son_hai_quan: [119.75, 40.01],
  lieu_dong: [123.17, 41.27],

  // TINH CHÂU
  tan_duong: [112.50, 37.75],
  thuong_dang: [113.11, 36.19],
  ho_quan: [113.42, 36.11],
  tay_ha: [111.14, 37.52],
  dinh_tuong: [111.82, 40.28],
  nhan_mon: [112.95, 39.07],
  nhan_mon_quan: [112.87, 39.19],
  van_trung: [111.19, 40.27],
  ngu_nguyen: [109.84, 40.66],

  // LƯƠNG CHÂU
  vu_uy: [102.64, 37.93],
  thien_thuy: [105.72, 34.58],
  kim_thanh: [103.83, 36.06],
  tay_binh: [101.78, 36.62],
  truong_dich: [100.45, 38.93],
  tuu_tuyen: [98.49, 39.73],
  don_hoang: [94.66, 40.14],
  an_dinh: [107.30, 35.56],
  nhai_dinh: [106.05, 34.88],
  tran_thuong: [107.14, 34.36],
  ky_son: [105.30, 34.05],
  vu_do: [104.92, 33.39],

  // ÍCH CHÂU
  thanh_do: [104.06, 30.67],
  han_trung: [107.03, 33.07],
  bao_tich: [107.18, 33.62],
  duong_binh_quan: [106.67, 33.15],
  dinh_quan_son: [106.65, 33.08],
  kiem_cac: [105.53, 32.29],
  tu_dong: [105.16, 31.63],
  mien_truc_quan: [104.40, 31.26],
  quang_han: [104.28, 30.98],
  ba_tay: [105.97, 31.56],
  giang_chau: [106.55, 29.56],
  vinh_an: [109.52, 31.02],
  thuong_dung: [110.22, 32.22],
  gia_man: [107.39, 29.70],
  viet_tuan: [102.26, 27.88],
  kien_ninh: [103.80, 25.50],
  van_nam: [100.23, 25.60],

  // KINH CHÂU
  tuong_duong: [112.14, 32.01],
  giang_lang: [112.19, 30.35],
  nam_duong: [112.53, 33.00],
  bac_vong_pha: [112.78, 33.18],
  tan_da: [112.36, 32.52],
  phong_lang: [110.74, 32.06],
  mach_thanh: [111.98, 30.72],
  hoa_dung: [112.56, 29.53],
  giang_ha: [114.30, 30.58],
  xich_bich: [113.89, 29.87],
  truong_sa: [112.94, 28.23],
  vu_lang: [111.70, 29.03],
  linh_lang: [111.61, 26.23],
  que_duong: [113.03, 25.77],

  // DƯƠNG CHÂU
  kien_nghiep: [118.79, 32.06],
  tho_xuan: [116.78, 32.58],
  hop_phi: [117.28, 31.86],
  nhu_tu_khau: [117.98, 31.42],
  lu_giang: [116.58, 31.05],
  sai_tang: [115.99, 29.71],
  du_chuong: [115.86, 28.68],
  ba_duong: [116.67, 29.00],
  dan_duong: [118.76, 30.94],
  khuc_a: [119.57, 32.00],
  ngo_quan: [120.62, 31.30],
  tan_do: [118.43, 29.60],
  coi_ke: [120.58, 30.00],
  kien_an_dc: [118.32, 27.04],

  // GIAO CHÂU
  long_bien: [105.85, 21.03],
  giao_chi: [105.68, 21.18],
  quy_mon_quan: [109.98, 22.62],
  uat_lam: [110.16, 22.64],
  thuong_ngo: [111.28, 23.48],
  phien_ngung: [113.26, 23.13],
  hop_pho: [109.20, 21.66],
  cuu_chan: [105.78, 19.81],
  nhat_nam: [107.59, 16.46]
};

let THREE_KINGDOMS_PROJECTION = null;

function initRealGeoCoordinates() {
  THREE_KINGDOMS_PROJECTION = createThreeKingdomsProjection();

  // 1. Chiếu toàn bộ 144 thành trì / quan ải từ [lng, lat] thật sang tọa độ bản đồ (x, y)
  if (typeof CITIES_DATA !== "undefined") {
    const anchors = new Map();
    for (const c of CITIES_DATA) {
      const ll = CITY_COORDS_LATLNG[c.id];
      if (!ll) continue;
      c.lng = ll[0];
      c.lat = ll[1];
      const pt = THREE_KINGDOMS_PROJECTION(ll);
      if (pt) {
        c.x = pt[0];
        c.y = pt[1];
        anchors.set(c.id, [pt[0], pt[1]]);
      }
    }

    const canCheckLand =
      typeof d3 !== "undefined" &&
      typeof d3.geoContains === "function" &&
      typeof THREE_KINGDOMS_PROJECTION.invert === "function" &&
      typeof EAST_ASIA_LAND_GEOJSON !== "undefined";

    const isOnLand = (x, y) => {
      if (!canCheckLand) return true;
      const ll = THREE_KINGDOMS_PROJECTION.invert([x, y]);
      if (!ll || !Number.isFinite(ll[0]) || !Number.isFinite(ll[1])) return false;
      return d3.geoContains(EAST_ASIA_LAND_GEOJSON, ll);
    };

    // 2. Bộ giải tách chồng lấn thông minh (Force-Directed Relaxation có neo tọa độ thật & giữ trên đất liền)
    const maxDriftFor = (tier) => (tier === 1 ? 34 : tier === 2 ? 78 : tier === 3 ? 116 : 138);
    const springFor = (tier) => (tier === 1 ? 0.34 : tier === 2 ? 0.12 : 0.05);

    const TOTAL_ITERS = 86;
    for (let iter = 0; iter < TOTAL_ITERS; iter++) {
      let movedAny = false;
      for (let i = 0; i < CITIES_DATA.length; i++) {
        for (let j = i + 1; j < CITIES_DATA.length; j++) {
          const a = CITIES_DATA[i];
          const b = CITIES_DATA[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);
          // Khoảng cách tối thiểu rộng thoáng giữa 2 thành để kiến trúc 3D và nhãn tên không chen chúc
          const minSep =
            a.tier === 1 || b.tier === 1
              ? 128
              : a.tier === 2 || b.tier === 2
                ? 114
                : a.tier === 3 || b.tier === 3
                  ? 100
                  : 90;
          if (dist < minSep) {
            if (dist < 0.01) {
              dx = ((i * 37 + j * 13) % 7) - 3 || 1;
              dy = ((i * 19 + j * 29) % 7) - 3 || 1;
              dist = Math.hypot(dx, dy);
            }
            const overlap = (minSep - dist) * 0.58;
            const ux = dx / dist;
            const uy = dy / dist;
            // Thành cấp cao hơn (Kinh đô / Châu phủ) ít bị đẩy hơn thành cấp nhỏ
            const wA = a.tier === 1 ? 0.14 : a.tier === 2 ? 0.35 : 0.52;
            const wB = b.tier === 1 ? 0.14 : b.tier === 2 ? 0.35 : 0.52;
            const wSum = wA + wB || 1;

            const nAx = a.x - ux * overlap * (wA / wSum) * 2;
            const nAy = a.y - uy * overlap * (wA / wSum) * 2;
            const nBx = b.x + ux * overlap * (wB / wSum) * 2;
            const nBy = b.y + uy * overlap * (wB / wSum) * 2;

            if (!canCheckLand || isOnLand(nAx, nAy)) {
              a.x = nAx;
              a.y = nAy;
            }
            if (!canCheckLand || isOnLand(nBx, nBy)) {
              b.x = nBx;
              b.y = nBy;
            }
            movedAny = true;
          }
        }
      }

      // Lực lò xo kéo nhẹ về tọa độ địa lý thật (tắt dần ở 18 vòng cuối để không kéo ngược gây sát nhau) & giới hạn độ lệch tối đa
      const springFade = iter < TOTAL_ITERS - 18 ? 1 : 0;
      for (const c of CITIES_DATA) {
        const anc = anchors.get(c.id);
        if (!anc) continue;
        if (springFade > 0) {
          const sp = springFor(c.tier) * springFade;
          const pullX = c.x + (anc[0] - c.x) * sp;
          const pullY = c.y + (anc[1] - c.y) * sp;
          if (!canCheckLand || isOnLand(pullX, pullY)) {
            c.x = pullX;
            c.y = pullY;
          }
        }

        const ddx = c.x - anc[0];
        const ddy = c.y - anc[1];
        const drift = Math.hypot(ddx, ddy);
        const maxD = maxDriftFor(c.tier);
        if (drift > maxD) {
          const cx = anc[0] + (ddx / drift) * maxD;
          const cy = anc[1] + (ddy / drift) * maxD;
          if (!canCheckLand || isOnLand(cx, cy)) {
            c.x = cx;
            c.y = cy;
          }
        }
      }
      if (!movedAny && springFade === 0) break;
    }

    for (const c of CITIES_DATA) {
      c.x = Math.round(c.x);
      c.y = Math.round(c.y);
    }
  }

  // 3. Tự động cập nhật tâm nhãn 13 Châu theo trung tâm địa lý thật của các thành thuộc châu đó
  if (typeof PROVINCES_DATA !== "undefined" && typeof CITIES_DATA !== "undefined") {
    for (const p of PROVINCES_DATA) {
      const pCities = CITIES_DATA.filter((c) => c.province === p.id);
      if (pCities.length > 0) {
        p.labelX = Math.round(pCities.reduce((s, c) => s + c.x, 0) / pCities.length);
        p.labelY = Math.round(pCities.reduce((s, c) => s + c.y, 0) / pCities.length);
      }
    }
  }
}

if (typeof CITIES_DATA !== "undefined") {
  initRealGeoCoordinates();
}
