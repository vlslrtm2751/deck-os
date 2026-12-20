import type { ChipWord } from './schema'

export interface BodySegment {
  text: string
  /** 값이 있으면 탭해서 얻을 수 있는 단서 칩. */
  chip?: string
}

/**
 * 본문을 강조 단어 기준으로 쪼갠다. 단서 칩은 본문 아래 버튼이 아니라
 * 본문 속 단어를 탭해서 얻는다.
 *
 * 긴 단어부터 찾아 "2070.11"이 "2070"에 먼저 먹히지 않게 한다.
 */
export const splitBodyByChipWords = (
  body: string,
  chipWords: readonly ChipWord[],
): BodySegment[] => {
  const words = [...chipWords].sort((a, b) => b.word.length - a.word.length)
  const segments: BodySegment[] = []
  let plainStart = 0
  let cursor = 0

  const pushPlain = (end: number) => {
    if (end > plainStart) {
      segments.push({ text: body.slice(plainStart, end) })
    }
  }

  while (cursor < body.length) {
    const hit = words.find((entry) => body.startsWith(entry.word, cursor))

    if (!hit) {
      cursor += 1
      continue
    }

    pushPlain(cursor)
    segments.push({ text: hit.word, chip: hit.chip })
    cursor += hit.word.length
    plainStart = cursor
  }

  pushPlain(body.length)

  return segments
}
