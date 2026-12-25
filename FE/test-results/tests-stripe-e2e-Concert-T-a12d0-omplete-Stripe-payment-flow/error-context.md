# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests\stripe-e2e.spec.js >> Concert Ticketing - Full Checkout & Stripe E2E Automation >> should login, navigate to event, select tickets, and complete Stripe payment flow
- Location: tests\stripe-e2e.spec.js:5:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Đặt vé thành công')
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('text=Đặt vé thành công') with timeout 15000ms
  - waiting for locator('text=Đặt vé thành công')

```

```yaml
- banner:
  - heading "TicketFlow" [level=6]
  - textbox "Bạn tìm gì hôm nay?"
  - button "Tìm kiếm"
  - button "Bán lại vé"
  - button "Bình chọn"
  - button "Blog"
  - button "Vé của tôi"
  - button "Tài khoản"
  - button "VI"
  - button "EN"
  - button "Toàn quốc"
- main:
  - button "Trở về"
  - heading "Chọn vé" [level=1]
  - text: 4 vé tối đa/đơn
  - paragraph: Chọn hạng vé
  - button "GA STANDING Khu vực đứng / GA":
    - paragraph: GA STANDING
    - paragraph: Khu vực đứng / GA
  - paragraph: GA STANDING
  - paragraph: Khu vực tự do
  - paragraph: 850.000đ
  - text: 1000 vé
  - paragraph: Khu vực đứng / GA
  - text: Khu vực tự do
  - button "Giảm số lượng GA STANDING" [disabled]
  - text: "0"
  - button "Tăng số lượng GA STANDING"
  - paragraph: Anh Trai Say Hi Concert 2026 — Đêm Chung Kết
  - text: 19:30 14 thg 12, 2026 · SVĐ Quốc gia Mỹ Đình
  - paragraph: Giá vé
  - paragraph: GA STANDING
  - paragraph: 850.000đ
  - separator
  - text: Vé đã chọn 0/4 Chưa chọn ghế hoặc vé
  - paragraph: Tạm tính
  - paragraph: 0đ
  - button "Tiếp tục thanh toán" [disabled]
- contentinfo:
  - heading "TicketFlow" [level=6]
  - paragraph: Nền tảng đặt vé concert & sự kiện hiệu năng cao, đảm bảo chống bán lố và giữ chỗ tức thì bằng Java 21, Spring Boot, MySQL & Redis.
  - text: "Hotline hỗ trợ:"
  - strong: 1900 6408
  - text: (Thứ 2 – Chủ nhật (08:30 – 23:00)) support@ticketflow.vn
  - paragraph: Dành cho Khách hàng
  - paragraph: Hướng dẫn đặt vé
  - paragraph: Điều khoản sử dụng
  - paragraph: Chính sách bảo mật
  - paragraph: Chính sách hoàn vé
  - paragraph: Dành cho Ban tổ chức
  - paragraph: Đăng bán sự kiện
  - paragraph: Hợp tác truyền thông
  - paragraph: Kiến trúc High-Concurrency
  - paragraph: Ngôn ngữ
  - button "Tiếng Việt"
  - button "English"
  - separator
  - text: © 2026 TicketFlow. Bảo lưu mọi quyền. Java 21 · Spring Boot 3.4 · MySQL 8.0 · Redis 7.2 · React + Material UI
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { execSync } from 'child_process';
  3  | 
  4  | test.describe('Concert Ticketing - Full Checkout & Stripe E2E Automation', () => {
  5  |   test('should login, navigate to event, select tickets, and complete Stripe payment flow', async ({ page }) => {
  6  |     // 1. Mở trang chủ
  7  |     await page.goto('http://localhost:5173/');
  8  | 
  9  |     // 2. Đăng nhập tài khoản
  10 |     await page.getByRole('button', { name: 'Tài khoản' }).click();
  11 |     await page.getByRole('textbox', { name: 'Email' }).fill('baysoanhruoi@gmail.com');
  12 |     await page.getByRole('textbox', { name: 'Mật khẩu' }).fill('12345678');
  13 |     await page.getByRole('button', { name: 'Đăng nhập' }).click();
  14 | 
  15 |     // Chờ sau đăng nhập
  16 |     await page.waitForTimeout(2000);
  17 | 
  18 |     // 3. Click vào logo TicketFlow để về trang chủ / explore
  19 |     await page.getByRole('banner').getByRole('heading', { name: 'TicketFlow' }).click();
  20 | 
  21 |     // 4. Xem chi tiết sự kiện thứ 6 (nth 5)
  22 |     await page.getByRole('button', { name: 'Xem chi tiết' }).nth(5).click();
  23 | 
  24 |     // 5. Mua vé ngay và chọn số lượng GA STANDING
  25 |     await page.getByRole('button', { name: 'Mua vé ngay' }).first().click();
  26 |     await page.getByRole('button', { name: 'Tăng số lượng GA STANDING' }).click();
  27 | 
  28 |     // Theo dõi network để bắt paymentIntentId khi gọi Stripe Intent API
  29 |     let capturedPaymentIntentId = null;
  30 |     page.on('response', async (response) => {
  31 |       if (response.url().includes('/api/v1/payments/stripe/create-intent') && response.status() === 200) {
  32 |         try {
  33 |           const body = await response.json();
  34 |           capturedPaymentIntentId = body.paymentIntentId;
  35 |           console.log('>>> Captured PaymentIntent ID:', capturedPaymentIntentId);
  36 |         } catch (e) {
  37 |           // ignore
  38 |         }
  39 |       }
  40 |     });
  41 | 
  42 |     // 6. Tiếp tục thanh toán và chọn phương thức Stripe
  43 |     await page.getByRole('button', { name: 'Tiếp tục thanh toán' }).click();
  44 | 
  45 |     // Chọn Stripe
  46 |     const stripeOption = page.locator('text=Stripe').first();
  47 |     if (await stripeOption.isVisible()) {
  48 |       await stripeOption.click();
  49 |     }
  50 | 
  51 |     // Bấm hoàn tất thanh toán
  52 |     const completePaymentBtn = page.locator('button:has-text("Hoàn tất thanh toán")').first();
  53 |     if (await completePaymentBtn.isVisible()) {
  54 |       await completePaymentBtn.click();
  55 |     }
  56 | 
  57 |     // 7. Kích hoạt Webhook từ Stripe CLI để hoàn tất vòng đời thanh toán
  58 |     await page.waitForTimeout(3000);
  59 |     if (capturedPaymentIntentId) {
  60 |       console.log(`>>> Confirming PaymentIntent via Stripe CLI: ${capturedPaymentIntentId}`);
  61 |       try {
  62 |         execSync(`stripe test-helpers payment_intents confirm ${capturedPaymentIntentId}`, { stdio: 'inherit' });
  63 |         execSync(`stripe trigger payment_intent.succeeded --override payment_intent:id=${capturedPaymentIntentId}`, { stdio: 'inherit' });
  64 |       } catch (err) {
  65 |         console.warn('Stripe CLI trigger warning:', err.message);
  66 |       }
  67 |     } else {
  68 |       try {
  69 |         execSync('stripe trigger payment_intent.succeeded', { stdio: 'inherit' });
  70 |       } catch (err) {
  71 |         // ignore fallback error
  72 |       }
  73 |     }
  74 | 
  75 |     // 8. Kiểm tra đặt vé thành công
> 76 |     await expect(page.locator('text=Đặt vé thành công')).toBeVisible({ timeout: 15000 });
     |                                                          ^ Error: expect(locator).toBeVisible() failed
  77 |   });
  78 | });
  79 | 
  80 | 
  81 | 
```