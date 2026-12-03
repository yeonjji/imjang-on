/**
 * 병원 상세 '진료환경' 카드 — 순수 판정. 카드·스냅샷·목록 점수가 공유한다.
 * 진료시간 출처는 lib/hospital/hours.ts와 같은 규칙(심평원 14칸 중 하나라도 있으면 심평원, 아니면 국립중앙의료원).
 * 설계: docs/superpowers/specs/2026-12-03-hospital-care-env-design.md
 */
import type { HospitalDetail } from '@prisma/client';
import { hiraHasHours } from '@/lib/hospital/hours';
import { primaryDept } from '@/lib/hospital/context';
import { isValidHhmm } from '@/lib/hospital/utils';

export type Week = Pick<HospitalDetail,
  'openMon' | 'closeMon' | 'openTue' | 'closeTue' | 'openWed' | 'closeWed' | 'openThu' | 'closeThu' |
  'openFri' | 'closeFri' | 'openSat' | 'closeSat' | 'openSun' | 'closeSun'>;
export type Dist = { n: number; min: number; median: number; max: number };
export type HospitalGroupStats = {
  n: number;
  hours?: Dist & { sat: number; sun: number; night: number };
  openedYear?: Dist;
  equip?: Record<string, number>;
};
export type HospitalEnvSnapshot = { label: string; byGroup: Record<string, HospitalGroupStats> };
export type HospitalEnvInput = {
  name: string; typeName: string; openedAt: Date | null;
  depts: { deptName: string }[]; equipment: { equipName: string }[];
  detail: Week | null; nemcHours: Week | null;
};
export type WeekStats = { hours: number; sat: boolean; sun: boolean; night: boolean };
export type HospitalEnvBlock =
  | { kind: 'hours'; stats: WeekStats; dist: Dist; share: { sat: number; sun: number; night: number } }
  | { kind: 'tenure'; years: number; openedYear: number; dist: Dist }
  | { kind: 'equip'; n: number; rare: { name: string; count: number }[] };

export const MIN_GROUP = 3;
export const MIN_EQUIP_GROUP = 5;
export const RARE_SHARE = 0.2;
export const RARE_MAX = 3;

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

export function effectiveWeek(detail: Week | null, nemc: Week | null): Week | null {
  if (hiraHasHours(detail)) return detail;
  return nemc;
}

// 시간표 탭(formatHospitalHours)과 같은 규칙: 실재 시각(0000~2400, 분 < 60, 정수) + 종료 > 시작.
const valid = (o: number | null, c: number | null): o is number => o != null && c != null && isValidHhmm(o) && isValidHhmm(c) && c > o;
const toMin = (v: number) => Math.floor(v / 100) * 60 + (v % 100);

/** 유효 요일이 하나도 없으면 null. 주간 시간에는 점심시간이 포함된다(점심은 자유 문장이라 뺄 수 없음). */
export function weekStats(w: Week | null): WeekStats | null {
  if (!w) return null;
  let minutes = 0;
  let any = false;
  for (const d of DAYS) {
    const o = w[`open${d}`];
    const c = w[`close${d}`];
    if (valid(o, c)) {
      any = true;
      minutes += toMin(c!) - toMin(o);
    }
  }
  if (!any) return null;
  return {
    hours: minutes / 60,
    sat: valid(w.openSat, w.closeSat),
    sun: valid(w.openSun, w.closeSun),
    night: WEEKDAYS.some((d) => valid(w[`open${d}`], w[`close${d}`]) && w[`close${d}`]! > 2000),
  };
}

export function groupKey(typeName: string, dept: string | null): string {
  return `${typeName}|${typeName === '의원' ? dept ?? '' : ''}`;
}

export function groupLabel(sgg: string, typeName: string, dept: string | null): string {
  if (typeName !== '의원') return `${sgg} ${typeName}`;
  return dept ? `${sgg} ${dept} 의원` : `이름에 진료과가 없는 ${sgg} 의원`;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function isDist(d: unknown): d is Dist {
  const x = d as Partial<Dist> | null | undefined;
  return !!x && [x.n, x.min, x.median, x.max].every(finite);
}

export function hospitalEnvBlocks(
  h: HospitalEnvInput,
  snap: HospitalEnvSnapshot | null,
  nowYear: number,
): { label: string; n: number; blocks: HospitalEnvBlock[] } | null {
  if (!snap || typeof snap.label !== 'string') return null;
  const dept = h.typeName === '의원' ? primaryDept(h.name, h.depts.map((d) => d.deptName)) : null;
  const g = snap.byGroup?.[groupKey(h.typeName, dept)];
  if (!g || !finite(g.n)) return null;
  const blocks: HospitalEnvBlock[] = [];

  const stats = weekStats(effectiveWeek(h.detail, h.nemcHours));
  const gh = g.hours;
  if (stats && isDist(gh) && gh.n >= MIN_GROUP && [gh.sat, gh.sun, gh.night].every(finite)) {
    blocks.push({ kind: 'hours', stats, dist: { n: gh.n, min: gh.min, median: gh.median, max: gh.max }, share: { sat: gh.sat, sun: gh.sun, night: gh.night } });
  }

  const oy = g.openedYear;
  const year = h.openedAt ? h.openedAt.getUTCFullYear() : null;
  if (year != null && year <= nowYear && isDist(oy) && oy.n >= MIN_GROUP) {
    blocks.push({
      // N년차 = N번째 해(개설 연도가 1년차) — 약국 pharmacyYears와 같은 규칙
      kind: 'tenure', years: nowYear - year + 1, openedYear: year,
      dist: { n: oy.n, min: nowYear - oy.max + 1, median: nowYear - oy.median + 1, max: nowYear - oy.min + 1 },
    });
  }

  if (g.n >= MIN_EQUIP_GROUP && g.equip) {
    const own = Array.from(new Set(h.equipment.map((e) => e.equipName)));
    const rare = own
      .map((name) => ({ name, count: g.equip?.[name] ?? 0 }))
      .filter((x) => finite(x.count) && x.count > 0 && x.count / g.n <= RARE_SHARE)
      .sort((a, b) => a.count - b.count || a.name.localeCompare(b.name, 'ko'))
      .slice(0, RARE_MAX);
    if (rare.length > 0) blocks.push({ kind: 'equip', n: g.n, rare });
  }

  if (blocks.length === 0) return null;
  return { label: groupLabel(snap.label, h.typeName, dept), n: g.n, blocks };
}

export function cmpWord(v: number, median: number, up: string, down: string): string {
  if (v === median || Math.abs(v - median) < Math.abs(median) * 0.03) return '중앙값과 비슷';
  return v > median ? up : down;
}

export function fmtH(v: number): string {
  return (Math.round(v * 10) / 10).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
}

export function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}
