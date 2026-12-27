# Где менять Voxel Rush

Пути в таблице указаны относительно `game/`, кроме явно отмеченных путей приложения.

| Задача | Начать здесь | Связанный код |
| --- | --- | --- |
| Лёд, разряды, отравление | `assets/elements.js`, `upgrades/elements.js` | `engine/scene.js`, `multiplayer/link.js`, `../tests/session.mjs` |
| Эффекты горения | `assets/fire.js` | `assets/support.js`, `engine/scene.js`, `../tests/session.mjs` |
| Итоги и личные убийства | `ui/results.js`, `engine/session.js` | `engine/damage.js`, `multiplayer/sync.js` |
| Статичные машины и скамейки | `maps/city.js` | `enemies/navigation.js`, `ui/radar.js`, `../tests/duo.mjs` |
| HP, скорость, урон и состав волн | `balance/enemies.js`, функции stats и plan | `enemies/waves.js` |
| Рывок и глыба Ернариуса | `bosses/ernarius.js` | `weapons/projectiles.js`, stoneTick |
| Замах и струя Кириллицы | `bosses/kirillitsa.js` | `bosses/shared.js`, `ui/hud.js` |
| Топот Чиназавра и попадание волной | `bosses/chinazavr.js` | `engine/loop.js` |
| Прыжок Бали и отбрасывание | `bosses/bali.js` | `engine/damage.js`, area |
| Золотой бегун, Камикадзе, газ и Блэкаут | `enemies/ai.js`, `enemies/events.js`, `assets/events.js` | `engine/graphics.js`, `upgrades/choices.js`, `upgrades/deal.js`, `ui/radar.js`, `multiplayer/sync.js` |
| Таймеры, метеориты и ящики | `enemies/events.js`, `assets/events.js` | `tests/events.mjs`, `multiplayer/sync.js`, `ui/radar.js` |
| События и двойники | `balance/events.js`, `engine/encounter.js` | `enemies/waves.js`, `engine/scene.js`, `multiplayer/sync.js`, `tests/session.mjs` |
| Стрелок, дрон, бегун | `enemies/ai.js`, `enemies/attacks.js` | `enemies/navigation.js` |
| Орбитальный удар | `assets/orbital.js`, `engine/audio.js`, `engine/impacts.js` | `upgrades/legendary.js`, `balance/epic.js`, `../tests/legendary.mjs` |
| Взрывы, гранаты и падение мобов | `engine/impacts.js`, `assets/impacts.js` | `weapons/grenades.js`, `upgrades/epic.js`, `multiplayer/sync.js`, `../tests/duo.mjs`, `../tests/session.mjs` |
| Вспышки, гильзы, трассеры и попадания | `assets/shooting.js`, `engine/feedback.js` | `engine/audio.js`, `engine/damage.js`, `ui/hud.js`, `multiplayer/sync.js`, `../tests/session.mjs`, `../tests/duo.mjs` |
| Кости и точки крепления | `engine/rig.js`, `engine/glb.js` | `engine/graphics.js`, `../tools/blender/rig.py` |
| Движение тела, шаг, прыжок, хват | `assets/operator.js` | `assets/hero.js`, `engine/scene.js`, `multiplayer/sync.js` |
| Герой, клон и портреты | `assets/hero.js`, `ui/skins.js` | `engine/scene.js`, `tests/viewmodel.mjs` |
| Осмотр, инерция, нагрев и смена оружия | `assets/handling.js`, `assets/shooting.js` | `player/input.js`, `engine/scene.js`, `engine/graphics.js` |
| Перезарядка АК-47 | `assets/shooting.js`, `assets/viewmodel.js` | `engine/glb.js`, `tools/blender/ash.py` |
| Параметры оружия | `balance/weapons.js` | `weapons/guns.js`, `weapons/grenades.js` |
| Ходьба, мышь и сенсорное управление | `player/motion.js`, `player/input.js`, `player/mouse.js` | `ui/mouse-settings.js`, `engine/session.js`, `../tests/browser-mouse.mjs` |
| Клон и воскрешение | `upgrades/allies.js` | `engine/damage.js`, `upgrades/support.js`, `engine/scene.js` |
| Легендарные эффекты и таймеры | `upgrades/legendary.js` | `engine/loop.js`, `tests/legendary.mjs` |
| Эпические выстрелы, зоны, притяжение | `balance/epic.js`, `upgrades/epic.js` | `weapons/guns.js`, `weapons/projectiles.js`, `weapons/grenades.js` |
| Помощники, эффекты, сетевые снимки | `upgrades/support.js`, `assets/support.js` | `engine/scene.js`, `multiplayer/sync.js`, `../tests/epic.mjs` |
| Лечение и избыток HP | `upgrades/healing.js` | `upgrades/effects.js`, `player/pickups.js`, `upgrades/team.js` |
| Энциклопедия, личные открытия и счётчики | `upgrades/collection.js`, `ui/encyclopedia.js` | `ui/hud.js`, `../tests/builds.mjs`, `../tests/duo.mjs` |
| Слоты, замена, условия сочетаний | `balance/builds.js` | `upgrades/effects.js`, `../tests/builds.mjs` |
| Статусы, периодический урон и пробитие | `upgrades/elements.js`, `weapons/projectiles.js` | `engine/damage.js`, `engine/loop.js` |
| Бирюзовые карты и две выдачи за волну | `upgrades/team.js`, `upgrades/choices.js` | `multiplayer/sync.js`, `../tests/duo.mjs` |
| Каталог, уровни и потолки | `balance/perks.js` | `upgrades/effects.js` |
| Шансы, гарантии, слоты | `balance/rarity.js` | `upgrades/deal.js` |
| Выбор, пропуск и подтверждение, дуо | `upgrades/choices.js` | `multiplayer/sync.js`, `../tests/duo.mjs` |
| Защита от касаний, карточки и инвентарь | `upgrades/input.js`, `upgrades/panel.js` | `../tests/perks.mjs`, `../tests/browser-perks.mjs` |
| Сеть и задержка гостя | `multiplayer/link.js`, `multiplayer/prediction.js` | `multiplayer/sync.js`, `weapons/projectiles.js` |
| Комната и приглашения | `multiplayer/room.js` | `app/api/room/route.ts` в корне |
| Аптечки, выпадение, подбор | `maps/supply.js`, `engine/damage.js` | `player/pickups.js` |
| Дома, коллизии, обзор | `maps/city.js` | `enemies/navigation.js` |
| Застройка 36 участков и уровень детализации | `assets/district.js`, `maps/city.js`, `engine/glb.js` | `tools/blender/district.py`, `tests/district.mjs` в корне |
| Вывески, парки, машины, ограждения | `maps/streets.js`, `maps/city.js` | `engine/graphics.js` |
| Общая сцена города в Blender | `scripts/city-meshes.mjs` в корне | `tools/blender/city.py` в корне |
| Дом №21, фасад и дальняя детализация | `maps/city.js`, `assets/block21.js`, `engine/glb.js` | `tools/blender/block21.py`, `tests/block21.mjs` в корне |
| АК-47 и M4 от первого лица, GLB | `assets/viewmodel.js`, `engine/glb.js` | `tools/blender/README.md` и `tests/viewmodel.mjs` в корне |
| Модели и движения обычных врагов | `assets/npcs.js`, `engine/glb.js` | `tools/blender/npcs.py`, `tests/npcs.mjs` в корне |
| Модель и движения Ернариуса | `assets/ernarius.js`, `assets/npcs.js` | `tools/blender/ernarius.py`, `tests/ernarius.mjs` в корне |
| Модель, хват трубы и направление струи Кириллицы | `assets/kirillitsa.js`, `assets/npcs.js`, `multiplayer/link.js` | `tools/blender/kirillitsa.py`, `tests/kirillitsa.mjs` в корне |
| Модель Чиназавра, прыжок и приземление | `assets/chinazavr.js`, `assets/npcs.js`, `engine/scene.js` | `tools/blender/chinazavr.py`, `tests/chinazavr.mjs` в корне |
| Модель Бали, кудри и позы в прыжке | `assets/bali.js`, `assets/npcs.js`, `bosses/bali.js` | `tools/blender/bali.py`, `tests/bali.mjs` в корне |
| Модели, позы и туман | `assets/models.js`, `engine/scene.js` | `engine/graphics.js` |
| Ночной город, отражения, свет и тени | `engine/night-pass.js`, `engine/night-fx.js`, `engine/graphics.js` | `maps/city.js`, `engine/scene.js` |
| Декоративные сколы на фасадах | `engine/wall-marks.js` | `weapons/projectiles.js`, необязательное поле снимка `wallFx` |
| Качество графики, FPS и пинг | `engine/quality.js`, `ui/quality.js`, `ui/hud.js` | `engine/graphics.js`, `engine/loop.js` |
| Фонари, блики, мокрый асфальт | `engine/lighting.js` | `maps/city.js`, `engine/graphics.js` |
| Скины, радар, интерфейс боя | `ui/skins.js`, `ui/radar.js`, `ui/hud.js` | `app/page.tsx`, `app/globals.css` в корне |
| Автономная сборка и сервер домашней сети | `scripts/portable/build.mjs`, `scripts/portable/lan.mjs` в корне | `tests/portable.mjs`, `tests/lan.mjs` в корне |
| Проверки сборки и Chromium | `.github/workflows/check.yml` в корне | `tests/browser.mjs`, `package.json` в корне |
| Топ-5 и запись результата | `ui/leaderboard.js`, `engine/session.js` | `app/api/scores/route.ts` в корне |

## Жизненный цикл

React создаёт разметку в `app/page.tsx`. После монтирования клиент динамически импортирует `game/main.js`. Он подключает управление, меню и приглашения, затем запускает цикл кадров. Vite собирает дерево импортов. В public остаются шрифты, изображения, иконки и модели GLB.

`engine/state.js` хранит состояние одной вкладки. Начало матча в `engine/session.js` создаёт игрока, экипировку и массивы объектов. Каждый кадр `engine/loop.js` разбивает прошедшее время максимум на 180 мс суммарно с шагом до 20 мс, затем вызывает отрисовку сцены и интерфейса. Урон и таймеры рассчитываются в симуляции. Одна и та же константа радиуса используется для подсказки и попадания.

## Два игрока

В `multiplayer/link.js` приоритет у WebRTC. Если прямое соединение не установлено, доступный WebSocket связывает клиентов через `worker/arena.ts`. HTTP остаётся резервом и продлевает срок жизни комнаты. Подключение описано в [инструкции](DEPLOYMENT.md).

В `multiplayer/delta.js` ведущий сохраняет подтверждённый список противников и один ожидающий подтверждения. Для прежних врагов передаются ID, инвертированная маска изменённых полей и сами значения. При смене состава новые объекты приходят целиком. Изменения независимы друг от друга. На смене волны и после паузы создаётся новый базовый список. Старые клиенты без подтверждения получают полные данные.

В `multiplayer/rescue.js` ведущий определяет падение, проверяет дистанцию и препятствия, возвращает оружие. Параметры находятся в `balance/duo.js`. В `multiplayer/markers.js` ведущий определяет цель по прицелу, передаёт вид и координаты метки. `ui/duo.js` и `ui/radar.js` показывают подсказки. Проверки обоих игроков в `tests/duo.mjs`, сенсорного ввода в `tests/browser-perks.mjs`.

Ведущий считает ИИ, урон, выпадение, боезапас и награды. Гость сразу двигается у себя и отправляет позу и действия. Данные идут через WebRTC или через серверный обмен в комнате. Номер действия помогает не повторять выстрел. История положения врага ограничивает компенсацию задержки попадания до 220 мс.

`game.hero` обозначает локального персонажа, `game.friend` напарника. `game.p` временно меняется при выборе цели и расчёте инвентаря. `multiplayer/team.js` переключает экипировку только на время синхронного вызова asPartner и возвращает её в finally. Не сохраняйте ссылку на текущего игрока между кадрами без проверки.

Ведущий предлагает личные наборы по три или четыре карточки. Гость отправляет номер волны, этап личной выдачи, признак командного выбора и индекс. Индекс выбора −1 без удаляемой карты означает подтверждённый пропуск текущего предложения. При отсутствии личного бонуса игрок ждёт напарника. У каждого этапа отдельная версия инвентаря. Повторы и устаревшие ответы отбрасываются. После двух ответов ведущий один раз применяет каждый эффект и продолжает игру. Индекс в массиве perks служит сетевым идентификатором.

## Хранилища и проверки

В localStorage сохраняются настройки и локальный рекорд. Серверные таблицы описаны в `db/schema.ts`, миграции находятся в `drizzle/`. Для проверки игрового кода `tests/client.mjs` загружает настоящие ES-модули в отдельный контекст на игрока. Тесты воспроизводят пропущенные сообщения, но не измеряют реальную сетевую задержку. Для проверки соединения откройте две вкладки, создайте комнату и сравните выбор карточек в обеих.
