import { test, expect, type Page } from '@playwright/test';
import { prisma } from '@/lib/db';

test.setTimeout(60_000);

async function expectNoOverflow(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10_000 });
  const w = await page.evaluate(() => document.scrollingElement!.scrollWidth);
  expect(w).toBe(390);
}

test.describe('시설 상세 390px', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
  });

  test('학교', async ({ page }) => {
    await page.goto('/school/11710');
    await page.locator('a:has(article):has-text("E2E 해솔고등학교")').first().click();
    await expectNoOverflow(page);
  });

  test('어린이집', async ({ page }) => {
    await page.goto('/childcare/11710?q=E2E');
    await page.locator('article').first().click();
    await expectNoOverflow(page);
  });

  test('공원', async ({ page }) => {
    await page.goto(`/urban/park?sido=${encodeURIComponent('서울')}&q=${encodeURIComponent('e2e 시설공원')}`);
    await page.locator('a:has(article)').first().click();
    await expectNoOverflow(page);
  });

  test('주차장', async ({ page }) => {
    const row = await prisma.parking.findFirst({ where: { sourceId: 'E2E-PRK-1' } });
    expect(row).toBeTruthy();
    await page.goto(`/urban/parking/${row!.id}`);
    await expectNoOverflow(page);
  });

  test('충전소', async ({ page }) => {
    const row = await prisma.evCharger.findFirst({ where: { sourceId: 'UT-E2E-CHG' } });
    expect(row).toBeTruthy();
    await page.goto(`/urban/charger/${row!.id}`);
    await expectNoOverflow(page);
  });
});

test.describe('시설 상세 데스크톱 바로가기', () => {
  test('주차장: 사이드바 바로가기 → #hours', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const row = await prisma.parking.findFirst({ where: { sourceId: 'E2E-PRK-1' } });
    expect(row).toBeTruthy();
    await page.goto(`/urban/parking/${row!.id}`);
    const aside = page.locator('aside');
    await expect(aside.getByText('바로가기')).toBeVisible();
    await aside.locator('a[href="#hours"]').click();
    await expect(page).toHaveURL(/#hours$/);
  });
});
