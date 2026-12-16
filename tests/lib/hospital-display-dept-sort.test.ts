import { describe, it, expect } from 'vitest';
import { sortDeptsBySpecialists } from '@/lib/hospital/display';

const d = (deptName: string, specialistCount: number | null | undefined) => ({ deptName, specialistCount });
const names = (xs: { deptName: string }[]) => xs.map((x) => x.deptName);

describe('sortDeptsBySpecialists', () => {
  it('전문의 수 내림차순, 0은 숫자 사이에서 양수 뒤, null/undefined는 맨 뒤', () => {
    const out = sortDeptsBySpecialists([d('A', null), d('B', 0), d('C', 5), d('D', undefined), d('E', 2)]);
    expect(names(out)).toEqual(['C', 'E', 'B', 'A', 'D']);
  });

  it('동점은 원래 순서를 유지한다', () => {
    const out = sortDeptsBySpecialists([d('A', 2), d('B', 3), d('C', 2), d('D', null), d('E', null), d('F', 0), d('G', 0)]);
    expect(names(out)).toEqual(['B', 'A', 'C', 'F', 'G', 'D', 'E']);
  });

  it('입력 배열을 바꾸지 않는다', () => {
    const input = [d('A', 1), d('B', 9)];
    const out = sortDeptsBySpecialists(input);
    expect(names(input)).toEqual(['A', 'B']);
    expect(out).not.toBe(input);
  });
});
