import type { PropsWithChildren } from 'react'
import styles from './PhoneFrame.module.css'

export const PhoneFrame = ({ children }: PropsWithChildren) => (
  <div className={styles.viewport}>
    <div className={styles.device}>{children}</div>
  </div>
)
