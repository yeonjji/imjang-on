import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// globals.css @theme의 --radius-*·--shadow-overlay 이름을 알려야 같은 그룹끼리 병합된다.
const twMerge = extendTailwindMerge({
  extend: {
    theme: { borderRadius: ['section', 'card', 'field', 'chip', 'tag'] },
    classGroups: { shadow: [{ shadow: ['overlay'] }] },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
