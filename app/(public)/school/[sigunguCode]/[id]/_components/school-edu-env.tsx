import { Card } from '@/components/ui/card';
import { withGwa } from '@/lib/park-catchment/blocks';
import { schoolEduBlocks, cmpWord, fmt1, signed, type Dist, type SchoolEduSnapshot, type StatLike } from '@/lib/school-edu/blocks';

const pos = (v: number, d: Dist) => (d.max <= d.min ? 50 : Math.max(0, Math.min(100, ((v - d.min) / (d.max - d.min)) * 100)));

function Range({ v, d, unit }: { v: number; d: Dist; unit: string }) {
  return (
    <>
      <div data-range aria-hidden="true" className="relative mt-1 h-[22px]">
        <span className="absolute inset-x-0 top-[9px] h-1 rounded bg-[var(--color-line)]" />
        <span className="absolute top-1 h-3.5 w-0.5 -translate-x-px bg-[var(--color-blue-dark)]" style={{ left: `${pos(d.median, d)}%` }} />
        <span className="absolute top-1 h-3.5 w-3.5 -translate-x-[7px] rounded-full border-2 border-[var(--color-card)] bg-[var(--color-blue)]" style={{ left: `${pos(v, d)}%` }} />
      </div>
      <div className="flex justify-between text-xs tabular-nums text-[var(--color-muted-on-soft)]">
        <span>{`${fmt1(d.min)}${unit}`}</span><span>{`${fmt1(d.max)}${unit}`}</span>
      </div>
    </>
  );
}

const box = 'flex min-w-0 flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4';
const lab = 'text-xs font-bold text-[var(--color-text)]';
const val = 'text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]';
const cmp = 'text-sm tabular-nums text-[var(--color-text)]';

export function SchoolEduEnv({ school, stats, snap }: { school: { id: bigint; name: string; schoolKind: string | null }; stats: StatLike[]; snap: SchoolEduSnapshot | null }) {
  const r = schoolEduBlocks(school, stats, snap);
  if (!r) return null;
  const { scope, n, year, blocks } = r;
  const has = (k: string) => blocks.some((b) => b.kind === k);
  const statShown = has('perClass') || has('perTeacher') || has('trend') || has('grades');
  const notes = [
    statShown ? '공시 수치는 매년 4월 1일 기준입니다. 학급당 학생·교원당 학생은 학교알리미가 계산해 공시한 값이고, 비교 중앙값은 학교별 값의 중앙값입니다.' : null,
    has('trend') ? '학생 수 변화는 공시가 있는 연도로 계산했습니다(통폐합·신설 학교는 연속 비교가 어려울 수 있습니다).' : null,
    has('zone') ? '학구도는 참고용입니다. 실제 배정은 거주지와 교육지원청 기준으로 정해지니 교육지원청에 확인하세요.' : null,
    '이 수치들은 학교의 우열이나 교육의 질을 뜻하지 않습니다.',
  ].filter((x): x is string => x !== null);
  const sources = [statShown ? '학교알리미(한국교육학술정보원) 공시' : null, has('zone') ? '학교구역(학구도) · 국토교통부 실거래가' : null, scope ? '비교: 같은 시군구, 같은 학교급' : null]
    .filter(Boolean).join(' · ');

  return (
    <Card id="edu-env">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">{scope ? `교육환경, ${withGwa(scope)} 비교` : '교육환경'}</h2>
      <p className="mb-4 text-sm text-[var(--color-muted)]">
        {[school.name, scope && n ? `같은 학교급 ${n}곳` : null, statShown && year ? `${year}년 공시(4월 1일 기준)` : null].filter(Boolean).join(' · ')}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {blocks.map((b) => {
          if (b.kind === 'perClass' || b.kind === 'perTeacher') {
            return (
              <div key={b.kind} className={box}>
                <p className={lab}>{b.kind === 'perClass' ? '학급당 학생' : '수업교원 1명당 학생'}</p>
                <p className={val}>{`${fmt1(b.value)}명`}</p>
                {b.dist && scope && (
                  <>
                    <p className={cmp}>{`${scope} ${b.dist.n}곳 중앙값 ${fmt1(b.dist.median)}명 · ${cmpWord(b.value, b.dist.median)}`}</p>
                    <Range v={b.value} d={b.dist} unit="명" />
                  </>
                )}
              </div>
            );
          }
          if (b.kind === 'trend') {
            const first = b.years[0], last = b.years[b.years.length - 1];
            const max = Math.max(...b.years.map((y) => y.students));
            return (
              <div key="trend" className={box}>
                <p className={lab}>{`학생 수 변화(${first.year}→${last.year})`}</p>
                <p className={val}>
                  {`${signed(b.change)}%`}
                  <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">{`${first.year} ${first.students.toLocaleString('ko-KR')}명 → ${last.year} ${last.students.toLocaleString('ko-KR')}명`}</span>
                </p>
                {b.dist && scope && <p className={cmp}>{`${scope} 학생 수 변화 중앙값 ${signed(b.dist.median)}%`}</p>}
                <div aria-hidden="true" className="mt-2 grid h-28 items-end gap-2.5" style={{ gridTemplateColumns: `repeat(${b.years.length}, minmax(0, 1fr))` }}>
                  {b.years.map((y, i) => (
                    <div key={y.year} className="flex h-full flex-col items-center justify-end gap-1">
                      <span className="text-sm font-bold tabular-nums">{y.students.toLocaleString('ko-KR')}</span>
                      <span className={`block w-3/5 max-w-14 rounded-t-lg ${i === b.years.length - 1 ? 'bg-[var(--color-blue)]' : 'bg-[var(--color-muted)]'}`} style={{ height: `${Math.round((y.students / max) * 72)}px` }} />
                      <span className="text-xs text-[var(--color-muted-on-soft)]">{y.year}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (b.kind === 'grades') {
            const max = Math.max(...b.grades.map((g) => g.count), 1);
            return (
              <div key="grades" className={box}>
                <p className={lab}>학년별 학생</p>
                <div className="mt-1 flex flex-col gap-1.5">
                  {b.grades.map((g) => (
                    <div key={g.label} className="grid grid-cols-[3.5em_1fr_3.5em] items-center gap-2 text-sm">
                      <span>{g.label}</span>
                      <span className="h-2 overflow-hidden rounded bg-[var(--color-line)]"><span className="block h-full rounded bg-[var(--color-muted)]" style={{ width: `${Math.round((g.count / max) * 100)}%` }} /></span>
                      <span className="text-right font-semibold tabular-nums">{`${g.count}명`}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (b.kind !== 'zone') return null;
          return (
            <div key="zone" className={`${box} sm:col-span-2`}>
              <p className={lab}>배정 구역(학구도) 안 아파트</p>
              <p className={val}>
                {`${b.count}개 단지`}
                <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">최근 12개월 실거래가 있는 단지</span>
              </p>
              {b.dist && scope && <p className={cmp}>{`학구도가 있는 ${scope} ${b.dist.n}곳 중앙값 ${fmt1(b.dist.median)}개 단지`}</p>}
            </div>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-col gap-1 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm text-[var(--color-muted-on-soft)]">
        {notes.map((x) => <li key={x}>{x}</li>)}
      </ul>
      {sources && <p className="mt-3 text-xs text-[var(--color-muted)]">{`출처: ${sources}`}</p>}
    </Card>
  );
}
