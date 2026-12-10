import { useTranslation } from 'react-i18next'

/** The prompt remains readable without sharing source notation, authored steps or tutor metadata. */
export function UnavailableMolecule() {
  const { t } = useTranslation('visual')
  return <p className="t-callout text-text2">{t('structure.broken')}</p>
}
