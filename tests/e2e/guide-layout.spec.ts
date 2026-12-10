import { test, expect } from '@playwright/test';

for (const path of ['/guide', '/guide?category=LIFE', '/guide/ut-guide-with-block', '/guide/ut-guide-plain']) {
  test(`390 가로 넘침 없음: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
  });
}

for (const [w, beside] of [[1280, true], [1024, true], [768, false]] as const) {
  test(`${w}: CTA ${beside ? '사이드' : '본문 아래'}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('/guide/ut-guide-plain');
    const h1 = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    const cta = (await page.getByRole('heading', { name: '생활편의 둘러보기' }).boundingBox())!;
    if (beside) expect(cta.x).toBeGreaterThan(h1.x + 500);
    else expect(cta.y).toBeGreaterThan(h1.y + 200);
  });
}

test('목록: 생활 칩 → category=LIFE, 활성 표시, 행 링크', async ({ page }) => {
  await page.goto('/guide');
  await page.getByRole('link', { name: '생활', exact: true }).click();
  await expect(page).toHaveURL(/category=LIFE/);
  await expect(page.getByRole('link', { name: '생활', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('link', { name: '유닛테스트 일반 가이드' })).toBeVisible();
});
