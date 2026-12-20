export interface TermFlags {
  trace_clean: boolean
  moth_found: boolean
}

export interface DecryptState {
  matchedPairs: number
  mismatchPairs: number
  progress: number
  matrixLocked: boolean
}

export interface TermState {
  trace: number
  chips: string[]
  flags: TermFlags
  suAuthorized: boolean
  selectedSuChips: string[]
  decrypt: DecryptState
  connectionTerminated: boolean
  deletedLogLines: number[]
  openedMails: string[]
}
