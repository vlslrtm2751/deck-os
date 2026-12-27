import { useEffect, useState } from 'react'
import { splitBodyByChipWords } from '../../core/term/body'
import { buildDecryptCards } from '../../core/term/decrypt'
import { formatTraceTime } from '../../core/term/engine'
import { node7Content } from '../../core/term/node7'
import type { TermNodeFile } from '../../core/term/schema'
import type { FolderKey } from '../../core/term/types'
import { t } from '../../i18n'
import { useGameStore } from '../../store/gameStore'
import styles from './TermModule.module.css'

const FOLDER_KEYS: FolderKey[] = ['research', 'hr', 'sys']
const LOG_FILE_ID = 'access.log'
const DECRYPT_SEED = 7
const MISMATCH_REVEAL_MS = 700

const filesByFolder: Record<FolderKey, TermNodeFile[]> = {
  research: node7Content.research,
  hr: node7Content.hr,
  sys: node7Content.sys.files,
}

const decryptCards = buildDecryptCards(
  node7Content.decryptHexPairs,
  DECRYPT_SEED,
)
const cardPairIds = decryptCards.map((card) => card.pairId)

const accessLog = node7Content.sys.accessLog

export const TermModule = () => {
  const {
    term,
    selectFolder,
    selectFile,
    runLs,
    runCat,
    runMail,
    readMail,
    addChip,
    toggleSuChip,
    attemptSu,
    startDecrypt,
    flipDecryptCard,
    clearDecryptReveal,
    attemptJackIn,
    openWipe,
    inspectLogLine,
    wipeLogLine,
    setScreen,
  } = useGameStore()

  // 힌트 단계는 추적을 쓰지 않는 화면 보조라 컴포넌트에 둔다.
  const [hintStep, setHintStep] = useState(0)

  // 틀린 짝은 잠깐 보여 준 뒤 다시 덮는다. 그동안 입력은 core가 막는다.
  useEffect(() => {
    if (!term.decrypt.inputLocked) {
      return
    }

    const timer = setTimeout(clearDecryptReveal, MISMATCH_REVEAL_MS)
    return () => clearTimeout(timer)
  }, [term.decrypt.inputLocked, clearDecryptReveal])

  // 플래그는 올라왔을 때만 보여 준다. 칩 칸과 마찬가지로 비어 있으면
  // 제목만 남지 않도록 빈 상태 문구를 둔다.
  const raisedFlags = [
    term.flags.trace_clean && 'term.flag.trace_clean',
    term.flags.moth_found && 'term.flag.moth_found',
    !term.flags.moth_line_kept && 'term.flag.moth_line_deleted',
  ].filter((key): key is string => typeof key === 'string')

  const folderFiles = filesByFolder[term.folder]
  const folderListed = term.listedFolders.includes(term.folder)
  const selectedFolderFile = folderFiles.find(
    (entry) => entry.id === term.selectedFile,
  )
  const selectedMail = node7Content.mail.find(
    (entry) => entry.id === term.selectedFile,
  )

  const renderBody = (entry: TermNodeFile) => (
    <p className={styles.body}>
      {splitBodyByChipWords(entry.body, entry.chipWords).map(
        ({ text, chip }, index) =>
          chip ? (
            <button
              type="button"
              key={`${text}-${index}`}
              className={styles.chipWord}
              onClick={() => addChip(chip)}
            >
              {text}
            </button>
          ) : (
            <span key={`${text}-${index}`}>{text}</span>
          ),
      )}
    </p>
  )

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
      {term.statusKey && <p className={styles.alert}>{t(term.statusKey)}</p>}

      <section className={styles.row}>
        <div>
          <h3>{t('term.pickFolder')}</h3>
          <div className={styles.list}>
            {FOLDER_KEYS.map((item) => (
              <button
                type="button"
                key={item}
                className={term.folder === item ? styles.active : ''}
                onClick={() => selectFolder(item)}
              >
                {t(`term.folder.${item}`)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3>{t('term.pickFile')}</h3>
          {folderListed ? (
            <div className={styles.list}>
              {folderFiles.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  className={
                    term.selectedFile === entry.id ? styles.active : ''
                  }
                  onClick={() => selectFile(entry.id)}
                >
                  {entry.title}
                </button>
              ))}
            </div>
          ) : (
            <p className={styles.muted}>{t('term.ls.hidden')}</p>
          )}
        </div>
      </section>

      {term.viewMode === 'files' && (
        <section className={styles.panel}>
          <h3>{t('term.body')}</h3>
          {!selectedFolderFile && (
            <p className={styles.muted}>{t('term.cat.needFile')}</p>
          )}
          {selectedFolderFile &&
            (term.readFiles.includes(selectedFolderFile.id) ? (
              renderBody(selectedFolderFile)
            ) : (
              <p className={styles.muted}>{t('term.cat.hidden')}</p>
            ))}
        </section>
      )}

      {term.viewMode === 'mail' && (
        <section className={styles.panel}>
          <h3>{t('term.mail.title')}</h3>
          <div className={styles.list}>
            {node7Content.mail.map((mail) => (
              <button
                type="button"
                key={mail.id}
                className={term.selectedFile === mail.id ? styles.active : ''}
                onClick={() => readMail(mail.id)}
              >
                {mail.title}
              </button>
            ))}
          </div>
          {selectedMail &&
            term.openedMails.includes(selectedMail.id) &&
            renderBody(selectedMail)}
        </section>
      )}

      {term.viewMode === 'wipe' && (
        <section className={styles.panel}>
          <h3>{t('term.wipe.title')}</h3>
          {accessLog.map((line) => {
            const deleted = term.deletedLogLines.includes(line.id)
            return (
              <div className={styles.logRow} key={line.id}>
                <button
                  type="button"
                  className={deleted ? styles.deleted : ''}
                  onClick={() => inspectLogLine(line)}
                  disabled={deleted}
                >
                  {line.text}
                </button>
                <button
                  type="button"
                  onClick={() => wipeLogLine(line.id, accessLog)}
                  disabled={deleted}
                >
                  {t('term.wipe.delete')}
                </button>
              </div>
            )
          })}
          {term.flags.moth_found && (
            <p className={styles.memo}>{node7Content.sys.mothMemo}</p>
          )}
        </section>
      )}

      {term.viewMode === 'decrypt' && (
        <section className={styles.decrypt}>
          <p>{t('term.decrypt.progress', { n: term.decrypt.progress })}</p>
          <div className={styles.cards}>
            {decryptCards.map((card, index) => {
              const open =
                term.decrypt.revealedCards.includes(index) ||
                term.decrypt.matchedCards.includes(index)
              return (
                <button
                  type="button"
                  key={card.id}
                  className={`${styles.card} ${open ? styles.active : ''}`}
                  onClick={() => flipDecryptCard(index, cardPairIds)}
                  disabled={
                    term.decrypt.inputLocked || term.decrypt.matrixLocked
                  }
                >
                  {open ? card.label : t('term.decrypt.cardBack')}
                </button>
              )
            })}
          </div>
          {term.decrypt.matrixLocked && <p>{t('term.decrypt.locked')}</p>}
        </section>
      )}

      <section className={styles.meta}>
        <div>
          <h3>{t('term.chips')}</h3>
          {term.chips.length > 0 ? (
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
          ) : (
            <p className={styles.muted}>{t('term.chips.empty')}</p>
          )}
        </div>

        <div>
          <h3>{t('term.flags')}</h3>
          {raisedFlags.length > 0 ? (
            <ul className={styles.flags}>
              {raisedFlags.map((key) => (
                <li key={key}>{t(key)}</li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>{t('term.flags.empty')}</p>
          )}
        </div>

        <div className={styles.hint}>
          <h3>{t('term.hint')}</h3>
          <p className={styles.muted}>
            {hintStep > 0
              ? node7Content.hints[hintStep - 1]
              : t('term.hint.empty')}
          </p>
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
        <button type="button" onClick={runLs}>
          {t('term.command.ls')}
        </button>
        <button type="button" onClick={() => runCat(selectedFolderFile)}>
          {t('term.command.cat')}
        </button>
        <button type="button" onClick={runMail}>
          {t('term.command.mail')}
        </button>
        <button type="button" onClick={attemptSu}>
          {t('term.command.su')}
        </button>
        <button type="button" onClick={startDecrypt}>
          {t('term.command.decrypt')}
        </button>
        <button type="button" onClick={() => openWipe(LOG_FILE_ID)}>
          {t('term.command.wipe')}
        </button>
        <button
          type="button"
          className={term.decrypt.matrixLocked ? styles.active : ''}
          onClick={attemptJackIn}
        >
          {t('term.command.jackIn')}
        </button>
        <button type="button" onClick={() => setScreen('hub')}>
          {t('term.command.logout')}
        </button>
      </footer>
    </div>
  )
}
