# Voxel Rush · 24 декабря 2026

[Играть](https://voxel-rush-arena-kz.chivalrousdawn17.chatgpt.site) · [GitHub](https://github.com/Berko21/voxel-rush) · [Проверки](https://github.com/Berko21/voxel-rush/actions) · [Публикация](DEPLOYMENT.md)

| Что нужно | Где искать |
| --- | --- |
| Последний подтверждённый выпуск | Sites, версия 8, публичный доступ |
| Исходники этого выпуска | [releases/site-v8](https://github.com/Berko21/voxel-rush/tree/releases/site-v8) · [a7ad6b6](https://github.com/Berko21/voxel-rush/commit/a7ad6b6c9ca45c5bb7ed072a5519f6c06a9a1bae) |
| Текущая разработка | [main](https://github.com/Berko21/voxel-rush/tree/main) · [отличия от выпуска](https://github.com/Berko21/voxel-rush/compare/releases/site-v8...main) |
| Файл для конкретной задачи | [Карта кода](ARCHITECTURE.md) · [Модели](ASSETS.md) · [Правила игры](GAME_DESIGN.md) |
| Что дальше | [Примочки и синергии](docs/perks/README.md) · [План](ROADMAP.md) · [Ошибки и проверки](BUGS.md) |

**В main готова [тестовая прокачка](GAME_DESIGN.md#улучшения-в-main).** На сайте остаётся версия 8. Сборки с разными правилами выдачи нельзя смешивать в одной комнате.

В игре 36 участков, 11 моделей GLB, четыре босса, соло и кооператив на двоих. Ведущий рассчитывает бой. Каждый игрок выбирает примочку отдельно. Общий топ-5 доступен в соло, сезон `night02`.

Номер выпуска задаёт Sites. Поле `version` в package.json относится к пакету. После следующей публикации обнови дату, ссылку на исходники и сравнение с main.
