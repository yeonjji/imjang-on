import { DetailSection } from '@/components/ui/detail-section';
import { TAG } from '@/app/(public)/_components/facility-detail-ui';
import type { AmenityItem } from '@/lib/amenity/category';
import { splitProducts } from '@/lib/amenity/market-display';

export function MarketProducts({ item }: { item: AmenityItem }) {
  const products = splitProducts(item.products);
  if (products.length === 0) return null;
  return (
    <DetailSection id="market-products" titleId="market-products-h" title="취급 품목">
      <ul className="flex flex-wrap gap-2">
        {products.map((p) => (
          <li key={p} className={TAG}>{p}</li>
        ))}
      </ul>
    </DetailSection>
  );
}
