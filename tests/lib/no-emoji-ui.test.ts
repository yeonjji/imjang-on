import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = process.cwd()
const SCAN_DIRS = ['app', 'components']
const SKIP_DIRS = new Set(['node_modules', '.next', '.omc'])
const ALLOWED_SYMBOLS = /[©®™↔↗]/g
const EMOJI = /\p{Extended_Pictographic}/u
const BOARD_DETAIL_CTA = 'app/(public)/board/[id]/_components/board-detail-cta.tsx'

function isExcluded(relPath: string): boolean {
  if (relPath.includes('app/admin/')) return true
  if (relPath.endsWith('/opengraph-image.tsx')) return true
  if (relPath.startsWith('app/(public)/board/') && relPath !== BOARD_DETAIL_CTA) return true
  return false
}

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full)
  }
}

function isCommentLine(line: string): boolean {
  const t = line.trimStart()
  return t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('{/*')
}

function findEmoji(text: string): string | null {
  const m = text.replace(ALLOWED_SYMBOLS, '').match(EMOJI)
  return m ? m[0] : null
}

describe('UI 이모지 재유입 가드', () => {
  it('탐지 함수: 이모지는 잡고 허용 기호는 통과시킨다', () => {
    expect(findEmoji('🚇 근처')).not.toBeNull()
    expect(findEmoji('원본 ↗')).toBeNull()
    expect(findEmoji('© 2026')).toBeNull()
  })

  it('app/·components/ 공개 UI 소스에 이모지가 없다', () => {
    const files: string[] = []
    for (const d of SCAN_DIRS) walk(join(ROOT, d), files)

    const hits: string[] = []
    for (const file of files) {
      const rel = relative(ROOT, file).split(sep).join('/')
      if (isExcluded(rel)) continue
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (isCommentLine(line)) return
          const found = findEmoji(line)
          if (found) hits.push(`${rel}:${i + 1}: ${found}`)
        })
    }
    expect(hits).toEqual([])
  })
})
