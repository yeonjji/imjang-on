import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// --shadow-overlay 이름을 알려야 shadow 그룹끼리 병합된다.
// radius 토큰(section·card·field·chip·tag)은 일부러 등록하지 않는다: weekly-board가 SubscriptionBoardItem에
// rounded-chip을 넘기는데 기본 rounded-xl과 둘 다 남아 지금은 rounded-xl이 이긴다. 등록하면 rounded-chip만 남아 화면이 바뀐다.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: { shadow: [{ shadow: ['overlay'] }] },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
