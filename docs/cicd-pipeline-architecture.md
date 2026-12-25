# Kiến Trúc Quy Trình CI/CD Pipeline - TicketShow

![TicketShow CI/CD Architecture](./images/ticketshow-cicd-architecture.png)

Tài liệu này mô tả chi tiết quy trình tự động hóa tích hợp và triển khai liên tục (CI/CD) cho hệ thống đặt vé TicketShow, đảm bảo tính an toàn, bảo mật và khả năng phục hồi tự động.

# Kiến Trúc Quy Trình CI/CD Pipeline - TicketFlow

Tài liệu này mô tả chi tiết quy trình tự động hóa tích hợp và triển khai liên tục (CI/CD) cho hệ thống đặt vé TicketFlow, đảm bảo tính an toàn, bảo mật và khả năng phục hồi tự động.

## 1. Sơ đồ Quy trình (Mermaid Diagram)

```mermaid
graph TD
    subgraph "Giai đoạn 1: Phát triển & Kiểm soát Code"
        A[Developer] -- git push --> B(GitHub Repository)
        B -- Pull Request --> C{Code Review & Approval}
    end

    subgraph "Giai đoạn 2: CI - Tích hợp & Kiểm thử (Quality Gate)"
        C -- Trigger Workflow --> D[Job: Build & Test]
        D --> E[Xác thực OIDC - Không dùng Key Admin]
        E --> F[Chạy Unit & Integration Tests]
        F --> G[Quét lỗi bảo mật Docker - Trivy/Snyk]
    end

    subgraph "Giai đoạn 3: CD - Đóng gói & Phân phối (ECR)"
        G -- Pass --> H[Build & Tag Docker Images]
        H --> I[Push Images lên AWS ECR]
    end

    subgraph "Giai đoạn 4: CD - Triển khai & Kiểm tra (Deploy)"
        I --> J[SSH Deploy tới AWS EC2]
        J --> K[Container Health Check]
        K --> L{Smoke Test / API Health Check}
        L -- "Phản hồi UP (200 OK)" --> M[Production Live]
        L -- "Thất bại / Timeout" --> N[Auto Rollback - Quay về bản cũ]
    end

    subgraph "Giai đoạn 5: Giám sát & Phản hồi"
        M --> O[AWS Budgets - Kiểm soát tiền]
        M --> P[CloudWatch Alarms - Theo dõi lỗi]
        N & P -- Thông báo --> Q[Slack/Email Alert cho Dev]
    end
```

## 2. Các điểm cải tiến quan trọng

### A. Bảo mật với OIDC (OpenID Connect)
- **Thay đổi:** Loại bỏ hoàn toàn việc lưu `AWS_ACCESS_KEY` và `AWS_SECRET_KEY` trong GitHub Secrets.
- **Lợi ích:** GitHub Actions sẽ tự động nhận một "vé thông hành" tạm thời từ AWS thông qua các vai trò (Roles). Nếu hacker có đột nhập vào GitHub cũng không lấy được key admin dài hạn.

### B. Kiểm tra sức khỏe (Smoke Test)
- **Thay đổi:** Sau khi `docker compose up`, hệ thống sẽ thực hiện lệnh `curl` gọi vào cổng `/api/v1/health`.
- **Lợi ích:** Đảm bảo ứng dụng thực sự "sống" và kết nối được DB/Kafka trước khi cho phép người dùng truy cập.

### C. Tự động Rollback (Quay xe)
- **Thay đổi:** Nếu bước Smoke Test thất bại, hệ thống tự động chạy lệnh triển khai lại Image có tag `stable` hoặc phiên bản ngay trước đó.
- **Lợi ích:** Giảm thiểu tối đa thời gian gián đoạn dịch vụ (Downtime).

---
*Rủi ro/Phần đã bỏ qua:* Sơ đồ này giả định luồng triển khai trên một máy chủ EC2 đơn lẻ; đối với cụm nhiều máy chủ (Cluster), cần bổ sung thêm các bước cập nhật Load Balancer (ALB).
