import type { BadgeTone } from '@/components/ui/badge';

/**
 * 자금용도 태그 -> Badge 톤. 부분일치, 위에서부터 첫 매칭.
 * 원천 표기가 `운영·시설`/`운영ㆍ시설`처럼 흔들리고 `창업·운영`처럼 두 용도를 겸하므로 정확 일치를 쓰지 않는다.
 * 순서가 의미를 가진다: `창업`이 `운영`보다 먼저라 `창업·운영`은 창업색(sub-d1)이다.
 * 생계는 `생계`와 `생활안정(자금)` 표기를 함께 받는다(운영 데이터에서 별도 표기로 확인).
 * 주거·생계·운영·창업이 sub-* 톤을 재사용하는 이유는 값이 스펙 §2.1 금융 태그와 같아서다(청약 상태 의미와 무관).
 */
export type UsageTone = Extract<
  BadgeTone,
  'sub-open' | 'sub-start' | 'sub-upcoming' | 'sub-d1' | 'loan-edu' | 'loan-refi' | 'neutral'
>;

const RULES: ReadonlyArray<readonly [readonly string[], UsageTone]> = [
  [['학자금'], 'loan-edu'],
  [['저금리', '전환', '대환'], 'loan-refi'],
  [['창업'], 'sub-d1'],
  [['운영', '시설', '운전'], 'sub-upcoming'],
  [['주거', '전월세', '전세', '월세'], 'sub-open'],
  [['생계', '생활안정'], 'sub-start'],
];

export function usageTagTone(tag: string): UsageTone {
  for (const [keys, tone] of RULES) if (keys.some((k) => tag.includes(k))) return tone;
  return 'neutral';
}
