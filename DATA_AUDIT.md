# Проверка дашборда
Сборка от 2027-01-02 00:42

Проверено 201 панелей, 218 рядов и 260412 точек.
Ошибок данных — 0. Ошибок загрузки — 0. Пропусков на кривой доходности — 0.

Аудит проверяет полноту рядов, порядок дат, конечность значений, сводки и свечи OHLCV. Для золота сравниваются позиции в двух представлениях CFTC за общую дату. Проверка не подтверждает точность каждого значения у поставщика.

## Свежесть

| Панель | Ряд | Последнее наблюдение |
|---|---|---|
| nasdaq-breadth | Выросли | 2026-12-28 |
| credit-CRDQUSAPABIS | CRDQUSAPABIS | 2026-04-01 |
| credit-CRDQXMAPABIS | CRDQXMAPABIS | 2026-04-01 |
| credit-CRDQJPAPABIS | CRDQJPAPABIS | 2026-04-01 |
| credit-CRDQCNAPABIS | CRDQCNAPABIS | 2026-04-01 |
| fx-DEXUSEU | DEXUSEU | 2026-12-24 |
| fx-DEXUSUK | DEXUSUK | 2026-12-24 |
| fx-DEXJPUS | DEXJPUS | 2026-12-24 |
| fx-DEXCHUS | DEXCHUS | 2026-12-24 |
| nvda-position | Лонг | 2026-12-18 |
| nvda-position | Шорт | 2026-12-18 |
| nvda-oi | Открытый интерес | 2026-12-18 |
| nvda-oi | Открытый интерес в NVDA | 2026-12-18 |
| nvda-short | Акций в шорте | 2026-11-30 |

## Дополнительные данные

Выпусков инвестдомов — 18.
Контрактов CFTC с историей — 10.

- spx · 7294 наблюдений с 1998-01-02 по 2026-12-31
- vix · 7329 наблюдений с 1998-01-02 по 2026-12-31
- output · 347 наблюдений с 1998-01-01 по 2026-11-01
- prices · 346 наблюдений с 1998-01-01 по 2026-11-01

## Предупреждения поставщиков

- Breadth. 2027: Usecols do not match columns, columns expected but not found: ['Advances', 'Date', 'Unchanged', 'Declines']. Данные недоступны.
- nasdaq_nvda_short. HTTPSConnectionPool(host='api.nasdaq.com', port=443): Read timed out. (read timeout=15)
- binance_nvda_position. 451 Client Error:  for url: https://fapi.binance.com/futures/data/topLongShortPositionRatio?symbol=NVDAUSDT&period=1d&limit=30
- binance_nvda_oi. 451 Client Error:  for url: https://fapi.binance.com/futures/data/openInterestHist?symbol=NVDAUSDT&period=1d&limit=30
- nasdaq-breadth. Предыдущие данные за 2026-12-28
- nvda-position. Предыдущие данные за 2026-12-18
- nvda-oi. Предыдущие данные за 2026-12-18
- nvda-short. Предыдущие данные за 2026-11-30
- ETH. Пропущены противоречивые свечи поставщика: 2027-01-01
- ETH. Котировки расходятся. Доступна линия закрытия.
