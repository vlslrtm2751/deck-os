import { useMemo, useState } from 'react'
import { commandCosts, formatTraceTime } from '../../core/term/engine'
import { node7Content } from '../../core/term/node7'
import { t } from '../../i18n'
import { useGameStore } from '../../store/gameStore'
import styles from './TermModule.module.css'

type FolderKey = 'mail' | 'research' | 'hr' | 'sys'
type ViewMode = 'files' | 'mail' | 'wipe' | 'decrypt'

const decryptCards = node7Content.decryptHexPairs.flatMap((hex, pairIndex) => [
  { id: pairIndex * 2, pairId: pairIndex, label: hex },
  { id: pairIndex * 2 + 1, pairId: pairIndex, label: hex },
])

export const TermModule = () => {
  const {
    term,
    runCost,
    addChip,
    toggleSuChip,
    attemptSu,
    startDecrypt,
    resolveDecryptAttempt,
    openMail,
    wipeLogLine,
    setTraceClean,
    setMothFound,
    setScreen,
  } = useGameStore()

  const [folder, setFolder] = useState<FolderKey>('mail')
  const [selectedFile, setSelectedFile] = useState<string>('')
  const [viewMode, setViewMode] = useState<ViewMode>('files')
  const [hintStep, setHintStep] = useState(0)
  const [firstCard, setFirstCard] = useState<number | null>(null)
  const [revealedCards, setRevealedCards] = useState<number[]>([])
  const [matchedCards, setMatchedCards] = useState<number[]>([])
  const [statusMessage, setStatusMessage] = useState('')

  const folderFiles = useMemo(() => {
    if (folder === 'sys') {
      return node7Content.sys.files
    }
    return node7Content[folder]
  }, [folder])

  const file = folderFiles.find((item) => item.id === selectedFile)

  const showFile = (fileId: string) => {
    setSelectedFile(fileId)
  }

  const onLs = () => runCost(commandCosts.ls)

  const onCat = () => {
    if (!file) {
      return
    }
    runCost(commandCosts.cat)
  }

  const onMail = () => {
    runCost(commandCosts.mailOpen)
    setViewMode('mail')
  }

  const onSu = () => {
    const success =
      term.selectedSuChips.length === 2 &&
      term.selectedSuChips.includes('ARIADNE') &&
      term.selectedSuChips.includes('61')
    attemptSu()
    setStatusMessage(success ? t('term.su.success') : t('term.su.failure'))
  }

  const onDecrypt = () => {
    if (!term.suAuthorized) {
      return
    }

    startDecrypt()
    setViewMode('decrypt')
  }

  const onWipe = () => {
    if (selectedFile !== 'access.log') {
      return
    }

    setViewMode('wipe')
  }

  const onLogout = () => {
    setScreen('hub')
  }

  const onJackIn = () => {
    if (term.decrypt.matrixLocked) {
      setStatusMessage(t('term.decrypt.locked'))
    }
  }

  const onMailOpen = (mailId: string) => {
    openMail(mailId)
    showFile(mailId)
  }

  const onPickChip = (chip: string) => {
    addChip(chip)
  }

  const onDecryptCard = (cardIndex: number) => {
    if (term.decrypt.matrixLocked || matchedCards.includes(cardIndex)) {
      return
    }

    if (firstCard === null) {
      setFirstCard(cardIndex)
      setRevealedCards([cardIndex])
      return
    }

    if (firstCard === cardIndex) {
      return
    }

    const first = decryptCards[firstCard]
    const second = decryptCards[cardIndex]
    const isMatch = first.pairId === second.pairId

    setRevealedCards([firstCard, cardIndex])
    resolveDecryptAttempt(isMatch)

    if (isMatch) {
      setMatchedCards((prev) => [...prev, firstCard, cardIndex])
    }

    setTimeout(() => {
      setRevealedCards([])
      setFirstCard(null)
    }, 350)
  }

  const onDeleteLog = (
    lineId: number,
    isToday: boolean,
    isMothLine: boolean,
  ) => {
    if (isToday) {
      wipeLogLine(lineId)
      const remainingToday = node7Content.sys.accessLog.filter(
        (line) =>
          line.isToday &&
          !term.deletedLogLines.includes(line.id) &&
          line.id !== lineId,
      )
      if (remainingToday.length === 0) {
        setTraceClean(true)
      }
    }

    if (isMothLine) {
      setMothFound(true)
    }
  }

  return (
    <div className={styles.term}>
      <header className={styles.header}>
        <strong>{t('term.title')}</strong>
        <span>
          {t('term.trace')} {formatTraceTime(term.trace)}
        </span>
      </header>

      {term.connectionTerminated && (
        <p className={styles.alert}>{t('term.connectionTerminated')}</p>
      )}
      {statusMessage && <p className={styles.alert}>{statusMessage}</p>}

      <section className={styles.row}>
        <div>
          <h3>{t('term.pickFolder')}</h3>
          <div className={styles.list}>
            {(['mail', 'research', 'hr', 'sys'] as FolderKey[]).map((item) => (
              <button
                type="button"
                key={item}
                className={folder === item ? styles.active : ''}
                onClick={() => {
                  setFolder(item)
                  setSelectedFile('')
                  setViewMode('files')
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3>{t('term.pickFile')}</h3>
          <div className={styles.list}>
            {folderFiles.map((entry) => (
              <button
                type="button"
                key={entry.id}
                className={selectedFile === entry.id ? styles.active : ''}
                onClick={() => showFile(entry.id)}
              >
                {entry.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      {viewMode === 'mail' && (
        <section className={styles.panel}>
          {node7Content.mail.map((mail) => (
            <button
              type="button"
              key={mail.id}
              onClick={() => onMailOpen(mail.id)}
            >
              {mail.title}
            </button>
          ))}
        </section>
      )}

      {viewMode === 'wipe' && (
        <section className={styles.panel}>
          {node7Content.sys.accessLog.map((line) => (
            <button
              type="button"
              key={line.id}
              className={
                term.deletedLogLines.includes(line.id) ? styles.deleted : ''
              }
              onClick={() =>
                onDeleteLog(line.id, line.isToday, line.isMothLine)
              }
            >
              {line.text}
            </button>
          ))}
          {term.flags.moth_found && <p>{node7Content.sys.mothMemo}</p>}
        </section>
      )}

      {viewMode === 'decrypt' && (
        <section className={styles.decrypt}>
          <p>{term.decrypt.progress}%</p>
          <div className={styles.cards}>
            {decryptCards.map((card, index) => {
              const open =
                revealedCards.includes(index) || matchedCards.includes(index)
              return (
                <button
                  type="button"
                  key={card.id}
                  className={styles.card}
                  onClick={() => onDecryptCard(index)}
                >
                  {open ? card.label : '##'}
                </button>
              )
            })}
          </div>
          {term.decrypt.matrixLocked && <p>{t('term.decrypt.locked')}</p>}
        </section>
      )}

      {file && viewMode !== 'wipe' && viewMode !== 'decrypt' && (
        <section className={styles.panel}>
          {file.requiresSu && !term.suAuthorized ? (
            <p>{t('term.decrypt.needSu')}</p>
          ) : (
            <>
              <p>{file.body}</p>
              {file.chips.length > 0 && (
                <div className={styles.list}>
                  {file.chips.map((chip) => (
                    <button
                      type="button"
                      key={chip}
                      onClick={() => onPickChip(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}

      <section className={styles.meta}>
        <div>
          <h3>{t('term.chips')}</h3>
          <div className={styles.list}>
            {term.chips.map((chip) => (
              <button
                type="button"
                key={chip}
                className={
                  term.selectedSuChips.includes(chip) ? styles.active : ''
                }
                onClick={() => toggleSuChip(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3>{t('term.flags')}</h3>
          <ul>
            {term.flags.trace_clean && <li>{t('term.flag.trace_clean')}</li>}
            {term.flags.moth_found && <li>{t('term.flag.moth_found')}</li>}
          </ul>
        </div>

        <div>
          <h3>{t('term.hint')}</h3>
          <p>{hintStep > 0 ? node7Content.hints[hintStep - 1] : '-'}</p>
          <button
            type="button"
            onClick={() =>
              setHintStep((prev) =>
                prev < node7Content.hints.length ? prev + 1 : prev,
              )
            }
          >
            {t('term.hint.next')}
          </button>
        </div>
      </section>

      <footer className={styles.commands}>
        <button type="button" onClick={onLs}>
          {t('term.command.ls')}
        </button>
        <button type="button" onClick={onCat}>
          {t('term.command.cat')}
        </button>
        <button type="button" onClick={onMail}>
          {t('term.command.mail')}
        </button>
        <button type="button" onClick={onSu}>
          {t('term.command.su')}
        </button>
        <button type="button" onClick={onDecrypt}>
          {t('term.command.decrypt')}
        </button>
        <button type="button" onClick={onWipe}>
          {t('term.command.wipe')}
        </button>
        <button
          type="button"
          className={term.decrypt.matrixLocked ? styles.active : ''}
          onClick={onJackIn}
        >
          {t('term.command.jackIn')}
        </button>
        <button type="button" onClick={onLogout}>
          {t('term.command.logout')}
        </button>
      </footer>
    </div>
  )
}
