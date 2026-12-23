import '../../game/main.js'
import { lan } from './resources.mjs'
import { $, modal } from '../../game/ui/dom.js'
import { menu } from '../../game/ui/menu.js'

if (!lan) {
  $('share').hidden = true
  $('duo').onclick = () => modal(
    '<h2>Игра вдвоём</h2><p>Для двух устройств нужен комплект Voxel-Rush-LAN.zip. Распакуй его на ноутбуке и запусти START.cmd. Оба игрока открывают адрес из окна сервера в одной сети Wi-Fi.</p><button id="ok" class="orange">В меню</button>',
    menu,
  )
}
