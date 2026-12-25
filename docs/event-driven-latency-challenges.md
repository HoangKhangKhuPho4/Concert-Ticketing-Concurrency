# Xử lý Độ Trễ Bất Đồng Bộ & Thách Thức "Read-Your-Own-Writes" trong Hệ Thống Đặt Vé Sự Kiện (Event-Driven Architecture)

## 1. Tổng Quan Kiến Trúc & Luồng Dữ Liệu

- **Kafka (Asynchronous Producer):** API nhận request đặt vé (`POST /api/v1/bookings/hold`), xác thực khóa nguyên tử trên Redis, đẩy sự kiện `OrderCreatedEvent` vào Apache Kafka và phản hồi nhanh cho client để đạt throughput cao.
- **MySQL (Synchronous & Ordered Consumer):** `OrderProcessorConsumer` đọc sự kiện từ Kafka (với **Partition Key** là `ticketId` để đảm bảo mọi thao tác trên cùng một vé đi vào đúng 1 partition theo thứ tự thời gian) và thực hiện `INSERT INTO bookings` / `UPDATE tickets` trong transaction ACID.

```mermaid
sequenceDiagram
    participant Client
    participant API as Backend Producer
    participant Redis
    participant Kafka as Apache Kafka (Partition by ticketId)
    participant Consumer as OrderProcessorConsumer
    participant MySQL

    Client->>API: POST /api/v1/bookings/hold
    API->>Redis: Lua Acquire Lock + Cache Draft (TTL 30s)
    API->>Kafka: Publish OrderCreatedEvent (key = ticketId)
    API-->>Client: 201 Created / 202 Accepted (bookingReference + pollUrl)
    Kafka->>Consumer: Deliver OrderCreatedEvent (Ordered per Partition)
    Consumer->>MySQL: INSERT bookings + UPDATE tickets (LOCKED)
    Client->>API: GET /api/v1/bookings/reference/{bookingReference}
    API->>Redis: Read Draft Fallback if MySQL not yet committed
    API-->>Client: 200 OK (HOLDING + bookingId when ready)
```

---

## 2. Vấn Đề Cốt Lõi: Độ Trễ Đọc Sớm (Read-Your-Own-Writes Gap)

- Khi client nhận phản hồi ngay sau khi sự kiện được đẩy vào Kafka, bản ghi trong MySQL có thể chưa được commit xong do consumer đang xếp hàng hoặc MySQL chịu áp lực khóa dòng (row-level lock contention) dưới tải đột biến (ví dụ: Spike Test 500 VUs).
- Cơ chế `awaitBookingId()` cố gắng poll MySQL tối đa ~1 giây (25 lần × 40ms). Nếu quá thời gian này, API trả về `bookingId: null`.

---

## 3. Triệu Chứng & Hậu Quả Thực Tế

- **Phản hồi API:** Client nhận `201 Created` nhưng trường `bookingId` bị trống (`null`).
- **Lỗi nghiệp vụ dây chuyền:** Client dùng `bookingId = null` để gọi ngay `GET /api/v1/bookings/{id}` hoặc `POST /api/v1/bookings/{id}/checkout` sẽ gặp lỗi `404 Not Found` do DB chưa kịp ghi xong tại thời điểm gọi.
- **Zero Data Loss:** Dữ liệu không bị mất vì sự kiện vẫn nằm an toàn trên Kafka; với `AckMode.MANUAL_IMMEDIATE` và `nack`, consumer sẽ tự động ghi bù sau khi MySQL hồi phục hoặc giảm tải.

---

## 4. Các Giải Pháp & Chiến Lược Giảm Thiểu

1. **Redis Draft Caching & Endpoint Tra Cứu theo `bookingReference`:**
   - Lưu tạm thông tin đơn nháp (`bookingReference`, `userId`, `totalAmount`, `expiresAt`, `lockToken`) vào Redis với TTL 30 giây ngay khi publish sự kiện.
   - Cung cấp endpoint `GET /api/v1/bookings/reference/{bookingReference}` để client đọc được trạng thái `HOLDING` ngay từ Redis (hoặc lấy `bookingId` thật ngay khi MySQL đã commit xong), loại bỏ lỗi `404` do đọc sớm.
2. **Chuẩn hóa Thiết kế API Bất Đồng Bộ (`bookingReference` / `pollUrl`):**
   - Tách rõ định danh theo dõi bất đồng bộ (`bookingReference`) khỏi khóa tự tăng của MySQL (`bookingId`) để luồng xử lý phía client không bị phụ thuộc cứng vào tốc độ ghi DB.
3. **Tuning Hạ Tầng MySQL & Kafka:**
   - Mở rộng **HikariCP** (`maximum-pool-size: 30`, `minimum-idle: 10`, `connection-timeout: 5000`) trong `application.yml` để tránh cạn kết nối khi Spike Test.
   - Cấu hình **Kafka Listener Concurrency** (`spring.kafka.listener.concurrency: 3`) khớp với 3 partition của topic `ticketflow.order.created` để xử lý song song tối đa các vé khác nhau mà vẫn giữ đúng thứ tự trên từng vé.
