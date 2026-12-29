import { test, expect } from '@playwright/test';
import { prisma } from '@/lib/db';

test.afterAll(async () => {
  await prisma.$disconnect();
});

async function idByName(contains: string): Promise<string> {
  const p = await prisma.property.findFirst({
    where: { name: { contains } },
    select: { id: true },
  });
  if (!p) throw new Error(`seed property "${contains}" not found — seed-e2e 실행 확인`);
  return String(p.id);
}

test('officetel detail: "이 단지 주변" 블록이 렌더된다', async ({ page }) => {
  const id = await idByName('센트럴오피스텔');
  await page.goto(`/officetel/${id}`);

  const near = page.locator('#near');
  await expect(near).toBeVisible();
  await expect(near.getByRole('heading', { name: '이 단지 주변' })).toBeVisible();
  // 시드 주차장 2곳이 반경 500m 내 → '주차장' 카테고리가 노출되어야 함
  await expect(near.getByRole('button', { name: /주차장/ })).toBeVisible();
});

test('villa detail: "이 단지 주변" 블록이 렌더된다', async ({ page }) => {
  const id = await idByName('서초빌라');
  await page.goto(`/villa/${id}`);

  const near = page.locator('#near');
  await expect(near).toBeVisible();
  await expect(near.getByRole('heading', { name: '이 단지 주변' })).toBeVisible();
  await expect(near.getByRole('button', { name: /주차장/ })).toBeVisible();
});

test('villa detail: 건축물 정보와 근린생활시설 안내', async ({ page }) => {
  const id = await idByName('서초빌라');
  await page.goto(`/villa/${id}`);
  const sec = page.locator('#building-register');
  await expect(sec).toBeVisible();
  await expect(sec.getByText('세대당 0.86대')).toBeVisible();
  await expect(sec.getByText(/근린생활시설 용도가 포함되어 있습니다/)).toBeVisible();
});

test('officetel detail: 390 폭 가로 넘침 없음(B안 셸)', async ({ page }) => {
  const id = await idByName('센트럴오피스텔');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/officetel/${id}`);
  await expect(page.locator('#summary')).toBeVisible();
  const w = await page.evaluate(() => document.scrollingElement!.scrollWidth);
  expect(w).toBe(390);
});

test('villa detail: 390 폭 가로 넘침 없음(B안 셸)', async ({ page }) => {
  const id = await idByName('서초빌라');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/villa/${id}`);
  await expect(page.locator('#summary')).toBeVisible();
  const w = await page.evaluate(() => document.scrollingElement!.scrollWidth);
  expect(w).toBe(390);
});
