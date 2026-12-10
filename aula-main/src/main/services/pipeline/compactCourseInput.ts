// Material e instrucciones completos permanecen accesibles en páginas. La petición incluye las herramientas
// autorizadas para la tarea con sus validaciones originales, incluso en la ruta de herramientas por texto.
import type { JSONObject } from '@shared/ai/json'
import type { AgentTool } from '../ai/model'
import { lmStudioContextError } from '../ai/errors'
import { CHARS_PER_TOKEN, compactCharUnits, estimateText, estimateTools } from '../ai/loop/contextManager'
import { textToolInstructions } from '../ai/loop/textToolProtocol'
import { sharedContextBlock } from '../ai/loop/toolLoop'
import type { AgentTask } from './agents'

type CourseInput = Pick<AgentTask, 'system' | 'prompt' | 'sharedContext' | 'tools'>

function briefTool(tool: AgentTool): AgentTool {
  // Sólo quitamos anotaciones. El esquema conserva los campos, los tipos y las restricciones originales.
  const schema = JSON.stringify(tool.inputSchema, (key, value: unknown) =>
    key === 'description' && typeof value === 'string' ? undefined : value)
  const description = Array.from(tool.description.split(/\.\s/)[0]).slice(0, 72).join('')
  return { ...tool, description, inputSchema: JSON.parse(schema) as JSONObject }
}

const referenceSpec = {
  name: 'course_reference',
  description: 'Read the full task, authoring guide, or original schema of a tool. Pages start at 1.',
  inputSchema: {
    type: 'object', required: ['section'], properties: {
      section: { type: 'string', description: 'task, guide, or a tool name' },
      page: { type: 'integer', minimum: 1 },
      find: { type: 'string', description: 'open the page containing this phrase' }
    }
  }
}

/** Índices UTF-16 para poder buscar y paginar por presupuesto sin partir una pareja sustituta. */
function pageStarts(source: string, tokens: number): number[] {
  const starts = [0]
  let offset = 0
  let used = 0
  for (const char of source) {
    const cost = compactCharUnits(char)
    if (used + cost > tokens * CHARS_PER_TOKEN) {
      starts.push(offset)
      used = 0
    }
    used += cost
    offset += char.length
  }
  return starts
}

function referenceTool(task: AgentTask, fullPrompt: string, pageTokens: number): AgentTool {
  return {
    ...referenceSpec,
    run({ section, page = 1, find }) {
      let source: string
      if (section === 'task') source = fullPrompt
      else if (section === 'guide') source = task.system
      else {
        const tool = task.tools.find((t) => t.name === section)
        if (!tool) return { isError: true, text: 'Choose task, guide, or an available tool name.' }
        source = tool.description + '\n' + JSON.stringify(tool.inputSchema)
      }
      const starts = pageStarts(source, pageTokens)
      if (typeof find === 'string' && find.trim()) {
        const at = source.indexOf(find.trim())
        if (at < 0) return { isError: true, text: 'Phrase not found. Read by page instead.' }
        page = starts.findIndex((start) => start > at)
        if (page === -1) page = starts.length
      }
      if (typeof page !== 'number' || !Number.isInteger(page) || page < 1 || page > starts.length) {
        return { isError: true, text: `Choose a page from 1 to ${starts.length}.` }
      }
      return `Page ${page}/${starts.length}\n` + source.slice(starts[page - 1], starts[page])
    }
  }
}

export function compactCourseInput(task: AgentTask, window: number, native = false): CourseInput {
  const system = task.compactSystem ?? task.system
  const fullPrompt = sharedContextBlock(task.sharedContext, task.prompt) + task.prompt
  const briefTools = task.tools.map(briefTool)
  const specs = [...briefTools, referenceSpec]
  // Reservamos salida e historial incluyendo el puente por texto cuando cabe. El bucle vuelve a comprobar
  // el protocolo real después de cualquier cambio de modo, antes de enviar la petición.
  const available = Math.floor(window * 0.75) - estimateText(system, true) - 32
  const nativeTokens = estimateTools(specs, true)
  const textTokens = estimateText(textToolInstructions(specs), true)
  const worst = Math.max(nativeTokens, textTokens)
  const schemaTokens = available - worst >= 128 ? worst : (native ? nativeTokens : textTokens)
  const remaining = available - schemaTokens
  if (remaining < 128) throw lmStudioContextError(window)
  const promptTokens = remaining - Math.min(Math.floor(window / 8), Math.floor(remaining / 2))
  const pageTokens = Math.max(16, Math.min(340, remaining - promptTokens - 40))
  const tools = [...briefTools, referenceTool(task, fullPrompt, pageTokens)]
  if (estimateText(fullPrompt, true) <= promptTokens) return { system, prompt: task.prompt, sharedContext: task.sharedContext, tools }

  const marker = '\n[… Read the complete assignment with course_reference(section="task"), including its source list and requirements.]\n'
  if (estimateText(task.prompt, true) + estimateText(marker, true) <= promptTokens) return { system, prompt: task.prompt + marker, tools }
  const side = Math.floor((promptTokens - estimateText(marker, true)) / 2)
  const chars = Array.from(task.prompt)
  let first = 0, last = chars.length
  let startUnits = 0, endUnits = 0
  while (first < last && (startUnits += compactCharUnits(chars[first])) <= side * CHARS_PER_TOKEN) first++
  while (last > first && (endUnits += compactCharUnits(chars[last - 1])) <= side * CHARS_PER_TOKEN) last--
  const preview = chars.slice(0, first).join('') + marker + chars.slice(last).join('')
  return { system, prompt: preview, tools }
}
