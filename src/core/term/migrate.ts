import { createInitialTermState } from './engine'
import type { TermFlags, TermState } from './types'

/**
 * 저장 데이터 버전. 필드를 늘리거나 뜻을 바꿀 때마다 올리고
 * migrateTermState가 옛 저장본을 받아 줄 수 있는지 확인한다.
 */
export const TERM_PERSIST_VERSION = 1

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const migrateChips = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((chip): chip is string => typeof chip === 'string')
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
