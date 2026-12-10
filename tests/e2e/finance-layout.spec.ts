import { test, expect } from '@playwright/test';

for (const path of ['/finance', '/finance/900001', '/jeonse-guarantee']) {
  test(`모바일 390: ${path} 가로 넘침 없음`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
  });
}

test('데스크톱: 금융 형제 탭 활성, 사이드바 필터 h3', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/jeonse-guarantee');
  await expect(page.getByTestId('finance-tabs').getByText('전세보증', { exact: true })).toHaveAttribute('aria-current', 'page');
  await page.goto('/finance');
  await expect(page.getByRole('heading', { level: 3, name: '자금용도' })).toBeVisible();
});

test('모바일: 시트 검색은 즉시 적용 + page 리셋, 조회는 닫기', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/finance?page=2');
  const cards = page.locator('a[href^="/finance/9000"]');
  await expect(cards).toHaveCount(5);
  await page.getByRole('button', { name: /필터/ }).click();
  await page.getByRole('dialog').getByPlaceholder('상품명 검색').fill('상품 01');
  await page.getByRole('button', { name: '조회' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).not.toHaveURL(/[?&]page=/);
  await expect(cards).toHaveCount(1);
});
