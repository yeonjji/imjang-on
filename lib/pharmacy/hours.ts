/**
 * 약국 상세 '요일별 영업시간' 표 — 순수 판정(카드·목록 점수 공유). 설계: docs/superpowers/specs/2026-12-08-pharmacy-hours-design.md
 * 원천(국립중앙의료원)값은 그대로 저장돼 있고, 유효성은 여기서만 판정한다.
 */
export type HoursLike = {
  openMon: number | null; closeMon: number | null; openTue: number | null; closeTue: number | null;
  openWed: number | null; closeWed: number | null; openThu: number | null; closeThu: number | null;
  openFri: number | null; closeFri: number | null; openSat: number | null; closeSat: number | null;
  openSun: number | null; closeSun: number | null; openHol: number | null; closeHol: number | null;
};
export type HoursRow = { label: string; from: number; to: number; kind: 'open' | 'none' | 'bad'; text: string; raw: string | null };

const KEYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Hol'] as const;
const FULL = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일', '공휴일'];
const SHORT = ['월', '화', '수', '목', '금', '토', '일'];
const MIN_SPAN = 60; // 분. 운영 실측 09:00–09:01 같은 값을 거른다

const hm = (v: number) => { const s = String(v).padStart(4, '0'); return `${s.slice(0, 2)}:${s.slice(2)}`; };
const okClock = (v: number) => Number.isInteger(v) && v >= 0 && v <= 2400 && v % 100 < 60;
const minutes = (v: number) => Math.floor(v / 100) * 60 + (v % 100);

export function validSpan(open: number | null, close: number | null): boolean {
  if (open == null || close == null || !okClock(open) || !okClock(close)) return false;
  return minutes(close) - minutes(open) >= MIN_SPAN;
}

type Cell = { kind: HoursRow['kind']; open: number | null; close: number | null };
function cell(h: HoursLike, i: number): Cell {
  const open = h[`open${KEYS[i]}`], close = h[`close${KEYS[i]}`];
  if (open == null || close == null) return { kind: 'none', open, close };
  return { kind: validSpan(open, close) ? 'open' : 'bad', open, close };
}
function toRow(c: Cell, from: number, to: number, label: string): HoursRow {
  if (c.kind === 'none') return { label, from, to, kind: 'none', text: '공개 시간 없음', raw: null };
  if (c.kind === 'bad') return { label, from, to, kind: 'bad', text: '확인 필요', raw: `${hm(c.open!)}–${hm(c.close!)}` };
  const text = c.open === 0 && c.close === 2400 ? '24시간' : `${hm(c.open!)} – ${hm(c.close!)}`;
  return { label, from, to, kind: 'open', text, raw: null };
}
const same = (a: Cell, b: Cell) =>
  a.kind === b.kind && (a.kind === 'none' || (a.kind === 'open' && a.open === b.open && a.close === b.close));
const labelOf = (from: number, to: number) =>
  from === to ? FULL[from] : `${SHORT[from]}${to - from === 1 ? '·' : '~'}${SHORT[to]}`;

export function pharmacyHoursRows(h: HoursLike | null): HoursRow[] {
  if (!h) return [];
  const cells = KEYS.map((_, i) => cell(h, i));
  if (cells.every((c) => c.kind === 'none')) return [];
  const rows: HoursRow[] = [];
  let from = 0;
  for (let d = 1; d <= 7; d++) {
    if (d < 7 && same(cells[d], cells[from])) continue;
    rows.push(toRow(cells[from], from, d - 1, labelOf(from, d - 1)));
    from = d;
  }
  rows.push(toRow(cells[7], 7, 7, FULL[7]));
  return rows;
}
