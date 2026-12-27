# Модели

Союзный дрон, винты и поворотная турель собираются в [support.js](game/assets/support.js) из полигонов во время загрузки. Новых GLB для них нет. Проверка входит в `npm run test:perks`.

Игра читает файлы из `public/models/`. Исходный Python находится в `tools/blender/`, загрузчик в `game/engine/glb.js`. Выбери строку по задаче. Команда сборки модели перезапишет её GLB.

| Объект | Файлы GLB | Команда | Тест в tests/ |
| --- | --- | --- | --- |
| Герой и клон | hero.glb | `npm run model:hero` | viewmodel.mjs |
| АК-47 с руками | ash.glb | `npm run model:ash` | viewmodel.mjs |
| M4 с руками | frost.glb | `npm run model:frost` | viewmodel.mjs |
| Бегун, дрон, стрелок | runner.glb, drone.glb, shooter.glb | `npm run model:npcs` | npcs.mjs |
| Ернариус | ernarius.glb | `npm run model:ernarius` | ernarius.mjs |
| Кириллица | kirillitsa.glb | `npm run model:kirillitsa` | kirillitsa.mjs |
| Чиназавр | chinazavr.glb | `npm run model:chinazavr` | chinazavr.mjs |
| Бали | bali.glb | `npm run model:bali` | bali.mjs |
| Дом №21 | block21.glb | `npm run model:block21` | block21.mjs |
| Остальные типы зданий | district.glb | `npm run model:district` | district.mjs |

Для проверки одной модели запусти, например, `node --experimental-vm-modules tests/bali.mjs`. Для правки движений открой соответствующий файл в `game/assets/`. Поза и область урона проверяются вместе. Для обычной сборки игры Blender не нужен.

[Инструкция по Blender](tools/blender/README.md) описывает BLENDER_BIN, рендеры и экспорт. Команда `npm run model:city` собирает обзорную сцену. Студийные файлы и рендеры остаются в `work/`. Фотографии для портретов в репозиторий и сборку не добавляй.

Для героя команда `npm run model:hero -- --studio` также создаёт work/Hero.blend и work/Hero.png. Материал Suit принимает цвет игрока. Корень 07 модели Ash отделяет магазин от рукоятки для перезарядки. Кость ThumbTip наследует движение Thumb и разгибает кончик пальца. Перемычка между большим и указательным пальцами и накладки на кисти привязаны к Palm. Корень 09 позволяет направлять правый рукав к локтю при осмотре, сохраняя хват.

**M4 Frost / Aurora** собирается через `npm run model:frost` (добавь `-- --studio` для редактируемого Rush.Frost). Ледяные панели, прорезной хвост и шевроны находятся в frost.py, кисти общие с Ash. Осмотр: F/V на клавиатуре или удержание счётчика патронов на телефоне; короткое нажатие по-прежнему меняет слот. Для проверки рисования и жестов запусти tests/viewmodel.mjs и tests/browser-rig.mjs через браузерную проверку.

**Отделка Workshop:** рисунок орехового шпона, сколы металла, декоративные пластины и нашивки перчаток описаны в `tools/blender/surface_art.py`. Рисунки используют непрозрачные цветные грани вместо текстурных карт, чтобы одинаково читаться в обоих игровых рендерах. Имена частей, точки привязки и анимации прежние. Для пересборки запусти три команды: `npm run model:ash`, `npm run model:frost`, `npm run model:hero`.

## Смена скина без переписывания движений

1. Сгенерируй исходный шаблон через `npm run model:hero -- --studio` и работай в копии work/Hero.blend. Для рук и АК используй `npm run model:ash -- --studio`.
2. У героя 30 костей и точек крепления в Rush.Operator. Меняй геометрию в Edit Mode. Сохраняй имена Hero.*, родителей, материал Suit и свойство rushBone. Новую жёсткую деталь назови, например, Hero.Visor, назначь родителем Rush.Operator, укажи rushBone равным Head и привяжи все вершины к группе Head с весом 1. Примени геометрические модификаторы перед экспортом. Сохраняй узлы Grip, Front, Support и Load на соответствующих рукоятках и магазине. У каждого меша одна кость, мягкой деформации нет.
3. Для собственной копии выполни из корня проекта `blender -b work/MyHero.blend --python-exit-code 1 -P tools/blender/export_skin.py -- work/skin.glb`. Скрипт берёт исходную геометрию без позы и студии. Сгенерированный файл для проверки можно подставить вместо public/models/hero.glb. Не запускай затем model:hero поверх ручного экспорта.
4. Проверь `node --experimental-vm-modules tests/viewmodel.mjs`. Сверь прицел, руки на оружии и контакт обуви с землёй. При смене пропорций проверь суставы и досягаемость точек хвата. Для распространения изменённого героя сохрани воспроизводимые правки в tools/blender/hero.py.

В GLB скелет хранится в extras.rushRig, привязки в extras.rushBone. Движок рассчитывает позу по времени и состоянию боя. Обычные треки анимаций glTF не читаются. Замер в tests/browser-rig.mjs охватывает двух героев и АК на мобильном размере окна без карты, ИИ и сети.
