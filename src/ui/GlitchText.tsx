import type { PropsWithChildren } from 'react'
import styles from './GlitchText.module.css'

export const GlitchText = ({ children }: PropsWithChildren) => (
  <span className={styles.glitch} data-text={children}>
    {children}
  </span>
)
