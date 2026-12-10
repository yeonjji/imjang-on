'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Chip } from '@/components/ui/chip';
import { FilterSelect } from '@/app/(public)/_components/filter-select';
import type { AmenityCategoryView } from '@/lib/amenity/category';
import { FILTER_FIELD_CLASS, FILTER_GROUP_CLASS, FILTER_TITLE_CLASS } from '@/app/(public)/_components/facility-filter';
import { cn } from '@/lib/cn';

interface SidoItem { code: string; sido: string; fullName: string; }
interface SigunguItem { code: string; sigungu: string; fullName: string; sigunguCode: string; }

interface Props {
  def: AmenityCategoryView;
  basePath: string;
  sidoList?: SidoItem[];
  params?: URLSearchParams;
  onParamsChange?: (next: URLSearchParams) => void;
}

export function AmenityFilterPanel({ def, basePath, sidoList, params: ext, onParamsChange }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const p = ext ?? sp;
  const sub = def.subFilters;
  const sido = p.get('sido');
  const region = p.get('region');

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

  const subKey = sub?.paramKey ?? 'sub';
  const subCur = sub ? (p.get(subKey) ?? sub.defaultSlug) : null;

  return (
    <div className="flex flex-col">
      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>{def.label} 이름</h3>
        <input
          defaultValue={p.get('q') ?? ''}
          onBlur={(e) => update({ q: e.target.value || null })}
          onKeyDown={(e) => { if (e.key === 'Enter') update({ q: (e.target as HTMLInputElement).value || null }); }}
          placeholder={`예) ${def.label}명`}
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

      {sub && (
        <section className={FILTER_GROUP_CLASS}>
          <h3 className={FILTER_TITLE_CLASS}>{def.label} 종류</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {sub.options.map((opt) => (
              <Chip key={opt.slug} active={subCur === opt.slug}
                onClick={() => update({ [subKey]: opt.slug === sub.defaultSlug ? null : opt.slug })}>
                {opt.label}
              </Chip>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
