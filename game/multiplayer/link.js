import { encoder, decoder } from './delta.js'
import { statusFlags } from '../upgrades/elements.js'

// Snapshots use sequence numbers and optional acknowledged enemy rosters.
// Missing or late frames never block the next one.
export function link(q, io) {
  const encode = encoder(), decode = decoder()
  let roster, socket, socketAt, triedSocket = false
  const now = () => performance.now()
  let pc,
    channel,
    local,
    remote = false,
    negotiating = false,
    candidates = [],
    received = 0,
    signalUntil = 0
  let seq = 0,
    seen = 0,
    echo = 0,
    arrival = 0,
    lastPeer = now(),
    lastDirect = -Infinity,
    lastAck = -Infinity
  let lastRelay = -Infinity,
    lastSend = -Infinity,
    busy = 0,
    closed = false,
    timer,
    urgent = true,
    delay = 100,
    failures = 0,
    nextRetry = 0
  const ready = () => channel?.readyState === 'open' || channel?.readyState === 1
  const direct = (t) => ready() && t - lastDirect < 750 && t - lastAck < 1100
  function shutdown() {
    try {
      channel?.close()
      pc?.close()
    } catch {}
    pc = channel = null
  }
  function close() {
    closed = true
    clearTimeout(timer)
    if (ready())
      try {
        channel.send('{"left":true}')
      } catch {}
    socket?.close()
    shutdown()
  }
  // Allow ICE to establish the direct path first. Until both peers exchange
  // live messages, the normal HTTP relay continues to run.
  function openSocket() {
    triedSocket = true
    try {
      const url = new URL('/api/arena/' + q.code, location.href)
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(url)
      socket.onopen = () => {
        if (closed) return socket.close()
        socket.send(JSON.stringify({ side:q.side, key:q.key }))
      }
      socket.onmessage = e => {
        if (closed || e.data !== 'ready' || direct(now())) return socket.close()
        q.noRTC = true
        shutdown()
        lastDirect = lastAck = -Infinity
        attach(socket)
        wake()
      }
    } catch { socket?.close() }
  }
  function attach(dc) {
    if (closed) {
      dc.close()
      return
    }
    channel = dc
    dc.onopen = wake
    dc.onclose = () => {
      lastRelay = -Infinity
      wake()
    }
    dc.onmessage = (ev) => {
      if (channel !== dc) return
      if (closed || typeof ev.data !== 'string' || ev.data.length > 94000) return
      try {
        receive(JSON.parse(ev.data), true, 0)
      } catch {}
    }
  }
  async function describe(offer) {
    const rtc = pc
    await rtc.setLocalDescription(offer ? await rtc.createOffer() : await rtc.createAnswer())
    if (!closed && rtc === pc) {
      local = { type: rtc.localDescription.type, sdp: rtc.localDescription.sdp }
      wake()
    }
  }
  async function signal(offer) {
    if (negotiating || closed || !q.peer || typeof RTCPeerConnection === 'undefined' || q.noRTC) return
    negotiating = true
    try {
      if (!pc) {
        signalUntil = now() + 15000
        pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] })
        pc.onicecandidate = (ev) => {
          if (ev.candidate && candidates.length < 16) {
            candidates.push(ev.candidate.toJSON())
            wake()
          }
        }
        if (q.side === 'host') {
          attach(pc.createDataChannel('arena', { ordered: false, maxRetransmits: 0 }))
          await describe(true)
        } else pc.ondatachannel = (e) => attach(e.channel)
      }
      if (!offer || closed) return
      if (!remote) {
        const type = q.side === 'guest' ? 'offer' : 'answer'
        if (offer.type !== type || typeof offer.sdp !== 'string') return
        await pc.setRemoteDescription({ type, sdp: offer.sdp })
        remote = true
        if (q.side === 'guest') await describe(false)
      }
      const list = offer.candidates
      if (Array.isArray(list))
        while (!closed && received < Math.min(list.length, 16)) {
          try {
            await pc.addIceCandidate(list[received++])
          } catch {}
        }
    } catch {
      q.noRTC = true
      shutdown()
    } finally {
      negotiating = false
    }
  }
  function frame(t, relay, heartbeat = false) {
    const msg = heartbeat ? { profile: q.me, heartbeat: true } : io.snapshot()
    msg.seq = ++seq
    if (!heartbeat) {
      if (q.side === 'guest') msg.roster = roster ?? 0
      else if (roster != null) encode(msg, roster)
    }
    msg.t = Math.round(t)
    msg.echo = echo
    msg.held = Math.round(t - arrival)
    msg.directAck = t - lastDirect < 750
    if (relay && local && !heartbeat && !q.noRTC && t < signalUntil)
      msg.signal = { ...local, candidates }
    return msg
  }
  function receive(s, fast, age) {
    if (closed || !s) return
    if (s.left) {
      io.lost()
      return
    }
    const t = now()
    if (!fast && age > 25000 && !direct(t)) {
      io.lost()
      return
    }
    if (fast) {
      lastDirect = t
      if (s.directAck) lastAck = t
    }
    if (!q.peer) {
      io.peer(s.profile)
      // The initial join profile has no sequence number. Start the timeout
      // here, regardless of how long the host waited alone in the lobby.
      lastPeer = t
    }
    if (!fast && !direct(t)) signal(s.signal)
    if (s.heartbeat || !Number.isSafeInteger(s.seq) || s.seq <= seen || (!fast && age > 1500)) return
    seen = s.seq
    lastPeer = arrival = t
    echo = s.t
    if (s.echo > 0) {
      const ms = t - s.echo - s.held
      if (ms >= 0 && ms < 5000) q.rtt = q.rtt == null ? ms : 0.77 * q.rtt + 0.23 * ms
    }
    if (q.side === 'guest') {
      roster = decode(s)
      if (s.base && !roster) return
    } else if (Number.isSafeInteger(s.roster)) roster = s.roster
    io.receive(s)
  }
  async function relay(t, heartbeat) {
    lastRelay = t
    busy++
    try {
      const d = await io.exchange(frame(t, true, heartbeat))
      if (closed) return
      delay = 0.75 * delay + 0.25 * (now() - t)
      failures = 0
      receive(d.packet, false, d.age || 0)
    } catch (err) {
      if (closed) return
      if (err.message === '410' && !direct(now())) {
        io.lost()
        return
      }
      nextRetry = now() + Math.min(1400, 90 * 2 ** Math.min(4, failures++))
    } finally {
      busy--
      if (urgent && !direct(now())) wake()
    }
  }
  function wake() {
    if (closed) return
    urgent = true
    clearTimeout(timer)
    timer = setTimeout(pump, 0)
  }
  function pump() {
    if (closed) return
    const t = now(),
      fast = direct(t),
      active = io.active()
    if (q.socket && q.peer && !triedSocket && !fast && typeof WebSocket !== 'undefined') {
      socketAt ??= t + (typeof RTCPeerConnection === 'undefined' ? 0 : 3500)
      if (t >= socketAt) openSocket()
    }
    q.socketActive = fast && channel === socket
    q.direct = fast && !q.socketActive
    if (q.peer ? t - lastPeer > 22000 : failures > 8) {
      io.lost()
      return
    }
    // Send small guest inputs at 40 Hz. Keep the heavier world snapshots at 30 Hz.
    const crowded = channel?.bufferedAmount > 8000 || q.rtt > 200
    const step = !active ? 120 : q.side === 'guest' ? 25 : crowded ? 55 : 33
    let sent = false
    if (ready() && (urgent || t - lastSend >= step) && channel.bufferedAmount < 16000) {
      try {
        channel.send(JSON.stringify(frame(t, false)))
        lastSend = t
        sent = true
      } catch {}
    }
    // Renew only the lease over HTTP when both directions are working.
    const period = fast ? 4500 : active ? Math.max(50, Math.min(160, delay * 0.52)) : q.peer ? 150 : 360
    const limit = fast || !active ? 1 : 2
    if (
      t >= nextRetry &&
      busy < limit &&
      (t - lastRelay >= period || (!fast && urgent && t - lastRelay >= 14))
    ) {
      relay(t, fast)
      if (!fast) urgent = false
    }
    // A full relay queue must not swallow a pick, shot or key release.
    if (fast && sent) urgent = false
    timer = setTimeout(
      pump,
      Math.max(5, Math.min(active ? 17 : 55,
        ready() ? step - (now() - lastSend) : Infinity,
        !fast && busy < limit ? Math.max(nextRetry, lastRelay + (urgent ? 14 : period)) - now() : Infinity)),
    )
  }
  if (q.peer) signal()
  pump()
  return { close, wake }
}

// Only visual state crosses the wire for enemies and particles.
const round = (n) => Math.round(n * 100) / 100
const pos = (v) => [round(v.x), round(v.y), round(v.z)]
export function packScene(enemies, bullets, bombs, particles, stains) {
  return {
    units: enemies.map((e) => [
      e.id,
      e.type,
      ...pos(e),
      e.state,
      round(e.time),
      round(e.aim),
      round(e.swing),
      round(e.blink),
      round(e.phase),
      e.cycle,
      e.tx == null ? null : round(e.tx),
      e.tz == null ? null : round(e.tz),
      Math.ceil(e.hp),
      e.max,
      // Append height only when the water jet targets a player above ground.
      ...(statusFlags(e) ? [e.ty == null ? null : round(e.ty), statusFlags(e)] :
        (e.state === 'jetWarn' || e.state === 'jet') && e.ty > 1 ? [round(e.ty)] : []),
    ]),
    shots: bullets.map((b) =>
      b.stone
        ? [
            3,
            ...pos(b),
            round(b.age),
            round(b.tx),
            round(b.tz),
            round(b.duration),
            round(b.x0),
            round(b.z0),
          ]
        : [
            b.water ? 2 : b.enemy ? 1 : 0,
            ...pos(b),
            round(b.vx),
            round(b.vy),
            round(b.vz),
            round(b.angle || 0),
          ],
    ),
    bombs: bombs.map((b) => [...pos(b), round(b.vx), round(b.vy), round(b.vz),
      ...(b.byGuest && b.life>1.08 ? [1] : [])]),
    debris: particles
      .slice(-10)
      .map((v) => [...pos(v), v.k, round(v.life), round(v.vx), round(v.vy), round(v.vz)]),
    stains: stains.slice(-5).map((v) => [round(v.x), round(v.z), v.k, round(v.angle), round(v.size)]),
  }
}
export function unpackScene(s) {
  return {
    enemies: s.units.map(
      ([id, type, x, y, z, state, time, aim, swing, blink, phase, cycle, tx, tz, hp, max, ty, status]) => ({
        status,
        id,
        type,
        x,
        y,
        z,
        state,
        time,
        aim,
        swing,
        blink,
        phase,
        cycle,
        tx,
        ty,
        tz,
        hp,
        max,
      }),
    ),
    bullets: s.shots.map(([kind, x, y, z, a, b, c, d, x0, z0]) =>
      kind === 3
        ? { stone: true, x, y, z, age: a, tx: b, tz: c, duration: d, x0, z0 }
        : { x, y, z, enemy: kind !== 0, water: kind === 2, vx: a, vy: b, vz: c, angle: d },
    ),
    bombs: s.bombs.map(([x, y, z, vx, vy, vz, localLaunch]) => ({ x, y, z, vx, vy, vz, localLaunch })),
    particles: s.debris.map(([x, y, z, k, life, vx, vy, vz]) => ({ x, y, z, k, life, vx, vy, vz })),
    stains: s.stains.map(([x, z, k, angle, size]) => ({ x, z, k, angle, size })),
  }
}
