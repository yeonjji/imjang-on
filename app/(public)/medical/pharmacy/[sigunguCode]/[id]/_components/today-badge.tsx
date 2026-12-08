'use client';
import { useEffect, useState } from 'react';

/** 오늘 요일이 [from, to] 안이면 '오늘' 배지. ISR 캐시 때문에 서버가 아니라 브라우저에서 정한다(첫 렌더는 항상 없음). from/to: 월=0…일=6, 공휴일=7. */
export function TodayBadge({ from, to }: { from: number; to: number }) {
  const [today, setToday] = useState(false);
  useEffect(() => {
    const d = (new Date().getDay() + 6) % 7;
    setToday(from <= 6 && d >= from && d <= to);
  }, [from, to]);
  if (!today) return null;
  return <span data-today className="ml-2 rounded-full bg-[var(--color-blue)] px-2 py-px align-[1px] text-xs font-extrabold text-white">오늘</span>;
}
