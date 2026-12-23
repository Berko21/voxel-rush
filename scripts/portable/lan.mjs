import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createInterface } from 'node:readline/promises'
import * as scores from '../../app/api/scores/route.ts'
import * as room from '../../app/api/room/route.ts'

const game = readFileSync(new URL('./Voxel-Rush.html', import.meta.url), 'utf8')
  .replace('data-lan="0"', 'data-lan="1"')
export async function route(req) {
  const path = new URL(req.url).pathname
  if (req.method === 'GET' && path === '/') {
    return new Response(game, {headers: {'content-type':'text/html; charset=utf-8'}})
  }
  if (req.method === 'GET' && path === '/api/scores') return scores.GET()
  if (req.method === 'POST' && path === '/api/scores') return scores.POST(req)
  if (req.method === 'POST' && path === '/api/room') return room.POST(req)
  return new Response(null,{status:404})
}

const privateIP = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
async function start() {
  const networks = Object.entries(networkInterfaces()).flatMap(([name, addresses]) =>
    addresses.filter(i => i.family === 'IPv4' && !i.internal && privateIP(i.address))
      .map(i => ({name,ip:i.address})))
  if (!networks.length) throw Error('Подключись к домашней сети Wi-Fi и попробуй снова.')
  let host = networks[0]
  if (networks.length > 1) {
    networks.forEach((v,i) => console.log(i+1, v.name, v.ip))
    const rl = createInterface({ input:process.stdin, output:process.stdout })
    const answer = await rl.question('Номер домашней сети Wi-Fi или Ethernet: ')
    rl.close()
    host = networks[Number(answer)-1]
    if (!host) throw Error('Нет такой сети.')
  }
  const server = createServer(async (req,res) => {
    const origin = 'http://' + host.ip + ':' + server.address().port
    const fail = n => res.writeHead(n).end()
    try {
      if (!privateIP(req.socket.remoteAddress) || 'http://' + req.headers.host !== origin ||
        (req.headers.origin && req.headers.origin !== origin)) return fail(403)
      if (!['GET','POST'].includes(req.method) || !req.url.startsWith('/')) return fail(400)
      const chunks = []
      let length = 0
      for await (const chunk of req) {
        length += chunk.length
        if (length > 94000) return fail(413)
        chunks.push(chunk)
      }
      const request = new Request(origin + req.url, {
        method:req.method, headers:{'content-type':req.headers['content-type'] || '', 'content-length':String(length)},
        body:req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      })
      const result = await route(request)
      res.writeHead(result.status, {
        'content-type':result.headers.get('content-type') || 'application/json',
        'cache-control':'no-store', 'x-content-type-options':'nosniff', 'x-frame-options':'DENY',
      })
      res.end(Buffer.from(await result.arrayBuffer()))
    } catch {
      fail(400)
    }
  })
  server.listen(0,host.ip,() => {
    console.log('\nVoxel Rush   /   LAN\n')
    console.log('Открой на обоих устройствах    http://' + host.ip + ':' + server.address().port + '/')
    console.log('\nВдвоём → Создать комнату. Второй игрок вводит код.\nОстановка сервера → Ctrl+C')
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await start()
