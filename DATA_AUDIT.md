# Проверка дашборда
Сборка от 2026-12-26 18:40

Проверено 201 панелей, 218 рядов и 259934 точек.
Ошибок данных — 0. Ошибок загрузки — 0. Пропусков на кривой доходности — 0.

Аудит проверяет полноту рядов, порядок дат, конечность значений, сводки и свечи OHLCV. Для золота сравниваются позиции в двух представлениях CFTC за общую дату. Проверка не подтверждает точность каждого значения у поставщика.

## Свежесть

| Панель | Ряд | Последнее наблюдение |
|---|---|---|
| cs | CS index | 2026-09-01 |

## Дополнительные данные

Выпусков инвестдомов — 15.
Контрактов CFTC с историей — 10.

- spx · 7290 наблюдений с 1998-01-02 по 2026-12-24
- vix · 7325 наблюдений с 1998-01-02 по 2026-12-24
- output · 347 наблюдений с 1998-01-01 по 2026-11-01
- prices · 346 наблюдений с 1998-01-01 по 2026-11-01

## Предупреждения поставщиков

- nasdaq_nvda_short. HTTPSConnectionPool(host='api.nasdaq.com', port=443): Read timed out. (read timeout=15)
- binance_nvda_position. 451 Client Error:  for url: https://fapi.binance.com/futures/data/topLongShortPositionRatio?symbol=NVDAUSDT&period=1d&limit=30
- binance_nvda_oi. 451 Client Error:  for url: https://fapi.binance.com/futures/data/openInterestHist?symbol=NVDAUSDT&period=1d&limit=30
- Goldman Sachs. Лента не обновилась · ReadTimeoutError
