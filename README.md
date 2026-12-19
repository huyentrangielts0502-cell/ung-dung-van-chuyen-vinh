# Xe Tải Vinh — ứng dụng đặt xe chuyển nhà

Web app (mở trên điện thoại như Grab) để khách đặt xe tải 1,4 tấn / 2,5 tấn ở TP Vinh:
bản đồ chọn điểm đi – đến và đo km, báo giá tự động (đồng giá nội thành Ø10 km, ngoài thành tính theo km),
chuyển nhà trọn gói có chụp ảnh đồ, bốc xếp theo tầng/thang máy, tháo lắp, đặt lịch, mã QR VietQR để đặt cọc.

- `index.html`, `styles.css`, `app.js` — giao diện
- `pricing.js` — công thức tính giá (`node test-pricing.js` để kiểm thử)
- `config.js` — **sửa giá, hotline, Zalo, ngân hàng, Gmail nhận đơn ở đây**
- `google-apps-script.gs` — gửi đơn về Gmail + Google Sheets + lưu ảnh lên Drive
- `HUONG-DAN.md` — bảng giá và cách đưa lên Netlify
- `HUONG-DAN-GMAIL.md` — cài nhận đơn tự động qua Gmail

Không cần build: đưa nguyên thư mục lên Netlify / GitHub Pages là chạy.
