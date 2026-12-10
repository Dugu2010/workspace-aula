// Cuadrícula contable (balance de comprobación, balance de situación): una fila por partida con una casilla por columna.
// Si la cuadrícula debe cuadrar, abajo se ven las sumas de las columnas y se avisa cuando no coinciden.
import { useTranslation } from 'react-i18next'
import type { AnswerOf } from '@shared/schema/exercises'
import { amountOf } from '@engine/grading'
import { Button, cx, Icon, IconButton } from '@renderer/design'
import { answerField } from './answerField'
import type { InputProps } from './shared'

const row = (width: number): { label: string; cells: string[] } => ({ label: '', cells: Array.from({ length: Math.max(1, width) }, () => '') })

export function GridInput({ answer, draft, set, locked, onSubmit, autoFocus }: InputProps<AnswerOf<'grid'>>) {
  const { t } = useTranslation('study')
  const width = Math.max(1, answer.columns.length)
  const rows = draft.gridRows.length ? draft.gridRows : Array.from({ length: 3 }, () => row(width))

  const update = (i: number, patch: Partial<{ label: string; cells: string[] }>): void =>
    set((d) => {
      const base = d.gridRows.length ? d.gridRows : Array.from({ length: 3 }, () => row(width))
      return { ...d, gridRows: base.map((r, k) => (k === i ? { ...r, ...patch } : r)) }
    })
  const cell = (i: number, c: number, v: string): void => {
    const current = (draft.gridRows.length ? draft.gridRows : Array.from({ length: 3 }, () => row(width)))[i]
    const cells = Array.from({ length: width }, (_, k) => (k === c ? v : current?.cells[k] ?? ''))
    update(i, { cells })
  }
  const add = (): void => set((d) => ({ ...d, gridRows: [...(d.gridRows.length ? d.gridRows : Array.from({ length: 3 }, () => row(width))), row(width)] }))
  const remove = (i: number): void =>
    set((d) => {
      const next = (d.gridRows.length ? d.gridRows : Array.from({ length: 3 }, () => row(width))).filter((_, k) => k !== i)
      return { ...d, gridRows: next.length ? next : [row(width)] }
    })

  const sums = Array.from({ length: width }, (_, c) => rows.reduce((s, r) => s + (amountOf(r.cells[c] ?? '') ?? 0), 0))
  const filled = rows.some((r) => r.label.trim() !== '' || r.cells.some((x) => x.trim() !== ''))
  const balanced = width < 2 || Math.abs(sums[0] - sums[1]) < 0.005
  const money = (n: number): string => (Number.isInteger(n) ? n.toLocaleString('en-IN') : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))

  return (
    <div className="flex flex-col gap-2 overflow-x-auto">
      <div className="grid min-w-[420px] items-center gap-1.5 t-caption text-text3" style={{ gridTemplateColumns: `minmax(0,1.2fr) repeat(${width}, minmax(88px, 1fr)) 28px` }}>
        <span className="px-0.5">{t('ex.gridLabel')}</span>
        {Array.from({ length: width }, (_, c) => (
          <span key={c} className="px-1 text-right">{answer.columns[c] ?? t('ex.gridColumn', { n: c + 1 })}</span>
        ))}
        <span />
      </div>
      {rows.map((r, i) => (
        <div key={i} className="grid min-w-[420px] items-center gap-1.5" style={{ gridTemplateColumns: `minmax(0,1.2fr) repeat(${width}, minmax(88px, 1fr)) 28px` }}>
          <input
            {...answerField}
            value={r.label}
            readOnly={locked}
            autoFocus={autoFocus && i === 0}
            aria-label={t('ex.gridRowOf', { n: i + 1 })}
            onChange={(e) => update(i, { label: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !locked) {
                e.preventDefault()
                onSubmit()
              }
            }}
            className="h-9 w-full rounded-[9px] border-[1px] border-line-soft bg-field px-2.5 text-[15px] text-text outline-none transition focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-wash)]"
          />
          {Array.from({ length: width }, (_, c) => (
            <input
              key={c}
              {...answerField}
              value={r.cells[c] ?? ''}
              readOnly={locked}
              inputMode="decimal"
              aria-label={t('ex.gridCellOf', { n: i + 1, column: answer.columns[c] ?? c + 1 })}
              onChange={(e) => cell(i, c, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !locked) {
                  e.preventDefault()
                  onSubmit()
                }
              }}
              className="h-9 w-full rounded-[9px] border-[1px] border-line-soft bg-field px-2.5 text-right text-[15px] tabular text-text outline-none transition focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-wash)]"
            />
          ))}
          <IconButton label={t('ex.gridRemove')} size="sm" onClick={() => remove(i)} disabled={locked || rows.length <= 1}>
            <Icon name="minus" size={13} />
          </IconButton>
        </div>
      ))}
      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="ghost" icon={<Icon name="plus" size={14} />} onClick={add} disabled={locked}>
          {t('ex.gridAdd')}
        </Button>
        {filled && answer.balanced && width >= 2 && (
          <span className={cx('t-caption tabular', balanced ? 'text-success' : 'text-warning')}>
            {t('ex.gridTotals', { left: money(sums[0]), right: money(sums[1]) })} · {balanced ? t('ex.gridBalances') : t('ex.gridNotBalanced')}
          </span>
        )}
      </div>
    </div>
  )
}
