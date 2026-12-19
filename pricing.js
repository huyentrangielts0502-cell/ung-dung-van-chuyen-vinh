/* Tính giá — hàm thuần, không phụ thuộc giao diện (chạy được cả trong Node để kiểm thử) */
(function (root) {
  const R = 6371;
  function khoangCachKm(a, b) {
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function trongNoiThanh(diem, cfg) {
    return !!diem && khoangCachKm(diem, cfg.trungTam) <= cfg.banKinhNoiThanhKm;
  }

  function lamTron1000(x) { return Math.round(x / 1000) * 1000; }

  /* Tiền thuê xe */
  function tienXe(loaiXe, km, diemDi, diemDen, cfg) {
    const xe = cfg.xe[loaiXe];
    const noiThanh = trongNoiThanh(diemDi, cfg) && trongNoiThanh(diemDen, cfg);
    if (noiThanh) return { tien: xe.donGiaNoiThanh, noiThanh: true, moTa: "Đồng giá nội thành Vinh" };
    let tien = lamTron1000(km * xe.giaMoiKm);
    let moTa = `${km.toFixed(1).replace(".", ",")} km × ${(xe.giaMoiKm / 1000)}k/km`;
    if (cfg.ngoaiThanhToiThieuBangNoiThanh && tien < xe.donGiaNoiThanh) {
      tien = xe.donGiaNoiThanh;
      moTa += " (áp giá tối thiểu)";
    }
    return { tien, noiThanh: false, moTa };
  }

  /* Gợi ý xe theo khối (m³) hoặc cân nặng (kg) */
  function goiYXe(khoi, kg) {
    khoi = +khoi || 0; kg = +kg || 0;
    if (khoi > 18 || kg > 2500) return { xe: "2.5", nhieuChuyen: true,
      lyDo: "Vượt sức chở 1 xe 2,5 tấn (trên 18 khối hoặc 2,5 tấn) — cần 2 xe hoặc chở nhiều chuyến." };
    if (khoi > 9 || kg > 1500) return { xe: "2.5", nhieuChuyen: false,
      lyDo: "Từ 10–18 khối hoặc 1,5–2,5 tấn hàng nên chọn xe 2,5 tấn." };
    if (khoi > 0 || kg > 0) return { xe: "1.4", nhieuChuyen: false,
      lyDo: "Từ 1–9 khối hoặc 50 kg–1,5 tấn hàng nên chọn xe 1,4 tấn." };
    return null;
  }

  /* Bốc xếp 2 đầu cho chuyển nhà.
     dau = [{tang:1..5, thangMay:bool}, {…}] (điểm đi, điểm đến) */
  function tienBocXepChuyenNha(loaiXe, khoiLuong, dau, cfg) {
    const bang = cfg.bocXepChuyenNha[khoiLuong === "ca" ? "caXe" : "nuaXe"];
    const tangThem = dau.reduce((s, d) => s + (d.thangMay ? 0 : Math.max(0, (+d.tang || 1) - 1)), 0);
    const tien = (bang.coBan + tangThem * bang.moiTang) * cfg.xe[loaiXe].heSoBocXep;
    return { tien, tangThem };
  }

  /* Bốc xếp hàng hóa: theo tấn, làm tròn lên 0,5 tấn, tối thiểu 1 tấn, tối đa 3 tấn */
  function tienBocXepHangHoa(kg, cfg) {
    const b = cfg.bocXepHangHoa;
    const tan = (+kg || 0) / 1000;
    if (tan <= 0) return { tien: 0, tan: 0, vuot: false };
    if (tan > b.toiDaTan) return { tien: null, tan, vuot: true };
    const tanTinh = Math.max(1, Math.ceil(tan / b.lamTronTan) * b.lamTronTan);
    return { tien: lamTron1000(tanTinh * b.moiTan), tan: tanTinh, vuot: false };
  }

  /* chon = { id: {thao:n, lap:n} | {thaoLap:n} } */
  function tienThaoLap(chon, cfg) {
    const dong = [];
    let tong = 0;
    for (const m of cfg.thaoLap) {
      const c = chon[m.id];
      if (!c) continue;
      if (m.thaoLap != null) {
        if (c.thaoLap > 0) { const t = c.thaoLap * m.thaoLap; tong += t; dong.push({ ten: `${m.ten} — tháo lắp ×${c.thaoLap}`, tien: t }); }
      } else {
        if (c.thao > 0) { const t = c.thao * m.thao; tong += t; dong.push({ ten: `${m.ten} — tháo ×${c.thao}`, tien: t }); }
        if (c.lap > 0) { const t = c.lap * m.lap; tong += t; dong.push({ ten: `${m.ten} — lắp ×${c.lap}`, tien: t }); }
      }
    }
    return { tong, dong };
  }

  function tienCoc(tong, phanTram) {
    return Math.ceil((tong * phanTram) / 100 / 10000) * 10000;
  }

  const api = { khoangCachKm, trongNoiThanh, tienXe, goiYXe, tienBocXepChuyenNha, tienBocXepHangHoa, tienThaoLap, tienCoc };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Pricing = api;
})(this);
