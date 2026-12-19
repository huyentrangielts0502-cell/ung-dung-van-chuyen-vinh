/* ==========================================================
   CẤU HÌNH — chủ xe chỉ cần sửa file này
   ========================================================== */
window.APP_CONFIG = {
  tenDichVu: "Xe Tải Vinh",
  hotline: "0335 153 737",
  zalo: "0335153737",
  emailNhanDon: "lekehoa86@gmail.com", // Gmail nhận đơn

  /* Ngân hàng nhận tiền — dùng mã QR VietQR (mọi app ngân hàng quét được)
     maNganHang: mã viết tắt theo VietQR, ví dụ: VCB, MB, TCB, ICB (VietinBank),
     BIDV, VBA (Agribank), ACB, VPB, TPB, STB (Sacombank)…                    */
  nganHang: {
    maNganHang: "ICB",              // VietinBank
    soTaiKhoan: "100871389548",
    chuTaiKhoan: "LE KE HOA"
  },
  phanTramCoc: 30,                  // % tiền đặt cọc

  /* Nhận đơn vào Google Sheets (xem HUONG-DAN.md). Để trống = chỉ gửi qua Zalo */
  googleScriptUrl: "",

  /* Vùng nội thành Vinh: đường kính 10 km → bán kính 5 km quanh trung tâm */
  trungTam: { lat: 18.6734, lng: 105.6922, ten: "Quảng trường Hồ Chí Minh" },
  banKinhNoiThanhKm: 5,

  /* Bảng giá (đồng) */
  xe: {
    "1.4": { ten: "Xe 1,4 tấn", donGiaNoiThanh: 200000, giaMoiKm: 15000, heSoBocXep: 1 },
    "2.5": { ten: "Xe 2,5 tấn", donGiaNoiThanh: 250000, giaMoiKm: 20000, heSoBocXep: 2 }
  },
  // Ngoài thành phố: tiền xe = số km × giá/km, nhưng không thấp hơn giá nội thành
  ngoaiThanhToiThieuBangNoiThanh: true,

  bocXepChuyenNha: {               // cho xe 1,4 tấn; xe 2,5 tấn nhân heSoBocXep (×2)
    nuaXe: { coBan: 200000, moiTang: 100000 },
    caXe:  { coBan: 400000, moiTang: 200000 }
  },
  bocXepHangHoa: { moiTan: 300000, toiDaTan: 3, lamTronTan: 0.5 },

  /* Tháo lắp: "thao"/"lap" là giá riêng; "thaoLap" là giá trọn tháo + lắp */
  thaoLap: [
    { id: "tu2", ten: "Tủ nhựa/gỗ 2 cánh", thao: 100000, lap: 100000 },
    { id: "tu3", ten: "Tủ nhựa/gỗ 3 cánh", thao: 200000, lap: 200000 },
    { id: "tu4", ten: "Tủ nhựa/gỗ 4 cánh", thao: 300000, lap: 300000 },
    { id: "tu5", ten: "Tủ nhựa/gỗ 5 cánh", thao: 400000, lap: 400000 },
    { id: "tu6", ten: "Tủ nhựa/gỗ 6 cánh", thao: 500000, lap: 500000 },
    { id: "dieuhoa", ten: "Điều hòa", thao: 200000, lap: 400000 },
    { id: "nonglanh", ten: "Bình nóng lạnh", thao: 100000, lap: 200000 },
    { id: "locnuoc", ten: "Máy lọc nước", thao: 100000, lap: 100000 },
    { id: "maygiat", ten: "Máy giặt", thao: 50000, lap: 50000 },
    { id: "giuong", ten: "Giường", thaoLap: 50000 },
    { id: "ban15", ten: "Bàn gỗ 1–1,5 m", thaoLap: 100000 },
    { id: "ban3", ten: "Bàn gỗ 2–3 m", thaoLap: 300000 },
    { id: "quat", ten: "Quạt", thaoLap: 50000 },
    { id: "tivi", ten: "Tivi", thaoLap: 50000 },
    { id: "bongden", ten: "Bóng đèn", thaoLap: 50000 }
  ]
};
