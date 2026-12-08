import Link from 'next/link';
import { Home, CalendarDays, Calculator, MapPin, type LucideIcon } from 'lucide-react';

/**
 * 홈 '어떤 정보를 찾고 계세요?' — 목적별 카드 4개. 예전 이모지 아이콘 8개(아파트·오피스텔·다세대·학교·공원·
 * 주차장·충전소·병원)의 경로는 아래 실거래 허브(TypeHub)·생활권 허브(AmenityHub)에 그대로 남아 있다.
 */
const CARDS: { href: string; title: string; desc: string; cta: string; Icon: LucideIcon }[] = [
  { href: '/list', title: '우리 동네 집값', desc: '최근 계약과 같은 면적의 아파트·오피스텔·연립다세대 실거래가', cta: '실거래가 보기 →', Icon: Home },
  { href: '/subscription', title: '청약 기회 찾기', desc: '접수 일정과 공급 규모, 지난 청약 경쟁률', cta: '청약 일정 보기 →', Icon: CalendarDays },
  { href: '#housing-cost', title: '내 주거비 계산', desc: '대출 이자와 월세·관리비로 매달 부담 확인', cta: '계산해 보기 →', Icon: Calculator },
  { href: '#life', title: '동네 생활환경', desc: '학교·어린이집·병원·약국·공원을 같은 동네와 비교', cta: '생활시설 보기 →', Icon: MapPin },
];

export function HomePurposeCards() {
  return (
    <section className="mt-10" aria-labelledby="home-purpose-h">
      <h2 id="home-purpose-h" className="mb-4 text-xl font-black tracking-tight text-[var(--color-blue-dark)] md:text-[22px]">어떤 정보를 찾고 계세요?</h2>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3.5">
        {CARDS.map(({ href, title, desc, cta, Icon }) => (
          <Link
            key={title}
            href={href}
            className="flex flex-col gap-2 rounded-[22px] border border-[var(--color-line)] bg-white p-4 shadow-[var(--shadow-soft)] transition-colors hover:border-[var(--color-blue)] md:p-5"
          >
            <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--color-soft)] text-[var(--color-blue)]">
              <Icon size={20} />
            </span>
            <strong className="text-base text-[var(--color-blue-dark)]">{title}</strong>
            <span className="text-sm text-[var(--color-muted-on-soft)]">{desc}</span>
            <span className="mt-auto text-sm font-extrabold text-[var(--color-blue)]">{cta}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
