import Link from 'next/link';
import { Section } from '@/components/ui/section';
import { Block, rowClass } from '@/components/ui/block';
import { cn } from '@/lib/cn';

const HUB_ITEMS = [
  { type: 'apt', label: '아파트 실거래가', desc: '단지별 매매·전세·월세 실거래가', icon: '🏢' },
  { type: 'officetel', label: '오피스텔 실거래가', desc: '오피스텔 실거래가 한눈에', icon: '🏬' },
  { type: 'villa', label: '다세대 실거래가', desc: '연립·다세대 실거래가', icon: '🏘️' },
] as const;

export function TypeHub() {
  return (
    <Section titleId="home-typehub-h" title="실거래가 보러가기" className="md:mt-0">
      <Block className="md:px-6 md:py-1.5">
        {HUB_ITEMS.map((item) => (
          <Link
            key={item.type}
            href={`/list?type=${item.type}`}
            className={cn(rowClass, 'justify-start gap-3.5 py-3.5 hover:bg-fill-subtle')}
          >
            <span className="text-xl" aria-hidden>
              {item.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-base font-bold text-ink">{item.label}</span>
              <span className="block text-sm text-muted">{item.desc}</span>
            </span>
            <span className="ml-auto text-muted" aria-hidden>
              →
            </span>
          </Link>
        ))}
      </Block>
    </Section>
  );
}
