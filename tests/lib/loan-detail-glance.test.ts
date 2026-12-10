import { describe, it, expect } from 'vitest';
import { LOAN_SECTIONS, visibleSectionFields, splitGlance } from '@/lib/loan/detail';

const glance = LOAN_SECTIONS[0];

describe('loan detail glance', () => {
  it('보이는 필드만, 단위·50년 초과 필터는 지금과 같게', () => {
    const v = visibleSectionFields({ lnlmt: '40000', irt: '2.15~3.0', irtCtg: '-', maxtotlntrm: '360', maxdfrmtrm: '0, 1', rdptmthd: '원금균등' }, glance);
    expect(v.map((f) => f.key)).toEqual(['lnlmt', 'irt', 'maxdfrmtrm', 'rdptmthd']);
    expect(v.find((f) => f.key === 'irt')!.value).toBe('2.15~3.0%');
  });
  it('splitGlance: 머리 4키 순서, 나머지 원래 순서', () => {
    const f = (key: string) => ({ key, label: key, value: key });
    const { headline, rest } = splitGlance([f('maxdfrmtrm'), f('irt'), f('lnlmt'), f('rdptmthd')]);
    expect(headline.map((x) => x.key)).toEqual(['lnlmt', 'irt']);
    expect(rest.map((x) => x.key)).toEqual(['maxdfrmtrm', 'rdptmthd']);
  });
  it('머리 키만 있으면 rest는 빈 배열(한눈에 블록 숨김, 계산기는 glance.length>0이라 남음)', () => {
    const glanceFields = visibleSectionFields({ lnlmt: '1200', irt: '3.5' }, glance);
    const { headline, rest } = splitGlance(glanceFields);
    expect(headline).toHaveLength(2);
    expect(rest).toEqual([]);
    expect(glanceFields.length).toBeGreaterThan(0);
  });
  it('7필드가 모두 비면 glance 자체가 비어 계산기도 없다', () => {
    expect(visibleSectionFields({}, glance)).toEqual([]);
  });
});
