'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { FilterSelect } from '@/app/(public)/_components/filter-select';
import { FILTER_FIELD_CLASS, FILTER_GROUP_CLASS, FILTER_TITLE_CLASS } from '@/app/(public)/_components/facility-filter';
import { cn } from '@/lib/cn';

interface Region { sido: string; sigungu: string; sigunguCode: string; }
interface TypeCode { typeCode: string; typeName: string; }

interface Props {
  regions: Region[];
  typeCodes: TypeCode[];
  basePath?: string;
  params?: URLSearchParams;
  onParamsChange?: (next: URLSearchParams) => void;
}

export function HospitalFilterPanel({
  regions,
  typeCodes,
  basePath = '/medical/hospital',
  params: ext,
  onParamsChange,
}: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const p = ext ?? sp;
  const sidos = [...new Set(regions.map(r => r.sido))].sort();

  const [selectedSido, setSelectedSido] = useState(() => {
    const regionCode = p.get('region') ?? '';
    return regionCode ? (regions.find(r => r.sigunguCode === regionCode)?.sido ?? '') : '';
  });

  const sigungus = selectedSido ? regions.filter(r => r.sido === selectedSido) : [];

  function update(updates: Record<string, string | null>) {
    const next = new URLSearchParams(p.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    next.delete('page');
    if (onParamsChange) {
      onParamsChange(next);
    } else {
      router.push(`${basePath}?${next.toString()}`);
    }
  }

  const curRegion = p.get('region') ?? '';
  const curType = p.get('type') ?? '';

  return (
    <div className="flex flex-col">
      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>병원 이름</h3>
        <input
          defaultValue={p.get('q') ?? ''}
          onBlur={(e) => update({ q: e.target.value || null })}
          onKeyDown={(e) => { if (e.key === 'Enter') update({ q: (e.target as HTMLInputElement).value || null }); }}
          placeholder="예) 세브란스"
          className={cn('mt-2', FILTER_FIELD_CLASS, 'placeholder:text-muted')}
        />
      </section>

      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>지역</h3>
        <div className="mt-2 flex flex-col gap-2">
          <FilterSelect
            value={selectedSido}
            onChange={e => { setSelectedSido(e.target.value); update({ region: null }); }}
          >
            <option value="">시도 전체</option>
            {sidos.map(s => <option key={s} value={s}>{s}</option>)}
          </FilterSelect>
          {sigungus.length > 0 && (
            <FilterSelect
              value={curRegion}
              onChange={e => update({ region: e.target.value || null })}
            >
              <option value="">시군구 전체</option>
              {sigungus.map(r => <option key={r.sigunguCode} value={r.sigunguCode}>{r.sigungu}</option>)}
            </FilterSelect>
          )}
        </div>
      </section>

      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>종류</h3>
        <div className="mt-2">
          <FilterSelect
            value={curType}
            onChange={e => update({ type: e.target.value || null })}
          >
            <option value="">전체</option>
            {typeCodes.map(t => <option key={t.typeCode} value={t.typeCode}>{t.typeName}</option>)}
          </FilterSelect>
        </div>
      </section>
    </div>
  );
}
