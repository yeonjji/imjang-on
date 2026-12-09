import { Block } from '@/components/ui/block';
import { Badge } from '@/components/ui/badge';
import { formatAsOf } from '@/lib/jeonse/labels';

export function JeonseSidebar({
  banks,
  contact,
  guidUrl,
  updatedAt,
}: {
  banks: string[];
  contact: string | null;
  guidUrl: string | null;
  updatedAt: Date;
}) {
  return (
    <Block standalone className="md:mt-0 md:p-5">
      <h2 className="text-[15px] font-bold text-ink">취급 · 문의</h2>
      {banks.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[13px] font-semibold text-muted">취급 은행</p>
          <div className="flex flex-wrap gap-1.5">
            {banks.map((b) => (
              <Badge key={b} tone="neutral">{b}</Badge>
            ))}
          </div>
        </div>
      )}
      {contact && (
        <p className="mt-3 break-words text-sm text-ink">
          <span className="font-semibold text-muted">문의처 </span>
          {contact}
        </p>
      )}
      {guidUrl && (
        <a
          href={guidUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden lg:block mt-4 rounded-field bg-brand px-4 py-3 text-center text-sm font-bold text-white hover:bg-brand-strong"
        >
          HF에서 신청·자세히 보기 ↗
        </a>
      )}
      <p className="mt-3 rounded-field bg-fill-subtle px-3.5 py-3 text-[13px] leading-relaxed text-muted">
        데이터 기준일 {formatAsOf(updatedAt)} · 상품 운영 여부와 세부 조건은 변경될 수 있어{' '}
        <strong className="font-semibold">실제와 다를 수 있습니다</strong>. 실제 보증·대출 한도와 금리는 소득·부채 등
        개인 상황에 따라 달라지니, 정확한 내용은 한국주택금융공사(HF)에서 확인하세요.
      </p>
    </Block>
  );
}
