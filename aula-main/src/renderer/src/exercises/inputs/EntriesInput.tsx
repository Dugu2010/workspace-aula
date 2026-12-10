// Asientos del diario (Contabilidad): una línea por cuenta, con su lado (debe/haber) y su importe. El estudiante añade y
// quita líneas; abajo, la suma del debe y del haber, que avisa si el asiento no cuadra. Tras comprobar, cada línea con el
// color de su resultado y, si falta alguna, el «por qué» al margen.
import { useTranslation } from 'react-i18next'
import type { AnswerOf } from '@shared/schema/exercises'
import { amountOf } from '@engine/grading'
import { Button, cx, Icon, IconButton } from '@renderer/design'
import { answerField } from './answerField'
import type { InputProps } from './shared'

const blank = (): { account: string; side: 'debit' | 'credit'; amount: string } => ({ account: '', side: 'debit', amount: '' })

export function EntriesInput({ draft, set, locked, onSubmit, autoFocus }: InputProps<AnswerOf<'entries'>>) {
  const { t } = useTranslation('study')
  const lines = draft.entryLines.length ? draft.entryLines : [blank(), blank()]

  const update = (i: number, patch: Partial<{ account: string; side: 'debit' | 'credit'; amount: string }>): void =>
    set((d) => {
      const next = (d.entryLines.length ? d.entryLines : [blank(), blank()]).map((l, k) => (k === i ? { ...l, ...patch } : l))
      return { ...d, entryLines: next }
    })
  const add = (): void => set((d) => ({ ...d, entryLines: [...(d.entryLines.length ? d.entryLines : [blank(), blank()]), blank()] }))
  const remove = (i: number): void =>
    set((d) => {
      const next = (d.entryLines.length ? d.entryLines : [blank(), blank()]).filter((_, k) => k !== i)
      return { ...d, entryLines: next.length ? next : [blank()] }
    })

  const debit = lines.reduce((s, l) => (l.side === 'debit' ? s + (amountOf(l.amount) ?? 0) : s), 0)
  const credit = lines.reduce((s, l) => (l.side === 'credit' ? s + (amountOf(l.amount) ?? 0) : s), 0)
  const filled = lines.some((l) => l.account.trim() !== '' || l.amount.trim() !== '')
  const balances = Math.abs(debit - credit) < 0.005
  const money = (n: number): string => (Number.isInteger(n) ? n.toLocaleString('en-IN') : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_108px_28px] items-center gap-1.5 t-caption text-text3 px-0.5">
        <span>{t('ex.entryAccount')}</span>
        <span className="text-center">{t('ex.entrySide')}</span>
        <span className="text-right">{t('ex.entryAmount')}</span>
        <span />
      </div>
      {lines.map((l, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto_108px_28px] items-center gap-1.5">
          <input
            {...answerField}
            value={l.account}
            readOnly={locked}
            autoFocus={autoFocus && i === 0}
            aria-label={t('ex.entryAccountOf', { n: i + 1 })}
            onChange={(e) => update(i, { account: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !locked) {
                e.preventDefault()
                onSubmit()
              }
            }}
            className="h-9 w-full rounded-[9px] border-[1px] border-line-soft bg-field px-2.5 text-[15px] text-text outline-none transition focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-wash)]"
          />
          <div className="flex overflow-hidden rounded-[9px] border-[1px] border-line-soft">
            {(['debit', 'credit'] as const).map((side) => (
              <button
                key={side}
                type="button"
                disabled={locked}
                aria-pressed={l.side === side}
                onClick={() => update(i, { side })}
                className={cx('h-9 px-2.5 t-ui font-semibold transition-colors disabled:opacity-60', l.side === side ? 'text-white dark:text-black' : 'bg-field text-text3 hover:text-text')}
                style={l.side === side ? { background: side === 'debit' ? 'var(--accent)' : 'var(--text2)' } : undefined}
              >
                {side === 'debit' ? t('ex.entryDebit') : t('ex.entryCredit')}
              </button>
            ))}
          </div>
          <input
            {...answerField}
            value={l.amount}
            readOnly={locked}
            inputMode="decimal"
            aria-label={t('ex.entryAmountOf', { n: i + 1 })}
            placeholder="0"
            onChange={(e) => update(i, { amount: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !locked) {
                e.preventDefault()
                onSubmit()
              }
            }}
            className="h-9 w-full rounded-[9px] border-[1px] border-line-soft bg-field px-2.5 text-right text-[15px] tabular text-text outline-none transition focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-wash)]"
          />
          <IconButton label={t('ex.entryRemove')} size="sm" onClick={() => remove(i)} disabled={locked || lines.length <= 1}>
            <Icon name="minus" size={13} />
          </IconButton>
        </div>
      ))}
      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="ghost" icon={<Icon name="plus" size={14} />} onClick={add} disabled={locked}>
          {t('ex.entryAdd')}
        </Button>
        {filled && (
          <span className={cx('t-caption tabular', balances ? 'text-success' : 'text-warning')}>
            {t('ex.entryTotals', { debit: money(debit), credit: money(credit) })} · {balances ? t('ex.entryBalances') : t('ex.entryNotBalanced')}
          </span>
        )}
      </div>
    </div>
  )
}
