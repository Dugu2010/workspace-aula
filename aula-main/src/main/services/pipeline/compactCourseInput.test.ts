import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { gatherSystem, makeRequest, planPrompt, skillPrompt, systemPrompt } from '@engine/pipeline'
import { makePack, makeSkillRef } from '@shared/schema'
import { messageText, type ChatRequest } from '@shared/ai/types'
import { AIError, type ChatModel } from '../ai'
import { estimateMessages, estimateTools } from '../ai/loop/contextManager'
import { MockChatModel, step, type Step } from '../ai/testing/mocks'
import { Library, type PackStore } from '../store'
import { boundValidator } from '../study/assets'
import { makeTools, type ToolContext } from '../tools'
import { modelAgents, type AgentTask } from './agents'

const skill = makeSkillRef({ id: 'bias', title: 'Thiên kiến nhận thức' })
const request = makeRequest({ packID: 'course', title: 'Psychology', language: 'vi-VN', topics: 'English chapters. '.repeat(5000) })
let folder: string
let store: PackStore

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'aula-context-'))
  store = new Library(folder, { recordsHistory: false }).createPack(makePack({ id: '', title: request.title, language: request.language, skills: [skill] }))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const toolContext = (): ToolContext => ({ store, validator: () => boundValidator(store), notify() {} })

function agentTask(role: 'planner' | 'author'): AgentTask {
  const course = { pack: store.loadPack(), firstChunk: () => undefined, digests: [] }
  return {
    role, system: systemPrompt(role, request), compactSystem: systemPrompt(role, request, true),
    prompt: role === 'planner' ? planPrompt(request, course) : skillPrompt(request, course, skill, [], 1),
    sharedContext: 'Course source 1: psychology, chapter 1',
    tools: makeTools(role === 'planner' ? { kind: 'planner' } : { kind: 'skillAuthor', skill: skill.id }, toolContext(), false),
    maxSteps: 8, timeoutSec: 20, signal: new AbortController().signal, onEvent() {}
  }
}

function localModel(window: number, native: boolean, script: Step[], sequential = false) {
  const mock = new MockChatModel(script, { tools: native, contextWindow: window, maxOutputTokens: Math.min(8192, window / 4),
    ...(sequential ? { maxConcurrentRequests: 1 } : {}) })
  const model: ChatModel = { ...mock, kind: 'lmstudio', complete: mock.complete.bind(mock) }
  return { agents: modelAgents(model), requests: mock.requests }
}

function checkBudget(req: ChatRequest, window: number) {
  const tokens = estimateMessages(req.messages, true) + estimateTools(req.tools ?? [], true)
  expect(req.maxTokens).toBe(Math.floor(window / 4))
  expect(tokens + req.maxTokens!).toBeLessThanOrEqual(window)
}

const read = { name: 'course_reference', arguments: { section: 'task', find: 'psychology, chapter 1' } }

describe('peticiones reales de los agentes de curso para contextos pequeños', () => {
  for (const window of [4096, 8192]) for (const native of [true, false]) {
    it(`reserva la salida en ${window} tokens con herramientas ${native ? 'nativas' : 'por texto'} y conserva sus resultados`, async () => {
      for (const role of ['planner', 'author'] as const) {
        const task = agentTask(role)
        const call = native
          ? step({ calls: [{ id: 'read1', name: read.name, args: JSON.stringify(read.arguments) }] })
          : step({ text: '\u0060\u0060\u0060tool\n' + JSON.stringify(read) + '\n\u0060\u0060\u0060' })
        const { agents, requests } = localModel(window, native, [call, step({ text: 'Done.' })])
        await agents.run(task)
        expect(requests).toHaveLength(2)
        requests.forEach((r) => checkBudget(r, window))
        expect(messageText(requests[0].messages[0])).toMatch(/Vietnamese/)
        expect(messageText(requests[0].messages[0])).toContain('tiếng Anh trong ngoặc')
        expect(requests[1].messages.map(messageText).join('\n')).toContain('Course source 1: psychology, chapter 1')
        const tools = requests[0].tools?.map((t) => t.name)
        if (native) expect(tools).toEqual([...task.tools.map((t) => t.name), 'course_reference'])
        else {
          expect(tools).toEqual([])
          expect(messageText(requests[0].messages[0])).toContain(role === 'planner' ? 'set_course_plan' : 'write_lesson')
        }
      }
    })
  }

  it('presupuesta el texto japonés denso en el encargo y en las páginas recuperadas', async () => {
    const text = '認知心理学の入門として、人間の記憶と学習、注意と問題解決を具体例で学びます。'.repeat(550)
    for (const window of [4096, 8192]) {
      const task = agentTask('planner')
      task.prompt = '先頭' + text + '最後'
      const call = step({ calls: [{ id: 'read1', name: 'course_reference', args: JSON.stringify({ section: 'task', find: '認知心理学' }) }] })
      const { agents, requests } = localModel(window, true, [call, step({ text: '完了' })])
      await agents.run(task)
      expect(requests).toHaveLength(2)
      requests.forEach((r) => checkBudget(r, window))
      expect(messageText(requests[0].messages[1])).toMatch(/^先頭[\s\S]*最後$/)
      expect(messageText(requests[0].messages[1]).length).toBeLessThan(window / 2)
      expect(requests[1].messages.map(messageText).join('\n')).toContain('Page 1/')
    }
  })

  it('ejecuta la escritura autorizada una vez y conserva la protección cuando se recorta el historial', async () => {
    const task = agentTask('author')
    const calls = (id: string, skillID: string, text: string) =>
      step({ calls: [{ id, name: 'write_lesson', args: JSON.stringify({ skill_id: skillID, blocks: [text] }) }] })
    const { agents, requests } = localModel(4096, true, [
      calls('large', skill.id, '記憶の基礎。'.repeat(320)), calls('outside', 'other', 'Unrelated'), step({ text: 'Done.' })
    ])
    await agents.run(task)
    expect(requests).toHaveLength(3)
    requests.forEach((r) => checkBudget(r, 4096))
    expect(store.loadSkill(skill.id).lesson).toHaveLength(1)
    expect(store.hasSkill('other')).toBe(false)
    const history = requests[1].messages.find((m) => m.toolCalls?.some((call) => call.id === 'large'))
    expect(history?.toolCalls?.[0].name).toBe('write_lesson')
    expect(JSON.stringify(history?.toolCalls?.[0].arguments)).toContain('[recortado]')
  })

  it('mantiene las instrucciones de navegación de solo lectura en el recopilador', async () => {
    const task = agentTask('planner')
    task.system = task.compactSystem = gatherSystem(request)
    task.tools = makeTools({ kind: 'gatherer' }, toolContext(), false)
    const { agents, requests } = localModel(8192, false, [step({ text: 'Done.' })])
    await agents.run(task)
    expect(messageText(requests[0].messages[0])).toContain(task.system)
    checkBudget(requests[0], 8192)
  })

  it('avisa antes de enviar si el catálogo completo de Ampliar exige más contexto', async () => {
    const task = agentTask('author')
    task.tools = makeTools({ kind: 'all' }, toolContext(), false)
    const small = localModel(4096, false, [])
    await expect(small.agents.run(task)).rejects.toMatchObject({ code: 'ai_context_length' })
    expect(small.requests).toHaveLength(0)
    const larger = localModel(8192, false, [step({ text: 'Done.' })])
    await larger.agents.run(task)
    checkBudget(larger.requests[0], 8192)
  })

  it('mantiene la guía y esquemas originales con 131072, independientemente de la cola', async () => {
    for (const sequential of [false, true]) {
      const task = agentTask('planner')
      const { agents, requests } = localModel(131_072, true, [step({ text: 'Done.' })], sequential)
      expect(agents.compactWindow).toBeUndefined()
      expect(agents.maxConcurrency).toBe(sequential ? 1 : 2)
      await agents.run(task)
      expect(messageText(requests[0].messages[0])).toBe(task.system)
      expect(requests[0].tools).toEqual(task.tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })))
      expect(requests[0].maxTokens).toBe(8192)
    }
  })

  it('da un error de contexto sin enviar una petición que no cabe y sin reenviar una rechazada sin cambios', async () => {
    const task = agentTask('planner')
    const tooSmall = localModel(512, true, [])
    await expect(tooSmall.agents.run(task)).rejects.toMatchObject({ code: 'ai_context_length' })
    expect(tooSmall.requests).toHaveLength(0)
    const rejected = localModel(8192, true, [{ fail: new AIError('http', 'context length exceeded', { status: 400 }) }])
    await expect(rejected.agents.run(task)).rejects.toMatchObject({ code: 'ai_context_length' })
    expect(rejected.requests).toHaveLength(1)
  })
})
