import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  addChip,
  applyTraceCost,
  attemptSu,
  commandCosts,
  createInitialTermState,
  openMail,
  resolveDecryptAttempt,
  startDecrypt,
  toggleSuChip,
  wipeLogLine,
} from '../core/term/engine'
import type { TermState } from '../core/term/types'

export type Screen = 'hub' | 'term'

interface GameStore {
  currentScreen: Screen
  term: TermState
  setScreen: (screen: Screen) => void
  runCost: (cost: number) => void
  addChip: (chip: string) => void
  toggleSuChip: (chip: string) => void
  attemptSu: () => void
  startDecrypt: () => void
  resolveDecryptAttempt: (isMatch: boolean) => void
  openMail: (mailId: string) => void
  wipeLogLine: (lineId: number) => void
  setTraceClean: (value: boolean) => void
  setMothFound: (value: boolean) => void
  clearTerminationNotice: () => void
  resetForNode: () => void
}

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      currentScreen: 'hub',
      term: createInitialTermState(),
      setScreen: (screen) => set({ currentScreen: screen }),
      runCost: (cost) =>
        set((state) => ({
          term: applyTraceCost(state.term, cost),
        })),
      addChip: (chip) =>
        set((state) => ({
          term: addChip(state.term, chip),
        })),
      toggleSuChip: (chip) =>
        set((state) => ({
          term: toggleSuChip(state.term, chip),
        })),
      attemptSu: () =>
        set((state) => ({
          term: attemptSu(state.term),
        })),
      startDecrypt: () =>
        set((state) => ({
          term: startDecrypt(state.term),
        })),
      resolveDecryptAttempt: (isMatch) =>
        set((state) => ({
          term: resolveDecryptAttempt(state.term, isMatch),
        })),
      openMail: (mailId) =>
        set((state) => ({
          term: applyTraceCost(
            openMail(state.term, mailId),
            commandCosts.mailRead,
          ),
        })),
      wipeLogLine: (lineId) =>
        set((state) => ({
          term: wipeLogLine(state.term, lineId),
        })),
      setTraceClean: (value) =>
        set((state) => ({
          term: {
            ...state.term,
            flags: {
              ...state.term.flags,
              trace_clean: value,
            },
          },
        })),
      setMothFound: (value) =>
        set((state) => ({
          term: {
            ...state.term,
            flags: {
              ...state.term.flags,
              moth_found: value,
            },
          },
        })),
      clearTerminationNotice: () =>
        set((state) => ({
          term: {
            ...state.term,
            connectionTerminated: false,
          },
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
      partialize: (state) => ({
        currentScreen: state.currentScreen,
        term: state.term,
      }),
    },
  ),
)
