PHASE 3 - KHUNG TÍCH HỢP THANH TOÁN / WEBHOOK (Ý TƯỞNG TỔNG QUAN)
==================================================================

Mục tiêu:
--------
Không truy cập trực tiếp được vào lịch sử giao dịch STK ngân hàng,
nhưng ta có thể dùng một cổng thanh toán (Stripe / MoMo / ZaloPay / VNPAY...)
có hỗ trợ webhook để:

- Tạo 1 "payment session" hoặc link thanh toán cho món quà Valentine.
- Khi người ấy thanh toán xong, cổng thanh toán sẽ gọi webhook về server.
- Server cập nhật trạng thái `paid = true`.
- Frontend có thể hỏi server "đã thanh toán chưa?" và hiển thị "Đã gửi quà tặng đến bạn".

Kiến trúc gợi ý:
----------------

1. Frontend:
   - Nút "Tôi nhận quà Valentine" hiện ra sau khi typewriter chạy xong.
   - Khi bấm:
     - Gửi request tới `/api/create-payment-session`.
     - Backend trả về `paymentUrl` hoặc thông tin QR.
     - Frontend mở `paymentUrl` (redirect người dùng đi thanh toán).

2. Backend (Express):
   - Endpoint `POST /api/create-payment-session`:
     - Gọi API của cổng thanh toán để tạo payment session (cần đọc docs cụ thể của nhà cung cấp).
     - Lưu `sessionId` + trạng thái `paid = false` (có thể tạm lưu trong file JSON hoặc database).
     - Trả về `paymentUrl` cho frontend.

   - Endpoint `POST /api/payment-webhook`:
     - Được cổng thanh toán gọi tới khi có giao dịch thành công.
     - Xác thực chữ ký webhook theo yêu cầu của họ.
     - Đọc `sessionId` / `orderId` từ payload.
     - Cập nhật trạng thái `paid = true`.

   - Endpoint `GET /api/payment-status?sessionId=...`:
     - Frontend gọi để hỏi trạng thái.
     - Trả về `{ paid: true/false }`.

3. Frontend (sau khi thanh toán):
   - Sau khi redirect người dùng về lại trang hoặc một trang "thank you", frontend:
     - Gửi request mỗi vài giây tới `/api/payment-status?sessionId=...`.
     - Khi thấy `paid = true`:
       - Hiển thị "Đã gửi quà tặng đến bạn".
       - Có thể bắn hiệu ứng trái tim, pháo hoa, v.v.

Lưu ý:
------
- Chi tiết API, tham số, cách tạo QR/thanh toán... phụ thuộc hoàn toàn vào dịch vụ thanh toán bạn chọn.
- Bước thực tế tiếp theo là chọn 1 cổng thanh toán cụ thể, đọc tài liệu tích hợp của họ,
  rồi bổ sung các endpoint `/api/create-payment-session`, `/api/payment-webhook`, `/api/payment-status`
  vào `index.js` của backend.

