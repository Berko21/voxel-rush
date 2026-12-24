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
    modal('<h2>Полигон</h2><p class="sub">Выбери набор. Очки не попадут в топ.</p>' +
      '<button class="orange" id="court">Клон · Король мертвецов</button>' +
      '<button id="lab">Лаборатория · двойной выбор</button>' +
      '<button id="legend">Армия · четыре дрона</button>' +
      '<button id="space">Орбита · лазер и ракеты</button>' +
      '<button id="practice">Стихии · дрон и турель</button>', menu)
    $('court').onclick = () => launch(['clone', 'necro', 'king'])
    $('lab').onclick = () => launch(['scientist', 'jackpot', 'fourth'])
    $('practice').onclick = () => launch(['drone', 'turret', 'bounce', 'blast', 'fire', 'ice', 'pierce'])
    $('legend').onclick = () => launch(['army', 'drone', 'fourth', 'dragon', 'ice', 'blast'])
    $('space').onclick = () => launch(['orbit', 'satellite', 'anti', 'chainBolt', 'pierce'])
    function launch(keys) {
      start()
      if (game.mode !== 'play') return
      game.hero.practice = true
      for (const key of keys) {
        const q = catalog.find(c => c.key === key)
        grant(game.hero, makeCard(game.hero, q, q.tier))
      }
      if (keys.includes('orbit')) {
        game.hero.orbitClock = 4
        game.hero.satelliteClock = 2
      }
      note('Полигон · Комбинации смотри в паузе', 3)
    }
  }
  $('duo').onclick = () => modal(
    '<h2>Игра вдвоём</h2><p>Для двух устройств нужен комплект Voxel-Rush-LAN.zip. Распакуй его на ноутбуке и запусти START.cmd. Оба игрока открывают адрес из окна сервера в одной сети Wi-Fi.</p><button id="ok" class="orange">В меню</button>',
    menu,
  )
}
