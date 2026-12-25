# Kế Hoạch Triển Khai CI/CD Pipeline trên AWS (TicketFlow)

## 1. Mục tiêu
- Tự động hóa hoàn toàn từ kiểm thử đến triển khai lên hạ tầng AWS.
- Bảo mật tuyệt đối bằng OIDC (OpenID Connect) thay vì lưu IAM Access Keys trong GitHub Secrets.
- Đảm bảo tính sẵn sàng cao và zero-downtime khi phát hành bản mới.

## 2. Các giai đoạn thực thi
### Giai đoạn 1: Bảo mật & Phân quyền AWS (OIDC)
- Thiết lập IAM OIDC Provider cho GitHub.
- Tạo IAM Role với quyền truy cập ECR và ECS.

### Giai đoạn 2: CI/CD GitHub Actions Workflow (`ci-cd.yml`)
- **Build & Test:** Chạy Maven test (BE) và Vite build (FE) khi có Pull Request / Push.
- **Push to ECR:** Đẩy Docker images lên Amazon ECR.
- **Deploy to ECS:** Cập nhật service trên Amazon ECS với image mới.
- **Smoke Test:** Kiểm tra health check tự động sau khi deploy.

### Giai đoạn 3: Giám sát & Vận hành (Monitoring)
- Cấu hình AWS CloudWatch Alarms theo dõi lỗi và hiệu năng hệ thống.