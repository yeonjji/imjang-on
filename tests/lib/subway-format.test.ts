import { describe, it, expect } from 'vitest';
import { nearestStationLine, formatStationDistance } from '@/lib/subway/format';
const st = (name: string, lines: string[], d: number) => ({ id: name + d, name, lines, isTransfer: false, distanceMeters: d });

describe('nearestStationLine', () => {
  it('끝의 "역"을 뗀 이름이 같으면 노선을 합치고 가까운 거리를 쓴다', () => {
    expect(nearestStationLine({ stations: [st('옥수역', ['경원선'], 560), st('옥수', ['3호선'], 576)], fallback: false }))
      .toBe('옥수역(경원선·3호선) 560m · 도보 7분');
  });
  it('반경 밖 fallback 역도 같은 형식(km)', () => {
    expect(nearestStationLine({ stations: [st('화서', ['경부선'], 1700)], fallback: true })).toBe('화서역(경부선) 1.7km · 도보 21분');
  });
  it('서울역은 서울역으로 남는다', () => {
    expect(nearestStationLine({ stations: [st('서울역', ['1호선'], 300)], fallback: false })).toBe('서울역(1호선) 300m · 도보 4분');
  });
  it('노선이 없으면 괄호를 생략한다', () => {
    expect(nearestStationLine({ stations: [st('화서', [], 300)], fallback: false })).toBe('화서역 300m · 도보 4분');
  });
  it('역이 없으면 null', () => {
    expect(nearestStationLine({ stations: [], fallback: false })).toBeNull();
  });
  it('formatStationDistance 경계', () => {
    expect(formatStationDistance(999)).toBe('999m');
    expect(formatStationDistance(1000)).toBe('1.0km');
  });
});
