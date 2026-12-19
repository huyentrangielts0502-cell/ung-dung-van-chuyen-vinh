# Xe Tải Vinh — app đặt xe chuyển nhà

Khách mở trang trên điện thoại (dạng web app như Grab, không cần cài):

1. **Lộ trình** — gõ địa chỉ hoặc chạm bản đồ đặt điểm đi (A) và điểm đến (B), kéo ghim để chỉnh. App đo quãng đường theo đường xe chạy thật và báo nội thành / ngoại thành (vòng tròn đứt nét Ø10 km quanh trung tâm Vinh).
2. **Dịch vụ** — Thuê xe / Chuyển nhà trọn gói / Chở hàng hóa; nhập số khối hoặc cân nặng → app gợi ý xe; chọn bốc xếp, tầng, thang máy, tháo lắp. Chuyển nhà trọn gói **bắt buộc chụp ảnh đồ** (mở camera trên điện thoại).
3. **Lịch hẹn** — họ tên, SĐT, địa chỉ chi tiết, ngày, giờ, ghi chú.
4. **Thanh toán** — bảng giá chi tiết, chọn đặt cọc hoặc trả hết, mã **QR VietQR** có sẵn số tiền + nội dung (mã đơn + SĐT) cho mọi app ngân hàng.

## Bảng giá đang cài (sửa trong `config.js`)

| Mục | Xe 1,4 tấn | Xe 2,5 tấn |
|---|---|---|
| Nội thành Vinh (cả 2 điểm trong bán kính 5 km) | 200.000đ | 250.000đ |
| Ngoài thành phố | 15.000đ/km | 20.000đ/km |
| Bốc xếp chuyển nhà, tầng 1 ↔ tầng 1 / thang máy: nửa xe · đầy xe | 200k · 400k | 400k · 800k |
| Mỗi tầng thang bộ thêm (cộng cả 2 đầu): nửa xe · đầy xe | +100k · +200k | +200k · +400k |

- Gợi ý xe: 1–9 khối hoặc 50 kg–1,5 tấn → xe 1,4 tấn; 10–18 khối hoặc 1,5–2,5 tấn → xe 2,5 tấn; vượt 18 khối/2,5 tấn → cảnh báo cần 2 xe hoặc nhiều chuyến.
- Bốc xếp hàng hóa: 300.000đ/tấn cho cả 2 đầu, đến 3 tấn (trên 3 tấn báo gọi hotline).
- Tháo lắp: tủ 2–6 cánh tháo 100k–500k, lắp như tháo; điều hòa 200k/400k; nóng lạnh 100k/200k; lọc nước 100k/100k; máy giặt 50k/50k; giường 50k; bàn 1–1,5 m 100k; bàn 2–3 m 300k; quạt, tivi, bóng đèn 50k/cái.
- Tiền cọc mặc định 30%, làm tròn lên 10.000đ.

**Những chỗ tôi tự chọn cách hiểu — sửa được trong `config.js`/`pricing.js`:**
- Ngoài thành phố tính **cả quãng đường × giá/km**, nhưng không thấp hơn giá nội thành (`ngoaiThanhToiThieuBangNoiThanh`).
- "Nội thành" = **cả điểm đi và điểm đến** cùng nằm trong vòng Ø10 km.
- Giường 50k là giá **trọn tháo + lắp** cho 1 cái.
- Bốc xếp hàng hóa làm tròn lên 0,5 tấn, tối thiểu 1 tấn (1,2 tấn → 450k).

## 1. Điền thông tin của bạn
Mở `config.js`, sửa: `tenDichVu`, `hotline`, `zalo`, `nganHang` (mã ngân hàng như `MB`, `VCB`, `TCB`, `ICB`, `BIDV`, `VBA`; số tài khoản; tên chủ TK không dấu), `phanTramCoc`. Chưa điền ngân hàng thì bước thanh toán hiện cảnh báo thay vì QR.

## 2. Đưa app lên mạng (miễn phí)
Kéo thả cả thư mục `van-chuyen-vinh` vào https://app.netlify.com/drop → được link dạng `ten.netlify.app`, gửi khách qua Zalo/Facebook. (Hoặc GitHub Pages.) Mở thử bằng cách bấm đúp `index.html` cũng chạy nhưng định vị GPS cần chạy qua https.

## 3. Nhận đơn vào Google Sheets (nên làm)
1. Tạo Google Sheet mới → **Tiện ích mở rộng → Apps Script**.
2. Xoá mã có sẵn, dán toàn bộ `google-apps-script.gs`, bấm Lưu.
3. **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**; *Thực thi với tư cách*: Tôi; *Ai có quyền truy cập*: Bất kỳ ai → Triển khai, cấp quyền.
4. Chép URL `https://script.google.com/macros/s/…/exec` dán vào `googleScriptUrl` trong `config.js`, đưa lại lên mạng.

Mỗi đơn thành một dòng trong sheet `DonHang` (kèm link thư mục ảnh đồ trên Drive và link chỉ đường Google Maps), đồng thời gửi email báo bạn. Nếu chưa cài, khách được hướng dẫn chép đơn và gửi qua Zalo.

## Lưu ý
- Bản đồ, tìm địa chỉ và đo đường dùng dịch vụ miễn phí OpenStreetMap / OSRM — đủ cho cửa hàng nhỏ. Nếu mất kết nối máy chủ chỉ đường, app tạm ước tính theo đường chim bay × 1,3 và ghi rõ là ước tính.
- QR VietQR chỉ điền sẵn tiền; **xác nhận đã nhận cọc** bạn vẫn kiểm tra trong app ngân hàng theo nội dung "mã đơn + SĐT". Muốn tự động báo "đã thanh toán" cần cổng như PayOS / SePay / Casso và một máy chủ nhỏ — làm được ở bước sau.
- Kiểm thử bảng giá: `node test-pricing.js`.
