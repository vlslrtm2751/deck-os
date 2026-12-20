import { describe, expect, it } from 'vitest'
import { formatClock24 } from './clock'

describe('formatClock24', () => {
  it('pads to HH:MM without seconds', () => {
    expect(formatClock24(new Date(2071, 3, 11, 9, 5))).toBe('09:05')
  })

  it('keeps 24-hour time instead of 오전/오후', () => {
    expect(formatClock24(new Date(2071, 3, 11, 23, 41))).toBe('23:41')
    expect(formatClock24(new Date(2071, 3, 11, 0, 0))).toBe('00:00')
  })
})
