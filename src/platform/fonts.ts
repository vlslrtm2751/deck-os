const FONT_FAMILIES = [
  'VT323',
  'Nanum Gothic Coding',
  'IBM Plex Sans KR',
] as const

// 서브셋 CSS는 unicode-range로 쪼개져 있어서, 실제로 그려지는 글자에 해당하는
// 조각만 내려온다. 기동 시 라틴/한글 샘플을 함께 요청해 두면 화면을 옮겨 다녀도
// 폰트가 바뀌어 보이지 않는다.
const SAMPLE_TEXT = 'DECK//OS 노드 접속 0123'

export const preloadFonts = (): Promise<void> => {
  if (typeof document === 'undefined' || !document.fonts) {
    return Promise.resolve()
  }

  const requests = FONT_FAMILIES.map((family) =>
    document.fonts.load(`400 16px "${family}"`, SAMPLE_TEXT).catch(() => []),
  )

  return Promise.all(requests).then(() => undefined)
}
