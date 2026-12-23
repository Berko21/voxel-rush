import { decodeBlocks } from '../engine/glb.js'
import { quality } from '../engine/quality.js'

// Columns run west to east. Six-metre half-depth lots use Hall, Villa or Foundry.
const sites = [
  'Foundry STEEL', 'Depot CARGO', null, 'Villa PINES', 'Flats DAWN', 'Hotel LUNA',
  'Villa HILL', 'Ruin RADIO', 'Arcade SHOP', null, 'Terminal NORTH', 'Depot BOX',
  null, 'Flats ORBIT', 'Hotel HOTEL', 'Hall KINO', 'Arcade CAFE', 'Ruin TOWER',
  'Foundry FORGE', 'Terminal METRO', 'Arcade MARKET', 'Block21', 'Flats ATLAS', null,
  'Hall CLUB', 'Hotel ROYAL', null, 'Villa PARK', 'Ruin ECHO', 'Terminal EAST',
  'Foundry IRON', 'Depot MOTOR', 'Flats OASIS', null, 'Arcade PIZZA', 'Hotel SKY',
]
const lights = {
  Hall: 0xff5486, Foundry: 0xffa443, Villa: 0xffdb92, Hotel: 0xff5486, Arcade: 0x6ceeff,
  Terminal: 0x87ffbc, Ruin: 0xffa443, Flats: 0xffdb92, Depot: 0xffa443, Block21: 0xffa443,
}
export const lots = sites.map(site => {
  const [kind, sign] = site?.split(' ') ?? []
  return { kind, sign, accent: lights[kind] }
})

let blocks
export async function loadDistrict(request = fetch) {
  try {
    const response = await request('/models/district.glb')
    if (!response.ok) return false
    const names = new Set(lots.filter(c => c.sign).map(c => c.kind))
    blocks = decodeBlocks(await response.arrayBuffer(), names)
    return true
  } catch (error) {
    console.warn('Using built-in district', error)
    return false
  }
}

export function showDetails(distance) {
  return distance < (quality.level === 'low' ? 22 : quality.level === 'medium' ? 30 : 38)
}

export function drawDistrict(draw, part, distance) {
  const block = blocks?.get(part.kind)
  draw(block?.shell ?? part.fallback, part.x, 0, part.z)
  if (block && showDetails(distance)) draw(block.detail, part.x, 0, part.z)
}
