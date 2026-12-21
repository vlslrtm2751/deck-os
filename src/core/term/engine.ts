import type {
  AccessLogLine,
  DecryptState,
  FolderKey,
  TermFile,
  TermState,
} from './types'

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
  decryptMismatch: 1,
  wipeLine: 1,
  jackIn: 0,
  logout: 0,
} as const

/** 틀린 짝 2번마다 추적 1을 쓴다. */
const MISMATCHES_PER_TRACE = 2

const decryptProgressByPairs = [0, 12, 24, 36, 48, 61]

const createInitialDecryptState = (): DecryptState => ({
  started: false,
  matchedPairs: 0,
  mismatchPairs: 0,
  progress: 0,
  matrixLocked: false,
  firstCard: null,
  revealedCards: [],
  matchedCards: [],
  inputLocked: false,
})

export const createInitialTermState = (): TermState => ({
  trace: TRACE_MAX,
  chips: [],
  flags: {
    trace_clean: false,
    moth_found: false,
    moth_line_kept: true,
  },
  suAuthorized: false,
  selectedSuChips: [],
  decrypt: createInitialDecryptState(),
  connectionTerminated: false,
  deletedLogLines: [],
  folder: 'research',
  selectedFile: '',
  viewMode: 'files',
  listedFolders: [],
  readFiles: [],
  mailboxOpened: false,
  openedMails: [],
  statusKey: null,
})

/**
 * 추적이 0이 되면 접속이 끊긴다. 새 접속에서는 ls/cat/메일 기록이 모두 사라져
 * 같은 길을 다시 비용을 내고 지나가야 한다. 칩과 플래그만 남는다.
 */
const resetNodeRuntime = (state: TermState): TermState => ({
  ...createInitialTermState(),
  chips: state.chips,
  flags: state.flags,
  // 접속 종료는 connectionTerminated 배너가 알린다. statusKey에 같은 문구를
  // 넣으면 한 화면에 두 번 뜬다.
  connectionTerminated: true,
  statusKey: null,
})

const withStatus = (state: TermState, statusKey: string | null): TermState => ({
  ...state,
  statusKey,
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

export const isFolderListed = (state: TermState, folder: FolderKey): boolean =>
  state.listedFolders.includes(folder)

export const isFileRead = (state: TermState, fileId: string): boolean =>
  state.readFiles.includes(fileId)

export const isMailRead = (state: TermState, mailId: string): boolean =>
  state.openedMails.includes(mailId)

export const addChip = (state: TermState, chip: string): TermState => {
  if (state.chips.includes(chip)) {
    return state
  }

  return {
    ...state,
    chips: [...state.chips, chip],
    statusKey: 'term.chip.added',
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
    return withStatus(state, 'term.su.needChips')
  }

  return {
    ...state,
    selectedSuChips: [...state.selectedSuChips, chip],
  }
}

export const selectFolder = (
  state: TermState,
  folder: FolderKey,
): TermState => ({
  ...state,
  folder,
  selectedFile: '',
  viewMode: 'files',
  statusKey: null,
})

/** 파일을 탭하면 선택만 된다. 본문은 cat을 실행해야 보인다. */
export const selectFile = (state: TermState, fileId: string): TermState => ({
  ...state,
  selectedFile: fileId,
  viewMode: 'files',
  statusKey: null,
})

export const runLs = (state: TermState): TermState => {
  const base: TermState = { ...state, viewMode: 'files' }

  if (isFolderListed(state, state.folder)) {
    return withStatus(base, null)
  }

  const next = applyTraceCost(base, commandCosts.ls)
  if (next.connectionTerminated) {
    return next
  }

  return {
    ...next,
    listedFolders: [...next.listedFolders, state.folder],
    statusKey: null,
  }
}

export const runCat = (state: TermState, file?: TermFile): TermState => {
  if (!file) {
    return withStatus(state, 'term.cat.needFile')
  }

  if (file.requiresSu && !state.suAuthorized) {
    return withStatus(state, 'term.decrypt.needSu')
  }

  const base: TermState = { ...state, selectedFile: file.id, viewMode: 'files' }

  if (isFileRead(state, file.id)) {
    return withStatus(base, null)
  }

  const next = applyTraceCost(base, commandCosts.cat)
  if (next.connectionTerminated) {
    return next
  }

  return {
    ...next,
    readFiles: [...next.readFiles, file.id],
    statusKey: null,
  }
}

/** 메일은 mail 명령으로만 열린다. 메일함 열기는 접속당 한 번만 비용이 든다. */
export const runMail = (state: TermState): TermState => {
  const base: TermState = {
    ...state,
    viewMode: 'mail',
    selectedFile: '',
    statusKey: null,
  }

  if (state.mailboxOpened) {
    return base
  }

  const next = applyTraceCost(base, commandCosts.mailOpen)
  if (next.connectionTerminated) {
    return next
  }

  return { ...next, mailboxOpened: true }
}

export const readMail = (state: TermState, mailId: string): TermState => {
  const base: TermState = {
    ...state,
    selectedFile: mailId,
    viewMode: 'mail',
    statusKey: null,
  }

  if (isMailRead(state, mailId)) {
    return base
  }

  const next = applyTraceCost(base, commandCosts.mailRead)
  if (next.connectionTerminated) {
    return next
  }

  return { ...next, openedMails: [...next.openedMails, mailId] }
}

export const evaluateSuCombination = (chips: string[]): boolean => {
  if (chips.length !== 2) {
    return false
  }

  return chips.includes('ARIADNE') && chips.includes('61')
}

export const attemptSu = (state: TermState): TermState => {
  if (state.selectedSuChips.length !== 2) {
    return withStatus(state, 'term.su.needChips')
  }

  const success = evaluateSuCombination(state.selectedSuChips)
  const next = applyTraceCost(
    { ...state, selectedSuChips: [] },
    success ? commandCosts.suSuccess : commandCosts.suFailure,
  )

  if (next.connectionTerminated) {
    return next
  }

  return {
    ...next,
    suAuthorized: success,
    statusKey: success ? 'term.su.success' : 'term.su.failure',
  }
}

export const startDecrypt = (state: TermState): TermState => {
  if (!state.suAuthorized) {
    return withStatus(state, 'term.decrypt.needSu')
  }

  const base: TermState = { ...state, viewMode: 'decrypt', statusKey: null }

  if (state.decrypt.started) {
    return base
  }

  const next = applyTraceCost(base, commandCosts.decryptStart)
  if (next.connectionTerminated) {
    return next
  }

  return { ...next, decrypt: { ...next.decrypt, started: true } }
}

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
  const withMismatch: TermState = {
    ...state,
    decrypt: {
      ...state.decrypt,
      mismatchPairs,
    },
  }

  if (mismatchPairs % MISMATCHES_PER_TRACE !== 0) {
    return withMismatch
  }

  return applyTraceCost(withMismatch, commandCosts.decryptMismatch)
}

/**
 * 카드를 뒤집는다. cardPairIds[i]는 i번 카드가 속한 짝의 번호다.
 * 틀린 짝이 열려 있는 동안(inputLocked)에는 아무 것도 받지 않는다.
 */
export const flipDecryptCard = (
  state: TermState,
  cardIndex: number,
  cardPairIds: readonly number[],
): TermState => {
  const { decrypt } = state

  if (decrypt.matrixLocked || decrypt.inputLocked) {
    return state
  }

  if (
    decrypt.matchedCards.includes(cardIndex) ||
    decrypt.firstCard === cardIndex ||
    cardPairIds[cardIndex] === undefined
  ) {
    return state
  }

  if (decrypt.firstCard === null) {
    return {
      ...state,
      statusKey: null,
      decrypt: {
        ...decrypt,
        firstCard: cardIndex,
        revealedCards: [cardIndex],
      },
    }
  }

  const isMatch = cardPairIds[decrypt.firstCard] === cardPairIds[cardIndex]
  const pair = [decrypt.firstCard, cardIndex]
  const resolved = resolveDecryptAttempt({ ...state, statusKey: null }, isMatch)

  if (resolved.connectionTerminated) {
    return resolved
  }

  if (isMatch) {
    return {
      ...resolved,
      decrypt: {
        ...resolved.decrypt,
        firstCard: null,
        revealedCards: [],
        matchedCards: [...resolved.decrypt.matchedCards, ...pair],
        inputLocked: false,
      },
    }
  }

  return {
    ...resolved,
    decrypt: {
      ...resolved.decrypt,
      firstCard: null,
      revealedCards: pair,
      inputLocked: true,
    },
  }
}

/** 틀린 짝을 다시 덮고 입력을 연다. */
export const clearDecryptReveal = (state: TermState): TermState => ({
  ...state,
  decrypt: {
    ...state.decrypt,
    firstCard: null,
    revealedCards: [],
    inputLocked: false,
  },
})

export const openWipe = (state: TermState, logFileId: string): TermState => {
  if (state.selectedFile !== logFileId) {
    return withStatus(state, 'term.wipe.needLog')
  }

  if (!isFileRead(state, logFileId)) {
    return withStatus(state, 'term.cat.hidden')
  }

  return { ...state, viewMode: 'wipe', statusKey: null }
}

/** 줄을 탭하면 무료로 확인만 한다. MOTH 줄이면 서진의 메모가 열린다. */
export const inspectLogLine = (
  state: TermState,
  line: AccessLogLine,
): TermState => {
  if (!line.isMothLine) {
    return withStatus(state, null)
  }

  return {
    ...state,
    flags: { ...state.flags, moth_found: true },
    statusKey: 'term.wipe.moth',
  }
}

export const wipeLogLine = (
  state: TermState,
  lineId: number,
  accessLog: readonly AccessLogLine[],
): TermState => {
  if (state.deletedLogLines.includes(lineId)) {
    return state
  }

  const line = accessLog.find((entry) => entry.id === lineId)
  if (!line) {
    return state
  }

  const next = applyTraceCost(withStatus(state, null), commandCosts.wipeLine)
  if (next.connectionTerminated) {
    return next
  }

  const deletedLogLines = [...next.deletedLogLines, lineId]
  const todayLines = accessLog.filter((entry) => entry.isToday)
  const traceClean =
    next.flags.trace_clean ||
    (todayLines.length > 0 &&
      todayLines.every((entry) => deletedLogLines.includes(entry.id)))

  return {
    ...next,
    deletedLogLines,
    flags: {
      ...next.flags,
      trace_clean: traceClean,
      moth_line_kept: line.isMothLine ? false : next.flags.moth_line_kept,
    },
    statusKey:
      traceClean && !next.flags.trace_clean ? 'term.wipe.traceClean' : null,
  }
}

export const attemptJackIn = (state: TermState): TermState =>
  withStatus(
    state,
    state.decrypt.matrixLocked ? 'term.decrypt.locked' : 'term.jackIn.needKey',
  )

/**
 * 접속 종료 안내를 내린다. 끊긴 접속을 두고 떠났다가 돌아오면 추적이 가득 찬
 * 새 접속이라, 그때까지 배너가 남아 있으면 안 된다.
 */
export const clearTerminationNotice = (state: TermState): TermState =>
  state.connectionTerminated ? { ...state, connectionTerminated: false } : state

export const clearStatus = (state: TermState): TermState =>
  state.statusKey === null ? state : withStatus(state, null)
