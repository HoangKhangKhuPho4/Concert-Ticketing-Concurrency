# Hướng Dẫn Thiết Lập CI/CD Pipeline & Hạ Tầng trên Google Compute Engine (GCE)

## 1. Tổng quan kiến trúc
Hệ thống được chuyển đổi từ mô hình Serverless (Cloud Run) sang **Single-VM Multi-Container trên Google Compute Engine** nhằm đạt độ trễ nội bộ cực thấp (<1ms) cho bài toán bán vé concert chịu tải cao (high-concurrency, chống race condition và overselling), loại bỏ Cold Start của JVM và tối ưu chi phí vận hành.

- **DNS & SSL:** DuckDNS (`ticketflow-khang.duckdns.org`) phân giải tên miền về External IP của GCE VM, kết hợp Certbot (Let's Encrypt) cấp chứng chỉ SSL/TLS.
- **Compute Engine VM:** `e2-standard-2` (Ubuntu LTS, 50GB Disk) chạy Docker Engine và Docker Compose.
- **CI/CD Pipeline:** GitHub Actions build code, chạy tests, và kết nối qua SSH (`appleboy/ssh-action`) để tự động cập nhật container (`git pull` & `docker compose up -d --build`).

---

## 2. Các thành phần trong Docker Compose Network (`ticketflow-net`)
1. **Nginx Reverse Proxy (`nginx:alpine`):** Cổng `80` (redirect sang HTTPS) & `443` (SSL Termination). Điều hướng `/api/` tới cụm Backend và `/` tới Frontend.
2. **Frontend Container (`frontend`):** Web tĩnh phục vụ giao diện người dùng.
3. **Backend Cluster (`backend` - Replicas: 2):** Spring Boot (cổng `8080`) xử lý nghiệp vụ đặt vé đồng thời.
4. **Redis (`redis:7.2-alpine`):** Cổng `6379`, quản lý Distributed Lock / Temporary Seat Holds với độ trễ <1ms.
5. **MySQL (`mysql:8.0`):** Cổng `3306`, lưu trữ bền vững dữ liệu sự kiện và đơn hàng.
6. **Apache Kafka (`apache/kafka:3.7.0` - KRaft Mode):** Cổng `9092`, xử lý bất đồng bộ sự kiện đơn hàng.

---

## 3. Cấu hình GitHub Secrets cho SSH Deployment
Tại repository GitHub (`Settings -> Secrets and variables -> Actions`), cấu hình các Secret sau:
- `VM_HOST`: External IP của Google Compute Engine VM.
- `VM_USER`: SSH Username (ví dụ: `ubuntu`).
- `VM_SSH_KEY`: Nội dung Private Key (`.pem` hoặc ed25519) để kết nối SSH vào VM.

---

## 4. Luồng CI/CD tự động (`.github/workflows/ci-cd.yml`)
1. **CI Test Stage:** Thiết lập JDK 21 chạy Maven Unit/Integration Tests cho `BE`, và Node.js 20 build `FE`.
2. **CD Deploy Stage:** Khi push lên nhánh `main`, GitHub Actions sử dụng SSH key kết nối vào VM, thực hiện:
   ```bash
   cd /path/to/Concert-Ticketing-Concurrency
   git pull origin main
   docker compose up -d --build
   docker image prune -f
   ```

