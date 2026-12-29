import type { Property } from '@prisma/client';
import { formatBillion } from '@/lib/format';

const ANCHORS = [
  { href: '#summary', label: '핵심 요약' },
  { href: '#transactions', label: '최근 실거래' },
  { href: '#chart', label: '가격 그래프' },
  { href: '#dong', label: '동네 최근 거래', needsDong: true },
  { href: '#area', label: '면적별 비교' },
  { href: '#complex', label: '단지 정보', needsComplex: true },
  { href: '#maintenance-cost', label: '관리비', needsMaintenance: true },
  { href: '#building-register', label: '건축물 정보', needsBuilding: true },
  { href: '#nearby', label: '주변 단지 비교' },
  { href: '#school-zone', label: '배정 초등학교', needsSchoolZone: true },
  { href: '#poi', label: '주변 생활 인프라' },
];

const NEAR_ANCHOR = { href: '#near', label: '주변 시설' };

const SIDEBAR_BLOCK = 'border-y border-line bg-surface md:rounded-section md:border';

export function DetailSidebar({
  property,
  showComplex = false,
  showDong = false,
  showMaintenance = false,
  showSchoolZone = false,
  showBuilding = false,
  nearAnchor = false,
}: {
  property: Property;
  showComplex?: boolean;
  showDong?: boolean;
  showMaintenance?: boolean;
  showSchoolZone?: boolean;
  showBuilding?: boolean;
  /** true면 '#poi'(주변 생활 인프라) 대신 '#near'(주변 시설)로 이동. */
  nearAnchor?: boolean;
}) {
  return (
    <div className="sticky top-24 flex flex-col gap-2.5 lg:max-h-[calc(100vh-7rem)] lg:gap-3 lg:overflow-y-auto">
      <div className={`${SIDEBAR_BLOCK} px-4 py-4 md:p-[18px]`}>
        <h3 className="text-[15px] font-bold text-ink">실거래 요약</h3>
        <ul className="mt-1">
          {[
            ['매매 최근', formatBillion(property.saleLastPrice)],
            ['전세 최근', formatBillion(property.jeonseLastDeposit)],
            ['12개월 거래', `${Number(property.txCount12m)}건`],
          ].map(([label, value]) => (
            <li
              key={label}
              className="flex items-center justify-between gap-3 border-t border-fill py-3 text-sm first:border-t-0"
            >
              <span className="text-[13px] text-muted">{label}</span>{' '}
              <b className="font-bold text-ink tabular-nums">{value}</b>
            </li>
          ))}
        </ul>
      </div>
      <div className={`${SIDEBAR_BLOCK} p-2.5`}>
        <h3 className="px-3 py-1.5 text-[15px] font-bold text-ink">바로가기</h3>
        <ul className="flex flex-col">
          {ANCHORS.filter(
            (a) =>
              (!a.needsComplex || showComplex) &&
              (!a.needsDong || showDong) &&
              (!a.needsMaintenance || showMaintenance) &&
              (!a.needsSchoolZone || showSchoolZone) &&
              (!a.needsBuilding || showBuilding),
          ).map((a) => (nearAnchor && a.href === '#poi' ? NEAR_ANCHOR : a)).map((a) => (
            <li key={a.href}>
              <a
                href={a.href}
                className="block rounded-chip px-3 py-[7px] text-sm text-ink-sub transition-colors hover:bg-fill hover:text-ink"
              >
                {a.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
