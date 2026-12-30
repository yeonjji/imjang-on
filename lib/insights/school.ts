import { accessInsight, priceContextInsight, assembleNarrative, type Insight, type Narrative } from './shared';

export interface SchoolInsightInput {
  name: string;
  schoolKind: string | null;
  foundType: string | null;
  coeduType: string | null;
  nearbySchoolCounts: { kind: string; count: number }[];
  nearestStation: { name: string; lines: string[]; distanceMeters: number } | null;
  infra: { label: string; count: number }[];
  nearbyAptSaleManwon: number[];
  // 고유 값 문장(extras)용. 색인 판정과 무관하다.
  foundedYear?: number | null;
  specialPurpose?: string | null;
  hsType?: string | null;
  latestStat?: { year: number; students: number | null; perClass: number | null } | null;
}

const FOUND_LABELS = ['공립', '국립', '사립'];
const KIND_ORDER = ['초등학교', '중학교', '고등학교', '특수학교'];

function intro(d: SchoolInsightInput): Insight | null {
  if (!d.schoolKind && !d.foundType) return null;
  const kind = d.schoolKind || '학교';
  let kindPhrase: string;
  if (d.coeduType === '남') kindPhrase = `남자${kind}`;
  else if (d.coeduType === '여') kindPhrase = `여자${kind}`;
  else if (d.coeduType === '남여공학') kindPhrase = `남녀공학 ${kind}`;
  else kindPhrase = kind;
  const foundPrefix = d.foundType && FOUND_LABELS.includes(d.foundType) ? `${d.foundType} ` : '';
  return { key: 'intro', text: `${foundPrefix}${kindPhrase}입니다.` };
}

function district(d: SchoolInsightInput): Insight | null {
  const counts = d.nearbySchoolCounts.filter((c) => c.count > 0);
  if (!counts.length) return null;
  const rank = (k: string) => {
    const i = KIND_ORDER.indexOf(k);
    return i === -1 ? KIND_ORDER.length : i;
  };
  const sorted = [...counts].sort((a, b) => rank(a.kind) - rank(b.kind));
  const list = sorted.map((c) => `${c.kind} ${c.count}곳`).join('·');
  return { key: 'district', text: `도보권에 ${list}이 있어 학령기 학교가 가깝습니다.` };
}

// 학교 고유 값 문장. fired에 들어가지 않는다(게이트는 mods만 본다).
function extras(d: SchoolInsightInput): Insight[] {
  const out: Insight[] = [];
  if (d.foundedYear != null) out.push({ key: 'founded', text: `${d.foundedYear}년 설립됐습니다.` });
  if (d.specialPurpose) {
    // '과학계열'은 유형을 덧붙이고, '산업수요 맞춤형 고등학교' 같은 값은 그 자체로 문장이다.
    const sp = d.specialPurpose;
    out.push({ key: 'special', text: sp.endsWith('계열') ? `${sp} ${d.hsType ?? '특목고'}입니다.` : `${sp}입니다.` });
  }
  const st = d.latestStat;
  if (st && st.students && st.perClass) {
    out.push({
      key: 'stat',
      text: `${st.year}년 공시 기준 학생 ${st.students.toLocaleString('ko-KR')}명, 학급당 ${st.perClass.toFixed(1)}명입니다.`,
    });
  }
  return out;
}

// 설립일이 오늘보다 미래인 행(잘못 적재된 값)은 연도를 쓰지 않는다.
export function schoolFoundedYear(foundedAt: Date | null | undefined, now: Date = new Date()): number | null {
  if (!foundedAt || foundedAt.getTime() > now.getTime()) return null;
  return foundedAt.getUTCFullYear();
}

export function buildSchoolNarrative(d: SchoolInsightInput): Narrative | null {
  // 자연 순서: 소개(급별·설립·성별) → 학군(도보권 학교 밀도) → 입지 → 시세.
  const mods = [
    intro(d),
    district(d),
    accessInsight({ nearestStation: d.nearestStation, infra: d.infra }),
    priceContextInsight({ nearbyAptSaleManwon: d.nearbyAptSaleManwon }),
  ];
  return assembleNarrative(d.name, mods, { minFired: 3, requireKeys: ['district'], extras: extras(d) });
}
