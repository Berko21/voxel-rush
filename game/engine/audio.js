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
// Pitch, tail length and transient gain for AK, M4, Eagle and sidearm.
const shots = [[166,.165,.26],[225,.11,.21],[126,.24,.31],[260,.095,.19]]
const noise = new WeakMap()
function noiseBuffer(ac) {
  let buf = noise.get(ac)
  if (!buf) {
    buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const samples = buf.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = r()*2-1
    noise.set(ac,buf)
  }
  return buf
}
export function bang() {
  if (!game.sound) return
  const [pitch,dur,gain] = shots[game.slot]
  const remote = game.p === game.friend
  const volume = remote ? .36 : 1
  play(pitch,dur,.17*volume,'sawtooth',35)
  if (!game.ac) return
  const ac = game.ac
  const buf = noiseBuffer(ac)
  const src = ac.createBufferSource(), env = ac.createGain(), t = ac.currentTime
  src.buffer = buf
  env.gain.value = gain*volume
  env.gain.exponentialRampToValueAtTime(.0001,t+dur)
  src.connect(env)
  env.connect(ac.destination)
  src.start(t,(game.elapsed * 3) % .7,dur)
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

// A sharp discharge, a low pressure pulse and two progressively darker echoes.
export function orbitalSound(gain) {
  if (!game.sound) return
  play(1640,.32,.075*gain,'triangle',85)
  play(148,.8,.25*gain,'sine',36)
  play(310,.46,.1*gain,'triangle',52)
  const ac = game.ac
  if (!ac) return
  const t = ac.currentTime
  const buf = noiseBuffer(ac)
  for (const [delay,cutoff,level,duration] of [[0,8400,.34,.31],[.055,1900,.47,1.32],[.31,730,.23,1.6]]) {
    const source = ac.createBufferSource(), filter = ac.createBiquadFilter(), env = ac.createGain()
    const start = t+delay
    source.buffer = buf
    source.loop = true
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(cutoff,start)
    filter.frequency.exponentialRampToValueAtTime(115,start+duration)
    env.gain.setValueAtTime(.0001,start)
    env.gain.linearRampToValueAtTime(gain*level,start+.006)
    env.gain.exponentialRampToValueAtTime(.0001,start+duration)
    source.connect(filter)
    filter.connect(env)
    env.connect(ac.destination)
    source.start(start,delay*2)
    source.stop(start+duration)
  }
}
