# Hướng Dẫn Thiết Lập CI/CD Pipeline trên GCP (Google Cloud Platform)

## 1. Tổng quan kiến trúc
Pipeline mới được thiết kế hoàn toàn theo chuẩn Cloud-Native và Serverless, chuyển đổi từ AWS sang GCP để tối ưu hóa chi phí và tận dụng các dịch vụ mạnh mẽ:
- **Xác thực bảo mật:** Sử dụng OIDC (OpenID Connect) qua Workload Identity Federation (không lộ IAM JSON Keys).
- **Lưu trữ Image:** Google Artifact Registry (GAR).
- **Hạ tầng chạy ứng dụng:** Google Cloud Run (Serverless, tự động co giãn theo tải đồng thời).
- **Cơ sở dữ liệu:** TiDB Cloud Serverless MySQL (tương thích MySQL, tối ưu cho bài toán đặt vé đồng thời).

---

## 2. Các bước chuẩn bị trên GCP Console (Chạy một lần)

### Bước A: Tạo Project & Kích hoạt API
1. Tạo Project trên GCP (ví dụ: `ticketflow-gcp`).
2. Kích hoạt các API cần thiết:
   - Artifact Registry API
   - Cloud Run API
   - Secret Manager API

### Bước B: Tạo Artifact Registry Repository
```bash
gcloud artifacts repositories create ticketflow-repo \
    --repository-format=docker \
    --location=asia-southeast1 \
    --description="TicketFlow Docker Repository"
```

### Bước C: Thiết lập Workload Identity Federation (OIDC) cho GitHub Actions
1. Tạo một Service Account:
   ```bash
   gcloud iam service-accounts create github-deployer \
       --display-name="GitHub Actions Deployer"
   ```
2. Cấp các quyền cần thiết cho Service Account:
   - `Artifact Registry Administrator` (`roles/artifactregistry.admin`)
   - `Cloud Run Admin` (`roles/run.admin`)
   - `Service Account User` (`roles/iam.serviceAccountUser`)
3. Tạo Workload Identity Pool và Provider liên kết với tài khoản GitHub của bạn theo tài liệu chuẩn của `google-github-actions/auth`.

---

## 3. Cấu hình GitHub Secrets
Tại repository GitHub của bạn (`Settings -> Secrets and variables -> Actions`), hãy thêm các Secret sau:
- `GCP_PROJECT_ID`: ID dự án GCP của bạn.
- `GCP_WIF_PROVIDER`: Đường dẫn WIF Provider (ví dụ: `projects/123456/locations/global/workloadIdentityPools/...`).
- `GCP_SERVICE_ACCOUNT`: Email của Service Account (`github-deployer@...iam.gserviceaccount.com`).

---

## 4. Kiểm tra mã nguồn CI/CD Workflow
File cấu hình GitHub Actions đã được cập nhật chuẩn xác tại `.github/workflows/ci-cd.yml`, thực hiện:
1. **Build & Test tự động** cả Backend (Maven) và Frontend (Node.js/Vite).
2. **Xác thực OIDC bảo mật tuyệt đối**.
3. **Build & Push Docker images** lên Google Artifact Registry.
4. **Deploy tự động** lên Google Cloud Run với cấu hình concurrency tối ưu.
