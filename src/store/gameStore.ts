import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  addChip,
  attemptJackIn,
  attemptSu,
  clearDecryptReveal,
  clearStatus,
  clearTerminationNotice,
  createInitialTermState,
  flipDecryptCard,
  inspectLogLine,
  openWipe,
  readMail,
  runCat,
  runLs,
  runMail,
  selectFile,
  selectFolder,
  startDecrypt,
  toggleSuChip,
  wipeLogLine,
} from '../core/term/engine'
import { storage } from '../platform/storage'
import { STORE_PERSIST_VERSION, migratePersistedState } from './persist'
import type { Screen } from './screen'
import type {
  AccessLogLine,
  FolderKey,
  TermFile,
  TermState,
} from '../core/term/types'

export type { Screen }

interface GameStore {
  currentScreen: Screen
  term: TermState
  setScreen: (screen: Screen) => void
  selectFolder: (folder: FolderKey) => void
  selectFile: (fileId: string) => void
  runLs: () => void
  runCat: (file?: TermFile) => void
  runMail: () => void
  readMail: (mailId: string) => void
  addChip: (chip: string) => void
  toggleSuChip: (chip: string) => void
  attemptSu: () => void
  startDecrypt: () => void
  flipDecryptCard: (cardIndex: number, cardPairIds: readonly number[]) => void
  clearDecryptReveal: () => void
  attemptJackIn: () => void
  openWipe: (logFileId: string) => void
  inspectLogLine: (line: AccessLogLine) => void
  wipeLogLine: (lineId: number, accessLog: readonly AccessLogLine[]) => void
  clearStatus: () => void
  clearTerminationNotice: () => void
  resetForNode: () => void
}

/** 모든 판정은 core에 있다. 스토어는 상태를 갈아끼우기만 한다. */
export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      currentScreen: 'hub',
      term: createInitialTermState(),
      // TERM에 다시 들어가는 건 새 접속이다. 지난 접속의 종료 배너를 들고
      // 들어가지 않는다.
      setScreen: (screen) =>
        set((state) => ({
          currentScreen: screen,
          term:
            screen === 'term' ? clearTerminationNotice(state.term) : state.term,
        })),
      selectFolder: (folder) =>
        set((state) => ({ term: selectFolder(state.term, folder) })),
      selectFile: (fileId) =>
        set((state) => ({ term: selectFile(state.term, fileId) })),
      runLs: () => set((state) => ({ term: runLs(state.term) })),
      runCat: (file) => set((state) => ({ term: runCat(state.term, file) })),
      runMail: () => set((state) => ({ term: runMail(state.term) })),
      readMail: (mailId) =>
        set((state) => ({ term: readMail(state.term, mailId) })),
      addChip: (chip) => set((state) => ({ term: addChip(state.term, chip) })),
      toggleSuChip: (chip) =>
        set((state) => ({ term: toggleSuChip(state.term, chip) })),
      attemptSu: () => set((state) => ({ term: attemptSu(state.term) })),
      startDecrypt: () => set((state) => ({ term: startDecrypt(state.term) })),
      flipDecryptCard: (cardIndex, cardPairIds) =>
        set((state) => ({
          term: flipDecryptCard(state.term, cardIndex, cardPairIds),
        })),
      clearDecryptReveal: () =>
        set((state) => ({ term: clearDecryptReveal(state.term) })),
      attemptJackIn: () =>
        set((state) => ({ term: attemptJackIn(state.term) })),
      openWipe: (logFileId) =>
        set((state) => ({ term: openWipe(state.term, logFileId) })),
      inspectLogLine: (line) =>
        set((state) => ({ term: inspectLogLine(state.term, line) })),
      wipeLogLine: (lineId, accessLog) =>
        set((state) => ({
          term: wipeLogLine(state.term, lineId, accessLog),
        })),
      clearStatus: () => set((state) => ({ term: clearStatus(state.term) })),
      clearTerminationNotice: () =>
        set((state) => ({ term: clearTerminationNotice(state.term) })),
      resetForNode: () =>
        set((state) => ({
          term: {
            ...createInitialTermState(),
            chips: state.term.chips,
            flags: state.term.flags,
          },
        })),
    }),
    {
      name: 'deck-os-store',
      storage: createJSONStorage(() => storage),
      version: STORE_PERSIST_VERSION,
      // 옛 저장본은 term 필드가 모자라 그대로 쓰면 TERM에서 터진다.
      // zustand가 넘겨주는 저장 버전을 그대로 넘겨 단계를 밟게 한다.
      migrate: (persisted, version) =>
        migratePersistedState(persisted, version),
      // 종료 안내는 그 접속에서만 뜻이 있다. 저장해 두면 새로고침한 뒤
      // 가득 찬 추적 옆에 남는다.
      partialize: (state) => ({
        currentScreen: state.currentScreen,
        term: { ...state.term, connectionTerminated: false },
      }),
    },
  ),
)
