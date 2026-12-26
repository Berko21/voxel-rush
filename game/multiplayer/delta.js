// Every patch references an acknowledged full roster, never another patch.
// Late or dropped snapshots cannot accumulate position error.
export function encoder() {
  let stage, base, pending
  return (s, ack) => {
    if (s.stage !== stage || s.mode !== 'play') {
      stage = s.stage
      base = pending = null
    }
    if (!s.units?.length || s.mode !== 'play') return
    if (pending && ack === pending.seq) {
      base = pending
      pending = null
    }
    if (ack === 0) base = null
    if (!base || s.seq - base.seq >= 60) {
      if (!pending || s.seq - pending.seq >= 15) {
        pending = { seq: s.seq, rows: new Map(s.units.map(row => [row[0], row])) }
        s.keyframe = true
        return
      }
      if (!base) return
    }
    s.base = base.seq
    s.units = s.units.map(row => {
      const prev = base.rows.get(row[0])
      if (!prev || prev.length !== row.length) return row
      const out = [row[0], -1]
      let bits = 0
      for (let i = 1; i < row.length; i++) if (row[i] !== prev[i]) {
        bits |= 1 << i
        out.push(row[i])
      }
      out[1] = ~bits
      return out
    })
  }
}

export function decoder() {
  let frames = []
  return s => {
    if (s.base) {
      const frame = frames.find(f => f.seq === s.base && f.stage === s.stage)
      if (!frame) return 0
      for (let j = 0; j < s.units.length; j++) {
        const row = s.units[j]
        if (row[1] >= 0) continue
        const prev = frame.rows.get(row[0])
        if (!prev) return 0
        const copy = prev.slice()
        let n = 2
        for (let i = 1; i < copy.length; i++) if (~row[1] & (1 << i)) copy[i] = row[n++]
        if (n !== row.length) return 0
        s.units[j] = copy
      }
    }
    if (s.keyframe && Array.isArray(s.units)) {
      frames = [{ seq: s.seq, stage: s.stage, rows: new Map(s.units.map(row => [row[0], row])) }, ...frames.slice(0, 2)]
    }
    return frames[0]?.seq || 0
  }
}
