import { readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

// Bootstrap a fresh local database. Do not run against an existing installation.
for (const file of readdirSync('drizzle').filter((name) => name.endsWith('.sql')).sort()) {
  execFileSync(process.execPath, [
    '--import', './scripts/sites-env.mjs', './node_modules/wrangler/bin/wrangler.js',
    'd1', 'execute', 'DB', '--local', '--config', 'dist/server/wrangler.json',
    '--persist-to', '.wrangler/state', '--file', 'drizzle/' + file,
  ], { stdio: 'inherit' })
}
