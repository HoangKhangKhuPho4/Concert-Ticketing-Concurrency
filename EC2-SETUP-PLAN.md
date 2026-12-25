# Kế Hoạch: Kết Nối và Cài Đặt Môi Trường Server (EC2 Provisioning)

## Bước 1: Kết nối SSH vào máy chủ
- Phân quyền file khóa (nếu dùng Mac/Linux/Git Bash): `chmod 400 <file>.pem`
- Lệnh kết nối: `ssh -i "<file>.pem" ubuntu@<Public_IP>`

## Bước 2: Cập nhật hệ thống và cài đặt Docker
- Cập nhật gói phần mềm: `sudo apt update && sudo apt upgrade -y`
- Cài đặt công cụ cơ bản: `sudo apt install -y curl git unzip`
- Cài đặt Docker:
  ```bash
  curl -fsSL https://get.docker.com -o get-docker.sh
  sudo sh get-docker.sh
  ```
- Cấp quyền chạy Docker cho user hiện tại:
  ```bash
  sudo usermod -aG docker $USER
  newgrp docker
  ```
- Cài đặt Docker Compose v2:
  ```bash
  sudo apt install -y docker-compose-plugin
  ```

## Bước 3: Cài đặt và cấu hình AWS CLI trên Server
- Cài đặt AWS CLI v2:
  ```bash
  curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
  unzip awscliv2.zip
  sudo ./aws/install
  ```
- Kiểm tra phiên bản: `aws --version`

## Bước 4: Test Đăng nhập ECR từ Server
- Đăng nhập lấy token từ AWS ECR:
  ```bash
  aws ecr get-login-password --region ap-southeast-1 | docker login --username AWS --password-stdin <AWS_ACCOUNT_ID>.dkr.ecr.ap-southeast-1.amazonaws.com
  ```