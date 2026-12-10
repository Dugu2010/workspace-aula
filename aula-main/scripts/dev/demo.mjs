import { spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const home = mkdtempSync(join(tmpdir(), 'aula-dev-'))
console.log('Demo data:', home)
const env = { ...process.env, AULA_HOME: home, AULA_FAKE_AI: '1', AULA_SEED: 'demo', AULA_SKIP_ONBOARDING: '1' }
if (process.argv.includes('--onboarding')) delete env.AULA_SKIP_ONBOARDING

// npm_execpath apunta al CLI de npm en los tres sistemas, incluso si la ruta contiene espacios.
const result = env.npm_execpath
  ? spawnSync(process.execPath, [env.npm_execpath, 'run', 'dev'], { env, stdio: 'inherit' })
  : spawnSync('npm', ['run', 'dev'], { env, stdio: 'inherit', shell: process.platform === 'win32' })
if (result.error) console.error(result.error.message)
process.exitCode = result.status ?? (result.signal === 'SIGINT' ? 130 : 1)
