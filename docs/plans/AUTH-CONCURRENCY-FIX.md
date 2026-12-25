# 📋 Kế hoạch xử lý Xung đột Đồng thời (Auth Concurrency Fix)

## 1. Chẩn đoán sự cố (The Symptom)
- **Lỗi:** `ObjectOptimisticLockingFailureException` tại `AuthService.refresh`.
- **Hiện tượng:** Khi Access Token hết hạn, trình duyệt gửi nhiều yêu cầu API cùng lúc. Tất cả đều kích hoạt hàm `refresh()`. Luồng xử lý đầu tiên hoàn tất và tăng `version` của Token trong DB. Các luồng đến sau mang `version` cũ nên bị Database từ chối.
- **Hệ quả:** Backend báo lỗi 500/401 -> Frontend xóa session -> Người dùng bị văng ra trang chủ (Logout).

## 2. Các giải pháp đề xuất (Proposed Solutions)

### Giải pháp A: Khóa bi quan (Pessimistic Locking) - Cấp độ Database
Sử dụng cơ chế khóa dòng (`SELECT ... FOR UPDATE`) để bắt các request đến sau phải xếp hàng.

- **Cách làm:** Thay vì dùng `findById`, ta dùng một Query custom với `@Lock(LockModeType.PESSIMISTIC_WRITE)`.
- **Ưu điểm:** Cực kỳ đơn giản, không cần thêm thư viện bên ngoài.
- **Nhược điểm:** Chiếm giữ Connection của Database trong suốt Transaction (nhưng với Refresh Token thì thời gian này cực ngắn, khoảng vài ms, nên có thể chấp nhận được).

### Giải pháp B: Khóa phân tán (Distributed Lock) - Cấp độ Redis
Sử dụng Redis (đã có sẵn trong dự án) để tạo một cái khóa ảo theo `userId`.

- **Cách làm:** 
  1. Khi vào hàm `refresh`, dùng Redis lệnh `SET lock:auth:{userId} NX PX 5000`.
  2. Chỉ luồng nào lấy được khóa mới được đi tiếp.
- **Ưu điểm:** Không làm treo Connection của Database, hiệu suất cực cao.

## 3. Các bước triển khai chi tiết (Giải pháp A - Khuyên dùng cho Local/Small Scale)

### Bước 1: Cập nhật Repository
Mở `RefreshTokenRepository.java` và thêm:
```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT r FROM RefreshToken r WHERE r.token = :token")
Optional<RefreshToken> findByTokenWithPessimisticLock(@Param("token") String token);
```

### Bước 2: Sửa đổi AuthService.java
Sử dụng method mới thay cho `findByToken`. Khi Luồng 1 đang xử lý, Luồng 2 gọi vào sẽ bị Database chặn lại ở lệnh SELECT cho đến khi Luồng 1 kết thúc Transaction.

## 4. Kiến thức trọng tâm cho Phỏng vấn (Interview Takeaways)

1. **Sự khác biệt giữa Optimistic và Pessimistic Lock:**
   - **Optimistic (Lạc quan):** Dùng cột `version`. Ưu điểm: Hiệu suất cao vì không khóa tài nguyên. Dùng khi ít tranh chấp.
   - **Pessimistic (Bi quan):** Khóa hẳn dòng dữ liệu (`FOR UPDATE`). Dùng khi tranh chấp cao hoặc cần độ chính xác tuyệt đối.

2. **Vấn đề "Connection Exhaustion" (Tốn kết nối):**
   - Khi dùng Pessimistic Lock, nếu transaction kéo dài, nó sẽ chiếm dụng Connection Pool khiến toàn bộ hệ thống bị treo. **Quy tắc: Luôn giữ Pessimistic Transaction ngắn nhất có thể.**

3. **Tại sao Virtual Threads (Java 21) làm lỗi này dễ xảy ra hơn?**
   - Vì nó cho phép hàng ngàn luồng chạy song song cực nhanh, làm tăng mật độ va chạm dữ liệu trong cùng một thời điểm.

---
*Kế hoạch được lập ngày 23/12/2026 cho dự án Concert Ticketing.*
