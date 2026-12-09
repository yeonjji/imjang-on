import { test, expect } from '@playwright/test';

test('모바일 390: /subscription 가로 넘침 없음, 행은 a > article', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/subscription');
  await expect(page.locator('a:has(article)').first()).toBeVisible();
  expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
  await expect(page.getByText('상태 색')).toBeHidden();
});

test('데스크톱 1280: 범례와 정렬 칩, 정렬 칩 클릭 시 sort=notice', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/subscription');
  await expect(page.getByText('상태 색')).toBeVisible();
  await page.getByRole('button', { name: '공고일순', exact: true }).first().click();
  await expect(page).toHaveURL(/sort=notice/);
});
