import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8');
const theme = /@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
const tokens = new Map<string, string>();
for (const m of theme.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
  tokens.set(m[1], m[2].replace(/\s+/g, '').toLowerCase());
}
const get = (name: string) => tokens.get(name);

function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

describe('B안 디자인 토큰', () => {
  it('핵심 값', () => {
    expect(get('--color-bg')).toBe('#f4f5f7');
    expect(get('--color-ink')).toBe('#191f28');
    expect(get('--color-muted')).toBe('#646f7c');
    expect(get('--color-brand')).toBe('#2b5bd7');
    expect(get('--color-brand-strong')).toBe('#1d44ae');
    expect(get('--color-line')).toBe('#e5e8eb');
    expect(get('--color-brand-line')).toBe('#c3d3f7');
    expect(get('--radius-card')).toBe('14px');
    expect(get('--shadow-soft')).toBeUndefined();
    expect(get('--shadow-overlay')).toBe('0 8px 24px rgba(25,31,40,.10)'.replace(/\s+/g, ''));
  });

  it('나머지 색·모양 토큰', () => {
    const expected: Record<string, string> = {
      '--color-surface': '#ffffff',
      '--color-fill': '#f2f4f6',
      '--color-fill-subtle': '#f9fafb',
      '--color-ink-sub': '#4e5968',
      '--color-brand-soft': '#ebf1ff',
      '--color-up': '#c2410c',
      '--color-danger': '#c9302c',
      '--radius-section': '20px',
      '--radius-field': '10px',
      '--radius-chip': '8px',
      '--radius-tag': '6px',
    };
    for (const [k, v] of Object.entries(expected)) expect(get(k), k).toBe(v);
  });

  it('옛 이름 별칭은 선언되지 않는다', () => {
    for (const old of ['card', 'soft', 'text', 'blue-dark', 'muted-on-soft', 'blue', 'sky', 'sky-soft', 'green', 'red']) {
      expect(get(`--color-${old}`), old).toBeUndefined();
    }
  });

  const pairs: Record<string, [string, string]> = {
    'deal-sale': ['#1d44ae', '#ebf1ff'],
    'deal-jeonse': ['#0b6f68', '#e3f6f4'],
    'deal-monthly': ['#b23c0a', '#fff1e6'],
    'ptype-apt': ['#1d44ae', '#ebf1ff'],
    'ptype-offi': ['#5b3fc4', '#f1edfd'],
    'ptype-villa': ['#0b6f68', '#e3f6f4'],
    'sub-today': ['#b42318', '#fdecea'],
    'sub-d1': ['#8a5300', '#fff4d4'],
    'sub-open': ['#1d44ae', '#ebf1ff'],
    'sub-start': ['#18794e', '#e6f6ec'],
    'sub-upcoming': ['#5b3fc4', '#f1edfd'],
    'sub-closed': ['#646f7c', '#f2f4f6'],
  };

  it.each(Object.entries(pairs))('%s 쌍 값과 대비 4.5 이상', (name, [fg, bg]) => {
    expect(get(`--color-${name}`)).toBe(fg);
    expect(get(`--color-${name}-bg`)).toBe(bg);
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('muted는 bg·surface·brand-soft 위에서 4.5 이상', () => {
    const muted = get('--color-muted')!;
    for (const bg of ['--color-bg', '--color-surface', '--color-brand-soft']) {
      expect(contrast(muted, get(bg)!), bg).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('활성 테두리 색 토큰화', () => {
  it('app·components·lib에 #c3d3f7 하드코딩이 남지 않는다', () => {
    let out = '';
    try {
      out = execSync('grep -rniE "c3d3f7" app components lib', { cwd: process.cwd(), encoding: 'utf8' });
    } catch {
      out = '';
    }
    expect(out.split('\n').filter((l) => !l.startsWith('app/globals.css'))).toEqual(['']);
  });
});
