import type { NearbySubwayResult } from '@/lib/subway/nearby';
import { walkMinutes } from '@/lib/walk-minutes';

export function formatStationDistance(m: number): string {
  return m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`;
}

export const baseName = (name: string) => name.replace(/역$/, '');

/** 가장 가까운 역 한 줄. 같은 역의 노선별 행(이름만 '역' 유무로 다른 경우)은 노선을 합친다. */
export function nearestStationLine(result: NearbySubwayResult): string | null {
  const first = result.stations[0];
  if (!first) return null;
  const key = baseName(first.name);
  const lines = [...new Set(result.stations.filter((s) => baseName(s.name) === key).flatMap((s) => s.lines))];
  const lineText = lines.length > 0 ? `(${lines.join('·')})` : '';
  return `${key}역${lineText} ${formatStationDistance(first.distanceMeters)} · 도보 ${walkMinutes(first.distanceMeters)}분`;
}
