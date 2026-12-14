import Link from 'next/link';
import { Home, CalendarDays, Calculator, MapPin, type LucideIcon } from 'lucide-react';

/**
 * 목적별 바로가기 카드 4개 — 히어로 왼쪽 버튼 아래 2×2(2026-12-14 D안). 예전엔 본문의 독립 섹션
 * '어떤 정보를 찾고 계세요?'였는데, 히어로 왼쪽이 오른쪽 동네 거래 패널보다 짧아 남던 빈자리로 올렸다.
 * 예전 이모지 아이콘 8개(아파트·오피스텔·다세대·학교·공원·주차장·충전소·병원)의 경로는 아래
 * 실거래 허브(TypeHub)·생활권 허브(AmenityHub)에 그대로 남아 있다.
 */
const CARDS: { href: string; title: string; cta: string; Icon: LucideIcon }[] = [
  { href: '/list', title: '우리 동네 집값', cta: '실거래가 보기', Icon: Home },
  { href: '/subscription', title: '청약 기회 찾기', cta: '청약 일정 보기', Icon: CalendarDays },
  { href: '#housing-cost', title: '내 주거비 계산', cta: '계산해 보기', Icon: Calculator },
  { href: '#life', title: '동네 생활환경', cta: '생활시설 보기', Icon: MapPin },
];

export function HomePurposeCards() {
  return (
    <div className="mt-1.5 grid grid-cols-2 gap-2 border-t border-fill pt-[18px] md:gap-2.5">
      {CARDS.map(({ href, title, cta, Icon }) => (
        <Link
          key={title}
          href={href}
          className="flex items-center gap-2.5 rounded-card border border-line bg-surface px-3 py-3.5 hover:bg-fill-subtle md:gap-3 md:px-4"
        >
          <span aria-hidden="true" className="flex size-9 flex-none items-center justify-center rounded-field bg-brand-soft text-brand">
            <Icon size={18} />
          </span>
          <span className="flex min-w-0 flex-col">
            <strong className="text-[15px] font-bold text-ink">{title}</strong>
            <span className="text-[13px] text-muted">
              {cta}
              <span aria-hidden="true"> ›</span>
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}
