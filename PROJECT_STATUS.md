# Voxel Rush · 26 декабря 2026

[Играть](https://voxel-rush-arena-kz.chivalrousdawn17.chatgpt.site) · [GitHub](https://github.com/Berko21/voxel-rush) · [Проверки](https://github.com/Berko21/voxel-rush/actions) · [Публикация](DEPLOYMENT.md)

| Что нужно | Где искать |
| --- | --- |
| Последний подтверждённый выпуск | Sites, версия 10, публичный доступ |
| Исходники этого выпуска | [releases/site-v10](https://github.com/Berko21/voxel-rush/tree/releases/site-v10) · [eabe874](https://github.com/Berko21/voxel-rush/commit/eabe8744ab57b2b09e361c983c3b15542cbf3f23) |
| Текущая разработка | [main](https://github.com/Berko21/voxel-rush/tree/main) · [отличия от выпуска](https://github.com/Berko21/voxel-rush/compare/releases/site-v10...main) |
| Файл для конкретной задачи | [Карта кода](ARCHITECTURE.md) · [Модели](ASSETS.md) · [Правила игры](GAME_DESIGN.md) |
| Что дальше | [Примочки и синергии](docs/perks/README.md) · [План](ROADMAP.md) · [Ошибки и проверки](BUGS.md) |

**Только в main** добавлены [энциклопедия синергий](docs/perks/synergy.md), [спасение и метки](docs/perks/duo.md). Исправлен случайный выход после выбора примочки. Добавлены итоги забега и разрушаемые машины и скамейки.

**Выпуск 10** включает [прокачку и события](GAME_DESIGN.md#волны-и-события). [Проверки](https://github.com/Berko21/voxel-rush/actions/runs/51645671372) пройдены. Сборки с разными правилами выдачи нельзя смешивать в одной комнате.

В игре 36 участков, 11 моделей GLB, четыре босса, соло и кооператив на двоих. Ведущий рассчитывает бой. Каждый игрок выбирает примочку отдельно. Общий топ-5 доступен в соло, сезон `night02`.

Номер выпуска задаёт Sites. Поле `version` в package.json относится к пакету. После следующей публикации обнови дату, ссылку на исходники и сравнение с main.
