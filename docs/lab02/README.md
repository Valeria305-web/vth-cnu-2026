# Лабораторна робота №2. Valorant Tactical Hub

Група КС-23: Назарій Козинець, Валерія Прилепська, Єгор Луценко, Владислав Атамась.

## Що є в роботі

- [UML-діаграма подання матчу](../01-matches-submit.md) з кодом PlantUML та зображенням.
- Передача капітанства: кнопка з’являється за посиланням `_links.transfer_captain`. Після успішного запиту сторінка повторно завантажує склад команди. [Код](../../frontend/src/main.js) і [тести](../../frontend/src/main.test.js).
- Тести `RosterControllerTest.CaptainTransferErrors` перевіряють відмову для стороннього гравця, гравця поза складом, а також ростерів LOCKED і ARCHIVED.
- Три сервіси відповідають на `GET /api/v1/health`. Два з них також перевіряють з’єднання з PostgreSQL. [Контракт OpenAPI](../../open-api/openapi.yaml).
- [ADR 04: пропозиція злиття сервісів](../04-merge-rank-calculator.md).

## Локальний запуск

Потрібні Java 25, Node.js 24, GNU Make, Docker Compose і curl. На Windows команди можна виконувати в MSYS2 UCRT64.

```bash
npm --prefix frontend ci
make up-db
```

В окремих терміналах запустіть `make run-roster`, `make run-analytics`, `make run-rank` і `make dev-frontend`. Фронтенд відкривається на `localhost:3000`. Для демонстрації передачі капітанства зайдіть як `p-001`, у складі DRAFT виберіть `p-002` і натисніть **Transfer captain**. Після передачі кнопка для попереднього капітана зникне.

```bash
bash scripts/lab02-health.sh
make build
make test
```

[Результати локальних перевірок](evidence/): 52 тести Java та 22 тести фронтенду пройшли, усі три сервіси повернули HTTP 200.

## Хмарний запуск

[Інструкція для Cloud Run, Neon і Firebase](cloud.md). Поки перевірено локальний запуск; хмарний деплой ще не виконано.
