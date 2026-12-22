import { r } from './math.js'
import { game } from './state.js'
import { save } from './storage.js'
import { $ } from '../ui/dom.js'

export function play(freq = 520, d = 0.09, g = 0.04, type = 'square', end = freq * 0.65) {
  if (!game.sound) return
  try {
    game.ac ??= new AudioContext()
    if (game.ac.state === 'suspended') game.ac.resume()
    const o = game.ac.createOscillator(),
      v = game.ac.createGain(),
      t = game.ac.currentTime
    o.type = type
    o.frequency.value = freq
    o.frequency.exponentialRampToValueAtTime(end, t + d)
    v.gain.value = g
    v.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(v)
    v.connect(game.ac.destination)
    o.start()
    o.stop(t + d)
  } catch {}
}
export function bang() {
  play(game.slot === 2 ? 134 : 187, 0.17, 0.19, 'sawtooth', 32)
  if (!game.ac || !game.sound) return
  const dur = game.slot === 2 ? 0.24 : 0.13,
    buf = game.ac.createBuffer(1, game.ac.sampleRate * dur, game.ac.sampleRate),
    a = buf.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = (r() * 2 - 1) * 0.27 * (1 - i / a.length) ** 5
  const src = game.ac.createBufferSource()
  src.buffer = buf
  src.connect(game.ac.destination)
  src.start()
}
export function toggleSound() {
  game.sound = !game.sound
  save('sound', game.sound)
  $('sound').classList.toggle('mute', !game.sound)
  play()
  if ($('pauseSound')) $('pauseSound').textContent = game.sound ? 'Звук включён' : 'Звук выключен'
}
export function crunch(ms = 0.12, g = 0.12, low = 600) {
  if (!game.sound || !game.ac) return
  const a = game.ac.createBuffer(1, Math.round(game.ac.sampleRate * ms), game.ac.sampleRate),
    v = a.getChannelData(0)
  for (let i = 0; i < v.length; i++) v[i] = (r() * 2 - 1) * g * (1 - i / v.length) ** 2
  const src = game.ac.createBufferSource(),
    f = game.ac.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = low
  src.buffer = a
  src.connect(f)
  f.connect(game.ac.destination)
  src.start()
}
