import { test, expect } from '@playwright/test';
import { prisma } from '@/lib/db';

let propertyId: string;

test.beforeAll(async () => {
  const apt = await prisma.property.findFirst({
    where: { name: { contains: '래미안서초' } },
    select: { id: true },
  });
  if (!apt) throw new Error('seed apartment "래미안서초…" not found — globalSetup 실행 확인');
  propertyId = String(apt.id);
});

test.afterAll(async () => {
  await prisma.$disconnect();
});

test('apt detail: 주변 생활 인프라 블록이 렌더된다', async ({ page }) => {
  await page.goto(`/apt/${propertyId}`);

  const poi = page.locator('#poi');
  await expect(poi).toBeVisible();
  await expect(poi.getByRole('heading', { name: '주변 생활 인프라' })).toBeVisible();
  // 시드 주차장 2곳이 반경 500m 내 → '주차장' 카테고리가 노출되어야 함
  await expect(poi.getByText('주차장').first()).toBeVisible();
});

test('apt detail: unified transaction table + page 2', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/apt/${propertyId}`);
  await expect(page.getByRole('heading', { name: /래미안/ })).toBeVisible();

  await expect(page.getByText('최근 실거래 내역')).toBeVisible();

  for (const badge of ['매매', '전세', '월세']) {
    await expect(page.getByText(badge).first()).toBeVisible();
  }

  // exact 매칭: 거래 행 버튼(예: "매매 30.05억 ▼3.2%")에 "2"가 포함돼 모호해지는 것 방지
  await page.getByRole('button', { name: '2', exact: true }).click();
  await expect(page.getByText(/36건 중 16–30/)).toBeVisible();
});

test('apt detail: 가격 흐름 그래프 — 헤더 숫자 + 유형 탭 전환', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/apt/${propertyId}`);

  const chart = page.locator('#chart');
  await expect(chart.getByRole('heading', { name: '가격 흐름 그래프' })).toBeVisible();

  // 헤더 풀세트 숫자. 헤드라인은 평형이 섞인 월평균('현재 시세')이 아니라 실거래 1건이어야 한다.
  await expect(chart.getByText('최근 실거래').first()).toBeVisible();
  await expect(chart.getByText('현재 시세')).toHaveCount(0);
  await expect(chart.getByText('최고가')).toBeVisible();
  await expect(chart.getByText('최저가')).toBeVisible();
  await expect(chart.getByText('거래건수')).toBeVisible();

  // recharts SVG 렌더 확인
  await expect(chart.locator('svg.recharts-surface').first()).toBeVisible();

  // 전세 탭 전환 → 클릭 후에도 헤더 영역 유지
  await chart.getByRole('button', { name: '전세', exact: true }).click();
  await expect(chart.getByText('최근 실거래').first()).toBeVisible();
});

test('apt detail: 가격 그래프 모바일 폭 — 가로 오버플로우 없음', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`/apt/${propertyId}`);

  const chart = page.locator('#chart');
  await expect(chart.locator('svg.recharts-surface').first()).toBeVisible();

  // 문서 가로 스크롤(가로 오버플로우) 없어야 함
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test('apt detail: 관리비 섹션이 단지 정보 아래에 렌더된다', async ({ page }) => {
  await page.goto(`/apt/${propertyId}`);
  const sec = page.locator('#maintenance-cost');
  await expect(sec).toBeVisible();
  await expect(sec.getByRole('heading', { name: '관리비' })).toBeVisible();
  await expect(sec.getByText('공용관리비 ㎡당', { exact: true })).toBeVisible();
  await expect(sec.getByText('서초구 아파트 중앙값 대비')).toBeVisible();
  await expect(sec.getByText('겨울과 여름')).toBeVisible();
  await expect(sec.getByText(/2026년 8월 부과분/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: '관리비' })).toBeVisible();
});

test('apt detail: 배정 초등학교 섹션이 지하철역 위에 렌더된다', async ({ page }) => {
  await page.goto(`/apt/${propertyId}`);
  const sec = page.locator('#school-zone');
  await expect(sec).toBeVisible();
  await expect(sec.getByRole('heading', { name: '배정 초등학교' })).toBeVisible();
  await expect(sec.getByText('E2E 거마초등학교')).toBeVisible();
  await expect(sec.getByText(/동·호수에 따라 다를 수 있습니다/)).toBeVisible();
  await expect(page.getByRole('link', { name: '배정 초등학교' })).toBeVisible();
});

test('apt detail: 건축물 정보 섹션(단지 정보와 겹치지 않는 항목)', async ({ page }) => {
  await page.goto(`/apt/${propertyId}`);
  const sec = page.locator('#building-register');
  await expect(sec).toBeVisible();
  await expect(sec.getByRole('heading', { name: '건축물 정보' })).toBeVisible();
  await expect(sec.getByText('159.96%')).toBeVisible();
  await expect(sec.getByText('15개 동 적용')).toBeVisible();
  await expect(page.getByRole('link', { name: '건축물 정보' })).toBeVisible();
});

test('apt detail: FAQ는 단지 값 문항만(공통 문항 없음) + 관리비·학구도 해석 문항 + /faq 링크', async ({ page }) => {
  await page.goto(`/apt/${propertyId}`);
  await expect(page.getByText(/관리비는 같은 .+ 아파트와 비교하면 어느 수준인가요\?/)).toBeVisible();
  await expect(page.getByText(/어느 초등학교 통학구역인가요\?/)).toBeVisible();
  await expect(page.getByText('실거래가와 호가는 어떻게 다른가요?')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '자주 묻는 질문 전체 보기 →' })).toHaveAttribute('href', '/faq');
});

test('apt detail: 390 폭 가로 넘침 없음(B안 셸)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/apt/${propertyId}`);
  await expect(page.locator('#summary')).toBeVisible();
  const w = await page.evaluate(() => document.scrollingElement!.scrollWidth);
  expect(w).toBe(390);
});
