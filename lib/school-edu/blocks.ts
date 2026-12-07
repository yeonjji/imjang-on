/**
 * 학교 상세 '교육환경' 카드 — 순수 판정(카드·스냅샷·목록 점수 공유). 설계: docs/superpowers/specs/2026-12-03-school-edu-env-design.md
 */
export type Dist = { n: number; min: number; median: number; max: number };
export type SchoolKindStats = { n: number; perClass?: Dist; perTeacher?: Dist; change?: Dist; zone?: Dist };
export type SchoolEduSnapshot = { label: string; byKind: Record<string, SchoolKindStats>; zoneById: Record<string, number> };
export type StatLike = { year: number; students: number | null; perClass: number | null; perTeacher: number | null; grades: number[] };
export type SchoolEduBlock =
  | { kind: 'perClass' | 'perTeacher'; value: number; dist: Dist | null }
  | { kind: 'trend'; change: number; years: { year: number; students: number }[]; dist: Dist | null }
  | { kind: 'grades'; grades: { label: string; count: number }[] }
  | { kind: 'zone'; count: number; dist: Dist | null };

export const MIN_GROUP = 3;
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function cmpDist(d: unknown): Dist | null {
  const x = d as Partial<Dist> | null | undefined;
  return x && [x.n, x.min, x.median, x.max].every(finite) && (x.n as number) >= MIN_GROUP ? (x as Dist) : null;
}

export function studentChange(stats: StatLike[]): { change: number; years: { year: number; students: number }[] } | null {
  const years = stats
    .filter((s) => finite(s.students) && (s.students as number) > 0)
    .map((s) => ({ year: s.year, students: s.students as number }))
    .sort((a, b) => a.year - b.year);
  if (years.length < 2) return null;
  const first = years[0].students;
  return { change: ((years[years.length - 1].students - first) / first) * 100, years };
}

export function schoolEduBlocks(
  school: { id: bigint; schoolKind: string | null },
  stats: StatLike[],
  snap: SchoolEduSnapshot | null,
): { scope: string | null; n: number | null; year: number | null; blocks: SchoolEduBlock[] } | null {
  const kind = school.schoolKind ?? '';
  const g = snap && typeof snap.label === 'string' ? snap.byKind?.[kind] : undefined;
  const latest = [...stats].sort((a, b) => b.year - a.year)[0] ?? null;
  const blocks: SchoolEduBlock[] = [];

  if (latest && finite(latest.perClass)) blocks.push({ kind: 'perClass', value: latest.perClass, dist: cmpDist(g?.perClass) });
  if (latest && finite(latest.perTeacher)) blocks.push({ kind: 'perTeacher', value: latest.perTeacher, dist: cmpDist(g?.perTeacher) });
  const ch = studentChange(stats);
  if (ch) blocks.push({ kind: 'trend', change: ch.change, years: ch.years, dist: cmpDist(g?.change) });
  if (latest && latest.grades.some((c) => c > 0)) {
    blocks.push({ kind: 'grades', grades: latest.grades.map((count, i) => ({ label: `${i + 1}학년`, count })) });
  }
  const zone = snap?.zoneById?.[String(school.id)];
  if (kind === '초등학교' && finite(zone)) blocks.push({ kind: 'zone', count: zone, dist: cmpDist(g?.zone) });

  if (blocks.length === 0) return null;
  // 비교 줄이 하나도 없으면(그룹 n<3 등) 제목에 '…와 비교'를 붙이지 않는다
  const compared = g !== undefined && blocks.some((b) => 'dist' in b && b.dist !== null);
  return {
    scope: compared ? `${snap!.label} ${kind}` : null,
    n: compared && finite(g!.n) ? g!.n : null,
    year: latest?.year ?? null,
    blocks,
  };
}

export function cmpWord(v: number, median: number): '중앙값보다 많음' | '중앙값보다 적음' | '중앙값과 비슷' {
  if (v === median || Math.abs(v - median) < Math.abs(median) * 0.03) return '중앙값과 비슷';
  return v > median ? '중앙값보다 많음' : '중앙값보다 적음';
}

export function fmt1(v: number): string {
  return (Math.round(v * 10) / 10).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** 증감 표시: 양수 '+', 음수 '−'(U+2212). */
export function signed(v: number): string {
  const r = Math.round(v * 10) / 10;
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${fmt1(Math.abs(r))}`;
}
