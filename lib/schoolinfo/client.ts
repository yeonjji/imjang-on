/**
 * 학교알리미 OpenAPI(https://www.schoolinfo.go.kr/openApi.do). 2026-01-01 이후 가입 키는 시도 전체·학교급 전체
 * 호출이 막혀 시군구 × 학교급 단위로 부른다. 실패 메시지 중 '최근 3년'·'공시되지 않은'·'FileInfo Empty'는 정상 건너뜀.
 * 설계: docs/superpowers/specs/2026-12-03-school-edu-env-design.md
 */
import codes from './sgg-codes.json';

export type KindCode = '02' | '03' | '04';
export const KIND_NAME: Record<KindCode, string> = { '02': '초등학교', '03': '중학교', '04': '고등학교' };
export const SGG_CODES = codes as { sido: string; sgg: string; sidoName: string; sggName: string }[];

export type BasicRow = { schulCode: string; name: string; eduOffice: string; kind: KindCode; lat: number | null; lng: number | null };
export type StatRow = {
  schulCode: string; year: number; students: number | null; classes: number | null; teachers: number | null;
  perClass: number | null; perTeacher: number | null; grades: number[];
};
export type Fetcher = (params: Record<string, string>) => Promise<unknown>;
export type CallOutcome =
  | { status: 'ok'; list: Record<string, unknown>[] }
  | { status: 'skipped'; reason: string }
  | { status: 'error'; reason: string };

const SKIP = [/최근 3년/, /공시되지 않은/, /FileInfo Empty/];

export function classify(json: unknown): CallOutcome {
  const d = (json ?? {}) as { resultCode?: unknown; resultMsg?: unknown; list?: unknown };
  if (typeof json === 'object' && d.resultCode === 'success' && Array.isArray(d.list)) {
    return { status: 'ok', list: d.list as Record<string, unknown>[] };
  }
  const reason = typeof d.resultMsg === 'string' ? d.resultMsg : `unexpected response: ${String(json).slice(0, 80)}`;
  return SKIP.some((r) => r.test(reason)) ? { status: 'skipped', reason } : { status: 'error', reason };
}

const num = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
};
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function parseBasic(list: Record<string, unknown>[], kind: KindCode): BasicRow[] {
  return list
    .map((r) => ({ schulCode: str(r.SCHUL_CODE), name: str(r.SCHUL_NM), eduOffice: str(r.ATPT_OFCDC_ORG_NM), kind, lat: num(r.LTTUD), lng: num(r.LGTUD) }))
    .filter((r) => r.schulCode && r.name);
}

export function parseStat(list: Record<string, unknown>[], year: number, kind: KindCode): StatRow[] {
  const nGrades = kind === '02' ? 6 : 3;
  return list
    .filter((r) => str(r.SCHUL_CODE))
    .map((r) => ({
      schulCode: str(r.SCHUL_CODE), year,
      students: num(r.COL_S_SUM), classes: num(r.COL_C_SUM), teachers: num(r.TEACH_CNT),
      perClass: num(r.COL_SUM), perTeacher: num(r.TEACH_CAL),
      grades: Array.from({ length: nGrades }, (_, i) => num(r[`COL_S${i + 1}`]) ?? 0),
    }));
}

export async function callWithRetry(fetcher: Fetcher, params: Record<string, string>, retryDelayMs = 1000): Promise<CallOutcome> {
  let last: CallOutcome = { status: 'error', reason: 'not called' };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      last = classify(await fetcher(params));
    } catch (err) {
      last = { status: 'error', reason: String(err) };
    }
    if (last.status !== 'error') return last;
    if (attempt === 0 && retryDelayMs > 0) await new Promise((r) => setTimeout(r, retryDelayMs));
  }
  return last;
}

export function httpFetcher(apiKey: string): Fetcher {
  return async (params) => {
    const qs = new URLSearchParams({ apiKey, ...params });
    const res = await fetch(`https://www.schoolinfo.go.kr/openApi.do?${qs}`, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };
}
