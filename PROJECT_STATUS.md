# Voxel Rush · 27 декабря 2026

[Играть](https://voxel-rush-arena-kz.chivalrousdawn17.chatgpt.site) · [GitHub](https://github.com/Berko21/voxel-rush) · [Проверки](https://github.com/Berko21/voxel-rush/actions) · [Публикация](DEPLOYMENT.md)

| Что нужно | Где искать |
| --- | --- |
| Последний подтверждённый выпуск | Sites, версия 11, публичный доступ |
| Исходники этого выпуска | [releases/site-v11](https://github.com/Berko21/voxel-rush/tree/releases/site-v11) · [df4eb4b](https://github.com/Berko21/voxel-rush/commit/df4eb4b4b8f5a37aa230c7a18ab73c25b474c32b) |
| Текущая разработка | [main](https://github.com/Berko21/voxel-rush/tree/main) · [отличия от выпуска](https://github.com/Berko21/voxel-rush/compare/releases/site-v11...main) |
| Файл для конкретной задачи | [Карта кода](ARCHITECTURE.md) · [Модели](ASSETS.md) · [Правила игры](GAME_DESIGN.md) |
| Что дальше | [Примочки и синергии](docs/perks/README.md) · [План](ROADMAP.md) · [Ошибки и проверки](BUGS.md) |

**В main после выпуска 11** добавлены эффекты стрельбы и попаданий, анимации огня, льда, электричества и яда, метеоритные ямы, пропуск выбора и подсказки при замене примочек. Машины и скамейки снова неразрушимы. [Проверки сборки с метеоритами](https://github.com/Berko21/voxel-rush/actions/runs/52002067346) пройдены. Эти изменения ещё не опубликованы на сайте.

**В выпуске 11** доступны [энциклопедия синергий](docs/perks/synergy.md), [спасение и метки](docs/perks/duo.md). Исправлен случайный выход после выбора примочки. Добавлены итоги забега и разрушаемые машины и скамейки.

Во время тумана радар выключен. Для дуо доступны WebRTC и HTTP. [Проверки](https://github.com/Berko21/voxel-rush/actions/runs/51967573283) пройдены. Сборки с разными правилами выдачи нельзя смешивать в одной комнате.

В игре 36 участков, 11 моделей GLB, четыре босса, соло и кооператив на двоих. Ведущий рассчитывает бой. Каждый игрок выбирает примочку отдельно. Общий топ-5 доступен в соло, сезон `night02`.

Номер выпуска задаёт Sites. Поле `version` в package.json относится к пакету. После следующей публикации обнови дату, ссылку на исходники и сравнение с main.
