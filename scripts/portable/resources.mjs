// Injected only into the downloadable edition. Nothing is fetched from the
// public game, including the leaderboard. LAN endpoints use the same origin.
import { get, save } from '../../game/engine/storage.js'

export const lan = document.documentElement.dataset.lan === '1'
const models = JSON.parse(document.getElementById('models').textContent)
let scores = get('portable.scores', [])
if (!Array.isArray(scores)) scores = []

export async function fetch(url, options) {
  if (Object.hasOwn(models, url)) {
    const data = atob(models[url])
    const bytes = new Uint8Array(data.length)
    for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i)
    return { ok: true, arrayBuffer: async () => bytes.buffer }
  }
  if (lan && (url === '/api/scores' || url === '/api/room')) return globalThis.fetch(url, options)
  if (url !== '/api/scores') throw Error('Network unavailable')
  const body = options?.body && JSON.parse(options.body)
  if (body?.name) return { ok: true, json: () => ({ id: body.name }) }
  if (body?.id && Number.isSafeInteger(body.score)) {
    const name = body.id
    const row = scores.find(v => v.name.toLowerCase() === name.toLowerCase())
    if (!row) scores.push({ name, score: body.score })
    else row.score = Math.max(row.score, body.score)
    scores = scores.sort((a,b) => b.score - a.score).slice(0, 5)
    save('portable.scores', scores)
  }
  return { ok: true, json: () => scores }
}
