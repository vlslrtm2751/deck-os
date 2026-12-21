import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  addChip,
  attemptJackIn,
  attemptSu,
  clearDecryptReveal,
  clearStatus,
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
import { TERM_PERSIST_VERSION, migrateTermState } from '../core/term/migrate'
import type {
  AccessLogLine,
  FolderKey,
  TermFile,
  TermState,
} from '../core/term/types'
import { storage } from '../platform/storage'

export type Screen = 'hub' | 'term'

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

interface SavedShape {
  currentScreen?: unknown
  term?: unknown
}

const isSavedShape = (value: unknown): value is SavedShape =>
  typeof value === 'object' && value !== null

/** 모든 판정은 core에 있다. 스토어는 상태를 갈아끼우기만 한다. */
export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      currentScreen: 'hub',
      term: createInitialTermState(),
      setScreen: (screen) => set({ currentScreen: screen }),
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
        set((state) => ({
          term: { ...state.term, connectionTerminated: false },
        })),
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
      version: TERM_PERSIST_VERSION,
      // 옛 저장본은 term 필드가 모자라 그대로 쓰면 TERM에서 터진다.
      migrate: (persisted) => {
        const saved = isSavedShape(persisted) ? persisted : {}
        return {
          currentScreen: saved.currentScreen === 'term' ? 'term' : 'hub',
          term: migrateTermState(saved.term),
        }
      },
      partialize: (state) => ({
        currentScreen: state.currentScreen,
        term: state.term,
      }),
    },
  ),
)
