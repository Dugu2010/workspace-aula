// Todo lo de los modelos locales de Aula: ficha del ordenador, catálogo con su encaje, descargas verificadas (motor + modelo),
// registro de lo descargado, motor propio (llama.cpp) con apagado por inactividad y Ollama / LM Studio si ya están
// (port de `LocalAIKit/Manager/LocalModelService.swift`).
//
// Carpeta (`root`, normalmente `<datos>/Models`):
//   engine/…                       motor descargado (ver engine.ts)
//   <alias>/<archivo>.gguf         modelos (+ «.<archivo>.sha256» al terminar de comprobarlos)
//   installed.json                 qué hay descargado y con qué contexto (mismo formato que `LocalAI/installed.json` de Swift)
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { ggufFiles, ggufDownloadBytes, supportsOllamaQwen4 } from '@shared/agents'
import { tr } from '@shared/ai/i18n'
import type {
  DownloadPhase,
  FitEstimate,
  HardwareProfile,
  HardwareSummary,
  InstalledLocalModel,
  LocalCatalog,
  LocalCatalogEntry,
  LocalEngineStatus,
  LocalProgressEvent,
  LocalServerReport,
  ModelCard
} from '@shared/agents'
import { AulaError } from '../errors'
import { readJSON, writeJSONAtomic } from '../fs'
import { log } from '../log'
import { getSettings } from '../settings'
import { CancelledError, isCancellation } from '../agents/errors'
import { BUILTIN_CATALOG, catalogCard, ggufFileName, hubDownloadURL, modelAlias } from './catalog'
import { Downloader, DownloadError, progressFraction, type FetchLike, type FileDownload, type TransferProgress } from './downloader'
import { AulaEngine, type RunningServer } from './engine'
import { DEFAULT_FIT_POLICY, F16_FIT_POLICY, estimateFit, fitBudget, recommendedModels } from './fit'
import { probeHardware } from './hardware'
import { LoopbackHTTP } from './loopback'
import { DEFAULT_ORIGINS, detectLocalServers, OllamaClient, type ServerOrigins } from './servers'

export interface LocalAIServiceOptions {
  /** Carpeta de los modelos (`<datos>/Models`). */
  root: string
  /** Carpeta de la app Swift (`<datos>/LocalAI`): sus modelos ya descargados se traen sin volver a bajarlos. */
  legacyRoot?: string
  catalog?: ModelCard[]
  engine?: AulaEngine
  downloader?: Downloader
  fetch?: FetchLike
  hardware?: () => Promise<HardwareProfile>
  serverOrigins?: ServerOrigins
  /** Minutos sin uso tras los que se apaga el motor (libera la memoria del modelo). */
  idleShutdownMs?: number
  hub?: string
}

export type ProgressListener = (event: LocalProgressEvent) => void

export class LocalAIService {
  readonly root: string
  readonly engine: AulaEngine
  readonly catalog: ModelCard[]
  private readonly legacyRoot?: string
  private readonly downloader: Downloader
  private readonly hardwareProbe: () => Promise<HardwareProfile>
  private readonly serverOrigins?: ServerOrigins
  private readonly hub: string
  idleShutdownMs: number
  private readonly downloads = new Map<string, { controller: AbortController; promise: Promise<InstalledLocalModel> }>()
  private readonly listeners = new Set<ProgressListener>()
  private ollamaDownload?: { modelId: string; controller: AbortController; promise: Promise<string> }
  private engineLifetime = new AbortController()
  private startTask?: { key: string; promise: Promise<RunningServer> }
  private activeUses = 0
  private lastUse = Date.now()
  private idleTimer?: NodeJS.Timeout
  private migrated = false

  constructor(options: LocalAIServiceOptions) {
    this.root = options.root
    this.legacyRoot = options.legacyRoot
    this.catalog = options.catalog ?? BUILTIN_CATALOG
    this.downloader = options.downloader ?? new Downloader({ fetch: options.fetch })
    this.hardwareProbe = options.hardware ?? (() => probeHardware(this.root))
    this.engine = options.engine ?? new AulaEngine({ folder: join(this.root, 'engine'), fetch: options.fetch, hardware: () => this.hardwareProbe() })
    this.serverOrigins = options.serverOrigins
    this.idleShutdownMs = options.idleShutdownMs ?? 10 * 60_000
    this.hub = options.hub ?? 'https://huggingface.co'
  }

  get registryFile(): string {
    return join(this.root, 'installed.json')
  }

  /** Avisos de progreso de las descargas. Devuelve la función para dejar de escuchar. */
  onProgress(listener: ProgressListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private emit(event: LocalProgressEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event)
      } catch (err) {
        log.warn('[local-ai] aviso de progreso', err)
      }
    }
  }

  // MARK: Ordenador

  async hardware(): Promise<HardwareSummary> {
    const hw = await this.hardwareProbe()
    return { ...hw, budgetBytes: fitBudget(hw) }
  }

  estimate(card: ModelCard, hw: HardwareProfile, engine: 'aula' | 'other' = 'aula'): FitEstimate {
    return estimateFit(card, hw, engine === 'aula' ? DEFAULT_FIT_POLICY : F16_FIT_POLICY)
  }

  // MARK: Registro

  /** Lo descargado (un registro sin su archivo no cuenta: lo borraron a mano). */
  installed(): InstalledLocalModel[] {
    this.migrateLegacy()
    const list = readJSON<unknown>(this.registryFile)
    if (!Array.isArray(list)) return []
    return list.filter((m): m is InstalledLocalModel => isInstalledModel(m)
      && [m.file, ...(m.shards ?? []), ...(m.projector ? [m.projector] : [])].every((file) => existsSync(join(this.root, ...file.split('/')))))
  }

  private saveRegistry(list: InstalledLocalModel[]): void {
    mkdirSync(this.root, { recursive: true })
    writeJSONAtomic(this.registryFile, [...list].sort((a, b) => (a.installedAt < b.installedAt ? -1 : a.installedAt > b.installedAt ? 1 : 0)))
  }

  installedModel(idOrAlias: string): InstalledLocalModel | undefined {
    return this.installed().find((m) => m.alias === idOrAlias || m.id === idOrAlias)
  }

  /** Trae una vez los modelos de la app Swift (`<datos>/LocalAI/models/<alias>`) a la carpeta nueva (mismo disco: renombrar). */
  private migrateLegacy(): void {
    if (this.migrated || !this.legacyRoot) return
    this.migrated = true
    const legacyRegistry = readJSON<unknown>(join(this.legacyRoot, 'installed.json'))
    if (!Array.isArray(legacyRegistry) || legacyRegistry.length === 0) return
    try {
      const current = (readJSON<unknown[]>(this.registryFile) ?? []).filter(isInstalledModel)
      const known = new Set(current.map((m) => m.alias))
      let changed = false
      for (const m of legacyRegistry.filter(isInstalledModel)) {
        if (known.has(m.alias)) continue
        const from = join(this.legacyRoot, 'models', m.alias)
        const to = join(this.root, m.alias)
        if (!existsSync(join(this.legacyRoot, 'models', ...m.file.split('/')))) continue
        mkdirSync(this.root, { recursive: true })
        if (!existsSync(to)) renameSync(from, to)
        current.push(m)
        changed = true
      }
      if (changed) this.saveRegistry(current)
    } catch (err) {
      log.warn('[local-ai] no pude traer los modelos de la versión anterior', err)
    }
  }

  // MARK: Catálogo

  private canRunCurrentEngine(hw: HardwareProfile): boolean {
    if (hw.platform !== 'darwin') return true
    const [major, minor = 0] = hw.osVersion.split('.').map(Number)
    return major > 13 || (major === 13 && minor >= 3)
  }

  /** Ambos binarios Mach-O de b12977 requieren macOS 13.3. Los modelos del motor instalado antes siguen disponibles. */
  private runtimeProblem(card: ModelCard, hw: HardwareProfile): string | undefined {
    if (this.canRunCurrentEngine(hw)) return
    if (card.family !== 'qwen4-35b-a3b' && this.engine.availableBuild === 'b11429') return
    return tr('El motor nuevo de Aula necesita macOS 13.3 o posterior. También puedes elegir otro proveedor de IA.', 'Aula’s new engine needs macOS 13.3 or later. You can also choose another AI provider.')
  }

  async localCatalog(): Promise<LocalCatalog> {
    const hardware = await this.hardware()
    const installed = new Set(this.installed().map((m) => m.id))
    const compatible = this.catalog.filter((c) => !this.runtimeProblem(c, hardware))
    const recommended = recommendedModels(compatible, hardware).map((c) => c.id)
    const entries: LocalCatalogEntry[] = this.catalog.map((card) => ({
      card,
      fit: this.estimate(card, hardware),
      installed: installed.has(card.id),
      downloading: this.downloads.has(card.id),
      downloadProblem: this.runtimeProblem(card, hardware),
      recommended: recommended.includes(card.id)
    }))
    return { hardware, entries, recommended, engine: this.engineStatus() }
  }

  engineStatus(): LocalEngineStatus {
    const running = this.engine.running
    return {
      installed: !!this.engine.availableBuild,
      build: this.engine.availableBuild ?? this.engine.build,
      ...(running ? { running: { modelId: running.modelId, alias: running.alias, port: running.port, contextTokens: running.contextTokens, baseURL: running.baseURL } } : {})
    }
  }

  // MARK: Descargas

  /** Descarga un modelo (y el motor si falta), lo comprueba y lo registra. Dos llamadas para el mismo modelo comparten descarga. */
  download(modelId: string): Promise<InstalledLocalModel> {
    const existing = this.downloads.get(modelId)
    if (existing) return existing.promise
    const card = catalogCard(modelId, this.catalog)
    if (!card) return Promise.reject(new AulaError('not_found', tr(`No conozco el modelo «${modelId}».`, `I don’t know the model “${modelId}”.`)))
    const controller = new AbortController()
    const promise = this.runDownload(card, controller.signal).finally(() => this.downloads.delete(modelId))
    this.downloads.set(modelId, { controller, promise })
    return promise
  }

  /** Ollama verifica sus capas y conserva las descargas parciales. Solo un modelo curado y un servidor en loopback. */
  downloadOllama(modelId: string): Promise<string> {
    if (this.ollamaDownload?.modelId === modelId) return this.ollamaDownload.promise
    if (this.ollamaDownload) throw new AulaError('busy', tr('Hay otra descarga en Ollama.', 'An Ollama download is already running.'))
    const card = catalogCard(modelId, this.catalog)
    if (!card?.ollamaTag) throw new AulaError('not_found', tr('Esa variante no está disponible en Ollama.', 'This variant is unavailable in Ollama.'))
    const tag = card.ollamaTag
    const controller = new AbortController()
    const id = 'ollama:' + modelId
    const report = (state: LocalProgressEvent['state'], done = 0, total = 0) => this.emit({
      modelId: id, phase: 'model', state, fraction: total > 0 ? done / total : 0, bytesDone: done, bytesTotal: total
    })
    const promise = (async () => {
      const hardware = await this.hardwareProbe()
      const fit = this.estimate(card, hardware, 'other')
      if (fit.level === 'tooBig' || !fit.diskOK) throw new AulaError('local_fit', tr('Este modelo necesita más memoria o espacio libre.', 'This model needs more memory or free disk space.'))
      const origin = this.serverOrigins?.ollama ?? getSettings().ai.providers.find((p) => p.id === 'ollama')?.baseURL ?? DEFAULT_ORIGINS.ollama
      const client = OllamaClient.create(origin)
      if (!client) throw new AulaError('local_server', tr('Elige un servidor Ollama en este ordenador.', 'Choose an Ollama server on this computer.'))
      if (card.family === 'qwen4-35b-a3b' && !supportsOllamaQwen4(await client.version())) {
        throw new AulaError('local_server', tr('Actualiza Ollama a 0.40.21 o posterior para usar Qwen4.', 'Update Ollama to 0.40.21 or later to use Qwen4.'))
      }
      await client.pull(tag, (done, total) => report('running', done, total), controller.signal)
      if (controller.signal.aborted) throw new CancelledError()
      if (!await client.details(tag)) throw new AulaError('local_server', tr('Ollama aún no tiene el modelo. Puedes reanudar la descarga.', 'Ollama does not have the model yet. You can resume the download.'))
      report('done')
      return tag
    })().catch((err) => {
      report(controller.signal.aborted ? 'cancelled' : 'error')
      if (controller.signal.aborted) throw new CancelledError()
      throw err
    }).finally(() => { this.ollamaDownload = undefined })
    this.ollamaDownload = { modelId, controller, promise }
    return promise
  }

  /** Cancela una descarga (lo bajado se queda para continuar). */
  cancel(modelId: string): void {
    if (this.ollamaDownload && modelId === 'ollama:' + this.ollamaDownload.modelId) this.ollamaDownload.controller.abort()
    this.downloads.get(modelId)?.controller.abort()
  }

  cancelAll(): void {
    this.ollamaDownload?.controller.abort()
    for (const d of this.downloads.values()) d.controller.abort()
  }

  isDownloading(modelId: string): boolean {
    return this.downloads.has(modelId)
  }

  /** Archivos que forman el modelo (GGUF + proyector de visión). */
  modelFiles(card: ModelCard): FileDownload[] {
    const gguf = card.gguf
    if (!gguf) throw DownloadError.missingChecksum(card.name)
    const alias = modelAlias(card)
    const folder = join(this.root, alias)
    return ggufFiles(gguf).map((file) => ({
      url: hubDownloadURL(gguf.repo, file.path, gguf.revision, this.hub),
      destination: join(folder, ggufFileName(file.path)),
      bytes: file.bytes,
      sha256: file.sha256
    }))
  }

  private async runDownload(card: ModelCard, signal: AbortSignal): Promise<InstalledLocalModel> {
    const report = (phase: DownloadPhase, state: LocalProgressEvent['state'], p?: TransferProgress, error?: string): void => {
      this.emit({
        modelId: card.id,
        phase,
        state,
        bytesDone: p?.bytesDone ?? 0,
        bytesTotal: p?.bytesTotal ?? 0,
        fraction: p ? progressFraction(p) : state === 'done' ? 1 : 0,
        ...(p?.currentFile ? { currentFile: p.currentFile } : {}),
        ...(error ? { error } : {})
      })
    }
    let phase: DownloadPhase = 'engine'
    let last: TransferProgress | undefined
    try {
      const hw = await this.hardwareProbe()
      const problem = this.runtimeProblem(card, hw)
      if (problem) throw new AulaError('local_engine_unsupported', problem)
      if (!this.engine.isInstalled && this.canRunCurrentEngine(hw)) {
        await this.engine.install((p) => {
          last = p
          report('engine', 'running', p)
        }, signal)
      }
      phase = 'model'
      const files = this.modelFiles(card)
      await this.downloader.run(files, (p) => {
        last = p
        phase = progressFraction(p) >= 1 ? 'verifying' : 'model'
        report(phase, 'running', p)
      }, signal)
      phase = 'preparing'
      report('preparing', 'running', last)
      const fit = this.estimate(card, hw)
      const alias = modelAlias(card)
      const model: InstalledLocalModel = {
        id: card.id,
        alias,
        card,
        file: `${alias}/${ggufFileName(card.gguf!.path)}`,
        ...(card.gguf!.additionalShards ? { shards: card.gguf!.additionalShards.map((f) => `${alias}/${ggufFileName(f.path)}`) } : {}),
        ...(card.gguf!.visionProjector ? { projector: `${alias}/${ggufFileName(card.gguf!.visionProjector.path)}` } : {}),
        contextTokens: fit.contextTokens,
        installedAt: new Date().toISOString()
      }
      this.saveRegistry([...this.installed().filter((m) => m.alias !== alias), model])
      report('preparing', 'done', last ? { ...last, bytesDone: last.bytesTotal } : undefined)
      return model
    } catch (err) {
      if (isCancellation(err) || signal.aborted) {
        report(phase, 'cancelled', last)
        throw new CancelledError()
      }
      report(phase, 'error', last, err instanceof Error ? err.message : String(err))
      throw err
    }
  }

  /** Borra un modelo (apaga el motor si lo estaba usando). */
  delete(idOrAlias: string): void {
    const model = this.installedModel(idOrAlias)
    const card = catalogCard(idOrAlias, this.catalog)
    const alias = model?.alias ?? (card ? modelAlias(card) : undefined)
    if (!alias || !/^[a-z0-9._-]+$/.test(alias) || alias === 'engine') throw new AulaError('not_found', tr(`No conozco el modelo «${idOrAlias}».`, `I don’t know the model “${idOrAlias}”.`))
    this.cancel(model?.id ?? idOrAlias)
    if (this.engine.running?.alias === alias) this.engine.stop()
    rmSync(join(this.root, alias), { recursive: true, force: true })
    this.saveRegistry(this.installed().filter((m) => m.alias !== alias))
  }

  // MARK: Motor

  /**
   * Enciende (o reutiliza) el motor con un modelo descargado. `context` = el elegido al descargarlo si no se da. Las llamadas a
   * la vez comparten un solo arranque: nunca se lanzan dos servidores.
   */
  async ensureServer(idOrAlias: string, context?: number, signal?: AbortSignal): Promise<RunningServer> {
    if (signal?.aborted) throw new CancelledError()
    const m = this.installedModel(idOrAlias)
    if (!m) throw new AulaError('not_found', tr(`El modelo «${idOrAlias}» no está descargado.`, `The model “${idOrAlias}” isn’t downloaded.`))
    const ctx = context && context > 0 ? Math.min(Math.trunc(context), m.card.contextLength || context) : m.contextTokens
    const key = `${m.alias}#${ctx}`
    if (this.startTask?.key !== key) {
      const bytes = m.card.gguf ? ggufDownloadBytes(m.card.gguf) : 0
      // un modelo grande tarda en leerse del disco y subir a la GPU (≈ 150 MB/s como peor caso + margen)
      const loadTimeoutMs = Math.max(240_000, (bytes / 150e6 + 60) * 1000)
      // Si el modelo ya está registrado, reparar únicamente el motor. Los modelos anteriores pueden seguir sin red.
      const lifetime = this.engineLifetime.signal
      const requiresCurrentBuild = m.card.family === 'qwen4-35b-a3b'
      const ready = (requiresCurrentBuild ? this.engine.isInstalled : this.engine.availableBuild)
        ? Promise.resolve() : this.hardwareProbe().then((hw) => {
          const problem = this.runtimeProblem(m.card, hw)
          if (problem) throw new AulaError('local_engine_unsupported', problem)
          return this.engine.install(undefined, lifetime)
        })
      const promise = ready.then(() => this.engine.start({
        model: join(this.root, ...m.file.split('/')),
        projector: m.projector ? join(this.root, ...m.projector.split('/')) : undefined,
        alias: m.alias,
        modelId: m.id,
        context: ctx,
        requiresCurrentBuild,
        loadTimeoutMs
      }, lifetime))
      const task = { key, promise }
      this.startTask = task
      promise.then(
        () => {
          if (this.startTask === task) this.startTask = undefined
          // Incluso si quien pidió el arranque canceló mientras cargaba, el motor queda vigilado por inactividad
          this.touch()
          this.startIdleWatcher()
        },
        () => {
          if (this.startTask === task) this.startTask = undefined
        }
      )
    }
    const pending = this.startTask!.promise
    let server: RunningServer
    if (signal) {
      if (signal.aborted) throw new CancelledError()
      let onAbort: (() => void) | undefined
      try {
        server = await Promise.race([
          pending,
          new Promise<never>((_, reject) => {
            onAbort = () => reject(new CancelledError())
            signal.addEventListener('abort', onAbort, { once: true })
          })
        ])
      } finally {
        if (onAbort) signal.removeEventListener('abort', onAbort)
      }
    } else {
      server = await pending
    }
    this.touch()
    this.startIdleWatcher()
    return server
  }

  /** Marca uso (el motor no se apaga mientras haya peticiones en curso). */
  beginUse(): void {
    this.activeUses += 1
    this.lastUse = Date.now()
  }
  endUse(): void {
    this.activeUses = Math.max(0, this.activeUses - 1)
    this.lastUse = Date.now()
  }
  touch(): void {
    this.lastUse = Date.now()
  }

  private startIdleWatcher(): void {
    if (this.idleTimer) return
    const interval = Math.min(20_000, Math.max(50, this.idleShutdownMs / 4))
    this.idleTimer = setInterval(() => {
      if (!this.engine.running) return this.stopIdleWatcher()
      if (this.activeUses === 0 && Date.now() - this.lastUse > this.idleShutdownMs) {
        log.info('[local-ai] motor apagado por inactividad')
        this.engine.stop()
        this.stopIdleWatcher()
      }
    }, interval)
    this.idleTimer.unref?.()
  }

  private stopIdleWatcher(): void {
    if (this.idleTimer) clearInterval(this.idleTimer)
    this.idleTimer = undefined
  }

  stopEngine(): void {
    this.engineLifetime.abort()
    this.engineLifetime = new AbortController()
    this.startTask = undefined
    this.engine.stop()
    this.stopIdleWatcher()
  }

  /** Apaga todo al salir de la app. */
  shutdown(): void {
    this.cancelAll()
    this.stopEngine()
  }

  // MARK: Otros motores

  detectServers(): Promise<LocalServerReport[]> {
    if (this.serverOrigins) return detectLocalServers(this.serverOrigins)
    const origins: ServerOrigins = { ...DEFAULT_ORIGINS }
    try {
      const providers = getSettings().ai.providers ?? []
      for (const id of ['lmstudio', 'ollama'] as const) {
        const raw = providers.find((p) => p && p.id === id)?.baseURL
        const loopback = raw ? LoopbackHTTP.create(raw) : undefined
        if (loopback) origins[id] = loopback.origin
      }
    } catch {
      /* sin carpeta de ajustes en pruebas aisladas */
    }
    return detectLocalServers(origins)
  }

  /** El recomendado para este ordenador (el primero de la lista), con su encaje. */
  async recommended(): Promise<{ id: string; name: string; fit: FitEstimate } | undefined> {
    const hw = await this.hardwareProbe()
    const card = recommendedModels(this.catalog.filter((c) => !this.runtimeProblem(c, hw)), hw)[0]
    return card ? { id: card.id, name: card.name, fit: this.estimate(card, hw) } : undefined
  }
}

function isInstalledModel(m: unknown): m is InstalledLocalModel {
  if (typeof m !== 'object' || m === null) return false
  const v = m as Record<string, unknown>
  const alias = v.alias
  const safeFile = (file: unknown): file is string => typeof file === 'string' && !file.startsWith('/') && !file.includes('\\')
    && file.split('/').every((part) => part !== '.' && part !== '..' && part !== '')
  return (
    typeof v.id === 'string' &&
    typeof alias === 'string' && alias !== 'engine' && /^[a-z0-9][a-z0-9._-]*$/.test(alias) &&
    safeFile(v.file) &&
    (v.projector == null || safeFile(v.projector)) &&
    (v.shards === undefined || (Array.isArray(v.shards) && v.shards.every((file) => safeFile(file) && file.startsWith(alias + '/')))) &&
    typeof v.contextTokens === 'number' &&
    typeof v.card === 'object' &&
    v.card !== null
  )
}

