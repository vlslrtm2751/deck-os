import { describe, expect, it } from 'vitest'
import { splitBodyByChipWords } from './body'
import { node7Content } from './node7'

describe('splitBodyByChipWords', () => {
  it('keeps the body intact when nothing is highlighted', () => {
    const segments = splitBodyByChipWords('냉각기 소음 점검 공지', [])

    expect(segments).toEqual([{ text: '냉각기 소음 점검 공지' }])
  })

  it('marks highlighted words and leaves the rest as plain text', () => {
    const segments = splitBodyByChipWords('서명: 한유리 · ARIADNE팀', [
      { word: 'ARIADNE팀', chip: 'ARIADNE' },
    ])

    expect(segments).toEqual([
      { text: '서명: 한유리 · ' },
      { text: 'ARIADNE팀', chip: 'ARIADNE' },
    ])
  })

  it('prefers the longer word so 2070.11 is not eaten by 2070', () => {
    const segments = splitBodyByChipWords('한유리 2061 입사 / 2070.11 해지', [
      { word: '2061', chip: '61' },
      { word: '2070.11', chip: '2070' },
    ])

    expect(segments).toEqual([
      { text: '한유리 ' },
      { text: '2061', chip: '61' },
      { text: ' 입사 / ' },
      { text: '2070.11', chip: '2070' },
      { text: ' 해지' },
    ])
  })

  it('rebuilds the original body from its segments', () => {
    const body = '발신 2071.04.11 · 입사 10주년 휴가 신청합니다.'
    const segments = splitBodyByChipWords(body, [
      { word: '입사 10주년', chip: '61' },
    ])

    expect(segments.map((segment) => segment.text).join('')).toBe(body)
  })
})

describe('node7 chip words', () => {
  const files = [
    ...node7Content.mail,
    ...node7Content.research,
    ...node7Content.hr,
    ...node7Content.sys.files,
  ]

  it('only highlights words that actually appear in their body', () => {
    const missing = files.flatMap((file) =>
      file.chipWords
        .filter((entry) => !file.body.includes(entry.word))
        .map((entry) => `${file.id}: ${entry.word}`),
    )

    expect(missing).toEqual([])
  })

  it('offers ARIADNE and 61 plus the wrong chips MIRO and 2070', () => {
    const chips = files.flatMap((file) =>
      file.chipWords.map((entry) => entry.chip),
    )

    expect(chips).toContain('ARIADNE')
    expect(chips).toContain('61')
    expect(chips).toContain('MIRO')
    expect(chips).toContain('2070')
  })

  it('dates the 0411 mail so 입사 10주년 resolves to 61', () => {
    const mail = node7Content.mail.find((entry) => entry.id.startsWith('0411'))

    expect(mail?.body).toContain('2071.04.11')
    expect(mail?.chipWords).toContainEqual({ word: '입사 10주년', chip: '61' })
  })
})
