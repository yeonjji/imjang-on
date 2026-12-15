import { cn } from '@/lib/cn';
import type { HTMLAttributes } from 'react';

export type BadgeTone =
  | 'blue' | 'green' | 'orange' | 'red' | 'gray'
  | 'deal-sale' | 'deal-jeonse' | 'deal-monthly'
  | 'ptype-apt' | 'ptype-offi' | 'ptype-villa'
  | 'neutral' | 'brand'
  | 'sub-today' | 'sub-d1' | 'sub-open' | 'sub-start' | 'sub-upcoming' | 'sub-closed'
  | 'loan-edu' | 'loan-refi';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  blue: 'bg-brand-soft text-brand-strong',
  green: 'bg-deal-jeonse-bg text-deal-jeonse',
  orange: 'bg-deal-monthly-bg text-deal-monthly',
  red: 'bg-sub-today-bg text-sub-today',
  gray: 'bg-fill text-ink-sub',
  'deal-sale': 'bg-deal-sale-bg text-deal-sale',
  'deal-jeonse': 'bg-deal-jeonse-bg text-deal-jeonse',
  'deal-monthly': 'bg-deal-monthly-bg text-deal-monthly',
  'ptype-apt': 'bg-ptype-apt-bg text-ptype-apt',
  'ptype-offi': 'bg-ptype-offi-bg text-ptype-offi',
  'ptype-villa': 'bg-ptype-villa-bg text-ptype-villa',
  neutral: 'bg-fill text-ink-sub',
  brand: 'bg-brand-soft text-brand-strong',
  'sub-today': 'bg-sub-today-bg text-sub-today',
  'sub-d1': 'bg-sub-d1-bg text-sub-d1',
  'sub-open': 'bg-sub-open-bg text-sub-open',
  'sub-start': 'bg-sub-start-bg text-sub-start',
  'sub-upcoming': 'bg-sub-upcoming-bg text-sub-upcoming',
  'sub-closed': 'bg-sub-closed-bg text-sub-closed',
  'loan-edu': 'bg-loan-edu-bg text-loan-edu',
  'loan-refi': 'bg-loan-refi-bg text-loan-refi',
};

export function Badge({ className, tone = 'gray', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-tag px-2 py-0.5 text-xs font-bold',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}

export function dealTypeTone(dealType: 'SALE' | 'JEONSE' | 'WOLSE'): BadgeTone {
  return dealType === 'SALE' ? 'deal-sale' : dealType === 'JEONSE' ? 'deal-jeonse' : 'deal-monthly';
}

export function dealTypeLabel(dealType: 'SALE' | 'JEONSE' | 'WOLSE'): string {
  return dealType === 'SALE' ? '매매' : dealType === 'JEONSE' ? '전세' : '월세';
}

/** 주거유형 태그 색: 아파트 파랑·오피스텔 보라·연립/다세대 청록, 그 밖은 중립 */
export function propertyTypeTone(type: string): BadgeTone {
  return type === 'APARTMENT' ? 'ptype-apt'
    : type === 'OFFICETEL' ? 'ptype-offi'
    : type === 'ROW_HOUSE' || type === 'MULTIPLEX' ? 'ptype-villa'
    : 'neutral';
}
