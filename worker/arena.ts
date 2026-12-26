import { DurableObject } from 'cloudflare:workers'

// One relay per room. Only the first frame contains credentials.
export class Arena extends DurableObject<Cloudflare.Env> {
  private peers = new Map<string, WebSocket>()

  async fetch(request: Request) {
    const code = new URL(request.url).pathname.split('/').pop()
    const pair = new WebSocketPair()
    const socket = pair[1]
    socket.accept()
    let side = '', checking = false, closed = false
    const timeout = setTimeout(() => socket.close(1008, 'timeout'), 6000)
    const cleanup = () => {
      clearTimeout(timeout)
      closed = true
      if (this.peers.get(side) === socket) this.peers.delete(side)
    }
    socket.addEventListener('close', cleanup)
    socket.addEventListener('error', cleanup)
    socket.addEventListener('message', async ({ data }) => {
      if (typeof data !== 'string' || data.length > (side === 'host' ? 94000 : side ? 16500 : 128)) {
        socket.close(1009)
        return
      }
      if (!side) {
        if (checking) return
        checking = true
        try {
          const auth = JSON.parse(data)
          if (!['host','guest'].includes(auth.side) || typeof auth.key !== 'string' || auth.key.length !== 36)
            throw Error()
          const row = await this.env.DB!.prepare(
            "SELECT host, guest FROM rooms WHERE code=? AND updated>? AND coalesce(json_extract(input,'$.left'),0)=0"
          ).bind(code, Date.now()-60000).first<Record<string,string>>()
          if (!row || row[auth.side] !== auth.key || closed) throw Error()
          side = auth.side
          clearTimeout(timeout)
          this.peers.get(side)?.close(1000)
          this.peers.set(side, socket)
          socket.send('ready')
        } catch {
          socket.close(1008)
        }
        return
      }
      if (this.peers.get(side) !== socket) return
      const other = this.peers.get(side === 'host' ? 'guest' : 'host')
      if (other?.readyState === 1) other.send(data)
    })
    return new Response(null, {status:101, webSocket:pair[0]})
  }
}
