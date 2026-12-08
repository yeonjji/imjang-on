/**
 * 홈 '데이터로 읽는 부동산' 대표 분석 — 검수된 정적 설정(DB·실시간 집계 없음).
 * 수치·기간·출처는 가이드 원문(content/guides/<guideSlug>.md)에서 옮긴 값이고,
 * tests/lib/featured-analysis.test.ts가 원문 표와 한 줄씩 대조한다. 원문을 바꾸면 여기도 같이 바꿀 것.
 */
export interface FeaturedRow { label: string; buildings: number; pct: number }

export const FEATURED_ANALYSIS = {
  guideSlug: '빌라오피스텔시세거래가드문집은어떻게판단할까',
  eyebrow: '임장ON 자체 집계',
  title: '다세대주택 10곳 중 7곳 이상, 1년간 매매 거래가 없었습니다',
  body: '같은 건물의 최근 거래가 없다면 시세를 그 건물만으로 잡기 어렵습니다. 같은 동네의 비슷한 준공연도·면적 거래를 함께 보고, 직거래와 해제 거래는 따로 구분해 보세요.',
  metric: '임장ON 등록 건물 중 1년간 매매 0건 비율',
  highlight: '다세대주택',
  rows: [
    { label: '아파트', buildings: 45_750, pct: 29.7 },
    { label: '오피스텔', buildings: 17_991, pct: 64.0 },
    { label: '연립주택', buildings: 25_867, pct: 67.8 },
    { label: '다세대주택', buildings: 189_914, pct: 73.5 },
  ] satisfies FeaturedRow[],
  meta: {
    target: '임장ON에 등록된 건물',
    period: '2025년 10월 ~ 2026년 9월 계약 매매',
    excluded: '해제된 거래',
    asOf: '2026-11-12',
    source: '국토교통부 실거래가 공개시스템',
  },
} as const;

/** 45750 → '4만 5,750' (가이드 원문 표기). */
export function koreanCount(n: number): string {
  const man = Math.floor(n / 10_000);
  const rest = n % 10_000;
  if (man === 0) return rest.toLocaleString('ko-KR');
  return rest === 0 ? `${man}만` : `${man}만 ${rest.toLocaleString('ko-KR')}`;
}
