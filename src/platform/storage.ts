/**
 * 영속 저장소에 닿는 유일한 지점. platform 밖에서는 localStorage를 직접 쓰지
 * 않는다. 프라이빗 모드나 비브라우저 환경(테스트, SSR)에서도 던지지 않는다.
 */
const getBackend = (): Storage | null => {
  try {
    if (typeof localStorage === 'undefined') {
      return null
    }
    return localStorage
  } catch {
    return null
  }
}

export const storage = {
  getItem(key: string): string | null {
    try {
      return getBackend()?.getItem(key) ?? null
    } catch {
      return null
    }
  },
  setItem(key: string, value: string): void {
    try {
      getBackend()?.setItem(key, value)
    } catch {
      // 저장에 실패해도 플레이는 이어진다.
    }
  },
  removeItem(key: string): void {
    try {
      getBackend()?.removeItem(key)
    } catch {
      // 삭제 실패는 무시한다.
    }
  },
}
