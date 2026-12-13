import type { TermState } from './types'

export const TRACE_MAX = 20
const TRACE_SECONDS_PER_UNIT = 6

export const commandCosts = {
  ls: 1,
  cat: 1,
  mailOpen: 1,
  mailRead: 1,
  suSuccess: 2,
  suFailure: 4,
  decryptStart: 3,
  wipeLine: 1,
  jackIn: 0,
  logout: 0,
} as const

const decryptProgressByPairs = [0, 12, 24, 36, 48, 61]

export const createInitialTermState = (): TermState => ({
  trace: TRACE_MAX,
  chips: [],
  flags: {
    trace_clean: false,
    moth_found: false,
  },
  suAuthorized: false,
  selectedSuChips: [],
  decrypt: {
    matchedPairs: 0,
    mismatchPairs: 0,
    progress: 0,
    matrixLocked: false,
  },
  connectionTerminated: false,
  deletedLogLines: [],
  openedMails: [],
})

const resetNodeRuntime = (state: TermState): TermState => ({
  ...createInitialTermState(),
  chips: state.chips,
  flags: state.flags,
  connectionTerminated: true,
})

export const formatTraceTime = (trace: number): string => {
  const totalSeconds = Math.max(0, trace) * TRACE_SECONDS_PER_UNIT
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export const applyTraceCost = (state: TermState, cost: number): TermState => {
  if (cost <= 0) {
    return state
  }

  const nextTrace = state.trace - cost
  if (nextTrace <= 0) {
    return resetNodeRuntime(state)
  }

  return {
    ...state,
    trace: nextTrace,
    connectionTerminated: false,
  }
}

export const addChip = (state: TermState, chip: string): TermState => {
  if (state.chips.includes(chip)) {
    return state
  }

  return {
    ...state,
    chips: [...state.chips, chip],
  }
}

export const toggleSuChip = (state: TermState, chip: string): TermState => {
  if (state.selectedSuChips.includes(chip)) {
    return {
      ...state,
      selectedSuChips: state.selectedSuChips.filter((value) => value !== chip),
    }
  }

  if (state.selectedSuChips.length >= 2) {
    return state
  }

  return {
    ...state,
    selectedSuChips: [...state.selectedSuChips, chip],
  }
}

export const evaluateSuCombination = (chips: string[]): boolean => {
  if (chips.length !== 2) {
    return false
  }

  return chips.includes('ARIADNE') && chips.includes('61')
}

export const attemptSu = (state: TermState): TermState => {
  const success = evaluateSuCombination(state.selectedSuChips)
  const nextState = applyTraceCost(
    {
      ...state,
      suAuthorized: success,
      selectedSuChips: [],
    },
    success ? commandCosts.suSuccess : commandCosts.suFailure,
  )

  if (nextState.connectionTerminated) {
    return nextState
  }

  return {
    ...nextState,
    suAuthorized: success,
  }
}

export const startDecrypt = (state: TermState): TermState =>
  applyTraceCost(state, commandCosts.decryptStart)

export const resolveDecryptAttempt = (
  state: TermState,
  isMatch: boolean,
): TermState => {
  if (state.decrypt.matrixLocked) {
    return state
  }

  if (isMatch) {
    const matchedPairs = Math.min(5, state.decrypt.matchedPairs + 1)
    return {
      ...state,
      decrypt: {
        ...state.decrypt,
        matchedPairs,
        progress: decryptProgressByPairs[matchedPairs],
        matrixLocked: matchedPairs >= 5,
      },
    }
  }

  const mismatchPairs = state.decrypt.mismatchPairs + 1
  const withMismatch = {
    ...state,
    decrypt: {
      ...state.decrypt,
      mismatchPairs,
    },
  }

  if (mismatchPairs % 2 !== 0) {
    return withMismatch
  }

  return applyTraceCost(withMismatch, 1)
}

export const openMail = (state: TermState, mailId: string): TermState => {
  if (state.openedMails.includes(mailId)) {
    return state
  }

  return {
    ...state,
    openedMails: [...state.openedMails, mailId],
  }
}

export const wipeLogLine = (state: TermState, lineId: number): TermState => {
  if (state.deletedLogLines.includes(lineId)) {
    return state
  }

  const nextState = applyTraceCost(state, commandCosts.wipeLine)
  if (nextState.connectionTerminated) {
    return nextState
  }

  return {
    ...nextState,
    deletedLogLines: [...nextState.deletedLogLines, lineId],
  }
}
