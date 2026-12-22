import { describe, expect, it } from 'vitest'
import {
  addChip,
  applyTraceCost,
  attemptSu,
  clearDecryptReveal,
  clearTerminationNotice,
  commandCosts,
  createInitialTermState,
  flipDecryptCard,
  inspectLogLine,
  readMail,
  resolveDecryptAttempt,
  TRACE_MAX,
  runCat,
  runLs,
  runMail,
  selectFile,
  selectFolder,
  startDecrypt,
  toggleSuChip,
  wipeLogLine,
} from './engine'
import { node7Content } from './node7'
import type { AccessLogLine } from './types'

const accessLog = node7Content.sys.accessLog
const todayLineIds = accessLog
  .filter((line) => line.isToday)
  .map((line) => line.id)

const mothLine = (): AccessLogLine => {
  const line = accessLog.find((entry) => entry.isMothLine)
  if (!line) {
    throw new Error('node7 콘텐츠에 MOTH 줄이 있어야 한다')
  }
  return line
}

/** 0번과 2번이 한 짝, 1번과 3번이 다른 짝. */
const cardPairIds = [0, 1, 0, 1]

const authorized = () => ({ ...createInitialTermState(), suAuthorized: true })

describe('term engine', () => {
  it('applies command costs to trace', () => {
    const initial = createInitialTermState()
    const next = applyTraceCost(initial, commandCosts.ls)
    expect(next.trace).toBe(19)
  })

  it('accepts ARIADNE + 61 as su credentials', () => {
    let state = createInitialTermState()
    state = toggleSuChip(state, 'ARIADNE')
    state = toggleSuChip(state, '61')
    state = attemptSu(state)
    expect(state.suAuthorized).toBe(true)
    expect(state.trace).toBe(18)
  })

  it('charges 4 for a failed su and leaves the node unauthorized', () => {
    let state = createInitialTermState()
    state = toggleSuChip(state, 'MIRO')
    state = toggleSuChip(state, '2070')
    state = attemptSu(state)

    expect(state.suAuthorized).toBe(false)
    expect(state.trace).toBe(20 - commandCosts.suFailure)
    expect(state.statusKey).toBe('term.su.failure')
    expect(state.selectedSuChips).toEqual([])
  })

  it('locks decrypt at 61 percent after five matches', () => {
    let state = createInitialTermState()
    for (let i = 0; i < 5; i += 1) {
      state = resolveDecryptAttempt(state, true)
    }
    expect(state.decrypt.progress).toBe(61)
    expect(state.decrypt.matrixLocked).toBe(true)
  })

  it('resets node runtime when trace reaches zero but keeps chips', () => {
    let state = createInitialTermState()
    state.chips = ['ARIADNE']
    state = applyTraceCost(state, 20)
    expect(state.trace).toBe(20)
    expect(state.connectionTerminated).toBe(true)
    expect(state.chips).toEqual(['ARIADNE'])
  })
})

describe('ls', () => {
  it('charges once per folder and is free afterwards', () => {
    let state = createInitialTermState()

    state = runLs(state)
    expect(state.trace).toBe(19)
    expect(state.listedFolders).toEqual(['research'])

    state = runLs(state)
    expect(state.trace).toBe(19)

    state = selectFolder(state, 'hr')
    state = runLs(state)
    expect(state.trace).toBe(18)
    expect(state.listedFolders).toEqual(['research', 'hr'])

    state = selectFolder(state, 'research')
    state = runLs(state)
    expect(state.trace).toBe(18)
  })
})

describe('cat', () => {
  const file = { id: 'staff_roster.db', requiresSu: false }

  it('charges the first read and nothing on a re-read', () => {
    let state = createInitialTermState()

    state = runCat(state, file)
    expect(state.trace).toBe(19)
    expect(state.readFiles).toEqual([file.id])

    state = runCat(state, file)
    expect(state.trace).toBe(19)
    expect(state.readFiles).toEqual([file.id])
  })

  it('does not open a su-only file or charge for the attempt', () => {
    const state = runCat(createInitialTermState(), {
      id: 'ariadne.enc',
      requiresSu: true,
    })

    expect(state.trace).toBe(20)
    expect(state.readFiles).toEqual([])
    expect(state.statusKey).toBe('term.decrypt.needSu')
  })

  it('reports when nothing is selected', () => {
    const state = runCat(createInitialTermState())

    expect(state.trace).toBe(20)
    expect(state.statusKey).toBe('term.cat.needFile')
  })
})

describe('mail', () => {
  it('charges the mailbox once per connection and each mail once', () => {
    let state = createInitialTermState()

    state = runMail(state)
    expect(state.trace).toBe(19)
    expect(state.mailboxOpened).toBe(true)

    state = runMail(state)
    expect(state.trace).toBe(19)

    state = readMail(state, '0411_한유리_개인')
    expect(state.trace).toBe(18)

    state = readMail(state, '0411_한유리_개인')
    expect(state.trace).toBe(18)

    state = readMail(state, '0409_보안팀_공지')
    expect(state.trace).toBe(17)
    expect(state.openedMails).toEqual(['0411_한유리_개인', '0409_보안팀_공지'])
  })
})

describe('decrypt', () => {
  it('charges the start cost once per connection', () => {
    let state = authorized()

    state = startDecrypt(state)
    expect(state.trace).toBe(20 - commandCosts.decryptStart)
    expect(state.decrypt.started).toBe(true)
    expect(state.viewMode).toBe('decrypt')

    state = startDecrypt(state)
    expect(state.trace).toBe(20 - commandCosts.decryptStart)
  })

  it('needs su before it starts', () => {
    const state = startDecrypt(createInitialTermState())

    expect(state.trace).toBe(20)
    expect(state.decrypt.started).toBe(false)
    expect(state.statusKey).toBe('term.decrypt.needSu')
  })

  it('charges one trace for every second mismatched pair', () => {
    let state = createInitialTermState()

    state = flipDecryptCard(state, 0, cardPairIds)
    state = flipDecryptCard(state, 1, cardPairIds)
    expect(state.decrypt.mismatchPairs).toBe(1)
    expect(state.trace).toBe(20)

    state = clearDecryptReveal(state)
    state = flipDecryptCard(state, 2, cardPairIds)
    state = flipDecryptCard(state, 3, cardPairIds)
    expect(state.decrypt.mismatchPairs).toBe(2)
    expect(state.trace).toBe(19)
  })

  it('ignores taps while a mismatched pair is still showing', () => {
    let state = createInitialTermState()
    state = flipDecryptCard(state, 0, cardPairIds)
    state = flipDecryptCard(state, 1, cardPairIds)
    expect(state.decrypt.inputLocked).toBe(true)

    expect(flipDecryptCard(state, 2, cardPairIds)).toBe(state)

    state = clearDecryptReveal(state)
    expect(state.decrypt.inputLocked).toBe(false)
    expect(state.decrypt.revealedCards).toEqual([])
    expect(flipDecryptCard(state, 2, cardPairIds)).not.toBe(state)
  })

  it('keeps a matched pair face up', () => {
    let state = createInitialTermState()
    state = flipDecryptCard(state, 0, cardPairIds)
    state = flipDecryptCard(state, 2, cardPairIds)

    expect(state.decrypt.matchedPairs).toBe(1)
    expect(state.decrypt.matchedCards).toEqual([0, 2])
    expect(state.decrypt.inputLocked).toBe(false)
    expect(state.trace).toBe(20)
  })
})

describe('wipe', () => {
  it('sets trace_clean once every line from today is gone', () => {
    let state = createInitialTermState()

    todayLineIds.forEach((id, index) => {
      state = wipeLogLine(state, id, accessLog)
      const isLast = index === todayLineIds.length - 1
      expect(state.flags.trace_clean).toBe(isLast)
    })

    expect(state.trace).toBe(20 - todayLineIds.length)
    expect(state.statusKey).toBe('term.wipe.traceClean')
  })

  it('finds the memo when the MOTH line is tapped, for free', () => {
    const state = inspectLogLine(createInitialTermState(), mothLine())

    expect(state.flags.moth_found).toBe(true)
    expect(state.flags.moth_line_kept).toBe(true)
    expect(state.trace).toBe(20)
  })

  it('clears moth_line_kept when the MOTH line is deleted', () => {
    let state = createInitialTermState()
    expect(state.flags.moth_line_kept).toBe(true)

    state = wipeLogLine(state, mothLine().id, accessLog)

    expect(state.flags.moth_line_kept).toBe(false)
    expect(state.trace).toBe(20 - commandCosts.wipeLine)
  })

  it('never charges twice for the same line', () => {
    let state = createInitialTermState()
    state = wipeLogLine(state, todayLineIds[0], accessLog)
    state = wipeLogLine(state, todayLineIds[0], accessLog)

    expect(state.trace).toBe(19)
    expect(state.deletedLogLines).toEqual([todayLineIds[0]])
  })
})

describe('node reset at zero trace', () => {
  it('clears decrypt and selection but keeps chips and flags', () => {
    let state = authorized()
    state = addChip(state, 'ARIADNE')
    state = inspectLogLine(state, mothLine())
    state = runLs(state)
    state = runCat(state, { id: 'memo_0412.txt', requiresSu: false })
    state = selectFile(state, 'memo_0412.txt')
    state = runMail(state)
    state = startDecrypt(state)
    state = flipDecryptCard(state, 0, cardPairIds)

    state = applyTraceCost(state, state.trace)

    const fresh = createInitialTermState()
    expect(state.connectionTerminated).toBe(true)
    expect(state.chips).toEqual(['ARIADNE'])
    expect(state.flags.moth_found).toBe(true)
    expect(state.decrypt).toEqual(fresh.decrypt)
    expect(state.selectedFile).toBe('')
    expect(state.viewMode).toBe('files')
    expect(state.trace).toBe(fresh.trace)
  })

  it('makes a new connection pay for the same reading again', () => {
    let state = createInitialTermState()
    state = runLs(state)
    state = runMail(state)
    expect(state.listedFolders).toEqual(['research'])
    expect(state.mailboxOpened).toBe(true)

    state = applyTraceCost(state, state.trace)
    expect(state.listedFolders).toEqual([])
    expect(state.readFiles).toEqual([])
    expect(state.openedMails).toEqual([])
    expect(state.mailboxOpened).toBe(false)

    state = runLs(state)
    expect(state.trace).toBe(19)
  })
})

describe('connection terminated notice', () => {
  it('is announced once, by the banner alone', () => {
    const state = applyTraceCost(createInitialTermState(), TRACE_MAX)

    expect(state.connectionTerminated).toBe(true)
    expect(state.statusKey).toBeNull()
  })
})

describe('clearTerminationNotice', () => {
  it('drops the banner so a new connection starts clean', () => {
    const terminated = applyTraceCost(createInitialTermState(), TRACE_MAX)
    expect(terminated.connectionTerminated).toBe(true)

    const reentered = clearTerminationNotice(terminated)
    expect(reentered.connectionTerminated).toBe(false)
    expect(reentered.trace).toBe(TRACE_MAX)
  })

  it('keeps chips and flags when the notice goes', () => {
    let state = addChip(createInitialTermState(), 'ARIADNE')
    state = applyTraceCost(state, TRACE_MAX)
    state = clearTerminationNotice(state)

    expect(state.chips).toEqual(['ARIADNE'])
  })

  it('leaves a live connection untouched', () => {
    const live = createInitialTermState()
    expect(clearTerminationNotice(live)).toBe(live)
  })
})
