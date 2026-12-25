import { test, expect } from '@playwright/test';
import { execSync } from 'child_process';

test.describe('Concert Ticketing - Full Checkout & Stripe E2E Automation', () => {
  test('should login, navigate to event, select tickets, and complete Stripe payment flow', async ({ page }) => {
    // 1. Mở trang chủ
    await page.goto('http://localhost:5173/');

    // 2. Đăng nhập tài khoản
    await page.getByRole('button', { name: 'Tài khoản' }).click();
    await page.getByRole('textbox', { name: 'Email' }).fill('baysoanhruoi@gmail.com');
    await page.getByRole('textbox', { name: 'Mật khẩu' }).fill('12345678');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();

    // Chờ sau đăng nhập
    await page.waitForTimeout(2000);

    // 3. Click vào logo TicketFlow để về trang chủ / explore
    await page.getByRole('banner').getByRole('heading', { name: 'TicketFlow' }).click();

    // 4. Xem chi tiết sự kiện thứ 6 (nth 5)
    await page.getByRole('button', { name: 'Xem chi tiết' }).nth(5).click();

    // 5. Mua vé ngay và chọn số lượng GA STANDING
    await page.getByRole('button', { name: 'Mua vé ngay' }).first().click();
    await page.getByRole('button', { name: 'Tăng số lượng GA STANDING' }).click();

    // Theo dõi network để bắt paymentIntentId khi gọi Stripe Intent API
    let capturedPaymentIntentId = null;
    page.on('response', async (response) => {
      if (response.url().includes('/api/v1/payments/stripe/create-intent') && response.status() === 200) {
        try {
          const body = await response.json();
          capturedPaymentIntentId = body.paymentIntentId;
          console.log('>>> Captured PaymentIntent ID:', capturedPaymentIntentId);
        } catch (e) {
          // ignore
        }
      }
    });

    // 6. Tiếp tục thanh toán và chọn phương thức Stripe
    await page.getByRole('button', { name: 'Tiếp tục thanh toán' }).click();

    // Chọn Stripe
    const stripeOption = page.locator('text=Stripe').first();
    if (await stripeOption.isVisible()) {
      await stripeOption.click();
    }

    // Bấm hoàn tất thanh toán
    const completePaymentBtn = page.locator('button:has-text("Hoàn tất thanh toán")').first();
    if (await completePaymentBtn.isVisible()) {
      await completePaymentBtn.click();
    }

    // 7. Kích hoạt Webhook từ Stripe CLI để hoàn tất vòng đời thanh toán
    await page.waitForTimeout(3000);
    if (capturedPaymentIntentId) {
      console.log(`>>> Confirming PaymentIntent via Stripe CLI: ${capturedPaymentIntentId}`);
      try {
        execSync(`stripe test-helpers payment_intents confirm ${capturedPaymentIntentId}`, { stdio: 'inherit' });
        execSync(`stripe trigger payment_intent.succeeded --override payment_intent:id=${capturedPaymentIntentId}`, { stdio: 'inherit' });
      } catch (err) {
        console.warn('Stripe CLI trigger warning:', err.message);
      }
    } else {
      try {
        execSync('stripe trigger payment_intent.succeeded', { stdio: 'inherit' });
      } catch (err) {
        // ignore fallback error
      }
    }

    // 8. Kiểm tra đặt vé thành công
    await expect(page.locator('text=Đặt vé thành công')).toBeVisible({ timeout: 15000 });
  });
});


