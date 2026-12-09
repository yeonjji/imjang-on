import { Block } from '@/components/ui/block';
import { externalHref, isLinkableUrl } from '@/lib/external-href';
import { decodeEntities } from '@/lib/loan/detail';
import type { LoanProduct } from '@prisma/client';

// 원천(서민금융진흥원)의 rltsite에는 URL이 아니라 안내 문구가 들어오기도 한다
// (예: "취급은행 홈페이지"). 링크로 만들면 존재하지 않는 호스트가 되므로 링크 가능할 때만 href를 돌려준다.
export function loanCtaHref(rltsite: string | null): string | null {
  return rltsite != null && isLinkableUrl(rltsite) ? externalHref(rltsite) : null;
}

export function LoanSidebar({
  product,
  rltsite,
}: {
  product: LoanProduct;
  rltsite: string | null;
}) {
  // 한도·금리 등 핵심 수치는 머리 띠에 있으므로, 사이드바는 분류성 정보만.
  const facts: { label: string; value: string }[] = [];
  if (product.ofrinstnm) facts.push({ label: '제공기관', value: decodeEntities(product.ofrinstnm) });
  if (product.instCtg) facts.push({ label: '기관구분', value: decodeEntities(product.instCtg) });
  if (product.targetTags.length > 0)
    facts.push({ label: '대상', value: decodeEntities(product.targetTags.join(', ')) });

  const href = loanCtaHref(rltsite);

  return (
    <div className="sticky top-24 flex flex-col gap-3">
      {facts.length > 0 && (
        <Block standalone className="lg:mt-0 md:p-5">
          <h3 className="text-[15px] font-bold text-ink">핵심 정보</h3>
          <ul className="mt-2">
            {facts.map((f) => (
              <li key={f.label} className="flex items-start justify-between gap-3 border-t border-fill py-2.5 first:border-t-0">
                <span className="shrink-0 text-[13px] text-muted">{f.label}</span>
                <span className="min-w-0 break-words text-right text-sm font-bold text-ink">{f.value}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {href && (
        <div className="hidden lg:block">
          <Block standalone className="lg:mt-0 md:p-5">
            <h3 className="text-[15px] font-bold text-ink">바로가기</h3>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 block rounded-field bg-brand px-4 py-3 text-center text-sm font-bold text-white hover:bg-brand-strong"
            >
              관련 사이트에서 보기 →
            </a>
          </Block>
        </div>
      )}

      {rltsite && !href && (
        <Block standalone className="lg:mt-0 md:p-5">
          <h3 className="text-[15px] font-bold text-ink">관련 사이트</h3>
          <p className="mt-2 break-words text-sm text-muted">{decodeEntities(rltsite)}</p>
        </Block>
      )}
    </div>
  );
}
