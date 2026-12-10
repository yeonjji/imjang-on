import { Fragment } from 'react';
import { DetailSection } from './detail-section';

/**
 * 실거래가·공공데이터 상세 공용 '한눈에 보기' 섹션.
 * 문장을 줄 단위로 나눠 스캔하기 쉽게 보여준다. 강조는 두 가지:
 *  - 핵심 수치(금액·변동률)는 굵기(색 아님 — Weight-Not-Family)
 *  - 상승/하락 방향은 색 신호(한국 관례: 상승 up(주황 계열 빨강) · 하락 brand). 단어를 함께 두어
 *    색에만 의존하지 않는다.
 * 그림자 없는 흰 블록(DetailSection)에 담는다.
 */

// 강조 토큰: 금액(3.67억 / 8,000만원)·변동률(23%)·방향(상승/하락). 건수·개수·도보분은 평문.
const TOKEN_SPLIT = /(\d+(?:\.\d+)?억|\d[\d,]*만원|\d+%|상승|하락)/g;
const IS_FIGURE = /^(?:\d+(?:\.\d+)?억|\d[\d,]*만원|\d+%)$/;

function renderSentence(sentence: string) {
  return sentence.split(TOKEN_SPLIT).map((part, i) => {
    if (IS_FIGURE.test(part)) {
      return (
        <strong key={i} className="font-semibold">
          {part}
        </strong>
      );
    }
    if (part === '상승') {
      return (
        <span key={i} className="font-semibold text-up">
          {part}
        </span>
      );
    }
    if (part === '하락') {
      return (
        <span key={i} className="font-semibold text-brand">
          {part}
        </span>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function InsightSection({ sentences }: { sentences: string[] }) {
  if (sentences.length === 0) return null;
  return (
    <DetailSection titleId="insight-h" title="한눈에 보기">
      <div className="flex flex-col gap-2">
        {sentences.map((s, i) => (
          <p key={i} className="break-keep text-[15px] leading-relaxed text-ink">
            {renderSentence(s)}
          </p>
        ))}
      </div>
    </DetailSection>
  );
}
