import { describe, expect, it } from 'vitest'
import { createInitialTermState } from './engine'
import {
  TERM_PERSIST_VERSION,
  isRecord,
  isTermState,
  migrateTermState,
} from './migrate'

/** main 버전(version 0)이 저장하던 term 모양. */
const version0Term = {
  trace: 14,
  chips: ['ARIADNE', '61'],
  flags: {
    trace_clean: true,
    moth_found: true,
  },
  suAuthorized: true,
  selectedSuChips: ['ARIADNE'],
  decrypt: {
    matchedPairs: 3,
    mismatchPairs: 2,
    progress: 36,
    matrixLocked: false,
  },
  connectionTerminated: false,
  deletedLogLines: [1, 2],
  openedMails: ['0411_한유리_개인'],
}

describe('migrateTermState', () => {
  it('fills in the fields a version 0 save never had', () => {
    const migrated = migrateTermState(version0Term)
    const fresh = createInitialTermState()

    expect(migrated.listedFolders).toEqual([])
    expect(migrated.readFiles).toEqual([])
    expect(migrated.openedMails).toEqual([])
    expect(migrated.mailboxOpened).toBe(false)
    expect(migrated.selectedFile).toBe('')
    expect(migrated.viewMode).toBe('files')
    expect(migrated.statusKey).toBeNull()
    expect(migrated.decrypt).toEqual(fresh.decrypt)
  })

  it('survives the reads that used to crash on an old save', () => {
    const migrated = migrateTermState(version0Term)

    // TERM을 여는 순간 돌던 접근들. 예전에는 여기서 undefined.includes로 멈췄다.
    expect(() => {
      migrated.listedFolders.includes('research')
      migrated.readFiles.includes('staff_roster.db')
      migrated.openedMails.includes('0411_한유리_개인')
      migrated.deletedLogLines.includes(1)
      migrated.decrypt.revealedCards.includes(0)
      migrated.decrypt.matchedCards.includes(0)
    }).not.toThrow()
  })

  it('keeps chips and flags, and starts the node fresh otherwise', () => {
    const migrated = migrateTermState(version0Term)

    expect(migrated.chips).toEqual(['ARIADNE', '61'])
    expect(migrated.flags.trace_clean).toBe(true)
    expect(migrated.flags.moth_found).toBe(true)
    expect(migrated.trace).toBe(createInitialTermState().trace)
    expect(migrated.suAuthorized).toBe(false)
    expect(migrated.selectedSuChips).toEqual([])
    expect(migrated.deletedLogLines).toEqual([])
  })

  it('defaults flags that did not exist in version 0', () => {
    const migrated = migrateTermState(version0Term)

    expect(migrated.flags.moth_line_kept).toBe(true)
  })

  it('keeps a flag the save already carried', () => {
    const migrated = migrateTermState({
      ...version0Term,
      flags: { ...version0Term.flags, moth_line_kept: false },
    })

    expect(migrated.flags.moth_line_kept).toBe(false)
  })

  it('falls back to a fresh node for anything unreadable', () => {
    const fresh = createInitialTermState()

    for (const broken of [undefined, null, 'term', 42, []]) {
      expect(migrateTermState(broken)).toEqual(fresh)
    }
  })

  it('drops chips and flags that are not the right type', () => {
    const migrated = migrateTermState({
      chips: ['ARIADNE', 7, null, '61'],
      flags: { trace_clean: 'yes', moth_found: true },
    })

    expect(migrated.chips).toEqual(['ARIADNE', '61'])
    expect(migrated.flags.trace_clean).toBe(false)
    expect(migrated.flags.moth_found).toBe(true)
  })

  it('drops duplicate chips a save should never have held', () => {
    // 평소에는 addChip이 막지만 저장본은 그 길을 거치지 않는다. 중복이 남으면
    // 칩 목록이 같은 key로 두 번 그려지고 하나를 눌러도 둘 다 반응한다.
    const migrated = migrateTermState({ chips: ['ARIADNE', 'ARIADNE', '61'] })

    expect(migrated.chips).toEqual(['ARIADNE', '61'])
  })

  it('treats an array as unreadable rather than a partial save', () => {
    // isRecord가 배열을 통과시키면 부분 복원 분기를 잘못 타고,
    // 결과가 우연히 같아 테스트가 운으로 통과하게 된다.
    expect(isRecord([])).toBe(false)
    expect(isRecord({})).toBe(true)
    expect(isRecord(null)).toBe(false)
  })

  it('knows a complete term from a half-built one', () => {
    expect(isTermState(createInitialTermState())).toBe(true)
    expect(isTermState(version0Term)).toBe(false)
    expect(isTermState({})).toBe(false)
    expect(isTermState(null)).toBe(false)
  })

  it('is on version 1', () => {
    expect(TERM_PERSIST_VERSION).toBe(1)
  })
})
