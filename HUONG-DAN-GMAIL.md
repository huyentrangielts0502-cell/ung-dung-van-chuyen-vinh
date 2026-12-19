# Tự động gửi đơn về Gmail lekehoa86@gmail.com

Làm 1 lần trên máy tính, khoảng 10 phút. Đăng nhập Chrome bằng Gmail **lekehoa86@gmail.com**.

## Bước 1 — Tạo bảng tính
1. Vào https://sheets.new → bảng tính mới. Đặt tên "Đơn xe tải Vinh".

## Bước 2 — Dán mã
1. Menu **Tiện ích mở rộng → Apps Script**.
2. Xoá hết chữ có sẵn trong ô soạn mã.
3. Mở file `google-apps-script.gs` (bằng Notepad), chép toàn bộ, dán vào. Bấm biểu tượng **Lưu** (đĩa mềm).

## Bước 3 — Cấp quyền và gửi thử
1. Ở thanh trên, ô chọn hàm chọn **thuGuiEmail** → bấm **Chạy**.
2. Hiện "Cần cấp quyền" → **Xem xét quyền** → chọn Gmail lekehoa86.
3. Nếu hiện "Google chưa xác minh ứng dụng này": bấm **Nâng cao** → **Đi tới … (không an toàn)** → **Cho phép**. (Đây là mã của chính bạn nên an toàn.)
4. Mở Gmail: có thư **"🚚 Đơn mới VT-THU"** là đúng.

## Bước 4 — Mở cổng nhận đơn
1. Bấm **Triển khai → Tùy chọn triển khai mới**.
2. Bánh răng cạnh "Chọn loại" → **Ứng dụng web**.
3. *Thực thi với tư cách*: **Tôi**. *Ai có quyền truy cập*: **Bất kỳ ai**.
4. **Triển khai** → chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/…/exec`).

## Bước 5 — Gửi URL cho Claude
Gửi URL đó lại trong cuộc trò chuyện. Claude điền vào `config.js` và gửi bộ file mới; bạn kéo thả lên Netlify (**Deploys → kéo thả thư mục**).

Từ đó mỗi khi khách bấm đặt xe, Gmail nhận ngay 1 thư gồm: tên, SĐT, ngày giờ, địa chỉ đi/đến, số km + link chỉ đường, dịch vụ, bảng giá, số tiền khách báo đã cọc, ghi chú và **ảnh đồ đính kèm**. Đồng thời đơn được ghi 1 dòng vào bảng tính, ảnh lưu vào Google Drive thư mục "Anh do chuyen nha".

> Khi chưa làm xong các bước này, khách vẫn có nút **"Gửi qua Gmail"** ở màn hình cuối: mở app thư của khách với đơn điền sẵn gửi tới lekehoa86@gmail.com — khách phải tự bấm Gửi.
