import { EDITORIAL } from '@/lib/editorial';

const dotted = (d: string) => d.replace(/-/g, '.');

/**
 * 가이드 상단 바이라인. 인자는 YYYY-MM-DD.
 * 수정일은 guide.updatedAt(마지막 편집 시각)이라 `데이터 갱신`이 아니라 `수정`으로 표기하고,
 * 작성일과 같으면 생략한다.
 */
export function guideByline(published: string, updated: string): string {
  const base = `글 ${EDITORIAL.name} · ${dotted(published)} 작성`;
  return updated === published ? base : `${base} · ${dotted(updated)} 수정`;
}
