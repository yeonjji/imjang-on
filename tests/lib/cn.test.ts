import { describe, expect, it } from 'vitest';
import { cn } from '@/lib/cn';

describe('cn: 커스텀 토큰 병합', () => {
  it('radius 토큰은 일부러 병합하지 않는다(현재 렌더 유지)', () => {
    // weekly-board가 SubscriptionBoardItem(rounded-xl)에 rounded-chip을 넘긴다. 둘 다 남아 rounded-xl이 이기는 현 동작을 고정.
    expect(cn('rounded-xl', 'rounded-chip')).toBe('rounded-xl rounded-chip');
    expect(cn('rounded-card', 'rounded-field')).toBe('rounded-card rounded-field');
  });
  it('shadow-overlay는 shadow 그룹으로 병합된다', () => {
    expect(cn('shadow-sm', 'shadow-overlay')).toBe('shadow-overlay');
  });
  it('다른 그룹은 건드리지 않는다', () => {
    expect(cn('text-sm', 'text-ink')).toBe('text-sm text-ink');
    expect(cn('text-[13px]', 'text-muted')).toBe('text-[13px] text-muted');
    expect(cn('text-ink', 'text-muted')).toBe('text-muted');
    expect(cn('text-ink-sub', 'text-brand')).toBe('text-brand');
    expect(cn('bg-fill', 'bg-brand-soft')).toBe('bg-brand-soft');
    expect(cn('bg-fill-subtle', 'bg-surface')).toBe('bg-surface');
    expect(cn('border', 'border-line')).toBe('border border-line');
    expect(cn('rounded-card', 'border-line')).toBe('rounded-card border-line');
  });
});
