import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const [asset, ...args] = process.argv.slice(2)
if (!['hero', 'ash', 'frost', 'npcs', 'ernarius', 'kirillitsa', 'chinazavr', 'bali', 'block21', 'district', 'city'].includes(asset)) throw Error('Expected hero, ash, frost, npcs, ernarius, kirillitsa, chinazavr, bali, block21, district or city')
const script = fileURLToPath(new URL('../tools/blender/' + asset + '.py', import.meta.url))
const result = spawnSync(process.env.BLENDER_BIN || 'blender', [
  '--background', '--factory-startup', '--python-exit-code', '1', '--python', script, '--', ...args,
], { stdio: 'inherit' })
if (result.error) {
  console.error('Set BLENDER_BIN to the Blender executable.', result.error.message)
}
process.exitCode = result.status ?? 1
