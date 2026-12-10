// Simulacro: el inicio (modelo del examen, intentos anteriores), el examen cronometrado por secciones (sin pistas ni
// corrección hasta entregar; si sales, el reloj se pausa y puedes continuar) y el informe con la nota. El proceso
// principal lo arma y lo corrige (`study.startExam` / `study.submitExam`); sin él (demostración), el motor aquí mismo.
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ExamRun, Exercise } from '@shared/schema'
import type { ExamAIGrade, StartExamResult, SubmitExamResult } from '@shared/ipc/study'
import { buildExam, examAIItems, examExercises, examReport, gradeExam, recordExam, type ExamGrade, type ExamReport as Report } from '@engine/study'
import { isLanguageCourse } from '@engine/grading'
import { snapshotInput, gradeLang, type AnswerInput } from '@renderer/exercises'
import { Button, Dialog, Spinner, toast } from '@renderer/design'
import i18n from '@renderer/i18n'
import { flushProgress, invokeMain, patchLocalProgress, updateProgress, useStudyStore, type CourseData } from '../data'
import { exitTo, recordTime } from '../kit'
import { PracticeMode } from '../practice/PracticeMode'
import { gradeExamOpenAnswers, openItemsToGrade } from './examAI'
import { ExamStart } from './ExamStart'
import { ExamRunView } from './ExamRunView'
import { ExamReportView } from './ExamReport'

export interface Finished {
  run: ExamRun
  graded: ExamGrade
  report: Report
  exercises: Record<string, Exercise>
  inputs: Record<string, AnswerInput>
  /** Abiertas que la IA no pudo corregir: no cuentan en la nota. */
  skipped?: string[]
}

/** Lo contestado en cada pregunta, como entrada para corregir. */
function inputsOf(r: ExamRun, exercises: Record<string, Exercise>): Record<string, AnswerInput> {
  const inputs: Record<string, AnswerInput> = {}
  for (const it of r.items) {
    const ex = exercises[it.exerciseID]
    if (ex && it.answer !== undefined && it.answer !== null) inputs[it.exerciseID] = snapshotInput(ex, it.answer)
  }
  return inputs
}

/** El mensaje de un error de IPC (`AulaError`) para el aviso. */
function errorText(e: unknown): string | undefined {
  return e instanceof Error && e.message ? e.message : undefined
}

export function ExamMode({ data }: { data: CourseData }) {
  const { t } = useTranslation('study')
  const packId = data.pack.id
  const run = useStudyStore((s) => s.courses[packId]?.progress.examRun)
  const [started, setStarted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [finished, setFinished] = useState<Finished | null>(null)
  const [practice, setPractice] = useState<Exercise[] | null>(null)
  const [notice, setNotice] = useState<string | undefined>()
  const [grading, setGrading] = useState<{ done: number; total: number } | null>(null)
  const [aiFail, setAiFail] = useState<{ run: ExamRun; grades: Record<string, ExamAIGrade>; failed: string[] } | null>(null)
  const submitting = useRef(false)
  const lang = gradeLang(i18n.language)
  const onExit = (): void => exitTo(packId, 'exam')

  const start = async (skillIDs?: string[]): Promise<void> => {
    setBusy(true)
    try {
      if (!data.demo) {
        // el proceso principal monta el simulacro y lo guarda; aquí sólo se pone al día la copia local
        await flushProgress(packId)
        try {
          const r = (await invokeMain('study.startExam', { packId, ...(skillIDs?.length ? { skillIDs } : {}) })) as StartExamResult | null
          // sin ejercicios no hay simulacro: se dice (antes el botón no hacía nada, A3-P2-8)
          if (!r) return void toast.warning(i18n.t('study:exam.noExercises'), i18n.t('study:exam.noExercisesBody'))
          setNotice(r.leftOutNotice)
          patchLocalProgress(packId, (p) => ({ ...p, examRun: r.run }))
          setStarted(true)
        } catch (e) {
          toast.error(i18n.t('study:exam.startFailed'), errorText(e))
        }
        return
      }
      // demostración: sin proceso principal, el motor aquí mismo
      const only = skillIDs?.length ? Object.fromEntries(Object.entries(data.skills).filter(([id]) => skillIDs.includes(id))) : data.skills
      const plan = buildExam(data.pack, only, useStudyStore.getState().courses[packId]?.progress ?? data.progress, { now: new Date(), lang })
      if (!plan) return void toast.warning(i18n.t('study:exam.noExercises'), i18n.t('study:exam.noExercisesBody'))
      setNotice(plan.leftOutNotice)
      updateProgress(packId, (p) => ({ ...p, examRun: plan.run }), { kind: 'save' })
      setStarted(true)
    } finally {
      setBusy(false)
    }
  }

  const discard = (): void => {
    updateProgress(packId, (p) => {
      const { examRun: _drop, ...rest } = p
      return rest
    }, { kind: 'save' })
  }

  /** Corrige con IA las abiertas del simulacro (con su progreso). null = la IA no pudo con alguna: hay que decidir. */
  const aiGradesFor = async (r: ExamRun, exercises: Record<string, Exercise>, inputs: Record<string, AnswerInput>): Promise<Record<string, ExamAIGrade> | null> => {
    const ids = openItemsToGrade(examAIItems(r, exercises), inputs)
    if (!ids.length) return {}
    setGrading({ done: 0, total: ids.length })
    try {
      const grades = await gradeExamOpenAnswers(packId, exercises, inputs, ids, (done, total) => setGrading({ done, total }))
      const failed = ids.filter((id) => grades[id]?.skipped)
      if (failed.length) {
        setAiFail({ run: r, grades, failed })
        return null
      }
      return grades
    } finally {
      setGrading(null)
    }
  }

  /** Entrega el simulacro (con la corrección de la IA de las abiertas, si la hay) y abre el informe. */
  const send = async (r: ExamRun, aiGrades: Record<string, ExamAIGrade>, exercises: Record<string, Exercise>, inputs: Record<string, AnswerInput>): Promise<void> => {
    const secondsByItem = Object.fromEntries(r.items.map((it) => [it.exerciseID, it.seconds]))
    const now = new Date()
    const skipped = r.items.filter((it) => aiGrades[it.exerciseID]?.skipped).map((it) => it.exerciseID)
    // lo que no se pudo corregir no cuenta: el examen se entrega sin esas preguntas
    const recordRun = skipped.length ? { ...r, items: r.items.filter((it) => !skipped.includes(it.exerciseID)) } : r
    const activeSeconds = r.items.reduce((a, it) => a + it.seconds, 0)
    try {
      await flushProgress(packId)
      const res = (await invokeMain('study.submitExam', { packId, runId: r.id, inputs, secondsByItem, activeSeconds, aiGrades })) as SubmitExamResult
      const graded: ExamGrade = { result: res.result, grades: res.grades }
      // el proceso principal ya lo guardó: la copia local se pone al día sin volver a mandarlo
      patchLocalProgress(packId, (p) => recordExam(p, graded, recordRun, exercises, { now, inputs, secondsByItem }))
      const out: Finished = { run: recordRun, graded, report: res.report, exercises, inputs }
      if (skipped.length) out.skipped = skipped
      setFinished(out)
    } catch (e) {
      // el simulacro sigue abierto (y guardado) para volver a entregarlo
      toast.error(i18n.t('study:exam.submitFailed'), errorText(e))
    }
  }

  const submit = async (r: ExamRun): Promise<void> => {
    const exercises = examExercises(r, data.skills)
    const inputs = inputsOf(r, exercises)
    const now = new Date()
    if (!data.demo) {
      if (submitting.current) return
      submitting.current = true
      try {
        const aiGrades = await aiGradesFor(r, exercises, inputs)
        if (aiGrades === null) return
        await send(r, aiGrades, exercises, inputs)
      } finally {
        submitting.current = false
      }
      return
    }
    // demostración: se corrige aquí y el progreso vive en memoria
    const graded = gradeExam(r, exercises, inputs, now, { activeSeconds: r.items.reduce((a, it) => a + it.seconds, 0), exactText: isLanguageCourse(data.pack) })
    const report = examReport(graded, r, data.pack, lang)
    updateProgress(packId, (p) => recordExam(p, graded, r, exercises, { now, inputs, secondsByItem: Object.fromEntries(r.items.map((it) => [it.exerciseID, it.seconds])) }), { kind: 'save' })
    recordTime(packId, r.items.reduce((a, it) => a + it.seconds, 0))
    setFinished({ run: r, graded, report, exercises, inputs })
  }

  if (practice) return <PracticeMode data={data} initial={practice} options={{ exitTab: 'exam' }} />
  if (finished)
    return (
      <ExamReportView
        data={data}
        done={finished}
        onExit={onExit}
        onPractice={setPractice}
        onAgain={() => {
          setFinished(null)
          setStarted(false)
        }}
      />
    )
  if (run && started)
    return (
      <>
        <ExamRunView key={run.id} data={data} run={run} notice={notice} onExit={onExit} onSubmit={(r) => void submit(r)} />
        <Dialog
          open={grading !== null}
          onClose={() => undefined}
          hideClose
          title={t('exam.gradingTitle')}
          description={t('exam.gradingBody')}
          size="sm"
        >
          <div className="flex items-center gap-3 py-1">
            <Spinner />
            <span className="t-callout text-text2">{t('exam.gradingProgress', { done: grading?.done ?? 0, total: grading?.total ?? 0 })}</span>
          </div>
        </Dialog>
        <Dialog
          open={aiFail !== null}
          onClose={() => setAiFail(null)}
          title={t('exam.gradingFailedTitle')}
          description={t('exam.gradingFailedBody')}
          size="md"
          footer={
            <>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => {
                  const f = aiFail
                  setAiFail(null)
                  if (f) void submit(f.run)
                }}
              >
                {t('exam.gradingRetry')}
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={() => {
                  const f = aiFail
                  setAiFail(null)
                  if (!f) return
                  const exercises = examExercises(f.run, data.skills)
                  void send(f.run, f.grades, exercises, inputsOf(f.run, exercises))
                }}
              >
                {t('exam.gradingSubmitAnyway')}
              </Button>
            </>
          }
        />
      </>
    )
  return <ExamStart data={data} pending={run} busy={busy} onStart={() => void start()} onResume={() => setStarted(true)} onDiscard={discard} onExit={onExit} />
}
