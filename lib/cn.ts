import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// --shadow-overlay 이름을 알려야 shadow 그룹끼리 병합된다.
// radius 토큰(section·card·field·chip·tag)은 일부러 등록하지 않는다: 등록하면 여러 호출처의 병합 결과가 바뀐다.
// 기본 rounded-*를 덮어쓰려면 rounded-[8px]처럼 twMerge가 아는 클래스를 넘긴다(weekly-board).
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: { shadow: [{ shadow: ['overlay'] }] },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
