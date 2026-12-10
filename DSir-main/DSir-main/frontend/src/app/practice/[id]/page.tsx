"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, Badge, Button } from "@/components/ui";
import { PageLoader, ErrorState } from "@/components/ui/States";
import Sandbox from "@/components/Sandbox";
import { api } from "@/lib/api";
import { runPythonTests } from "@/lib/browserPython";
import { Code2, ChevronLeft, CheckCircle, XCircle, Lightbulb, Clock, Zap, Send, Sparkles, Calculator } from "lucide-react";
import { cn, exerciseTypeLabel, isNumericExercise } from "@/lib/utils";
import toast from "react-hot-toast";

export default function ExercisePage() {
  const params = useParams<{ id: string }>(); const router = useRouter(); const queryClient = useQueryClient();
  const [code, setCode] = useState(""); const [answer, setAnswer] = useState(""); const [showHints, setShowHints] = useState<number[]>([]); const [result, setResult] = useState<any>(null); const [freePractice, setFreePractice] = useState(false); const [solution, setSolution] = useState<string | null>(null);
  const { data: exercise, isLoading, error, refetch } = useQuery({ queryKey: ["exercise", params.id], queryFn: () => api.get<any>(`/practice/exercises/${params.id}`), enabled: !!params.id, retry: 1 });
  // Accountancy-style exercises are graded from a typed answer, not executed code.
  const numeric = isNumericExercise(exercise?.language);
  const submitMutation = useMutation({
    mutationFn: async () => {
      if (numeric) {
        return api.post<any>(`/practice/exercises/${params.id}/submit`, { answer, language: exercise.language });
      }
      const browserResult = await runPythonTests(code, exercise.test_code || "");
      return api.post<any>(`/practice/exercises/${params.id}/submit`, { code, language: "python", client_result: browserResult });
    },
    onSuccess: (data) => {
      setResult(data);
      data.status === "passed" ? toast.success(`Passed! ${data.score}% 🎉`) : toast.error(`Failed — ${data.score}%. Check the explanation below.`);
      // A graded attempt can clear a due mistake and always moves the topic's
      // mastery, so refresh the queue and the skill matrix everywhere.
      queryClient.invalidateQueries({ queryKey: ["mistakes", "due"] });
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: any) => toast.error(e?.message || "Could not submit. Please try again.")
  });
  const revealSolution = async () => {
    try {
      const data = await api.get<{ solution_code: string }>(`/practice/exercises/${params.id}/solution`);
      setSolution(data.solution_code);
    } catch (e: any) {
      toast.error(e?.message || "Submit an attempt before revealing the solution.");
    }
  };
  useEffect(() => {
    if (numeric) setAnswer(exercise?.starter_code || "");
    else if (exercise?.starter_code) setCode(exercise.starter_code);
  }, [exercise, numeric]);
  if (isLoading) return <PageLoader label="Loading exercise..." />;
  if (error || !exercise) return <ErrorState title="Couldn't load this exercise" description="Check your connection and try again." onRetry={() => refetch()} className="min-h-[60vh]" />;

  const unit = exercise.answer_format?.unit || "";
  const answerLabel = exercise.answer_format?.label || "Your answer";

  return <div className="flex flex-col lg:flex-row h-[calc(100vh-4rem)]">
    <div className="w-full lg:w-[42%] lg:border-r border-border bg-surface dark:bg-night-500 overflow-y-auto max-h-[45vh] lg:max-h-none">
      <div className="sticky top-0 z-10 bg-surface/90 dark:bg-night-500/90 backdrop-blur-xl border-b border-border dark:border-white/10 px-4 h-14 flex items-center gap-3">
        <button onClick={() => router.back()} className="p-1.5 rounded-lg text-ink-tertiary hover:text-ink" aria-label="Go back"><ChevronLeft className="h-4 w-4" /></button>
        <p className="text-sm font-medium text-ink truncate flex-1">{exercise.title}</p>
        <Badge variant="coral" size="sm">{numeric ? "Numerical" : exerciseTypeLabel[exercise.exercise_type] || "Practice"}</Badge>
        <Badge variant={exercise.difficulty === "easy" ? "success" : exercise.difficulty === "medium" ? "warning" : "danger"} size="sm">{exercise.difficulty}</Badge>
      </div>
      <div className="p-6 space-y-6">
        <div><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-coral-600 dark:text-coral-400 mb-2">{"// "}Specification</p><h1 className="font-display text-xl sm:text-2xl font-medium tracking-tight text-ink mb-2">{exercise.title}</h1><p className="text-ink-secondary leading-relaxed">{exercise.description}</p></div>
        <Card padding="md" className="bg-surface-secondary/60 dark:bg-white/[0.03] border-border dark:border-white/10"><h3 className="text-[11px] font-semibold font-mono uppercase tracking-[0.18em] text-coral-600 dark:text-coral-400 mb-2.5">Instructions</h3><p className="text-sm text-ink-secondary whitespace-pre-wrap leading-relaxed">{exercise.instructions}</p></Card>
        {exercise.hints?.length > 0 && <div><h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-tertiary mb-3 flex items-center gap-2"><Lightbulb className="h-4 w-4 text-amber-500" /> Scaffolding hints</h3><div className="space-y-2">{exercise.hints.map((hint: any, i: number) => !showHints.includes(i) ? <button key={i} onClick={() => setShowHints([...showHints, i])} className="w-full text-left px-4 py-3 rounded-lg border border-border dark:border-white/10 hover:border-amber-400/60 transition-colors text-sm text-ink-secondary">💡 Hint {i + 1}{hint.cost_percentage > 0 && <span className="float-right font-mono text-[10px] text-amber-600">-{hint.cost_percentage}% score</span>}</button> : <Card key={i} padding="md" className="bg-amber-50/50 dark:bg-amber-500/5"><p className="text-sm text-ink">{hint.content}</p></Card>)}</div></div>}
        <div className="text-xs text-ink-tertiary space-y-1 font-mono uppercase tracking-wide">{exercise.estimated_duration_minutes && <p className="flex items-center gap-1"><Clock className="h-3 w-3" /> ~{exercise.estimated_duration_minutes} min</p>}{exercise.points && <p className="flex items-center gap-1"><Zap className="h-3 w-3 text-amber-400" /> {exercise.points} XP</p>}</div>
      </div>
    </div>
    <div className={cn("flex-1 flex flex-col", numeric ? "bg-surface dark:bg-night-500" : "bg-night-600")}>
      <div className={cn("h-14 border-b flex items-center px-3 sm:px-4 gap-2 sm:gap-3 shrink-0", numeric ? "border-border dark:border-white/10" : "border-paper-50/10")}>
        {numeric ? <Calculator className="h-4 w-4 text-coral-500 shrink-0" /> : <Code2 className="h-4 w-4 text-coral-500 shrink-0" />}
        <span className={cn("text-[10px] font-mono uppercase tracking-[0.14em] truncate", numeric ? "text-ink-secondary" : "text-paper-50/80 dark:text-ink")}>
          {numeric ? "Your worked answer" : freePractice ? "Free Python Practice" : "Python Editor"}
        </span>
        <div className="flex-1" />
        {!numeric && <Button size="sm" variant={freePractice ? "secondary" : "outline"} onClick={() => { setFreePractice(!freePractice); setResult(null); setSolution(null); }} leftIcon={<Sparkles className="h-3.5 w-3.5" />} aria-label={freePractice ? "Back to exercise" : "Free practice"} title={freePractice ? "Back to exercise" : "Free practice"}><span className="hidden sm:inline">{freePractice ? "Back to Exercise" : "Free Practice"}</span></Button>}
        {!freePractice && <Button size="sm" onClick={() => submitMutation.mutate()} loading={submitMutation.isPending} leftIcon={!submitMutation.isPending ? <Send className="h-3.5 w-3.5" /> : undefined} aria-label="Submit solution" title="Submit solution"><span className="hidden sm:inline">Submit Solution</span></Button>}
      </div>
      {numeric ? (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
          <label htmlFor="numeric-answer" className="block text-[11px] font-mono uppercase tracking-[0.16em] text-ink-tertiary mb-2">
            {answerLabel}{unit ? ` (in ${unit})` : ""}
          </label>
          <textarea
            id="numeric-answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            spellCheck={false}
            className="w-full h-[45vh] min-h-[220px] rounded-xl border border-border dark:border-white/10 bg-surface-secondary/60 dark:bg-white/[0.03] p-4 font-mono text-sm leading-relaxed text-ink outline-none focus:ring-2 focus:ring-coral-500/40"
            placeholder={"Show your working line by line.\nEnd with the final figure, for example:\n\nTotal of trial balance = 5,00,000"}
          />
          <p className="mt-3 text-xs text-ink-tertiary">
            The last number in your answer is graded. Currency signs, commas and spaces are ignored.
          </p>
        </div>
      ) : (
        <div className="flex-1 min-h-0"><Sandbox key={freePractice ? "free" : "exercise"} language="python" showStdin={false} initialCode={freePractice ? "# Try anything here!\nprint(\"Hello, DSir! 🚀\")\n" : (exercise.starter_code || "# Write your solution here\n")} height="100%" onChange={setCode} /></div>
      )}
      {result && !freePractice && <div role="status" aria-live="polite" className={cn("shrink-0 border-t px-3 sm:px-4 py-3 overflow-y-auto max-h-[42vh] lg:max-h-56", result.status === "passed" ? "border-emerald-500/30 bg-emerald-500/10" : "border-red-500/30 bg-red-500/10")}><div className="flex flex-wrap items-center gap-2 mb-2">{result.status === "passed" ? <CheckCircle className="h-5 w-5 text-emerald-400" /> : <XCircle className="h-5 w-5 text-red-400" />}<span className="text-sm font-semibold text-paper-50">{result.status === "passed" ? `Passed — ${result.score}%` : `Failed — ${result.score}%`}</span><button onClick={revealSolution} className="ml-auto text-xs font-medium text-coral-300 hover:text-coral-200 underline">Reveal reference solution</button></div>{result.error_message && <pre className="text-xs text-red-300 whitespace-pre-wrap mb-2">{result.error_message}</pre>}{solution && <pre className="mb-3 rounded-lg bg-night-700/80 p-3 text-xs text-paper-50/90 overflow-x-auto whitespace-pre-wrap">{solution}</pre>}{result.test_results?.details?.map((test: any, i: number) => <div key={i} className="mb-2 text-xs"><div className={test.passed ? "text-emerald-300" : "text-red-300"}>{test.passed ? "✅" : "❌"} {test.label || test.test}</div>{!test.passed && test.error && <pre className="mt-1 text-red-300/80 whitespace-pre-wrap pl-5">{test.error}</pre>}</div>)}</div>}
    </div>
  </div>;
}
