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

Для героя команда `npm run model:hero -- --studio` также создаёт work/Hero.blend и work/Hero.png. Материал Suit принимает цвет игрока. Корень 07 модели Ash отделяет магазин от рукоятки для перезарядки.
