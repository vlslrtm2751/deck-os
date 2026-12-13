import { useEffect, useState } from 'react'
import { t } from '../i18n'
import { HubModule } from '../modules/hub/HubModule'
import { TermModule } from '../modules/term/TermModule'
import { useGameStore } from '../store/gameStore'
import { GlitchText } from '../ui/GlitchText'
import { PhoneFrame } from '../ui/PhoneFrame'
import { Scanlines } from '../ui/Scanlines'
import styles from './App.module.css'

export const App = () => {
  const [scanlines, setScanlines] = useState(true)
  const [time, setTime] = useState(() => new Date())
  const currentScreen = useGameStore((state) => state.currentScreen)
  const setScreen = useGameStore((state) => state.setScreen)

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <PhoneFrame>
      <div className={styles.app}>
        <header className={styles.header}>
          <GlitchText>{t('app.title')}</GlitchText>
          <div>{time.toLocaleTimeString('ko-KR', { hour12: false })}</div>
        </header>

        <button
          type="button"
          className={styles.scanlineToggle}
          onClick={() => setScanlines((value) => !value)}
        >
          {t('app.scanlines')}
        </button>

        <main className={styles.main}>
          {currentScreen === 'hub' ? (
            <HubModule onOpenTerm={() => setScreen('term')} />
          ) : (
            <TermModule />
          )}
        </main>

        <Scanlines enabled={scanlines} />
      </div>
    </PhoneFrame>
  )
}
