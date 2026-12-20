import styles from './Scanlines.module.css'

interface ScanlinesProps {
  enabled: boolean
}

export const Scanlines = ({ enabled }: ScanlinesProps) =>
  enabled ? <div className={styles.scanlines} aria-hidden="true" /> : null
