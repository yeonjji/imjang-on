'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Chip } from '@/components/ui/chip';
import { FilterSelect } from '@/app/(public)/_components/filter-select';
import { FILTER_FIELD_CLASS, FILTER_GROUP_CLASS, FILTER_TITLE_CLASS } from '@/app/(public)/_components/facility-filter';
import { cn } from '@/lib/cn';

interface SidoItem { code: string; sido: string; fullName: string; }
interface SigunguItem { code: string; sigungu: string; fullName: string; sigunguCode: string; }

const TYPES = [
  ['all', '전체'], ['public', '국공립'], ['legalwelfare', '사회복지법인'],
  ['legalorg', '법인·단체등'], ['private', '민간'], ['home', '가정'],
  ['coop', '협동'], ['workplace', '직장'],
] as const;

interface Props {
  basePath: string;
  sidoList?: SidoItem[];
  params?: URLSearchParams;
  onParamsChange?: (next: URLSearchParams) => void;
}

export function ChildcareFilterPanel({ basePath, sidoList, params: ext, onParamsChange }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const p = ext ?? sp;
  const get = (k: string, d = 'all') => p.get(k) ?? d;
  const sido = p.get('sido');
  const region = p.get('region');
  const includeInactive = p.get('inactive') === 'true';

  const [sigunguList, setSigunguList] = useState<SigunguItem[]>([]);
  useEffect(() => {
    if (!sido) { setSigunguList([]); return; }
    fetch(`/api/regions?sido=${encodeURIComponent(sido)}`)
      .then((r) => r.json())
      .then((d: SigunguItem[]) => setSigunguList(d))
      .catch(() => setSigunguList([]));
  }, [sido]);

  function update(updates: Record<string, string | null>) {
    const next = new URLSearchParams(p.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    next.delete('page');
    if (onParamsChange) onParamsChange(next);
    else router.push(`${basePath}?${next.toString()}`);
  }

  return (
    <div className="flex flex-col">
      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>어린이집명</h3>
        <input
          defaultValue={p.get('q') ?? ''}
          onBlur={(e) => update({ q: e.target.value || null })}
          onKeyDown={(e) => { if (e.key === 'Enter') update({ q: (e.target as HTMLInputElement).value || null }); }}
          placeholder="예) 천사어린이집"
          className={cn('mt-2', FILTER_FIELD_CLASS, 'placeholder:text-muted')}
        />
      </section>

      {sidoList && (
        <section className={FILTER_GROUP_CLASS}>
          <h3 className={FILTER_TITLE_CLASS}>지역</h3>
          <div className="mt-2 flex flex-col gap-2">
            <FilterSelect value={sido ?? ''} onChange={(e) => update({ sido: e.target.value || null, region: null })}>
              <option value="">시도 전체</option>
              {sidoList.map((s) => <option key={s.code} value={s.sido}>{s.fullName}</option>)}
            </FilterSelect>
            {sigunguList.length > 0 && (
              <FilterSelect value={region ?? ''} onChange={(e) => update({ region: e.target.value || null })}>
                <option value="">시군구 전체</option>
                {sigunguList.map((sg) => <option key={sg.code} value={sg.sigunguCode}>{sg.sigungu}</option>)}
              </FilterSelect>
            )}
          </div>
        </section>
      )}

      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>운영유형</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TYPES.map(([val, label]) => (
            <Chip key={val} active={get('type') === val} onClick={() => update({ type: val === 'all' ? null : val })}>
              {label}
            </Chip>
          ))}
        </div>
      </section>

      <section className={FILTER_GROUP_CLASS}>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-sub">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => update({ inactive: e.target.checked ? 'true' : null })}
            className="h-4 w-4 accent-brand"
          />
          운영중지(휴지) 포함
        </label>
      </section>
    </div>
  );
}
