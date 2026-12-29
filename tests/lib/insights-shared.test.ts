import { describe, it, expect } from 'vitest';
import { accessInsight, priceContextInsight, assembleNarrative } from '@/lib/insights/shared';

describe('accessInsight', () => {
  it('역+인프라≥2면 발화, 도보분 계산', () => {
    const r = accessInsight({
      nearestStation: { name: '상현역', lines: ['신분당선'], distanceMeters: 400 },
      infra: [{ label: '카페', count: 8 }, { label: '병원', count: 2 }],
    })!;
    expect(r.key).toBe('access');
    expect(r.text).toBe('');
  });
  it('역 없고 인프라<2면 null', () => {
    expect(accessInsight({ nearestStation: null, infra: [{ label: '카페', count: 8 }] })).toBeNull();
  });
});

describe('priceContextInsight', () => {
  it('표본≥3이면 억 범위 발화', () => {
    const r = priceContextInsight({ nearbyAptSaleManwon: [90000, 120000, 165000] })!;
    expect(r.key).toBe('price');
    expect(r.text).toBe('');
  });
  it('표본<3이면 null', () => {
    expect(priceContextInsight({ nearbyAptSaleManwon: [90000, 120000] })).toBeNull();
  });
});

describe('assembleNarrative', () => {
  const A = { key: 'a', text: 'A문장입니다.' };
  const B = { key: 'b', text: 'B문장입니다.' };
  const C = { key: 'c', text: 'C문장입니다.' };
  it('발화≥minFired & requireKey 충족 시 첫 문장에 이름 prefix', () => {
    const n = assembleNarrative('○○원', [A, B, C, null], { minFired: 3, requireKeys: ['b'] })!;
    expect(n.sentences).toHaveLength(3);
    expect(n.sentences[0].startsWith('○○원은')).toBe(true);
    expect(n.text).toBe('○○원은 A문장입니다. B문장입니다. C문장입니다.');
    expect(n.fired).toEqual(['a', 'b', 'c']);
  });
  it('발화<minFired면 null', () => {
    expect(assembleNarrative('x', [A, B, null], { minFired: 3, requireKeys: ['a'] })).toBeNull();
  });
  it('requireKey 미발화면 null', () => {
    expect(assembleNarrative('x', [A, B, C], { minFired: 3, requireKeys: ['z'] })).toBeNull();
  });
  it('빈 문장은 빠지고 이름은 첫 비어 있지 않은 문장에', () => {
    const n = assembleNarrative('한남공원', [{ key: 'access', text: '' }, { key: 'intro', text: '소공원입니다.' }], {
      minFired: 2,
      requireKeys: ['intro'],
    })!;
    expect(n.sentences).toEqual(['한남공원은 소공원입니다.']);
    expect(n.fired).toEqual(['access', 'intro']);
  });
  it('extras는 sentences에만 들어가고 fired에는 없다', () => {
    const n = assembleNarrative('한남공원', [A, B], {
      minFired: 2,
      requireKeys: ['a'],
      extras: [{ key: 'x', text: '2010년 지정됐습니다.' }, null],
    })!;
    expect(n.fired).toEqual(['a', 'b']);
    expect(n.fired).not.toContain('x');
    expect(n.sentences[n.sentences.length - 1]).toBe('2010년 지정됐습니다.');
  });
  it('extras만으로는 게이트를 못 넘는다', () => {
    const extras = [{ key: 'x', text: 'X.' }, { key: 'y', text: 'Y.' }];
    expect(assembleNarrative('x', [A], { minFired: 2, requireKeys: ['a'], extras })).toBeNull();
  });
  it('이름 조사: 받침 없으면 는', () => {
    const n = assembleNarrative('서울예술고등학교', [A], { minFired: 1, requireKeys: ['a'] })!;
    expect(n.text.startsWith('서울예술고등학교는')).toBe(true);
  });
});
