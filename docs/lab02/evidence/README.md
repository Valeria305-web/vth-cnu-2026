# Локальна перевірка

Середовище: Java 25, Node.js 24, PostgreSQL 17.4, Gradle 9.9.1.
Для тестів використано дві окремі тестові БД PostgreSQL через scripts/lab02-test-postgres.init.gradle.

## Команди й результати

```text
$ make build GRADLE_TEST_FLAGS="-I scripts/lab02-test-postgres.init.gradle"
BUILD SUCCESSFUL in 43s
Tests  22 passed (22)
✓ built in 733ms
make build exit status: 0

$ make test GRADLE_TEST_FLAGS="-I scripts/lab02-test-postgres.init.gradle"
BUILD SUCCESSFUL in 13s
Tests  22 passed (22)
make test exit status: 0

```

| Модуль | Тести | Помилки |
|---|---:|---:|
| match-analytics-service | 20 | 0 |
| rank-calculator-service | 3 | 0 |
| roster-service | 29 | 0 |
| frontend | 22 | 0 |

[HTTP health: три сервіси](health.txt) · [Сценарій передачі капітанства](captain.txt)

Ці результати підтверджують локальний запуск. Хмарний деплой не виконувався.

## Перевірка після виправлень

GitHub Actions [CI №15](https://github.com/Valeria305-web/vth-cnu-2026/actions/runs/49040254392), commit a21a20c8ef297d5c56095b2f50e6f3232255873b: Backend (Java 25 / Gradle / Testcontainers) — success; Frontend (Vite / Vitest) — success. Попередня таблиця вище належить до старої версії. Хмарний деплой не підтверджено.
