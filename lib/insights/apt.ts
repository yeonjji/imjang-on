import { sentencesWithName, type DisplayUnit, type Insight, type Narrative } from './shared';
import type { FloorPremium, TransactionFlags } from '@/lib/transaction';
import type { UnitMix, DensityFacts } from '@/lib/insights/apt-complex';
import { formatBillion } from '@/lib/format';
import { josa } from '@/lib/seo/josa';
import { walkMinutes } from '@/lib/walk-minutes';
import { signedPct, manwonPerSqm } from '@/lib/apt-region/compare';

export interface AptInsightInput {
  name: string;
  sigunguName: string;
  builtYear: number | null;
  households: number | null;
  saleDeals: { contractDate: string; amountManwon: number }[];
  /**
   * 최근 실거래와 **같은 평형**의 12개월 변동률(getAreaSummary 기준, 표본 2건 미만이면 null).
   * 월평균은 평형을 구분하지 않아 24평·45평이 섞이므로 산문 근거로 쓰지 않는다.
   */
  saleTrend: {
    changePct: number;
    pyeong: number;
    sampleCount: number;
    /** 같은 기간 시군구 같은 면적대 ㎡당 중간값 변동률(아파트만, 표본 충분할 때). */
    region?: { label: string; changePct: number } | null;
  } | null;
  regionAvgSaleManwon: number | null;
  regionSampleCount: number;
  /**
   * 아파트 전용 가격 위치(시군구 같은 면적대 ㎡당 가격 분포 안의 백분위, lib/apt-region).
   * undefined면 옛 방식(시군구 단지 평균 대비, 빌라·오피스텔)을 쓰고, null이면 표본이 모자라 표시하지 않는다.
   */
  regionPeer?: {
    label: string;
    pyeong: number;
    bandLabel: string;
    ppa: number;
    position: string;
    regionMedian: number;
  } | null;
  nearestStation: { name: string; lines: string[]; distanceMeters: number } | null;
  infra: { label: string; count: number; capped: boolean }[];
  /** 색인 게이트 통과 후 서술을 다양화하는 고유 파생지표(있을 때만 문장 발화). */
  floorPremium?: FloorPremium | null;
  flags?: TransactionFlags | null;
  /** 단지정보 해석용. 색인 판정에는 쓰이지 않는다(fired 제외). */
  unitMix?: UnitMix | null;
  density?: DensityFacts | null;
}

export type AptNarrative = Narrative;

// T: 최근 매매 추세 — 변동률은 평형이 일치하는 기준(saleTrend)만 쓴다. 평형이 섞인 월평균으로는
// 방향을 단정하지 않는다(평형 구성이 바뀌면 가격이 그대로여도 평균이 움직인다).
// 잘린 건수(perPage=30 캡)를 단정하지 않도록 절대 건수는 서술하지 않는다(건수는 표·요약 카드가 라벨과 함께 표기).
function tTrend(d: AptInsightInput): Insight | null {
  const sales = [...d.saleDeals].sort((a, b) => a.contractDate.localeCompare(b.contractDate));
  if (sales.length < 2) return null;
  const last = sales[sales.length - 1].amountManwon;
  const t = d.saleTrend;
  if (t) {
    const pct = Math.round(t.changePct);
    const body = pct >= 3 ? `약 ${pct}% 높습니다`
      : pct <= -3 ? `약 ${Math.abs(pct)}% 낮습니다`
      : '큰 차이가 없습니다';
    // 화면 값: 「면적별 실거래 비교」가 같은 changePct를 toFixed(1)로 찍는다(area-comparison.tsx:33).
    // 한 화면에 놓이므로 자릿수를 맞춰야 같은 지표가 두 값으로 읽히지 않는다.
    const tileValue = pct >= 3 ? `+${t.changePct.toFixed(1)}%`
      : pct <= -3 ? `−${Math.abs(t.changePct).toFixed(1)}%`
      : '보합';
    const tone = pct >= 3 ? ('up' as const) : pct <= -3 ? ('down' as const) : undefined;
    const region = t.region
      ? ` 같은 기간 ${t.region.label} 같은 면적대 아파트의 ㎡당 중간값 변동은 ${signedPct(t.region.changePct)}입니다.`
      : '';
    return { key: 'trend',
      text: `${t.pyeong}평 최근 12개월 ㎡당 중간 거래가는 직전 12개월보다 ${body}(표본 ${t.sampleCount}건, 최근 실거래 ${formatBillion(last)}).${region}`,
      display: [{
        shape: 'tile', key: 'trend', label: '가격 흐름', value: tileValue,
        sub: `${t.pyeong}평 · 직전 12개월 대비 · 표본 ${t.sampleCount}건${t.region ? ` · ${t.region.label} 같은 면적대 ${signedPct(t.region.changePct)}` : ''}`,
        ...(tone ? { tone } : {}),
      }] };
  }
  // 같은 평형 표본이 부족하면 방향 단정 없이 최근가만.
  // 이 값은 '가격 수준' 타일이 이미 보여주므로 타일을 또 만들지 않는다.
  return { key: 'trend', text: `최근 실거래가는 ${formatBillion(last)}입니다.` };
}

// P: 시군구 평균 대비 가격 위치 (벤치마크 = getRegionStats)
function pPeer(d: AptInsightInput): Insight | null {
  if (d.regionPeer !== undefined) return pPeerRegion(d.regionPeer);
  if (!d.saleDeals.length || d.regionAvgSaleManwon == null || d.regionSampleCount < 5) return null;
  // tTrend과 동일한 오름차순 정렬 후 마지막(=최근) 건을 써서 두 모듈의 '최근 실거래' 값을 일치시킨다.
  const sorted = [...d.saleDeals].sort((a, b) => a.contractDate.localeCompare(b.contractDate));
  const latest = sorted[sorted.length - 1].amountManwon;
  const avg = d.regionAvgSaleManwon;
  const diff = Math.round(((latest - avg) / avg) * 100);
  const judge = diff >= 15 ? `${d.sigunguName} 평균보다 뚜렷하게 높은 상위 가격대`
    : diff >= 5 ? `${d.sigunguName} 평균을 웃도는 수준`
    : diff > -5 ? `${d.sigunguName} 평균과 비슷한 수준`
    : `${d.sigunguName} 평균을 밑도는 수준`;
  return { key: 'peer',
    text: `최근 실거래 ${josa(formatBillion(latest), '은', '는')} ${judge}입니다(${d.sigunguName} 평균 ${formatBillion(avg)}).`,
    display: [{
      shape: 'tile', key: 'peer', label: '가격 수준',
      value: formatBillion(latest),
      sub: `${d.sigunguName} 평균 ${formatBillion(avg)}`,
    }] };
}

// P(아파트): 시군구 같은 면적대 ㎡당 가격 분포 안에서 이 단지 평형의 위치.
// 옛 방식은 평형 무관 최근 1건을 시군구 '단지 평균들의 평균'과 비교해 면적이 섞였다(2026-11 검토).
function pPeerRegion(r: AptInsightInput['regionPeer']): Insight | null {
  if (!r) return null;
  return { key: 'peer',
    text: `${r.pyeong}평 최근 12개월 ㎡당 거래가(${manwonPerSqm(r.ppa)})는 ${r.label} 같은 면적대(${r.bandLabel}) 아파트 매매 중 ${r.position} 수준입니다(지역 중간값 ${manwonPerSqm(r.regionMedian)}).`,
    display: [{
      shape: 'tile', key: 'peer', label: '가격 수준',
      value: r.position,
      sub: `${r.pyeong}평 ㎡당 ${manwonPerSqm(r.ppa)} · ${r.label} 같은 면적대 중간값 ${manwonPerSqm(r.regionMedian)}`,
    }] };
}

// A: 접근성 — 최근접 역 도보분 + 반경 인프라 밀도
function aAccess(d: AptInsightInput, accessText = true): Insight | null {
  const station = d.nearestStation;
  const infraParts = d.infra
    .filter((c) => c.count > 0)
    .map((c) => `${c.label} ${c.count}${c.capped ? '곳 이상' : '곳'}`);
  const hasInfra = infraParts.length >= 2;
  if (!station && !hasInfra) return null;
  const dense = infraParts.length >= 3 ? '생활 편의가 양호한 편입니다' : '기본 생활 인프라를 갖췄습니다';
  const walkMin = station ? walkMinutes(station.distanceMeters) : 0;
  const line = station && station.lines[0] ? `${station.lines[0]} ` : '';
  const stationSeg = station
    ? `인근 지하철역은 ${line}${josa(station.name, '으로', '로')} 도보 약 ${walkMin}분 거리`
    : '';
  let text: string;
  if (station && hasInfra) {
    text = `${stationSeg}이며, 반경 도보권에 ${infraParts.join('·')}이 있어 ${dense}.`;
  } else if (station) {
    text = `${stationSeg}입니다.`;
  } else {
    text = `반경 도보권에 ${infraParts.join('·')}이 있어 ${dense}.`;
  }
  const display: DisplayUnit[] = [];
  if (station) {
    display.push({
      shape: 'tile', key: 'access', label: '입지',
      value: `도보 ${walkMin}분`,
      sub: `${line}${station.name}`.trim(),
    });
  }
  if (hasInfra) {
    display.push({
      shape: 'chips', key: 'infra', label: '생활 편의',
      chips: d.infra
        .filter((c) => c.count > 0)
        .map((c) => ({ label: c.label, value: `${c.count}${c.capped ? '+' : ''}` })),
    });
  }
  // 빌라·오피스텔은 문장을 비운다(대시보드 display와 fired는 그대로).
  return { key: 'access', text: accessText ? text : '', display };
}

// 규모·연식 — 단지 소개(맨 앞 문장)
function bScale(d: AptInsightInput): Insight | null {
  const parts: string[] = [];
  if (d.builtYear != null) parts.push(`${d.builtYear}년 준공`);
  if (d.households != null) parts.push(`${d.households.toLocaleString('ko-KR')}세대`);
  if (!parts.length) return null;
  return { key: 'scale', text: `${parts.join(' · ')} 단지입니다.` };
}

// F: 층 프리미엄 — 동일 평형 층별 회귀(경쟁사 미보유 고유 데이터). 기울기 부호에 따라 문장 구조가 갈린다.
function floorPremiumInsight(d: AptInsightInput): Insight | null {
  const fp = d.floorPremium;
  if (!fp) return null;
  const mag = Math.abs(fp.pctPerFloor);
  if (mag < 0.1) return null; // 층 효과가 미미하면 굳이 서술하지 않는다.
  const pct = mag >= 1 ? Math.round(mag) : Math.round(mag * 10) / 10;
  const r2 = fp.r2.toFixed(2);
  const text = fp.pctPerFloor > 0
    ? `${fp.pyeong}평형은 층이 높을수록 ㎡당 실거래가가 한 층당 약 ${pct}% 오르는 경향이 관측됩니다(최근 매매 ${fp.n}건·설명력 R² ${r2}).`
    : `${fp.pyeong}평형은 층이 낮을수록 ㎡당 실거래가가 한 층당 약 ${pct}% 높게 나타나는 경향이 관측됩니다(최근 매매 ${fp.n}건·설명력 R² ${r2}).`;
  // 화면 값: 「층별 프리미엄」 섹션과 같은 식을 쓴다(floor-premium.tsx:6 → Math.round(x*10)/10, :17 → toFixed(1)).
  const displayPct = (Math.round(mag * 10) / 10).toFixed(1);
  const signed = fp.pctPerFloor > 0 ? `+${displayPct}` : `−${displayPct}`;
  return { key: 'floor', text,
    display: [{
      shape: 'card', key: 'floor', label: '층별 시세',
      value: `한 층당 ${signed}%`,
      sub: `${fp.pyeong}평 · 최근 매매 ${fp.n}건 · 설명력 R² ${r2}`,
    }] };
}

// D: 거래 데이터 특이사항(자동) — 있는 항목에 따라 문장이 갈리고, 둘 다 없으면 문장 자체가 없다.
function flagsInsight(d: AptInsightInput): Insight | null {
  const f = d.flags;
  if (!f) return null;
  const items: string[] = [];
  if (f.cancelledCount12m > 0) items.push(`해제 신고 ${f.cancelledCount12m}건`);
  if (f.anomalyCount12m > 0) items.push(`동일 평형 중앙값에서 ±10% 넘게 벗어난 거래 ${f.anomalyCount12m}건`);
  if (!items.length) return null;
  const short: string[] = [];
  if (f.cancelledCount12m > 0) short.push(`해제 신고 ${f.cancelledCount12m}건`);
  if (f.anomalyCount12m > 0) short.push(`±10% 이탈 ${f.anomalyCount12m}건`);
  return { key: 'flags', text: `최근 1년 거래에는 ${items.join('과 ')}이 집계됩니다.`,
    display: [{
      shape: 'alert', key: 'flags', label: '거래 특이사항',
      value: short.join(' · '), sub: '최근 1년',
    }] };
}

// U: 면적 구성 — 공급 기준 비중. 구간별로 문장이 갈린다.
// 실거래와 자동으로 연결하지 않는다: 우리 실거래는 평 단위이고 API 구성은 ㎡ 밴드라
// 전용 85㎡(=25.7평) 경계에서 "26평"이 어느 밴드인지 단정할 수 없다.
// 대조는 화면에서 '면적별 실거래 비교' 옆에 나란히 놓아 눈으로 하게 한다.
function unitMixInsight(d: AptInsightInput): Insight | null {
  const m = d.unitMix;
  if (!m) return null;
  if (m.dominant.pct === 100) {
    return { key: 'unitMix', text: `전용 ${m.dominant.label} 한 종류로 이루어진 단지입니다.` };
  }
  if (m.smallMidPct >= 80) {
    return { key: 'unitMix', text: `전용 85㎡ 이하가 ${m.smallMidPct}%인 중소형 중심 단지입니다.` };
  }
  if (m.smallMidPct <= 35) {
    return { key: 'unitMix', text: `전용 85㎡ 초과가 ${100 - m.smallMidPct}%로 중대형 비중이 높은 단지입니다.` };
  }
  const rest = m.bands.filter((b) => b.label !== m.dominant.label && b.pct > 0).sort((a, b) => b.pct - a.pct)[0];
  const restPart = rest ? `, ${rest.label} ${rest.pct}%` : '';
  return {
    key: 'unitMix',
    text: `전용 ${m.dominant.label} ${m.dominant.pct}%${restPart}로 면적대가 고르게 섞여 있습니다.`,
  };
}

// K: 주차 밀도. 총평("양호")과 공통 단서("실제와 다를 수 있습니다")를 쓰지 않는다 —
// 전자는 데이터로 뒷받침되지 않고, 후자는 모든 페이지에 똑같이 붙어 그 자체가 near-duplicate다.
function parkingInsight(d: AptInsightInput): Insight | null {
  const den = d.density;
  if (!den || den.parkingPerHousehold == null) return null;
  const v = den.parkingPerHousehold.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
  const head =
    den.parkingPerHousehold >= 1.5
      ? `세대당 주차는 ${v}대로 넉넉한 편입니다.`
      : den.parkingPerHousehold >= 1.0
        ? `세대당 주차는 ${v}대입니다.`
        : `세대당 주차는 ${v}대로 세대 수에 못 미칩니다.`;
  const tail = den.parkingAllUnderground ? ' 주차는 전부 지하에 있습니다.' : '';
  return { key: 'parking', text: `${head}${tail}` };
}

export function buildAptNarrative(d: AptInsightInput, opts?: { accessText?: boolean }): AptNarrative | null {
  // 자연스러운 읽기 순서: 규모·연식(소개) → 추세 → 가격 위치 → 입지.
  const core = [bScale, tTrend, pPeer, (x: AptInsightInput) => aAccess(x, opts?.accessText ?? true)]
    .map((fn) => fn(d))
    .filter(Boolean) as Insight[];
  // 색인 게이트: 발화 ≥3 AND (추세 또는 또래 발화). 미달 → null(=서술 생략+noindex).
  // 게이트는 core 4모듈로만 판정한다(아래 파생 문장은 색인 여부를 바꾸지 않는다).
  if (core.length < 3 || !core.some((m) => m.key === 'trend' || m.key === 'peer')) return null;
  // 게이트 통과 페이지에만, 데이터가 뒷받침하면 고유 파생지표 해석을 덧붙인다.
  // 조건부·구간별 분기라 단지마다 문장 구성이 달라져 near-duplicate를 줄인다(메타 설명은 앞 core 문장 유지).
  const extra = [floorPremiumInsight, flagsInsight].map((fn) => fn(d)).filter(Boolean) as Insight[];
  // 단지정보 해석. sentences에만 들어가고 fired에는 안 들어간다 —
  // 이것이 색인 계약이다(스펙 §4.1). lib/seo/indexable.ts는 fired만 센다.
  const complex = [unitMixInsight, parkingInsight].map((fn) => fn(d)).filter(Boolean) as Insight[];
  const mods = [...core, ...extra];
  const all = [...mods, ...complex];
  // 빈 문장은 빼고, 단지명은 첫 비어 있지 않은 문장에만 붙인다.
  const sentences = sentencesWithName(d.name, all.map((m) => m.text));
  // 화면 전용. fired와 무관하다 — 색인 판정(isPropertyIndexable, lib/property.ts)은 fired를 보지 않는다.
  const display = all.flatMap((m) => m.display ?? []);
  const badges: string[] = [];
  if (d.nearestStation && walkMinutes(d.nearestStation.distanceMeters) <= 15) badges.push('역세권');
  if (d.unitMix && d.unitMix.smallMidPct >= 80) badges.push('중소형 중심');
  if (d.households != null && d.households >= 1000) badges.push('대단지');
  return { sentences, text: sentences.join(' '), fired: mods.map((m) => m.key), display, badges };
}
