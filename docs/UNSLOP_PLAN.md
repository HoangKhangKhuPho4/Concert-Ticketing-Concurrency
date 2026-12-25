# Kế Hoạch Tích Hợp Unslop & Unslop-Anything

Mục tiêu: Loại bỏ hoàn toàn các kiểu thiết kế "AI Slop" (Gradient tím-xanh, shadow quá đà, emoji thừa, UI rập khuôn) để hướng tới giao diện tinh gọn, chuyên nghiệp và hiệu quả.

## 1. Thiết lập Quy tắc thiết kế (Unslop Rules)
- **File quy tắc toàn cầu:** `C:\Users\WIN11PRO\Documents\Cline\Rules\unslop.md`
- **Nguyên tắc cốt lõi:**
  - **Màu sắc:** Cấm gradient rực rỡ không cần thiết. Chỉ dùng bảng màu tinh tế, độ tương phản cao, hỗ trợ tốt cho Accessibility.
  - **Layout:** Loại bỏ lạm dụng "card trong card". Tập trung vào white space (khoảng trắng) để tạo luồng thông tin (Information flow).
  - **Hiệu ứng:** Gỡ bỏ các hiệu ứng `glow` (phát sáng), `emoji` trong button/header. Chỉ dùng `shadow` khi cần phân lớp UI (layering) thực sự.

## 2. Bảng tiêu chí chấm điểm (Audit Scorecard)
1. **Noise (Độ nhiễu):** Có thừa thãi icon/emoji/hiệu ứng không?
2. **Hierarchy (Phân cấp):** Typography và Layout có giúp user tập trung vào hành động chính không?
3. **Standardization (Chuẩn hóa):** Có đang dùng chuẩn Material UI một cách "tự nhiên" không hay đang cố "chế" giao diện?

## 3. Lịch trình thực hiện
- [x] Lập kế hoạch
- [ ] Tạo file quy tắc `unslop.md`
- [ ] Rà soát và refactor các component chính (`HomeExploreView.jsx`, `CheckoutPage.jsx`, `Navbar.jsx`)
