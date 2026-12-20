import { createSeededRng } from '../rng'

export interface DecryptCard {
  id: number
  pairId: number
  label: string
}

/**
 * 짝 맞추기 카드를 만든다. 같은 짝이 나란히 붙어 있으면 틀릴 일이 없으므로
 * 고정 시드로 섞는다. 시드가 같으면 배치도 같다.
 */
export const buildDecryptCards = (
  hexPairs: readonly string[],
  seed: number,
): DecryptCard[] => {
  const cards: DecryptCard[] = hexPairs.flatMap((label, pairId) => [
    { id: pairId * 2, pairId, label },
    { id: pairId * 2 + 1, pairId, label },
  ])

  const rng = createSeededRng(seed)
  for (let index = cards.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1))
    const held = cards[index]
    cards[index] = cards[swap]
    cards[swap] = held
  }

  return cards
}
