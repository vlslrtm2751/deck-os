import { describe, expect, it } from 'vitest'
import { createInitialTermState } from '../core/term/engine'
import { isTermState } from '../core/term/migrate'
import {
  STORE_PERSIST_VERSION,
  migratePersistedState,
  migrationSteps,
} from './persist'

const version0Slice = {
  currentScreen: 'term',
  term: {
    trace: 14,
    chips: ['ARIADNE', '61'],
    flags: { trace_clean: true, moth_found: true },
    suAuthorized: true,
    decrypt: { matchedPairs: 3, progress: 36, matrixLocked: false },
    deletedLogLines: [1, 2],
    openedMails: ['0411_한유리_개인'],
  },
}

describe('migratePersistedState', () => {
  it('salvages chips and flags out of a version 0 save', () => {
    const migrated = migratePersistedState(version0Slice, 0)

    expect(migrated.currentScreen).toBe('term')
    expect(migrated.term.chips).toEqual(['ARIADNE', '61'])
    expect(migrated.term.flags.trace_clean).toBe(true)
    expect(migrated.term.flags.moth_line_kept).toBe(true)
    expect(migrated.term.listedFolders).toEqual([])
    expect(isTermState(migrated.term)).toBe(true)
  })

  it('keeps a term a migration step already repaired', () => {
    const complete = {
      ...createInitialTermState(),
      chips: ['ARIADNE'],
      readFiles: ['staff_roster.db'],
      trace: 9,
    }

    const migrated = migratePersistedState(
      { currentScreen: 'term', term: complete },
      STORE_PERSIST_VERSION,
    )

    // 단계가 온전히 살려 놓은 상태를 다시 깎지 않는다.
    expect(migrated.term.readFiles).toEqual(['staff_roster.db'])
    expect(migrated.term.trace).toBe(9)
  })

  it('has a migration step for every version below the current one', () => {
    const missing = []
    for (let from = 0; from < STORE_PERSIST_VERSION; from += 1) {
      if (!migrationSteps[from]) {
        missing.push(from)
      }
    }

    // 버전만 올리고 단계를 빠뜨리면 멀쩡한 저장본이 조용히 깎인다.
    expect(missing).toEqual([])
  })

  it('falls back to a safe node for a version from the future', () => {
    const migrated = migratePersistedState(
      { currentScreen: 'term', term: { nonsense: true } },
      STORE_PERSIST_VERSION + 1,
    )

    expect(isTermState(migrated.term)).toBe(true)
    expect(migrated.term).toEqual(createInitialTermState())
  })

  it('rejects a currentScreen that is not a screen', () => {
    for (const bad of ['deck', '', 42, null, undefined]) {
      expect(
        migratePersistedState({ currentScreen: bad }, 0).currentScreen,
      ).toBe('hub')
    }
  })

  it('keeps a valid currentScreen', () => {
    expect(
      migratePersistedState({ currentScreen: 'term' }, 0).currentScreen,
    ).toBe('term')
    expect(
      migratePersistedState({ currentScreen: 'hub' }, 0).currentScreen,
    ).toBe('hub')
  })

  it('always returns something the screen can render', () => {
    for (const broken of [undefined, null, 'save', 7, [], { term: [] }]) {
      const migrated = migratePersistedState(broken, 0)
      expect(isTermState(migrated.term)).toBe(true)
      expect(() =>
        migrated.term.listedFolders.includes('research'),
      ).not.toThrow()
    }
  })
})
