import { test, expect } from '@playwright/test';

const PATHS = ['/about', '/contact', '/data-source', '/faq', '/privacy', '/terms', '/sitemap'];

for (const path of PATHS) {
  test(`모바일 390: ${path} 가로 넘침 없음`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
  });
}

test('모바일 FAQ 칩 → 섹션 제목이 칩 줄 아래에 보인다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/faq');
  const chips = page.getByRole('navigation', { name: '주제' });
  await chips.getByRole('link', { name: '청약', exact: true }).click();
  await expect(page).toHaveURL(/#faq-subscription$/);
  const h2 = page.getByRole('heading', { level: 2, name: '청약', exact: true });
  const [hb, cb] = [await h2.boundingBox(), await chips.boundingBox()];
  expect(hb!.y).toBeGreaterThanOrEqual(cb!.y + cb!.height - 1);
});

test('데스크톱 1280: 목차 aside만 보이고 링크로 이동', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/faq');
  const nav = page.getByRole('navigation', { name: '주제' });
  await expect(nav).toHaveCount(1);
  await nav.getByRole('link', { name: '전기차 충전소' }).click();
  await expect(page.getByRole('heading', { level: 2, name: '전기차 충전소' })).toBeInViewport();
});
