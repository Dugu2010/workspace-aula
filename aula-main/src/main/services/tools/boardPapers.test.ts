// `find_board_papers`: papeles de muestra y de años anteriores del consejo, con enlaces, sin inventar preguntas.
import { describe, expect, it } from 'vitest'
import type { ToolContext, WebAccess, WebResult } from './context'
import type { JSONObject } from '@engine/base/json'
import { boardPaperQueries, findBoardPapers } from './research'

const results: Record<string, WebResult[]> = {
  'sample': [{ title: 'CBSE Sample Paper Class 11 Accountancy', url: 'https://cbseacademic.nic.in/sqp/acc11.pdf', snippet: 'Sample question paper 2024-25' }],
  'previous': [{ title: 'Accountancy 2023 solved', url: 'https://example.org/acc2023.pdf', snippet: 'Previous year paper' }]
}

function fakeWeb(): { web: WebAccess, queries: string[] } {
  const queries: string[] = []
  const web = {
    async search(q: string): Promise<WebResult[]> {
      queries.push(q)
      if (q.includes('sample')) return results['sample']!
      if (q.includes('previous year')) return results['previous']!
      return []
    },
    async fetch(): Promise<string> { return '' },
    async fetchData(): Promise<{ data: Uint8Array, mimeType: string }> { return { data: new Uint8Array(), mimeType: 'text/plain' } },
    async searchImages(): Promise<never[]> { return [] }
  } as unknown as WebAccess
  return { web, queries }
}

function context(web: WebAccess): ToolContext {
  return { store: undefined as never, validator: () => undefined as never, notify: () => undefined, web }

}

async function run(web: WebAccess, args: Record<string, unknown>): Promise<JSONObject> {
  const tool = findBoardPapers(context(web))
  const out = await tool.run(args as never, { signal: new AbortController().signal, callId: 'x' } as never)
  const text = typeof out === 'string' ? out : out.text
  return JSON.parse(text) as JSONObject
}

describe('find_board_papers', () => {
  it('searches for both a sample paper and previous-year papers', () => {
    const qs = boardPaperQueries('Accountancy', '11')
    expect(qs.length).toBeGreaterThanOrEqual(3)
    expect(qs.join(' ')).toContain('sample question paper')
    expect(qs.join(' ')).toContain('previous year')
    expect(qs.join(' ')).toContain('cbseacademic.nic.in')
    expect(boardPaperQueries('Accountancy', '11', 'Trial balance').join(' ')).toContain('Trial balance')
  })

  it('returns the links it found, deduplicated', async () => {
    const { web, queries } = fakeWeb()
    const r = await run(web, { subject: 'Accountancy', klass: 'class 11' })
    expect(r.ok).toBe(true)
    expect(queries.length).toBeGreaterThanOrEqual(3)
    const got = r.results as Array<{ url: string, title: string }>
    expect(got.length).toBe(2)
    expect(got.map((x) => x.url)).toContain('https://cbseacademic.nic.in/sqp/acc11.pdf')
    expect(String(r.note)).toContain('fetch_url')
  })

  it('asks for a subject and a class', async () => {
    const { web } = fakeWeb()
    const r = await run(web, { subject: 'Accountancy' })
    expect(r.ok).toBe(false)
    expect(String(r.error)).toContain('klass')
  })
})
