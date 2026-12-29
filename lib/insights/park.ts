import { splitFacilities } from '@/lib/urban/park-display';
import { josaName } from '@/lib/seo/josa';
import { accessInsight, priceContextInsight, assembleNarrative, type Insight, type Narrative } from './shared';

export interface ParkInsightInput {
  name: string;
  parkType: string | null;
  area: number | null; // ㎡
  nearestStation: { name: string; lines: string[]; distanceMeters: number } | null;
  infra: { label: string; count: number }[];
  nearbyAptSaleManwon: number[];
  // 고유 값 문장(extras)용. 색인 판정과 무관하다.
  designatedYear?: number | null;
  facilities?: string[];
  managingOrg?: string | null;
}

function formatArea(area: number): string {
  if (area >= 10000) {
    const man = area / 10000;
    return `${Number.isInteger(man) ? man : man.toFixed(1)}만㎡`;
  }
  return `${area.toLocaleString('ko-KR')}㎡`;
}

function intro(d: ParkInsightInput): Insight | null {
  const hasArea = d.area != null && d.area > 0;
  if (!hasArea && !d.parkType) return null;
  const typeWord = d.parkType || '도시공원';
  if (hasArea) {
    const area = d.area!;
    const size = area >= 100000 ? '대규모 ' : area < 10000 ? '소규모 ' : '';
    return { key: 'intro', text: `면적 ${formatArea(area)}의 ${size}${typeWord}입니다.` };
  }
  return { key: 'intro', text: `${typeWord}입니다.` };
}

const NO_FACILITY = new Set(['해당없음', '해당 없음', '없음']);

// 시설 목록 문장용 정리. '해당없음'·글자 없는 값('10', '`')은 버린다(splitFacilities 출력은 화면도 쓰므로 여기서만 거른다).
export function pickParkFacilities(fields: (string | null | undefined)[]): string[] {
  return Array.from(new Set(fields.flatMap(splitFacilities)))
    .filter((f) => !NO_FACILITY.has(f) && /[가-힣A-Za-z]/.test(f))
    .slice(0, 3);
}

// 공원 고유 값 문장. fired에 들어가지 않는다(게이트는 mods만 본다).
function extras(d: ParkInsightInput): Insight[] {
  const out: Insight[] = [];
  if (d.designatedYear != null) out.push({ key: 'designated', text: `${d.designatedYear}년 지정됐습니다.` });
  if (d.facilities?.length) out.push({ key: 'facilities', text: `${d.facilities.join('·')} 시설이 있습니다.` });
  if (d.managingOrg) out.push({ key: 'managing', text: `관리는 ${josaName(d.managingOrg, '이', '가')} 맡습니다.` });
  return out;
}

export function buildParkNarrative(d: ParkInsightInput): Narrative | null {
  // 자연 순서: 소개(면적·유형) → 입지(접근성) → 시세.
  const mods = [
    intro(d),
    accessInsight({ nearestStation: d.nearestStation, infra: d.infra }),
    priceContextInsight({ nearbyAptSaleManwon: d.nearbyAptSaleManwon }),
  ];
  return assembleNarrative(d.name, mods, { minFired: 2, requireKeys: ['intro'], extras: extras(d) });
}
