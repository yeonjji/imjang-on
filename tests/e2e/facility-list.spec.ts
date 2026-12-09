import { test, expect } from '@playwright/test';

const PATHS = ['/medical/hospital', '/medical/pharmacy', '/childcare/11710', '/school/11710', `/urban/parking?sido=${encodeURIComponent('서울')}`];

for (const path of PATHS) {
  test(`모바일 390: ${path} 가로 넘침 없음`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
  });
}

test('데스크톱: 형제 탭이 머리 띠 안, 결과 행은 a > article', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/childcare/11710');
  await expect(page.locator('a:has(article)').first()).toBeVisible();
  await page.goto('/school');
  await expect(page.getByTestId('sibling-tabs').getByText('학교', { exact: true })).toHaveAttribute('aria-current', 'page');
});
