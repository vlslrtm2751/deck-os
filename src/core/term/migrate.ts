import { createInitialTermState } from './engine'
import type { TermFlags, TermState } from './types'

/**
 * 저장 데이터 버전. 필드를 늘리거나 뜻을 바꿀 때마다 올리고
 * migrateTermState가 옛 저장본을 받아 줄 수 있는지 확인한다.
 */
export const TERM_PERSIST_VERSION = 1

/** 배열은 제외한다. 배열이 통과하면 부분 복원 분기를 잘못 타게 된다. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// 칩은 중복이 없어야 한다. 평소에는 addChip이 막지만 저장본은 그 길을 거치지
// 않으므로 여기서 한 번 더 거른다.
const migrateChips = (value: unknown): string[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter((chip): chip is string => typeof chip === 'string'),
        ),
      ]
    : []

const migrateFlags = (value: unknown, fallback: TermFlags): TermFlags => {
  if (!isRecord(value)) {
    return fallback
  }

  const pick = (key: keyof TermFlags): boolean =>
    typeof value[key] === 'boolean' ? value[key] : fallback[key]

  return {
    trace_clean: pick('trace_clean'),
    moth_found: pick('moth_found'),
    moth_line_kept: pick('moth_line_kept'),
  }
}

/**
 * version 0 저장본에는 listedFolders·readFiles 같은 필드가 아예 없다.
 * 그대로 불러오면 TERM을 여는 순간 undefined.includes로 앱이 멈춘다.
 *
 * 진행 상황 중 의미가 남는 것은 칩과 플래그뿐이라 그 둘만 건져 오고,
 * 나머지는 새 접속 기본값으로 채운다. 플래그는 새로 생긴 항목의
 * 기본값과 합쳐 빠진 자리가 없게 한다.
 */
const TERM_ARRAY_FIELDS = [
  'chips',
  'selectedSuChips',
  'deletedLogLines',
  'listedFolders',
  'readFiles',
  'openedMails',
] as const

/**
 * 화면에 그대로 내줘도 되는 모양인지 본다. 크래시를 냈던 건 배열 자리가
 * undefined인 경우라 그 자리들을 집중해서 확인한다.
 */
export const isTermState = (value: unknown): value is TermState => {
  if (!isRecord(value)) {
    return false
  }

  if (!TERM_ARRAY_FIELDS.every((field) => Array.isArray(value[field]))) {
    return false
  }

  if (!isRecord(value.flags) || !isRecord(value.decrypt)) {
    return false
  }

  return (
    Array.isArray(value.decrypt.revealedCards) &&
    Array.isArray(value.decrypt.matchedCards) &&
    typeof value.trace === 'number' &&
    typeof value.viewMode === 'string'
  )
}

export const migrateTermState = (value: unknown): TermState => {
  const fresh = createInitialTermState()

  if (!isRecord(value)) {
    return fresh
  }

  return {
    ...fresh,
    chips: migrateChips(value.chips),
    flags: migrateFlags(value.flags, fresh.flags),
  }
}
