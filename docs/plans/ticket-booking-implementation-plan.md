# Kế hoạch triển khai chức năng đặt vé TicketFlow

## Trạng thái triển khai UC-001-MVP

Backend hiện đã có lõi hold/checkout/hủy/webhook giả lập:

- `POST /api/v1/bookings/hold`: tạo hold tối đa 4 ticket ID trong 10 phút.
- `POST /api/v1/bookings/{bookingId}/checkout`: tạo payment attempt giả lập, giữ vé thêm 5 phút và có 2 phút đệm trước khi job hết hạn thu hồi.
- `POST /api/v1/bookings/{bookingId}/cancel` và `GET /api/v1/bookings/{bookingId}`: hủy/tra cứu booking thuộc tài khoản đăng nhập.
- `POST /api/v1/payments/webhook`: xác nhận callback có HMAC-SHA256; khóa webhook cấu hình qua `PAYMENT_WEBHOOK_SECRET`.
- Redis Lua giữ khóa nhiều vé nguyên tử; MySQL khóa dòng và là nguồn dữ liệu cuối cùng. Nếu thanh toán đến muộn, chỉ chốt được khi toàn bộ vé gốc còn khả dụng; nếu không, payment thành `CONFLICT`.
- `booking_status`: `HOLDING`, `PENDING_PAYMENT`, `PAID`, `EXPIRED`, `CANCELLED`; vé: `AVAILABLE`, `LOCKED`, `SOLD`; payment: `PENDING`, `SUCCESS`, `CONFLICT`.
- Thiết lập `PAYMENT_WEBHOOK_SECRET` trước khi gọi webhook. Header `X-Payment-Signature` là HMAC-SHA256 dạng hex của chuỗi UTF-8 `bookingId:idempotencyKey:amount`; amount được chuẩn hóa bằng cách bỏ các số 0 thập phân cuối. Amount sai hoặc vé đã bị người khác lấy sẽ được ghi nhận `CONFLICT`; chưa có hoàn tiền tự động.

Frontend hiện đã nối lựa chọn vé với inventory backend, hold, checkout, hủy booking và xác nhận mock payment. Bản dựng frontend đã qua `npm run build`; chưa xác nhận luồng tích hợp trên một backend đang chạy. Mock payment không thu tiền thật; câu trả lời booking chưa được lưu ở backend, danh sách vé hiện chỉ lưu trong frontend, QR vẫn là mã minh họa chưa được backend xác thực. Chưa tích hợp nhà cung cấp thanh toán, GA theo bộ đếm, nhiều suất/inventory theo session hay hoàn tiền tự động.

## Mục tiêu

Hoàn thiện hành trình đặt vé từ lúc khách chọn hạng/ghế đến khi thanh toán thành công, đảm bảo tồn kho nhất quán khi nhiều người đặt cùng lúc, hết hạn giữ vé được giải phóng và kết quả thanh toán không tạo đơn trùng.

## Hiện trạng đã khảo sát

- Frontend đã có các màn chọn hạng vé, sơ đồ ghế, bảng câu hỏi, thanh toán và xác nhận trong `FE/src/components/`.
- Trang chọn vé đọc hạng vé, ghế, giá và trạng thái từ inventory backend; hold được tạo trước khi mở biểu mẫu câu hỏi. Các lỗi inventory/hold có thể tải lại hoặc hiển thị cho khách.
- Checkout gọi API chuyển booking sang `PENDING_PAYMENT`; tổng tiền dùng giá do backend trả, không áp dụng phí dịch vụ hoặc voucher frontend cho booking MVP.
- Thanh toán UI chỉ gọi endpoint mock được bật bằng cấu hình; kết quả được xác minh lại bằng API booking trước khi hiện trang thành công.
- Câu trả lời booking chưa được lưu ở backend; danh sách vé và QR vẫn là dữ liệu minh họa ở frontend, chưa phải vé check-in có thể xác thực.
- Backend có các entity và bảng `bookings`, `tickets`, `payments`; bảng vé đã có `seat_code`, `availability_status`, `version` và unique key theo sự kiện/ghế.
- Backend đã có controller và service cho hold/checkout/hủy, đọc trạng thái booking, hết hạn tự động và webhook thanh toán giả lập có chữ ký.
- API khám phá sự kiện và lịch diễn đã có; có thể tái sử dụng để cung cấp thông tin sự kiện, nhưng không thay thế API tồn kho/đặt chỗ.

## Phạm vi MVP

1. Đọc hạng vé và tồn kho từ backend.
2. Hiển thị bản đồ ghế dựa trên inventory thật; cho phép chọn ghế đánh số hoặc số lượng GA.
3. Tạo booking tạm thời (hold) có thời hạn, không bán vượt tồn kho.
4. Thu thập câu trả lời biểu mẫu và thông tin người mua.
5. Tạo yêu cầu thanh toán có idempotency; xác nhận booking bằng kết quả thanh toán tin cậy.
6. Giải phóng booking hết hạn/thanh toán thất bại; tra cứu vé/đơn đã mua.
7. Kiểm thử cạnh tranh, timeout, retry và thay đổi trạng thái bất thường.

### Chưa thuộc MVP

- Chọn ghế theo nhóm/chỗ ngồi cạnh nhau tối ưu nâng cao.
- Chuyển nhượng, bán lại, hoàn tiền tự động và nhiều cổng thanh toán production.
- Presale theo lịch/nhóm thành viên hoàn chỉnh. MVP chỉ kiểm tra mã ở server nếu sự kiện đã bật presale; không coi mã frontend là biện pháp bảo vệ.
- Đồng bộ thời gian thực đa người dùng bằng WebSocket. Ban đầu dùng API đọc lại tồn kho và hold có thời hạn.

## Luồng người dùng mục tiêu

1. Khách mở sự kiện, chọn suất diễn (nếu có) và gọi API đọc hạng vé/tồn kho.
2. Khách chọn hạng ghế ngồi hoặc GA. Ghế không khả dụng không thể chọn.
3. Khách gửi yêu cầu tạo hold. Backend xác thực quyền mua, mã presale (nếu cần), số lượng, ghế, giá và tồn kho; trả booking ID, thời hạn hết hạn và giá do server tính.
4. Frontend hiển thị biểu mẫu câu hỏi. Dữ liệu trả lời được gửi kèm booking/checkout, không được dùng làm nguồn giá hay quyền sở hữu.
5. Khách khởi tạo thanh toán. Backend tạo payment attempt có idempotency key và trả thông tin chuyển hướng/QR từ cổng thanh toán hoặc trạng thái chờ.
6. Mock gateway gọi webhook đã xác thực. Backend xử lý lặp an toàn, chuyển booking sang PAID chỉ khi thanh toán hợp lệ.
7. Frontend truy vấn trạng thái booking; hiển thị vé QR chỉ khi backend xác nhận thành công.
8. Nếu hold hết hạn hoặc thanh toán thất bại, backend chuyển booking sang trạng thái phù hợp và trả inventory về AVAILABLE.

## Kế hoạch theo giai đoạn

### Giai đoạn 1 — Chuẩn hóa mô hình tồn kho và hợp đồng API

- Chốt mô hình inventory: mỗi ghế đánh số là một ticket row có `seat_code`; GA dùng ticket inventory không có `seat_code`, hoặc bổ sung bảng inventory theo hạng nếu số lượng lớn khiến tạo từng row không phù hợp.
- Xác định quan hệ suất diễn ↔ hạng vé ↔ inventory. Nếu cùng sự kiện có nhiều suất, thêm session reference vào inventory/booking để không trộn tồn kho các suất.
- Quy định các trạng thái rõ ràng, ví dụ:
  - Booking MVP: `HOLDING`, `PENDING_PAYMENT`, `PAID`, `EXPIRED`, `CANCELLED`.
  - Vé MVP: `AVAILABLE`, `LOCKED`, `SOLD`.
  - Payment MVP: `PENDING`, `SUCCESS`, `CONFLICT`.
- Thiết kế DTO cho inventory, hold, booking detail, payment intent và webhook; giá/tổng tiền luôn do backend tính.
- Không nhận `userId` làm danh tính đáng tin từ request body. Lấy người dùng từ principal/JWT; kiểm tra quyền sở hữu ở mọi endpoint booking.
- Thêm migration có version thay vì dựa riêng vào chỉnh sửa schema ban đầu; kiểm tra unique constraint seat và index theo trạng thái/expiry.

**Hoàn tất khi:** hợp đồng API, trạng thái, thời hạn hold và mô hình GA/ghế đã được thống nhất; migration chạy được trên database rỗng và database hiện có.

### Giai đoạn 2 — API inventory và giữ vé đồng thời

- Tạo API đọc inventory theo sự kiện/suất/hạng, trả ghế khả dụng, đã bán, đang giữ và giá hiện hành.
- API hold hiện tại là `POST /api/v1/bookings/hold`, nhận event ID và các ticket ID.
- Implement `BookingService` trong transaction:
  - Khóa/claim inventory bằng cập nhật có điều kiện hoặc pessimistic locking phù hợp.
  - Xác nhận toàn bộ lựa chọn còn khả dụng trước khi commit; không giữ một phần nếu có ghế xung đột.
  - Gán expiry theo server, tạo booking và cập nhật trạng thái vé thành HELD.
  - Tính giá từ dữ liệu DB, kiểm tra giới hạn theo cấu hình server.
- Trả `409 Conflict` khi ghế vừa được người khác giữ/bán; frontend tải lại inventory và yêu cầu khách chọn lại.
- Thêm API gia hạn hold chỉ khi chính sách cho phép, cùng API hủy hold có kiểm tra chủ sở hữu.
- Tạo job giải phóng hold hết hạn có tính lặp an toàn; tránh chỉ dựa vào timer trên trình duyệt.
- Ghi nhận mã presale/điều kiện áp dụng trong dữ liệu sự kiện; so sánh ở server, giới hạn thử sai và không ghi mã nhạy cảm vào log.

**Hoàn tất khi:** hai yêu cầu đồng thời tranh cùng ghế chỉ có một yêu cầu thành công; timeout/retry không tạo booking hoặc hold trùng; inventory được trả lại sau expiry.

### Giai đoạn 3 — Kết nối frontend chọn vé và bảng câu hỏi

**Trạng thái:** Đã nối inventory, hold, hiển thị lỗi/retry và hủy hold trong UI; frontend build thành công. Cần kiểm thử luồng với backend đang chạy và xác nhận các sự kiện/hạng vé có dữ liệu inventory tương ứng.

- Thay `DEFAULT_SOLD_SEATS`, `DEFAULT_HELD_SEATS` và tồn kho tự dựng trong `SeatSelectionPage` bằng dữ liệu từ API.
- Chỉ đánh dấu ghế/hạng là có thể chọn khi server báo khả dụng; giữ quy tắc tối đa 4 vé và cảnh báo ghế lẻ như validation hỗ trợ UX, đồng thời lặp lại validation tại backend.
- Khi khách bấm tiếp tục, gọi API hold trước; chỉ đi tới bảng câu hỏi nếu hold thành công.
- Dùng thời hạn `expiresAt` từ backend để đếm ngược; khi hết giờ, thông báo rõ hold đã hết hạn và tải lại inventory.
- Giữ danh sách seat code, hạng, số lượng, booking ID và giá server trả xuyên suốt bảng câu hỏi/checkout.
- Có trạng thái loading, lỗi mạng, xung đột tồn kho, retry có kiểm soát và nút hủy/quay lại để giải phóng hold.
- Gửi câu trả lời bắt buộc của form gắn với booking; xác thực kiểu dữ liệu, độ dài và quyền cập nhật ở server.

**Hoàn tất khi:** tải lại trang hoặc mở nhiều tab không làm sai tồn kho; lựa chọn ghế, giá và nội dung checkout đều khớp API.

### Giai đoạn 4 — Thanh toán, xác nhận và vé điện tử

**Trạng thái:** Đã nối checkout và endpoint mock payment; chưa có cổng thanh toán thật, API danh sách booking/ticket hay QR check-in được backend xác thực.

- Tạo API khởi tạo thanh toán cho booking còn hiệu lực; giới hạn phương thức thanh toán theo cấu hình.
- Tích hợp sandbox của cổng thanh toán trước; không xem thao tác nút “Thanh toán” trên frontend là bằng chứng đã trả tiền.
- Xác thực webhook/chữ ký, kiểm tra amount/currency/booking, thời gian và trạng thái giao dịch.
- Dùng idempotency key và unique transaction reference để webhook lặp hoặc client retry không xác nhận hai lần.
- Chỉ đổi vé từ LOCKED sang SOLD và booking sang PAID sau kết quả thanh toán hợp lệ.
- Với thanh toán thất bại/timeout, xác định chính sách giữ chỗ và hoàn inventory; xử lý race giữa webhook đến muộn và job expiry bằng transaction/locking.
- Thêm API tra cứu trạng thái booking, danh sách booking của người dùng và chi tiết ticket/QR.
- Phát hành mã vé/QR không thể đoán; không chứa thông tin cá nhân nhạy cảm trong QR.

**Hoàn tất khi:** payment retry/webhook lặp không tạo đơn trùng; vé chỉ được phát hành sau xác nhận server; booking hết hạn không thể thanh toán thành công ngoài chính sách.

### Giai đoạn 5 — Quan sát, kiểm thử và phát hành

- Unit test trạng thái booking, xác thực người dùng, giá, presale, seat conflict, expiry và idempotency.
- Integration test với MySQL thật/Testcontainers cho transaction, khóa dòng, unique seat và race conditions.
- Chạy k6 với nhiều client cùng tranh ghế/GA; kiểm tra không oversell, tỷ lệ lỗi và thời gian phản hồi.
- Kiểm thử webhook chữ ký sai, amount sai, giao dịch lặp, webhook đến muộn, timeout DB và job expiry chạy lặp.
- Bổ sung metric/log có correlation ID: hold thành công/thất bại, booking expiry, payment pending/succeeded/failed, inventory conflict. Không log token, mã presale hoặc dữ liệu thanh toán nhạy cảm.
- Triển khai theo feature flag/sandbox; theo dõi lỗi và có quy trình dừng mở bán nếu inventory lệch.

## Hợp đồng API đề xuất

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/v1/events/{eventId}/inventory` | Trả hạng vé, giá và tình trạng inventory |
| `POST` | `/api/v1/bookings/hold` | Tạo booking/hold nhiều vé nguyên tử |
| `GET` | `/api/v1/bookings/{bookingId}` | Xem booking và thời hạn hold của chủ sở hữu |
| `POST` | `/api/v1/bookings/{bookingId}/cancel` | Hủy hold/booking còn hiệu lực |
| `POST` | `/api/v1/bookings/{bookingId}/checkout` | Tạo hoặc trả lại payment attempt |
| `POST` | `/api/v1/payments/mock/complete` | Hoàn tất thanh toán mô phỏng khi được bật cấu hình |
| `POST` | `/api/v1/payments/webhook` | Nhận callback mock đã xác thực chữ ký |

Danh sách booking, lưu answers, QR check-in và tích hợp provider thật vẫn là phần kế hoạch tiếp theo.

## Tiêu chí nghiệm thu MVP

- Không thể mua ghế đã bán/đang được hold bởi booking khác.
- Không thể vượt giới hạn vé trên cả frontend lẫn backend.
- Một ghế chỉ có tối đa một booking đang giữ hoặc đã bán; tranh chấp trả lỗi xung đột rõ ràng.
- Booking hold có thời hạn do server quản lý và tự giải phóng inventory sau expiry.
- Giá, phí, giảm giá và tổng tiền được server tính/đối chiếu; client không thể tự sửa tổng.
- Mọi endpoint chi tiết booking kiểm tra chủ sở hữu; user ID lấy từ access token.
- Webhook giả hoặc sai số tiền không xác nhận booking; webhook lặp không phát sinh thanh toán/vé trùng.
- Frontend hiển thị đúng ghế, số lượng, giá và trạng thái theo API; có hướng phục hồi khi xung đột.
- Kiểm thử tải đồng thời chứng minh không oversell trong kịch bản mục tiêu đã thống nhất.

## Rủi ro và quyết định cần chốt

- **Mô hình GA:** chọn giữ từng ticket row hay counter inventory theo hạng. Cần đối chiếu quy mô vé và cách tạo dữ liệu seed.
- **Suất diễn:** xác nhận toàn bộ tồn kho được gắn với session hay một số event chỉ có một suất.
- **Thời hạn hold:** thống nhất thời lượng, có cho gia hạn không và cách xử lý khách đang thanh toán khi gần hết hạn.
- **Presale:** xác định nguồn mã, nhóm được phép, giới hạn thử sai và thời gian hiệu lực. Không đưa mã bí mật vào bundle frontend.
- **Thanh toán:** chọn provider, chính sách callback/webhook, hoàn tiền và reconciliation giao dịch.
- **Câu hỏi booking:** xác định dữ liệu nào bắt buộc, thời hạn lưu, mục đích sử dụng và quyền truy cập.
- **Database hiện tại:** schema có bảng booking/ticket/payment nhưng luồng nghiệp vụ chưa hoàn chỉnh; phải xác minh migration, dữ liệu inventory thực tế và tính tương thích trước khi phát hành.

## Thứ tự triển khai khuyến nghị

`Giai đoạn 1 → Giai đoạn 2 → Giai đoạn 3 → Giai đoạn 4 → Giai đoạn 5`

Không nên nối UI tới thanh toán thật trước khi hold nguyên tử và API inventory đã vượt qua kiểm thử cạnh tranh. Có thể phát triển UI với sandbox/mock API song song, nhưng phải phân biệt rõ dữ liệu mô phỏng với tồn kho thật.
