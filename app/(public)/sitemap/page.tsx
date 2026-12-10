import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { LIFE_GROUPS } from '../_components/life-menu';
import { isBoardPublic } from '@/lib/board/visibility';
import { InfoPage, InfoSection } from '../_components/info-page';

export const metadata: Metadata = {
  title: '사이트맵',
  description: '임장ON 사이트맵 — 아파트·오피스텔·연립다세대·지역·생활편의 전체 페이지 안내.',
  alternates: { canonical: '/sitemap' },
};

const PRIMARY: { heading: string; links: { href: string; label: string }[] }[] = [
  {
    heading: '실거래가',
    links: [
      { href: '/', label: '홈' },
      { href: '/list', label: '통합 실거래가' },
      { href: '/apt', label: '아파트' },
      { href: '/officetel', label: '오피스텔' },
      { href: '/villa', label: '연립·다세대' },
    ],
  },
  {
    heading: '청약',
    links: [{ href: '/subscription', label: '청약·분양 일정' }],
  },
  {
    heading: '금융정보',
    links: [
      { href: '/finance', label: '서민금융 대출상품' },
      { href: '/jeonse-guarantee', label: '맞춤 전세보증 찾기' },
    ],
  },
  {
    heading: '콘텐츠',
    links: [
      { href: '/guide', label: '가이드' },
      ...(isBoardPublic() ? [{ href: '/board', label: '임장ON 브리핑' }] : []),
    ],
  },
  {
    heading: '안내',
    links: [
      { href: '/about', label: '서비스 소개' },
      { href: '/data-source', label: '데이터 안내' },
      { href: '/terms', label: '이용약관' },
      { href: '/privacy', label: '개인정보 처리방침' },
      { href: '/contact', label: '문의' },
    ],
  },
];

export default function SitemapPage() {
  return (
    <InfoPage title="사이트맵">
      {PRIMARY.map((group, i) => (
        <InfoSection key={group.heading} id={`sitemap-${i}`} title={group.heading}>
          <ul>
            {group.links.map((l) => (
              <li key={l.href} className="border-t border-fill first:border-t-0">
                <Link
                  href={l.href}
                  className="flex items-center justify-between gap-2 py-3 text-[15px] font-semibold text-ink hover:text-brand"
                >
                  {l.label}
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </InfoSection>
      ))}

      <InfoSection id="sitemap-life" title="생활편의">
        {LIFE_GROUPS.map((g) => (
          <div key={g.slug} className="border-t border-fill py-3 first:border-t-0">
            <Link href={g.items[0].href} className="text-[15px] font-bold text-ink hover:text-brand">
              {g.label}
            </Link>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              {g.items
                .filter((item) => item.live)
                .map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="text-sm text-ink-sub hover:text-brand">
                      {item.label}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </InfoSection>
    </InfoPage>
  );
}
