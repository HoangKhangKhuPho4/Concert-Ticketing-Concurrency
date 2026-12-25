import { expect, test } from "@playwright/test";

test.describe("Concert Ticketing - Checkout Flow Automation", () => {
  test("should load explore page and navigate through booking and payment simulation", async ({
    page,
  }) => {
    // 1. Mở trang chủ ứng dụng (Frontend chạy ở port 5173)
    await page.goto("http://localhost:5173");

    // 2. Chờ danh sách sự kiện hiển thị và click vào sự kiện đầu tiên
    await page.waitForSelector(".MuiCard-root", { timeout: 10000 });

    // Click vào nút Mua vé hoặc chi tiết sự kiện
    const buyButton = page
      .locator('button:has-text("Mua vé"), button:has-text("Đặt vé")')
      .first();
    if (await buyButton.isVisible()) {
      await buyButton.click();
    } else {
      // Click trực tiếp vào card sự kiện nếu không thấy nút
      await page.locator(".MuiCard-root").first().click();
    }

    // 3. Chọn số lượng vé / Hạng vé và tiến hành đặt giữ chỗ (Hold)
    // Nếu modal mở ra, chọn số lượng hoặc click nút tiếp tục đến câu hỏi
    const continueBookingBtn = page
      .locator('button:has-text("Tiếp tục"), button:has-text("Xác nhận")')
      .first();
    if (await continueBookingBtn.isVisible()) {
      await continueBookingBtn.click();
    }

    // 4. Nếu chưa đăng nhập, thực hiện đăng nhập nhanh (hoặc test modal auth)
    const emailInput = page.locator('input[type="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill("baysoanhruoi@gmail.com");
      await page.locator('input[type="password"]').fill("12345678");
      await page
        .locator('button[type="submit"], button:has-text("Đăng nhập")')
        .click();
    }

    // 5. Điền thông tin câu hỏi đặt vé (nếu có) và sang trang thanh toán
    const paymentProceedBtn = page
      .locator(
        'button:has-text("Thanh toán"), button:has-text("Tiếp tục thanh toán")',
      )
      .first();
    if (await paymentProceedBtn.isVisible()) {
      await paymentProceedBtn.click();
    }

    // 6. Kiểm tra trang Checkout đã hiển thị các phương thức thanh toán
    await expect(page.locator("text=Phương thức thanh toán")).toBeVisible({
      timeout: 5000,
    });

    // 7. Chọn phương thức Thanh toán mô phỏng (Mock Payment)
    const mockPaymentOption = page.locator("text=Thanh toán mô phỏng").first();
    if (await mockPaymentOption.isVisible()) {
      await mockPaymentOption.click();
    }

    // 8. Bấm nút Hoàn tất thanh toán
    const completePaymentBtn = page
      .locator(
        'button:has-text("Hoàn tất thanh toán"), button:has-text("Xác nhận thanh toán")',
      )
      .first();
    await completePaymentBtn.click();

    // 9. Kiểm tra chuyển hướng sang trang thành công (BookingSuccessPage)
    await expect(page.locator("text=Đặt vé thành công")).toBeVisible({
      timeout: 10000,
    });
  });
});
