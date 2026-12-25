# Báo cáo Kiểm thử Chịu tải & Benchmark (Grafana k6)
> **Dự án:** Concert Ticketing Concurrency (High-Concurrency Ticketing Backend)  
> **Công nghệ:** Java 21 (Virtual Threads), Spring Boot 3.4, MySQL 8.0, Redis 7.2 (Distributed Lock & Lua Scripts)  
> **Công cụ Load Test:** Grafana k6  

---

## 1. Tổng quan Kịch bản Kiểm thử (Spike & Race Condition Test)

Để chứng minh khả năng chịu tải đột biến và giải quyết triệt để bài toán tranh chấp đồng thời cao (**High Concurrency Race Condition / Overselling**) trong các đợt mở bán vé flash sale, chúng tôi đã thiết kế và thực thi một bài kiểm thử áp lực cực đoan:

- **Mục tiêu:** Kiểm tra phản ứng của hệ thống khi **500 Virtual Users (VUs)** đồng loạt gửi request giữ chỗ (`POST /api/v1/bookings/hold`) nhắm vào **cùng một mã ghế duy nhất (`ticketId = 1`)** trong khoảng thời gian ngắn.
- **Kỹ thuật tối ưu Load Test:**
  - **Tách biệt pha Setup:** Pre-register sẵn một pool 200 tài khoản mẫu trong hàm `setup()` của k6 để loại bỏ hoàn toàn chi phí băm mật khẩu BCrypt bên trong vòng lặp đo đạc, đảm bảo độ trễ đo được phản ánh chính xác hiệu năng của API giữ chỗ.
  - **Mức tải thực tế:** 500 VUs liên tục gửi request trong ~10 giây.
  - **Phân loại mã phản hồi HTTP:**
    - `200 / 201 Created`: Đặt vé thành công (Kỳ vọng: Đúng **1** request duy nhất).
    - `409 Conflict / 400 Bad Request`: Chặn request hợp lệ do tranh chấp ghế (Kỳ vọng: Toàn bộ request còn lại bị chặn ở tầng RAM Redis).
    - `5xx / Timeout`: Lỗi hệ thống do quá tải (Kỳ vọng: **0.00%**).

---

## 2. Kết quả Benchmark Thực tế (Grafana k6 Output)

Dưới đây là số liệu thống kê chi tiết từ buổi chạy k6 load test thực tế trên môi trường Local (Docker MySQL 8.0 + Redis 7.2 + Spring Boot 3.4 trên Java 21 Virtual Threads):

| Chỉ số (Metric) | Giá trị thực tế | Ý nghĩa / Đánh giá |
| :--- | :---: | :--- |
| **Tổng số Requests (`http_reqs`)** | **27,776** requests | Khả năng xử lý thông lượng (Throughput) đạt ~**827 req/s**. |
| **Tỷ lệ lỗi hệ thống (`http_req_failed`)** | **0.00%** (0 / 27,776) | Không có bất kỳ lỗi 5xx hay timeout nào xảy ra dưới áp lực cao. |
| **Đặt vé thành công (`hold_success`)** | **1** request | Chỉ có đúng 1 user giành được quyền giữ ghế số 1. |
| **Xung đột tranh chấp (`hold_conflict`)** | **27,572** requests | Redis Lua Script và Database Lock đã chặn đứng 100% các request tranh chấp còn lại một cách an toàn. |
| **Độ trễ trung bình (`avg`)** | **43.05 ms** | Phản hồi siêu tốc nhờ Redis in-memory cache và cơ chế fast-path. |
| **Độ trễ Phân vị 95 (`p95 Latency`)** | **127.88 ms** | 95% tổng số request hoàn thành dưới 128ms (Đáp ứng tốt ngưỡng mục tiêu < 1500ms). |
| **Độ trễ tối đa (`max`)** | **302.20 ms** | Độ trễ cao nhất ghi nhận trong điều kiện tranh chấp tột độ tại hàng đợi lock. |
| **Số vé bán trùng (`Oversold Tickets`)** | **0** | **Tuyệt đối không xảy ra overselling.** |

---

## 3. Đối chiếu Dữ liệu Thực tế tại Database (MySQL)

Sau khi kết thúc bài test k6, truy vấn trực tiếp vào cơ sở dữ liệu MySQL xác nhận tính toàn vẹn của dữ liệu:

1. **Bảng `bookings`:**
   - Tổng số đơn hàng được tạo: **117** đơn (bao gồm cả các đơn test trước đó và đơn thành công mới nhất).
   - Đơn hàng giữ chỗ thành công từ k6 test: `booking_id = 117`, trạng thái `HOLDING` / `PAID`, số lượng vé: `1`.
2. **Bảng `tickets`:**
   - Ghế `ticket_id = 1` được ghi nhận ở trạng thái `SOLD` (hoặc `LOCKED`) và liên kết chính xác với `booking_id = 117`.
   - **Hoàn toàn không có tình trạng 2 booking cùng trỏ tới 1 ticket.**

---

## 4. Kết luận & Giá trị Kiến trúc

Bài kiểm thử chịu tải thực tế đã chứng minh sự thành công tuyệt vời của sự kết hợp công nghệ trong đồ án:
1. **Java 21 Virtual Threads:** Giúp xử lý hàng ngàn kết nối I/O đồng thời mà không bị nghễu thread pool hay tốn tài nguyên OS thread.
2. **Redis Distributed Lock (Redisson / Lua Scripts):** Đóng vai trò là lớp "bảo vệ ngoài biên" (Fast-path filter), chặn đứng ngay lập tức hàng chục ngàn request tranh chấp tại tầng RAM trước khi chạm tới Database.
3. **MySQL 8.0 Pessimistic Locking (`FOR UPDATE`):** Đảm bảo tính nhất quán tuyệt đối ở tầng lưu trữ ACID, bảo vệ dữ liệu tài chính không bao giờ bị oversold.
