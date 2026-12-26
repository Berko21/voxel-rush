// Each browser tab gets its own module cache, DOM and state. No WebRTC, D1 or GPU needed.
import { createContext, SourceTextModule } from 'node:vm'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'

export async function createClient(browser = {}) {
  const noop = () => {}
  const nodes = new Map()
  function element() {
    return {
      style: {},
      firstChild: { style: {} },
      append: noop,
      setAttribute: noop,
      blur: noop,
      addEventListener: noop,
      classList: { toggle: noop, add: noop },
      getContext: () => new Proxy({}, { get: () => noop }),
    }
  }
  const document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, element())
      return nodes.get(id)
    },
    createElement: element,
    querySelectorAll: () => [],
    addEventListener: noop,
  }
  const context = createContext({
    TextDecoder,
    document,
    innerWidth: 1280,
    innerHeight: 720,
    matchMedia: () => ({ matches: false }),
    location: { search: '' },
    URLSearchParams,
    requestAnimationFrame: noop,
    addEventListener: noop,
    console,
    performance,
    ...browser,
  })
  const cache = new Map()
  function load(identifier) {
    if (!cache.has(identifier))
      cache.set(
        identifier,
        new SourceTextModule(readFileSync(identifier, 'utf8'), { context, identifier }),
      )
    return cache.get(identifier)
  }
  const entry = load(resolve('game/main.js'))
  await entry.link((specifier, parent) => load(resolve(dirname(parent.identifier), specifier)))
  await entry.evaluate()
  const get = (module) => cache.get(resolve('game', module + '.js')).namespace
  const { game } = get('engine/state')
  game.sound = false
  return { game, get, document }
}
