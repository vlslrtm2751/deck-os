import { t } from '../../i18n'
import styles from './HubModule.module.css'

export type ModuleKey =
  'msg' | 'term' | 'jack' | 'grid' | 'night' | 'fence' | 'extract' | 'box'

const modules: { key: ModuleKey; open: boolean }[] = [
  { key: 'msg', open: false },
  { key: 'term', open: true },
  { key: 'jack', open: false },
  { key: 'grid', open: false },
  { key: 'night', open: false },
  { key: 'fence', open: false },
  { key: 'extract', open: false },
  { key: 'box', open: false },
]

interface HubModuleProps {
  onOpenTerm: () => void
}

export const HubModule = ({ onOpenTerm }: HubModuleProps) => (
  <div className={styles.grid}>
    {modules.map((moduleItem) => (
      <button
        type="button"
        key={moduleItem.key}
        className={`${styles.icon} ${moduleItem.open ? styles.open : styles.locked}`}
        disabled={!moduleItem.open}
        onClick={moduleItem.open ? onOpenTerm : undefined}
      >
        <strong>{t(`hub.${moduleItem.key}`)}</strong>
        <span>{moduleItem.open ? t('hub.open') : t('hub.locked')}</span>
      </button>
    ))}
  </div>
)
