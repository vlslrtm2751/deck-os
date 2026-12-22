import { isRecord, isTermState, migrateTermState } from '../core/term/migrate'
import type { TermState } from '../core/term/types'
import { isScreen, type Screen } from './screen'

/**
 * 저장 슬라이스 전체(currentScreen + term)의 버전.
 * 올릴 때는 migrationSteps에 그 버전에서 올라오는 단계를 반드시 같이 넣는다.
 * 빠뜨리면 persist.test.ts가 잡는다.
 */
export const STORE_PERSIST_VERSION = 1

export interface PersistedGameState {
  currentScreen: Screen
  term: TermState
}

interface SavedSlice {
  currentScreen?: unknown
  term?: unknown
}

/** 버전 n에서 n+1로 올리는 단계. */
type MigrationStep = (saved: SavedSlice) => SavedSlice

/**
 * 모양을 믿을 수 없을 때의 마지막 수단. 의미가 남는 칩과 플래그만 건지고
 * 나머지는 새 접속 기본값으로 돌린다.
 */
const salvage = (saved: SavedSlice): SavedSlice => ({
  ...saved,
  term: migrateTermState(saved.term),
})

export const migrationSteps: Record<number, MigrationStep> = {
  // 0 -> 1: term에 listedFolders·readFiles 등이 생겨 옛 모양을 그대로 쓸 수 없다.
  0: salvage,
}

/**
 * zustand는 저장본의 version이 현재와 다를 때만 이 함수를 부르면서 그 version을
 * 함께 넘긴다. 단계를 하나씩 밟아 올라가고, 밟을 단계가 없거나(미래 버전에서
 * 되돌려 설치한 경우 등) 결과 모양이 성하지 않으면 칩과 플래그만 건진다.
 *
 * 단계가 온전한 term을 만들어 냈다면 그대로 둔다. 여기서 무조건 다시 깎으면
 * 앞으로 추가될 단계가 아무리 잘 살려 놔도 소용이 없다.
 */
export const migratePersistedState = (
  persisted: unknown,
  version: number,
): PersistedGameState => {
  let saved: SavedSlice = isRecord(persisted) ? persisted : {}

  if (version > STORE_PERSIST_VERSION || version < 0) {
    saved = salvage(saved)
  } else {
    for (let from = version; from < STORE_PERSIST_VERSION; from += 1) {
      const step = migrationSteps[from]
      saved = step ? step(saved) : salvage(saved)
    }
  }

  return {
    currentScreen: isScreen(saved.currentScreen) ? saved.currentScreen : 'hub',
    term: isTermState(saved.term) ? saved.term : migrateTermState(saved.term),
  }
}
