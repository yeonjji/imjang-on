import type { DisplayUnit, Narrative } from '@/lib/insights/shared';
import { DetailSection } from '@/components/ui/detail-section';

const CHIP = 'rounded-chip bg-fill px-[11px] py-[5px] text-sm font-semibold text-ink-sub';
const ROW = 'flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-fill py-3';

/**
 * 아파트 전용 「한눈에 보기」 대시보드.
 * 값은 모듈이 완성해 넘긴 문자열을 그대로 쓴다 — 여기서 파싱하거나 재계산하지 않는다.
 * 나머지 6종(빌라·오피스텔·어린이집·병원·학교·도시생활)은 components/ui/insight-section.tsx를
 * 계속 쓴다. 그 파일은 건드리지 않는다.
 */
export function InsightDashboard({ narrative }: { narrative: Narrative }) {
  const { sentences, display = [], badges = [] } = narrative;
  if (sentences.length === 0) return null;

  const tiles = display.filter((u): u is Extract<DisplayUnit, { shape: 'tile' }> => u.shape === 'tile');
  const blocks = display.filter((u) => u.shape === 'chips' || u.shape === 'card');
  const alerts = display.filter((u): u is Extract<DisplayUnit, { shape: 'alert' }> => u.shape === 'alert');

  return (
    <DetailSection titleId="insight-h" title="한눈에 보기">
      <p className="break-keep text-[15px] leading-relaxed text-ink">{sentences[0]}</p>

      {badges.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {badges.map((b) => (
            <li key={b} className={CHIP}>
              {b}
            </li>
          ))}
        </ul>
      )}

      {tiles.length > 0 && (
        <div className="mt-4 flex flex-col gap-2 md:flex-row md:gap-2.5">
          {tiles.map((t) => (
            <div key={t.key} className="min-w-0 flex-1 rounded-card border border-fill px-4 py-3.5">
              <p className="text-[13px] text-muted">{t.label}</p>
              <p
                className={`mt-0.5 text-[19px] font-extrabold tabular-nums md:text-[22px] ${
                  t.tone === 'up' ? 'text-up' : t.tone === 'down' ? 'text-brand' : 'text-ink'
                }`}
              >
                {t.value}
              </p>
              {t.sub && <p className="mt-0.5 break-keep text-[13px] text-muted">{t.sub}</p>}
            </div>
          ))}
        </div>
      )}

      {(blocks.length > 0 || alerts.length > 0) && (
        <div className="mt-3">
          {blocks.map((b) => (
            <div key={b.key} className={ROW}>
              <p className="text-sm font-bold text-ink">{b.label}</p>
              {b.shape === 'chips' ? (
                <ul className="flex flex-wrap gap-1.5">
                  {b.chips.map((c) => (
                    <li key={c.label} className={CHIP}>
                      {c.label} {c.value}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-ink">{b.value}</p>
                  {b.sub && <p className="break-keep text-[13px] text-muted">{b.sub}</p>}
                </div>
              )}
            </div>
          ))}
          {alerts.map((a) => (
            <div key={a.key} className={ROW}>
              <p className="text-sm font-bold text-ink">{a.label}</p>
              <div className="min-w-0">
                <p className="break-keep text-sm text-ink">{a.value}</p>
                {a.sub && <p className="text-[13px] text-muted">{a.sub}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </DetailSection>
  );
}
