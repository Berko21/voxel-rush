import { get, save } from './storage.js'

const scales = { low: 0.6, medium: 0.8, high: 1 }
const stored = get('quality', 'high')
export const quality = {
  level: typeof stored === 'string' && Object.hasOwn(scales, stored) ? stored : 'high',
  get scale() {
    return scales[this.level]
  },
}

export function setQuality(level) {
  if (!Object.hasOwn(scales, level) || quality.level === level) return false
  quality.level = level
  save('quality', level)
  return true
}
