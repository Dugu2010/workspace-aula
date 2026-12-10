// Los cursos, el tutor y «Probar conexión» pueden resolver instancias de ChatModel distintas para la misma GPU.
import { cancelledError } from '../errors'

interface Waiter {
  exclusive: boolean
  start(): void
}

class LMStudioQueue {
  private active = 0
  private exclusive = false
  private readonly waiting = new Set<Waiter>()

  async run<T>(exclusive: boolean, signal: AbortSignal | undefined, work: () => Promise<T>): Promise<T> {
    if (signal?.aborted) throw cancelledError()
    await new Promise<void>((resolve, reject) => {
      const onAbort = () => {
        this.waiting.delete(waiter)
        reject(cancelledError())
        this.drain()
      }
      const waiter: Waiter = {
        exclusive,
        start: () => {
          signal?.removeEventListener('abort', onAbort)
          this.active++
          this.exclusive = exclusive
          resolve()
        }
      }
      this.waiting.add(waiter)
      signal?.addEventListener('abort', onAbort, { once: true })
      this.drain()
    })
    try {
      if (signal?.aborted) throw cancelledError()
      return await work()
    } finally {
      this.active--
      this.exclusive = false
      this.drain()
    }
  }

  private drain(): void {
    for (const waiter of this.waiting) {
      if (this.exclusive || (waiter.exclusive && this.active > 0)) return
      this.waiting.delete(waiter)
      waiter.start()
    }
  }
}

export const lmStudioRequests = new LMStudioQueue()
