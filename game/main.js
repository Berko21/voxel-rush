import { loadHero } from './assets/hero.js'
import { loadDistrict } from './assets/district.js'
import { loadBlock21 } from './assets/block21.js'
import { preloadNPCs } from './assets/npcs.js'
import { preloadRifles } from './assets/viewmodel.js'
import { guns } from './balance/weapons.js'
import { play, toggleSound } from './engine/audio.js'
import { frame } from './engine/loop.js'
import { r } from './engine/math.js'
import { pause, start } from './engine/session.js'
import { game } from './engine/state.js'
import { get, save } from './engine/storage.js'
import { leaveRoom } from './multiplayer/room.js'
import { bindMouseSettings, mouseSettings } from './ui/mouse-settings.js'
import { bindInput } from './player/input.js'
import { $, close, modal, toast } from './ui/dom.js'
import { encyclopedia } from './ui/encyclopedia.js'
import { ranks } from './ui/leaderboard.js'
import { fullscreen, icon, menu } from './ui/menu.js'
import { graphicsMenu } from './ui/quality.js'
import { choose, showSkins } from './ui/skins.js'

$('nick').value = get('nick', '')
$('hud').classList.toggle('touch', game.touch)
for (let i = 0; i < 34; i++) {
  const el = document.createElement('b')
  el.style.cssText =
    'left:' +
    r() * 98 +
    '%;top:' +
    (55 + r() * 60) +
    '%;width:' +
    (2 + r() * 4) +
    'px;aspect-ratio:1;animation-delay:-' +
    r() * 8 +
    's'
  $('embers').append(el)
}
$('sound').classList.toggle('mute', !game.sound)
$('sound').onclick = toggleSound
$('graphics').onclick = graphicsMenu
$('full').onclick = fullscreen
$('share').onclick = async () => {
  const url = location.origin + '/'
  try {
    if (navigator.share)
      await navigator.share({ title: 'Voxel Rush', text: 'Побьёшь мой рекорд в Voxel Rush?', url })
    else {
      await navigator.clipboard.writeText(url)
      toast('Ссылка скопирована')
    }
  } catch (e) {
    if (e.name !== 'AbortError') prompt('Скопируй ссылку', url)
  }
}
$('close').onclick = close
$('overlay').onclick = (e) => {
  if (e.target === $('overlay')) close()
}
$('collection').onclick = () => encyclopedia(menu)
$('help').onclick = () => {
  modal(
    `<h2>Управление</h2>${!game.touch ? mouseSettings() : ''}<div class="helptext">
${game.touch ? '<p><b>Телефон</b> · Левый стик для ходьбы. Веди пальцем справа или по кнопке огня, чтобы целиться. Удерживай ◎ для стрельбы. Нажми на патроны для смены оружия. Удерживай для осмотра оружия.</p>' : ''}
<p><b>ПК</b> · WASD для ходьбы, мышь для обзора, левая кнопка для огня. Пробел для прыжка, R для перезарядки, 1, 2, Q или колесо для смены оружия. V для осмотра оружия, в соло также F. Esc или P освобождает курсор и открывает паузу с настройкой мыши.</p>
<p><b>Выживание</b> · Бегун приносит 100 очков, дрон 175, стрелок 300, босс 1500. Каждая волна сильнее предыдущей. После зачистки есть 5 секунд на сбор предметов.</p>
<p><b>Дуо</b> · Метка по прицелу · средняя кнопка мыши, F или ◎. Если напарник упал, подойди к красному кресту и удерживай E или кнопку помощи. Есть 20 секунд.</p>
<p><b>Граната</b> · Нажми G или кнопку с гранатой, чтобы бросить её по прицелу. Запас до 4 штук. Броня принимает урон первой. Аптечки, боеприпасы и гранаты видны на радаре. В домах лежат постоянные аптечки. Запас пополняется через каждые три волны. На каждой пятой волне выше шанс редких бонусов.</p></div><button id="ok" class="orange">Понятно</button>`,
    menu,
    true,
  )
  if (!game.touch) bindMouseSettings()
}
$('modal').addEventListener('click', (e) => {
  if (e.target.id === 'ok') close()
})
$('armory').onclick = () => {
  modal(
    '<h2>Арсенал</h2><p>Выбери оружие на старте. В бою доступны оба автомата. Пистолет выдаётся при падении в дуо.</p><div class="guns">' +
      guns.slice(0, 2)
        .map(
          (g, i) =>
            '<button data-g="' +
            i +
            '" class="' +
            (i === game.first ? 'selected' : '') +
            '">' +
            icon(i) +
            g.name +
            '<small>Урон ' +
            g.damage +
            ' · Магазин ' +
            g.mag +
            '</small></button>',
        )
        .join('') +
      '</div><button id="ok" class="orange">Готово</button>',
    menu,
  )
  document.querySelectorAll('[data-g]').forEach(
    (b) =>
      (b.onclick = () => {
        game.first = +b.dataset.g
        save('weapon', game.first)
        play()
        document.querySelector('.selected').classList.remove('selected')
        b.classList.add('selected')
      }),
  )
}
$('ranks').onclick = ranks
$('pause').onclick = pause
$('start').onclick = start
$('nick').onkeydown = (e) => {
  if (e.key === 'Enter') start()
}
bindInput()
if (typeof fetch === 'function') {
  preloadRifles()
  preloadNPCs()
  void loadHero()
  // The software renderer caches scenery while the camera stays still.
  for (const load of [loadBlock21, loadDistrict]) {
    void load().then(loaded => {
      if (loaded) game.render?.invalidateBackground()
    })
  }
}
requestAnimationFrame(frame)
choose(game.skinIndex)
$('duo').onclick = () => showSkins()
$('suit').onclick = () => showSkins(true)
addEventListener('pagehide', leaveRoom)
const invitation = new URLSearchParams(location.search).get('room')
if (invitation && /^[A-F0-9]{8}$/.test(invitation)) {
  history.replaceState(null, '', '/')
  showSkins(false, invitation)
}
