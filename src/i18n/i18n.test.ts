import { describe, expect, it } from 'vitest'
import ko from './ko.json'
import { t } from './index'

const dictionary = ko as Record<string, string>

/**
 * .tsx만 보면 statusKey처럼 core가 정하고 화면이 t(term.statusKey)로 받는 키를
 * 통째로 놓친다. 이름이 바뀔 때 가장 조용히 깨지는 게 바로 그쪽이라 .ts까지 본다.
 * 테스트 파일은 키 문자열을 단언 용도로 들고 있으니 뺀다.
 */
const sources = Object.entries(
  import.meta.glob('../**/*.{ts,tsx}', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>,
).filter(([file]) => !file.includes('.test.'))

/** 'term.*' 'hub.*' 'app.*' 모양으로 통째로 적힌 문자열. 조립되는 키는 못 본다. */
const literalKeys = (): { key: string; file: string }[] =>
  sources.flatMap(([file, source]) =>
    [...source.matchAll(/'((?:term|hub|app)\.[A-Za-z0-9_.]+)'/g)].map(
      (match) => ({ key: match[1], file }),
    ),
  )

/** 런타임에 조립되는 키 묶음. 리터럴로는 잡히지 않으니 접두사로 봐준다. */
const TEMPLATE_FAMILIES = ['hub.', 'term.folder.']

describe('i18n dictionary', () => {
  it('actually finds keys to check, in core as well as the screens', () => {
    const keys = literalKeys()
    const fromCore = keys.filter(({ file }) => file.includes('/core/'))

    expect(keys.length).toBeGreaterThan(20)
    expect(fromCore.length).toBeGreaterThan(5)
  })

  it('has an entry for every literal key the code asks for', () => {
    const missing = literalKeys()
      .filter(({ key }) => !(key in dictionary))
      .map(({ key, file }) => `${key} (${file})`)

    expect(missing).toEqual([])
  })

  it('has no entry that nothing asks for', () => {
    const used = new Set(literalKeys().map(({ key }) => key))
    const orphans = Object.keys(dictionary).filter(
      (key) =>
        !used.has(key) &&
        !TEMPLATE_FAMILIES.some((prefix) => key.startsWith(prefix)),
    )

    expect(orphans).toEqual([])
  })

  it('keeps a label for every family built at runtime', () => {
    for (const key of ['hub.msg', 'hub.box', 'term.folder.research']) {
      expect(dictionary[key]).toBeDefined()
    }
  })

  it('falls back to the key itself when one is missing', () => {
    expect(t('__nonexistent.key__')).toBe('__nonexistent.key__')
  })

  it('fills in numbered placeholders', () => {
    expect(t('term.decrypt.progress', { n: 61 })).toBe('해독 61%')
  })
})
