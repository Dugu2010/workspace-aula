// «Plan hasta el examen»: todo el temario repartido entre hoy y la víspera, con los minutos de cada día y los temas que toca.
// Se calcula en el proceso principal (`study.schedule`); sin fecha de examen no se enseña nada.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ScheduleSummary } from '@engine/learn'
import { Button, Card, cx, Icon, SectionTitle } from '@renderer/design'
import { RichText } from '@renderer/lib/RichText'
import { api } from '@renderer/lib/api'

const invoke = api.invoke as unknown as (m: string, a?: unknown) => Promise<unknown>

export function ExamSchedule({ packId }: { packId: string }) {
  const { t, i18n } = useTranslation('study')
  const [summary, setSummary] = useState<ScheduleSummary | null | undefined>(undefined)
  const [all, setAll] = useState(false)

  useEffect(() => {
    let live = true
    void (async () => {
      try {
        const r = (await invoke('study.schedule', { packId })) as ScheduleSummary | null
        if (live) setSummary(r)
      } catch {
        if (live) setSummary(null)
      }
    })()
    return () => {
      live = false
    }
  }, [packId])

  if (!summary) return null
  const locale = i18n.language.startsWith('es') ? 'es-ES' : 'en-GB'
  const day = (iso: string): string => new Date(`${iso}T00:00:00`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })
  const row = (d: ScheduleSummary['days'][number]): string => {
    const titles = d.items.filter((i) => i.kind !== 'review' && i.kind !== 'practice').map((i) => i.title)
    const shown = titles.slice(0, 2)
    const more = titles.length - shown.length
    return more > 0 ? `${shown.join(' · ')} +${more}` : shown.join(' · ')
  }
  const active = summary.days.filter((d) => d.items.length > 0)
  const shown = all ? active : active.slice(0, 6)

  return (
    <Card padded="lg">
      <SectionTitle
        title={t('schedule.title')}
        detail={t('schedule.examOn', { date: day(summary.examDate) })}
        action={
          active.length > 6 ? (
            <Button size="sm" variant="ghost" onClick={() => setAll((v) => !v)}>
              {all ? t('schedule.collapse') : t('schedule.expand', { count: active.length })}
            </Button>
          ) : undefined
        }
      />
      <p className={cx('t-callout mt-1', summary.feasible ? 'text-text2' : 'text-warning')}>
        <Icon name={summary.feasible ? 'check-circle' : 'alert'} size={14} className="mr-1.5 inline-block align-[-2px]" />
        {summary.message}
      </p>
      <div className="mt-3 flex flex-col">
        {shown.map((d) => (
          <div key={d.date} data-day={d.date} className="flex items-baseline gap-3 border-t-[0.5px] border-line-soft py-2 first:border-t-0">
            <span className="w-[86px] shrink-0 t-ui tabular text-text2">{day(d.date)}</span>
            <span className="min-w-0 flex-1 t-callout"><RichText text={row(d) || t('schedule.review')} inline /></span>
            <span className="t-caption tabular text-text3 shrink-0">{t('schedule.minutes', { n: d.minutes })}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 t-footnote text-text3">
        <span>{t('schedule.studyDays', { count: summary.studyDays })}</span>
        <span>{t('schedule.syllabus', { minutes: Math.round(summary.requiredMinutes / 60) })}</span>
      </div>
    </Card>
  )
}
