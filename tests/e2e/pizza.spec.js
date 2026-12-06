import { test, expect } from '@playwright/test';
import { username, password } from '../helpers.js';

test('customer orders, staff processes, customer sees completed order', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Hôm nay ăn gì?' }),
  ).toBeVisible();
  await page.screenshot({
    path: 'test-results/storefront-desktop.png',
    fullPage: true,
  });
  await page
    .getByRole('button', { name: 'Thêm Margherita', exact: true })
    .click();
  await page.getByRole('button', { name: /^Đặt hàng/ }).click();
  await page.getByLabel('Họ và tên').fill('Khách Demo');
  await page.getByLabel('Số điện thoại').fill('0900000000');
  await page.getByLabel('Địa chỉ giao hàng').fill('123 Đường Demo');
  await page.getByRole('button', { name: /^Xác nhận đặt/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Bếp đã nhận được đơn!' }),
  ).toBeVisible();
  const code = await page.locator('.order-intro strong').innerText();
  const lookupUrl = page.url();
  const staffContext = await browser.newContext();
  const staff = await staffContext.newPage();
  await staff.goto('http://localhost:3100/staff');
  await staff.getByLabel('Tên đăng nhập').fill(username);
  await staff.getByLabel('Mật khẩu').fill(password);
  await staff.getByRole('button', { name: 'Vào bếp' }).click();
  await expect(
    staff.getByRole('heading', { name: 'Quản lý đơn hàng' }),
  ).toBeVisible();
  await staff.getByRole('button').filter({ hasText: code }).click();
  await expect(staff.locator('.customer-details')).toContainText(
    '123 Đường Demo',
  );
  for (const status of [
    'Đã xác nhận',
    'Đang chuẩn bị',
    'Đang giao',
    'Hoàn thành',
  ]) {
    const action = staff.getByRole('button', { name: status, exact: true });
    await expect(action).toBeEnabled();
    await action.click();
    await expect(staff.locator('.detail-heading .status')).toHaveText(status);
  }
  // The customer tab must observe the change through its 10-second polling cycle.
  await expect(page.locator('.order-intro .status')).toHaveText('Hoàn thành', {
    timeout: 15000,
  });
  await page.reload();
  await expect(page.locator('.order-intro .status')).toHaveText('Hoàn thành');
  expect(page.url()).toBe(lookupUrl);
  await staff.screenshot({
    path: 'test-results/staff-dashboard.png',
    fullPage: true,
  });
  await staff.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(staff.getByRole('button', { name: 'Vào bếp' })).toBeVisible();
  await staffContext.close();
});

test('mobile menu fits without horizontal overflow and filters work', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Hải sản', exact: true }).click();
  await expect(page.locator('.pizza-card')).toHaveCount(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: 'test-results/storefront-mobile.png',
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test('retry after a lost order response reuses the same order, even with storage disabled', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error('Storage disabled');
    };
    Storage.prototype.setItem = () => {
      throw new Error('Storage disabled');
    };
  });
  let firstKey;
  let firstCode;
  let calls = 0;
  await page.route('**/api/orders', async (route) => {
    calls += 1;
    const key = route.request().headers()['idempotency-key'];
    const response = await route.fetch();
    const order = await response.json();
    if (calls === 1) {
      firstKey = key;
      firstCode = order.code;
      await route.abort('failed');
    } else {
      expect(key).toBe(firstKey);
      expect(response.status()).toBe(200);
      expect(order.code).toBe(firstCode);
      await route.fulfill({ response });
    }
  });
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Thêm Pepperoni', exact: true })
    .click();
  await page.getByRole('button', { name: /^Đặt hàng/ }).click();
  await page.getByLabel('Họ và tên').fill('Khách thử lại');
  await page.getByLabel('Số điện thoại').fill('0900000000');
  await page.getByLabel('Địa chỉ giao hàng').fill('456 Đường Demo');
  await page.getByRole('button', { name: /^Xác nhận đặt/ }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Chưa xác nhận được kết quả',
  );
  await expect(page.getByLabel('Họ và tên')).toBeDisabled();
  await page.getByRole('button', { name: 'Thử lại cùng đơn' }).click();
  await expect(page.locator('.order-intro strong')).toHaveText(firstCode);
  expect(calls).toBe(2);
});
