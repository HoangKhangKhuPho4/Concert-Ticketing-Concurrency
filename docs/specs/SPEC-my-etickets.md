# Spec: Vé Điện tử & Quản lý Đơn hàng (My E-Tickets & Booking History) — V1 (Refined)

## 1. Assumptions (Giả định nền)
1. Xác thực người dùng qua **JWT Bearer Token** (`@AuthenticationPrincipal Jwt jwt`); danh tính người dùng luôn suy ra từ `jwt.getSubject()` phía server, không tin tưởng `userId` truyền từ client.
2. Hệ thống chạy **Java 21 + Spring Boot 3.4.2 + MySQL 8.0** (Backend) và **React 19 + Material UI 6 + `qrcode.react`** (Frontend).
3. Múi giờ chuẩn hiển thị và đếm ngược là **`Asia/Ho_Chi_Minh` (`+07:00`)** theo định dạng ISO-8601 (`OffsetDateTime` / `ZonedDateTime`).
4. Trường hợp truy cập chéo user (IDOR) sẽ chuyển từ `BookingNotFoundException` (`404`) hiện tại sang `AccessDeniedException` / `ForbiddenException` (`403 Forbidden`) với thông báo nhất quán, không làm lộ thông tin đơn hàng.

---

## 2. Objective & Scope
Chuẩn hóa và hoàn thiện module `/api/v1/my-bookings` theo 6 giai đoạn từ lớp dữ liệu đến API & kiểm thử:
1. **Loại bỏ N+1 Query & Over-fetching:** Dùng `BookingSummaryProjection` + `JOIN` gom `bookings`, `events`, `venues` trong 1 câu SQL duy nhất.
2. **Loại bỏ Stringly-typed:** Thay chuỗi lọc trạng thái tự do bằng enum `BookingFilterType` (`ALL`, `PENDING`, `PAID`, `CANCELLED`).
3. **Chuẩn hóa DTO bằng Java `record`:** `BookingSummaryDTO`, `ETicketDetailDTO`, `TicketItemDTO` — JSON gọn, không trường thừa.
4. **Tách lớp ký số (`TicketQrService`):** Tách hàm `sign(String rawData)` thuần túy (`HMAC-SHA256` với khóa từ `application.yml`) khỏi logic nghiệp vụ.
5. **Triển khai `getBookingETickets` theo Design Recipe 6 bước:** Dùng Guard Clauses (`404` -> `403`), Entitlement Engine (`BookingStatus == PAID` và `TicketStatus IN [SOLD, CHECKED_IN]`), và Stream mapping.

---

## 3. Tech Stack & Commands
- **Stack:** Java 21, Spring Boot 3.4.2, Spring Security (OAuth2 JWT), Spring Data JPA, MySQL 8.0, JUnit 5, Mockito, React 19, MUI 6, `qrcode.react`.
- **Test Backend (Unit):**
  ```powershell
  $env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'; & 'C:\apache-maven-3.9.16\bin\mvn.cmd' -f 'D:\Concert-Ticketing-Concurrency\BE\pom.xml' '-Dtest=!*IntegrationTest' test
  ```
- **Build Frontend:**
  ```powershell
  Set-Location 'D:\Concert-Ticketing-Concurrency\FE'; npm run build
  ```

---

## 4. Architecture & Data Contracts (6 Giai đoạn)

### Giai đoạn 1: Repository, Projection & Enum (Source of Truth)
1. **`BookingFilterType` (Enum):**
   - `ALL`: Toàn bộ đơn hàng của user.
   - `PENDING`: `HOLDING`, `PENDING_PAYMENT`.
   - `PAID`: `PAID`.
   - `CANCELLED`: `CANCELLED`, `EXPIRED`.
2. **`BookingSummaryProjection` (JPA Interface Projection):**
   - Chỉ select các cột cần thiết từ `bookings` (`b`), `events` (`e`), `venues` (`v`): `bookingId`, `bookingStatus`, `totalAmount`, `numberOfTickets`, `bookingDate`, `expiresAt`, `eventId`, `eventTitle`, `eventImageUrl`, `startDate`, `venueName`, `city`.
3. **Query 1-lần trên `BookingRepository`:**
   ```java
   @Query("""
       SELECT b.id AS bookingId, b.bookingStatus AS bookingStatus, b.totalAmount AS totalAmount,
              b.numberOfTickets AS numberOfTickets, b.bookingDate AS bookingDate, b.expiresAt AS expiresAt,
              e.id AS eventId, e.title AS eventTitle, e.imageUrl AS eventImageUrl, e.startDate AS startDate,
              v.venueName AS venueName, v.city AS city
       FROM Booking b
       JOIN b.event e
       JOIN e.venue v
       WHERE b.user.id = :userId
         AND (:statuses IS NULL OR b.bookingStatus IN :statuses)
       ORDER BY b.bookingDate DESC
       """)
   List<BookingSummaryProjection> findBookingSummariesByUser(Long userId, List<String> statuses);
   ```

### Giai đoạn 2: DTOs (`record` — Unslop Data Architecture)
1. **`BookingSummaryDTO`:**
   ```java
   public record BookingSummaryDTO(
       Long bookingId,
       String bookingStatus,
       BigDecimal totalAmount,
       int numberOfTickets,
       OffsetDateTime bookingDate,   // ISO-8601 +07:00
       OffsetDateTime expiresAt,     // ISO-8601 +07:00 (nullable khi PAID)
       Long eventId,
       String eventTitle,
       String eventImageUrl,
       OffsetDateTime startDate,     // ISO-8601 +07:00
       String venueName,
       String city
   ) {}
   ```
2. **`TicketItemDTO`:**
   ```java
   public record TicketItemDTO(
       Long ticketId,
       String seatCode,
       String ticketType,
       TicketStatus status,          // AVAILABLE, LOCKED, SOLD, CHECKED_IN
       String qrPayload              // null nếu chưa đủ điều kiện cấp QR
   ) {}
   ```
3. **`ETicketDetailDTO`:**
   ```java
   public record ETicketDetailDTO(
       Long bookingId,
       BookingStatus bookingStatus,
       BigDecimal totalAmount,
       OffsetDateTime bookingDate,
       OffsetDateTime expiresAt,
       Long eventId,
       String eventTitle,
       String eventImageUrl,
       OffsetDateTime startDate,
       String venueName,
       String venueAddress,
       String city,
       String organizerName,
       List<TicketItemDTO> tickets
   ) {}
   ```

### Giai đoạn 3: Cryptographic Layer (`TicketQrService`)
- Tách hàm `sign(String rawData)` thuần túy trong `TicketQrService`:
  - Nhận chuỗi nguyên liệu: `"TICKETFLOW|" + ticketId + "|" + eventId + "|" + seatCode + "|" + currentUserId`.
  - Ký `HMAC-SHA256` bằng khóa bí mật cấu hình trong `application.yml` (`app.qr.secret`), mã hóa Base64 URL-safe/hex nhất quán.
  - Không chứa logic đọc DB hay kiểm tra trạng thái đơn hàng trong hàm `sign`.

### Giai đoạn 4: Business Logic (`MyTicketsService.getBookingETickets`)
Áp dụng Guard Clauses + Entitlement Engine:
1. **Guard 1 (Existence):** `bookingRepository.findById(bookingId)` → không tồn tại ném `BookingNotFoundException` (`404 Not Found`).
2. **Guard 2 (IDOR Ownership):** `!booking.getUser().getId().equals(currentUserId)` → ném `ForbiddenException` (`403 Forbidden`) với thông báo chung `"Bạn không có quyền truy cập đơn hàng này"`.
3. **Entitlement Engine (`isTicketEligibleForQr(BookingStatus, TicketStatus)`):**
   - Chỉ trả `true` khi `bookingStatus == BookingStatus.PAID` **và** `(ticketStatus == TicketStatus.SOLD || ticketStatus == TicketStatus.CHECKED_IN)`.
   - Nếu `true`: gọi `ticketQrService.sign(rawData)` và trả `rawData + "|" + signature`.
   - Nếu `false`: trả `qrPayload = null`.
4. **Mapping:** Stream danh sách `Ticket` sang `List<TicketItemDTO>` và đóng gói `ETicketDetailDTO`.

### Giai đoạn 5: API Boundary & Timezone (`MyTicketsController`)
- `GET /api/v1/my-bookings?filter={ALL|PENDING|PAID|CANCELLED}`: Spring tự bind `BookingFilterType` (mặc định `ALL`).
- `GET /api/v1/my-bookings/{bookingId}/tickets`: trả về `ETicketDetailDTO`.
- Danh tính luôn lấy từ `@AuthenticationPrincipal Jwt jwt` (`jwt.getSubject()`).
- Mọi mốc thời gian (`bookingDate`, `expiresAt`, `startDate`) quy đổi sang `ZoneId.of("Asia/Ho_Chi_Minh")` dạng `OffsetDateTime` (`+07:00`).

### Giai đoạn 6: Frontend & Quality Assurance
- **Frontend (`MyTicketsPage.jsx` / `TicketDetailPage.jsx`):**
  - Auto-polling `2s/lần` (tối đa `10s`) khi vừa thanh toán xong để bù độ trễ Webhook/Kafka.
  - Gắn nhãn phân biệt `"Sẵn sàng sử dụng"` (`SOLD`) vs `"Đã sử dụng"` (`CHECKED_IN`).
  - Bật `includeMargin={true}` (Quiet Zone) trên `<QRCodeCanvas>`/`<QRCodeSVG>` khi hiển thị và tải ảnh PNG.
- **Unit Tests (JUnit 5 + Mockito):**
  1. Đơn `PAID` + vé `SOLD` / `CHECKED_IN` đúng chủ sở hữu → trả `qrPayload` có chữ ký `HMAC-SHA256` hợp lệ.
  2. Đơn `HOLDING` / `PENDING_PAYMENT` → `qrPayload == null`.
  3. User khác truy cập `bookingId` → ném `ForbiddenException` (`403 Forbidden`), không lộ dữ liệu vé.
  4. `getMyBookings` gọi đúng 1 query projection theo `BookingFilterType` (không phát sinh N+1 query).
- **Unslop Audit:** Xác nhận JSON trả về dùng đúng `record`, không trùng trường, không lọt `qrPayload` rỗng/giả khi chưa thanh toán.

---

## 5. Boundaries
- **Always:** Lấy user từ JWT `SecurityContext`; kiểm tra IDOR trước khi trả dữ liệu; trả `OffsetDateTime` múi giờ `+07:00`; giữ `includeMargin={true}` cho QR.
- **Ask first:** Thay đổi cấu trúc bảng `bookings`/`tickets` trong `schema.sql`, thay đổi format chuỗi QR (ảnh hưởng máy quét check-in).
- **Never:** Nhận `userId` từ query/body; trả `qrPayload` cho đơn chưa `PAID`; lộ thông tin đơn hàng trong lỗi `403`; commit secret thật lên Git.

---

## 6. Success Criteria
- [ ] `BookingRepository.findBookingSummariesByUser` chạy 1 câu SQL duy nhất (không N+1 query).
- [ ] `BookingFilterType` enum thay thế hoàn toàn string filter tại `MyTicketsController` & `MyTicketsService`.
- [ ] `BookingSummaryDTO`, `ETicketDetailDTO`, `TicketItemDTO` là Java `record` sạch, thời gian chuẩn ISO-8601 `+07:00`.
- [ ] `getBookingETickets` đạt đủ 3 test kịch bản (`PAID` có QR cho `SOLD` & `CHECKED_IN`, `PENDING_PAYMENT` trả `null`, IDOR ném `403`).
- [ ] `mvn test` và `npm run build` đều pass 100%.

## 7. Out of Scope & Known Risk (V2)
- **QR Code Revocation:** Nếu vé bị hoàn/hủy sau khi đã cấp QR, ảnh QR đã tải trên máy khách vẫn tồn tại nhưng sẽ bị từ chối khi máy quét check-in đối chiếu trạng thái DB. Cơ chế thu hồi/xoay vòng QR chủ động thuộc phạm vi nâng cấp tiếp theo.
