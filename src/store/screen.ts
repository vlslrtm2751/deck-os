export type Screen = 'hub' | 'term'

const SCREENS: readonly Screen[] = ['hub', 'term']

export const isScreen = (value: unknown): value is Screen =>
  SCREENS.includes(value as Screen)
