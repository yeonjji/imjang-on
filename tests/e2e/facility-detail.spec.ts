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

test('주차장: "이 주차장 주변" 칸을 누르면 목록이 모달로 열린다', async ({ page }) => {
  const row = await prisma.parking.findFirst({ where: { sourceId: 'E2E-PRK-1' } });
  expect(row).toBeTruthy();
  await page.goto(`/urban/parking/${row!.id}`);
  const near = page.locator('#near');
  await expect(near.getByRole('heading', { name: '이 주차장 주변' })).toBeVisible();
  await expect(page.locator('#map').getByText('가까운 역')).toBeVisible();
  // 목록은 눌러야 나온다 — 처음 화면에는 개수만 있다
  await expect(page.locator('a[href^="/apt/"]')).toHaveCount(0);
  const dialog = page.getByRole('dialog');
  await expect(async () => {
    await near.getByRole('button', { name: /아파트 실거래가/ }).click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(dialog.locator('a[href^="/apt/"]').first()).toBeVisible();
  // 칸과 같은 개수 표기, 닫기 버튼은 이름이 있고, 닫으면 포커스가 눌렀던 칸으로 돌아온다
  await expect(dialog.getByRole('heading', { name: /^반경 1km 아파트 \d+곳( 이상)?$/ })).toBeVisible();
  await dialog.getByRole('button', { name: '닫기' }).click();
  await expect(dialog).toBeHidden();
  await expect(near.getByRole('button', { name: /아파트 실거래가/ })).toBeFocused();
});
