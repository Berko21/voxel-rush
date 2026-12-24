import '../../game/main.js'
import { lan } from './resources.mjs'
import { start } from '../../game/engine/session.js'
import { game } from '../../game/engine/state.js'
import { catalog, makeCard } from '../../game/balance/perks.js'
import { grant } from '../../game/upgrades/effects.js'
import { $, modal, note } from '../../game/ui/dom.js'
import { menu } from '../../game/ui/menu.js'

if (!lan) {
  // Only the standalone file exposes the practice loadout. LAN games always start empty.
  $('share').textContent = 'Полигон'
  $('share').onclick = () => {
    modal('<h2>Полигон</h2><p>Начни с дроном, турелью, рикошетом и разрывными патронами.</p>' +
      '<p class="sub">Огонь, холод и пробитие уже открыты. Очки не попадут в топ.</p>' +
      '<button class="orange" id="practice">Испытать сборку</button>', menu)
    $('practice').onclick = () => {
      start()
      if (game.mode !== 'play') return
      game.hero.practice = true
      for (const key of ['drone', 'turret', 'bounce', 'blast', 'fire', 'ice', 'pierce']) {
        const q = catalog.find(c => c.key === key)
        grant(game.hero, makeCard(game.hero, q, q.tier))
      }
      note('Полигон · Комбинации смотри в паузе', 3)
    }
  }
  $('duo').onclick = () => modal(
    '<h2>Игра вдвоём</h2><p>Для двух устройств нужен комплект Voxel-Rush-LAN.zip. Распакуй его на ноутбуке и запусти START.cmd. Оба игрока открывают адрес из окна сервера в одной сети Wi-Fi.</p><button id="ok" class="orange">В меню</button>',
    menu,
  )
}
