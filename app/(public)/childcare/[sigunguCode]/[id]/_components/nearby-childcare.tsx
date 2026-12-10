import Link from 'next/link';
import { DetailSection } from '@/components/ui/detail-section';
import { SourceCaption } from '@/components/ui/source-caption';
import type { NearbyChildcare as Item } from '@/lib/amenity/nearby';

export function NearbyChildcare({ items }: { items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <DetailSection id="nearby-childcare" titleId="nearby-childcare-h" title="근처 어린이집 (1km)">
      <ul>
        {items.map((it) => (
          <li key={String(it.id)} className="min-w-0 border-t border-fill py-2.5 first:border-t-0">
            <p className="text-sm">
              <Link prefetch={false} href={`/childcare/${it.sigunguCode}/${it.id}`} className="break-words font-semibold text-ink hover:text-brand">{it.name}</Link>
              <span className="ml-2 text-[13px] tabular-nums text-muted">{it.distanceMeters}m</span>
            </p>
            <p className="text-[13px] text-muted">
              {it.crType ?? ''}{it.capacity != null ? ` · 정원 ${it.capacity}` : ''}
            </p>
          </li>
        ))}
      </ul>
      <SourceCaption ids={['childcare']} />
    </DetailSection>
  );
}
