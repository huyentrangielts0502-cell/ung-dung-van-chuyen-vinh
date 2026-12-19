/**
 * XE TẢI VINH — NHẬN ĐƠN: GỬI GMAIL + LƯU GOOGLE SHEETS + LƯU ẢNH VÀO DRIVE
 * Cách cài: xem HUONG-DAN-GMAIL.md
 */
const EMAIL_NHAN_DON = "lekehoa86@gmail.com";   // Gmail nhận thông báo đơn mới
const SHEET_NAME = "DonHang";
const FOLDER_NAME = "Anh do chuyen nha";

function doPost(e) {
  const o = JSON.parse(e.postData.contents);
  xuLyDon(o);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}

function xuLyDon(o) {
  const c = o.customer || {};
  const dv = { xe: "Thuê xe", nha: "Chuyển nhà trọn gói", hang: "Chở hàng hóa" }[o.service] || o.service;
  const xe = o.truck === "2.5" ? "Xe 2,5 tấn" : "Xe 1,4 tấn";
  const map = "https://www.google.com/maps/dir/" + o.from.lat + "," + o.from.lng + "/" + o.to.lat + "," + o.to.lng;
  const ngay = String(c.date || "").split("-").reverse().join("/");
  const tien = n => Number(n || 0).toLocaleString("vi-VN") + "đ";

  // 1) Ảnh đồ: lưu vào Drive + đính kèm email
  const anh = (o.photos || []).map(function (d, i) {
    return Utilities.newBlob(Utilities.base64Decode(d.split(",")[1]), "image/jpeg", o.code + "_anh" + (i + 1) + ".jpg");
  });
  let linkAnh = "";
  try {
    if (anh.length) {
      const it = DriveApp.getFoldersByName(FOLDER_NAME);
      const root = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
      const folder = root.createFolder(o.code + " - " + c.name);
      anh.forEach(function (b) { folder.createFile(b); });
      linkAnh = folder.getUrl();
    }
  } catch (err) { linkAnh = "(không lưu được Drive: " + err + ")"; }

  // 2) Gửi Gmail
  const dong = (o.lines || []).map(function (l) { return "<tr><td>" + esc(l.ten) + "</td><td align=right><b>" + tien(l.tien) + "</b></td></tr>"; }).join("");
  const html =
    "<h2 style='margin:0'>Đơn mới " + esc(o.code) + "</h2>" +
    "<p style='font-size:16px'><b>" + esc(c.name) + "</b> — <a href='tel:" + esc(c.phone) + "'>" + esc(c.phone) + "</a><br>" +
    "Ngày chuyển: <b>" + esc(ngay) + " lúc " + esc(c.time) + "</b></p>" +
    "<p><b>Lấy đồ:</b> " + esc(c.addrFrom) + "<br><b>Giao đồ:</b> " + esc(c.addrTo) + "<br>" +
    "<b>Quãng đường:</b> " + o.km + " km — <a href='" + map + "'>Xem chỉ đường</a></p>" +
    "<p><b>Dịch vụ:</b> " + esc(dv) + " · " + xe + (o.khoi ? " · " + esc(o.khoi) + " khối" : "") + (o.kg ? " · " + esc(o.kg) + " kg" : "") + "</p>" +
    "<table cellpadding=6 style='border-collapse:collapse;border:1px solid #ddd'>" + dong +
    "<tr style='background:#0f2a44;color:#fff'><td>TỔNG</td><td align=right><b>" + tien(o.total) + "</b></td></tr></table>" +
    "<p><b>" + (o.payMode === "coc" ? "Khách báo đã CỌC" : "Khách báo đã TRẢ HẾT") + ": " + tien(o.paid) + "</b> — kiểm tra VietinBank, nội dung <b>" + esc(o.code) + "</b></p>" +
    (c.memo ? "<p><b>Ghi chú:</b> " + esc(c.memo) + "</p>" : "") +
    (anh.length ? "<p><b>Ảnh đồ:</b> " + anh.length + " ảnh (đính kèm)" + (linkAnh.indexOf("http") === 0 ? " — <a href='" + linkAnh + "'>thư mục Drive</a>" : "") + "</p>" : "");
  MailApp.sendEmail({
    to: EMAIL_NHAN_DON,
    subject: "🚚 Đơn mới " + o.code + " — " + c.name + " " + c.phone + " — " + ngay + " " + c.time,
    body: o.summary + "\nChỉ đường: " + map,
    htmlBody: html,
    attachments: anh,
    name: "Xe Tải Vinh"
  });

  // 3) Ghi Google Sheets (nếu script gắn với một bảng tính)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss) {
      let sh = ss.getSheetByName(SHEET_NAME);
      if (!sh) {
        sh = ss.insertSheet(SHEET_NAME);
        sh.appendRow(["Mã đơn", "Thời gian đặt", "Trạng thái", "Họ tên", "SĐT", "Ngày chuyển", "Giờ", "Lấy đồ", "Giao đồ",
          "Km", "Dịch vụ", "Xe", "Khối", "Kg", "Chi tiết giá", "Tổng tiền", "Hình thức", "Số tiền KH chuyển", "Ghi chú", "Ảnh đồ", "Bản đồ"]);
        sh.setFrozenRows(1);
      }
      sh.appendRow([o.code, new Date(), o.status, c.name, "'" + c.phone, ngay, c.time, c.addrFrom, c.addrTo, o.km, dv, xe,
        o.khoi, o.kg, (o.lines || []).map(function (l) { return l.ten + ": " + l.tien; }).join("\n"),
        o.total, o.payMode === "coc" ? "Đặt cọc" : "Trả toàn bộ", o.paid, c.memo, linkAnh, map]);
    }
  } catch (err) {}
}

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }

/* Bấm Chạy hàm này 1 lần để cấp quyền và thử gửi 1 email mẫu */
function thuGuiEmail() {
  xuLyDon({ code: "VT-THU", status: "Thử", customer: { name: "Khách thử", phone: "0900000000", date: "2026-12-20", time: "08:00",
    addrFrom: "Lê Lợi, Vinh", addrTo: "Cửa Lò", memo: "Đơn thử" }, from: { lat: 18.68, lng: 105.68 }, to: { lat: 18.80, lng: 105.72 },
    km: 17.5, service: "nha", truck: "1.4", khoi: "6", kg: "", lines: [{ ten: "Xe 1,4 tấn — 17,5 km × 15k/km", tien: 263000 }],
    total: 263000, payMode: "coc", paid: 80000, summary: "ĐƠN THỬ", photos: [] });
}
