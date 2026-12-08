// 일회성 코드모드(PR12에서 삭제): B안 카드 radius·표면 그림자 치환.
// 사용: pnpm tsx scripts/codemod/design-b-surfaces.ts [--dry]
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SHADOW = /( ?)((?<![\w:-])(?:[\w-]+:)*)shadow-\[var\(--shadow-soft\)\]( ?)/g;
const QUOTES = `'"\``;

export interface Counts {
  radius: number;
  shadow: number;
}

function segmentAround(text: string, index: number, endIndex: number): string {
  let s = index;
  while (s > 0 && !QUOTES.includes(text[s - 1])) s--;
  let e = endIndex;
  while (e < text.length && !QUOTES.includes(text[e])) e++;
  return text.slice(s, e);
}

function hasBorder(segment: string, prefix: string): boolean {
  const esc = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\w:-])${esc}border(?:-\\d+|-[xytblr](?:-\\d+)?)?(?![\\w-])`).test(segment);
}

export function transformWithCounts(text: string): { out: string; counts: Counts } {
  const counts: Counts = { radius: 0, shadow: 0 };
  let out = text.replace(/rounded-\[22px\]|rounded-\[var\(--radius-card\)\]/g, () => {
    counts.radius++;
    return 'rounded-card';
  });
  out = out.replace(SHADOW, (m, lead: string, prefix: string, trail: string, offset: number, whole: string) => {
    counts.shadow++;
    const seg = segmentAround(whole, offset, offset + m.length);
    let rep: string;
    if (prefix === 'hover:') rep = 'hover:border-brand';
    else if (hasBorder(seg, prefix) || hasBorder(seg, '')) rep = '';
    else rep = `${prefix}border ${prefix}border-line`;
    if (rep === '') return lead && trail ? ' ' : '';
    return lead + rep + trail;
  });
  return { out, counts };
}

export function transformClassName(input: string): string {
  return transformWithCounts(input).out;
}

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (p.endsWith('.tsx')) acc.push(p);
  }
  return acc;
}

function main() {
  const dry = process.argv.includes('--dry');
  const files = ['app', 'components'].flatMap((d) => walk(d));
  let rf = 0, sf = 0, rc = 0, sc = 0;
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const { out, counts } = transformWithCounts(src);
    if (out === src) continue;
    if (counts.radius) rf++;
    if (counts.shadow) sf++;
    rc += counts.radius;
    sc += counts.shadow;
    console.log(`${f}\tradius=${counts.radius}\tshadow=${counts.shadow}`);
    if (!dry) writeFileSync(f, out);
  }
  console.log(`${dry ? '[dry] ' : ''}radius: ${rf} files / ${rc} sites; shadow: ${sf} files / ${sc} sites`);
}

if (process.argv[1]?.endsWith('design-b-surfaces.ts')) main();
