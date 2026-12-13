import { describe, expect, it } from 'vitest'
import {
  applyTraceCost,
  attemptSu,
  commandCosts,
  createInitialTermState,
  resolveDecryptAttempt,
  toggleSuChip,
} from './engine'

describe('term engine', () => {
  it('applies command costs to trace', () => {
    const initial = createInitialTermState()
    const next = applyTraceCost(initial, commandCosts.ls)
    expect(next.trace).toBe(19)
  })

  it('accepts ARIADNE + 61 as su credentials', () => {
    let state = createInitialTermState()
    state = toggleSuChip(state, 'ARIADNE')
    state = toggleSuChip(state, '61')
    state = attemptSu(state)
    expect(state.suAuthorized).toBe(true)
    expect(state.trace).toBe(18)
  })

  it('locks decrypt at 61 percent after five matches', () => {
    let state = createInitialTermState()
    for (let i = 0; i < 5; i += 1) {
      state = resolveDecryptAttempt(state, true)
    }
    expect(state.decrypt.progress).toBe(61)
    expect(state.decrypt.matrixLocked).toBe(true)
  })

  it('resets node runtime when trace reaches zero but keeps chips', () => {
    let state = createInitialTermState()
    state.chips = ['ARIADNE']
    state = applyTraceCost(state, 20)
    expect(state.trace).toBe(20)
    expect(state.connectionTerminated).toBe(true)
    expect(state.chips).toEqual(['ARIADNE'])
  })
})
