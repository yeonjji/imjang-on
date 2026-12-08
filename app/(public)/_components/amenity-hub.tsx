import Link from 'next/link';
import {
  GraduationCap, Stethoscope, ShoppingCart, TreePine,
  School, Baby, Hospital, Pill, Store, Coffee, Tent, SquareParking, Trees, Zap,
  MapPin, type LucideIcon,
} from 'lucide-react';
import { LIFE_GROUPS, type LifeGroupSlug } from './life-menu';
import { isAmenityPublic } from '@/lib/amenity/visibility';
import { Section } from '@/components/ui/section';
import { Block, rowClass } from '@/components/ui/block';
import { cn } from '@/lib/cn';

export const GROUP_ICONS: Record<LifeGroupSlug, LucideIcon> = {
  education: GraduationCap,
  medical: Stethoscope,
  amenity: ShoppingCart,
  urban: TreePine,
};

export const ITEM_ICONS: Record<string, LucideIcon> = {
  '학교': School,
  '어린이집': Baby,
  '병원·의원': Hospital,
  '약국': Pill,
  '편의점': Store,
  '마트': ShoppingCart,
  '카페': Coffee,
  '전통시장': Tent,
  '주차장': SquareParking,
  '공원': Trees,
  '충전소': Zap,
};

export function AmenityHub() {
  return (
    <Section
      id="life"
      titleId="home-life-h"
      title="생활권까지 함께 보기"
      caption={`${isAmenityPublic() ? '학교·병원·상권·도시인프라' : '학교·병원·도시인프라'} — 우리 동네 편의시설을 카테고리별로 둘러보세요.`}
      className="md:mt-0"
    >
      <Block className="md:px-6 md:py-1.5">
        {LIFE_GROUPS.map((group) => {
          const GroupIcon = GROUP_ICONS[group.slug] ?? MapPin;
          return (
            <div key={group.slug} className={cn(rowClass, 'flex-wrap py-3.5')}>
              <strong className="flex items-center gap-1.5 text-base font-bold text-ink">
                <GroupIcon size={18} className="text-muted" aria-hidden />
                {group.label}
              </strong>
              <div className="flex flex-wrap items-center gap-1.5">
                {group.items.map((item) => {
                  const ItemIcon = ITEM_ICONS[item.label] ?? MapPin;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="inline-flex items-center gap-1.5 rounded-chip bg-fill px-[11px] py-1.5 text-sm font-semibold text-ink-sub hover:text-ink"
                    >
                      <ItemIcon size={15} className="text-muted" aria-hidden />
                      {item.label}
                    </Link>
                  );
                })}
                <Link
                  href={group.items[0].href}
                  aria-label={`${group.label} 전체 보기`}
                  className="ml-1.5 text-sm font-semibold text-ink-sub hover:text-ink"
                >
                  더보기 →
                </Link>
              </div>
            </div>
          );
        })}
      </Block>
    </Section>
  );
}
