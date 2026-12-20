export type FolderKey = 'research' | 'hr' | 'sys'

export type ViewMode = 'files' | 'mail' | 'wipe' | 'decrypt'

export interface TermFlags {
  trace_clean: boolean
  moth_found: boolean
  moth_line_kept: boolean
}

export interface DecryptState {
  /** decrypt 시작 비용은 접속당 한 번만 낸다. */
  started: boolean
  matchedPairs: number
  mismatchPairs: number
  progress: number
  matrixLocked: boolean
  firstCard: number | null
  revealedCards: number[]
  matchedCards: number[]
  /** 틀린 짝이 보이는 동안에는 입력을 막는다. */
  inputLocked: boolean
}

export interface AccessLogLine {
  id: number
  text: string
  isToday: boolean
  isMothLine: boolean
}

export interface TermFile {
  id: string
  requiresSu: boolean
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
  folder: FolderKey
  selectedFile: string
  viewMode: ViewMode
  /** ls를 실행해 목록을 연 폴더. 폴더마다 처음 한 번만 비용이 든다. */
  listedFolders: FolderKey[]
  /** cat으로 본문을 연 파일. 다시 볼 때는 무료. */
  readFiles: string[]
  /** 메일함 열기 비용을 낸 접속인지. */
  mailboxOpened: boolean
  openedMails: string[]
  /** 화면에 띄울 결과 메시지의 i18n 키. 판정은 core에서만 한다. */
  statusKey: string | null
}
