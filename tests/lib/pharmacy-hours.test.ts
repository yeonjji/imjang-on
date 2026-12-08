import { describe, it, expect } from 'vitest';
import { validSpan, pharmacyHoursRows, type HoursLike } from '@/lib/pharmacy/hours';

const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Hol'] as const;
// [open, close] × 월~일·공휴일 8칸 → HoursLike
const H = (cells: ([number | null, number | null] | null)[]): HoursLike =>
  Object.fromEntries(D.flatMap((d, i) => [[`open${d}`, cells[i]?.[0] ?? null], [`close${d}`, cells[i]?.[1] ?? null]])) as HoursLike;
const pick = (rows: ReturnType<typeof pharmacyHoursRows>) => rows.map((r) => [r.label, r.kind, r.text, r.raw]);

describe('validSpan', () => {
  it('0~2400, 분<60, 1시간 이상', () => {
    expect(validSpan(830, 1930)).toBe(true);
    expect(validSpan(0, 2400)).toBe(true);
    expect(validSpan(900, 2900)).toBe(false);  // 24시 초과(운영 실측)
    expect(validSpan(900, 901)).toBe(false);   // 1분(운영 실측)
    expect(validSpan(900, 959)).toBe(false);   // 59분
    expect(validSpan(900, 1000)).toBe(true);   // 정확히 1시간
    expect(validSpan(970, 1900)).toBe(false);  // 분 70
    expect(validSpan(1900, 900)).toBe(false);  // 종료 < 시작
    expect(validSpan(null, 1900)).toBe(false);
  });
});

describe('pharmacyHoursRows — 시안 3곳(강서구 실데이터)', () => {
  it('초록문약국: 월~금 묶음, 토, 일·공휴일 없음', () => {
    const r = pharmacyHoursRows(H([[830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1400], null, null]));
    expect(pick(r)).toEqual([
      ['월~금', 'open', '08:30 – 19:30', null],
      ['토요일', 'open', '08:30 – 14:00', null],
      ['일요일', 'none', '공개 시간 없음', null],
      ['공휴일', 'none', '공개 시간 없음', null],
    ]);
  });
  it('햇살약국: 24시간 표기', () => {
    const r = pharmacyHoursRows(H([[0, 2400], [0, 2400], [0, 2400], [0, 2400], [0, 2400], [900, 1500], null, [0, 2400]]));
    expect(pick(r)).toEqual([
      ['월~금', 'open', '24시간', null],
      ['토요일', 'open', '09:00 – 15:00', null],
      ['일요일', 'none', '공개 시간 없음', null],
      ['공휴일', 'open', '24시간', null],
    ]);
  });
  it('온누리큰사랑약국: 잘못된 목요일은 따로, 같은 시간이어도 떨어진 금요일은 따로, 토·일 이틀 묶음', () => {
    const r = pharmacyHoursRows(H([[900, 1900], [900, 1900], [900, 1900], [900, 2900], [900, 1900], [900, 1600], [900, 1600], null]));
    expect(pick(r)).toEqual([
      ['월~수', 'open', '09:00 – 19:00', null],
      ['목요일', 'bad', '확인 필요', '09:00–29:00'],
      ['금요일', 'open', '09:00 – 19:00', null],
      ['토·일', 'open', '09:00 – 16:00', null],
      ['공휴일', 'none', '공개 시간 없음', null],
    ]);
  });
});

describe('pharmacyHoursRows — 경계', () => {
  it('시작만 있고 종료가 없으면 값 없음(잘못된 값 아님)', () => {
    expect(pharmacyHoursRows(H([[900, null], [900, 1800]]))[0]).toMatchObject({ label: '월요일', kind: 'none' });
  });
  it('이웃한 잘못된 값끼리도 묶지 않는다', () => {
    const r = pharmacyHoursRows(H([[900, 2900], [900, 2900], [900, 1800]]));
    expect(r.slice(0, 2).map((x) => x.label)).toEqual(['월요일', '화요일']);
  });
  it('값 없는 요일끼리는 묶는다', () => {
    const r = pharmacyHoursRows(H([[900, 1800], null, null, null, null, null, null, null]));
    expect(pick(r)).toEqual([
      ['월요일', 'open', '09:00 – 18:00', null],
      ['화~일', 'none', '공개 시간 없음', null],
      ['공휴일', 'none', '공개 시간 없음', null],
    ]);
  });
  it('8칸이 전부 비었거나 행이 없으면 []', () => {
    expect(pharmacyHoursRows(H([]))).toEqual([]);
    expect(pharmacyHoursRows(null)).toEqual([]);
  });
  it('from/to는 월=0 … 일=6, 공휴일=7', () => {
    const r = pharmacyHoursRows(H([[900, 1800], [900, 1800], [900, 1800], [900, 1800], [900, 1800], null, null, [900, 1300]]));
    expect(r.map((x) => [x.from, x.to])).toEqual([[0, 4], [5, 6], [7, 7]]);
  });
});
