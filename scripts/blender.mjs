import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../tools/blender/ash.py', import.meta.url))
const result = spawnSync(process.env.BLENDER_BIN || 'blender', [
  '--background', '--factory-startup', '--python-exit-code', '1', '--python', script, '--', ...process.argv.slice(2),
], { stdio: 'inherit' })
if (result.error) {
  console.error('Set BLENDER_BIN to the Blender executable.', result.error.message)
}
process.exitCode = result.status ?? 1
