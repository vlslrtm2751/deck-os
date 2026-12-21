import { describe, expect, it } from 'vitest'
import ko from './ko.json'
import { t } from './index'

const dictionary = ko as Record<string, string>

// node:fs 대신 Vite의 glob을 쓴다. 앱 tsconfig에는 node 타입이 없고,
// 이 테스트만을 위해 들여올 이유도 없다.
const screenSources = import.meta.glob('../**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** t('어떤.키') 처럼 통째로 적힌 키만 모은다. 조립되는 키는 건너뛴다. */
const usedKeys = (): { key: string; file: string }[] =>
  Object.entries(screenSources).flatMap(([file, source]) =>
    [...source.matchAll(/\bt\(\s*'([^'${}]+)'/g)].map((match) => ({
      key: match[1],
      file,
    })),
  )

describe('i18n dictionary', () => {
  it('reads at least one screen to check', () => {
    expect(usedKeys().length).toBeGreaterThan(10)
  })

  it('has an entry for every literal key the screens ask for', () => {
    const missing = usedKeys()
      .filter(({ key }) => !(key in dictionary))
      .map(({ key, file }) => `${key} (${file})`)

    expect(missing).toEqual([])
  })

  it('reads the MOTH flag as a state rather than a field name', () => {
    expect(t('term.flag.moth_line_deleted')).toBe('MOTH 기록 삭제됨')
  })

  it('falls back to the key itself when one is missing', () => {
    expect(t('term.flag.moth_line_kept')).toBe('term.flag.moth_line_kept')
  })

  it('fills in numbered placeholders', () => {
    expect(t('term.decrypt.progress', { n: 61 })).toBe('해독 61%')
  })
})
