# Лабораторна №2. Valorant Tactical Hub

Група КС-23: Назарій Козинець, Валерія Прилепська, Єгор Луценко, Владислав Атамась.

Початкова точка: `upstream/main` (`e901673`). Окрема гілка `lab-02/microservices` включає попередній командний коміт із `NazarKozynets/vth-cnu-2026:lab-01` (`70d4b7c`); на момент звірки він базувався на поточному upstream. Гілку `main` не змінено.

| Пункт | Де перевірити |
|---|---|
| 1.1 UML Activity з п’ятьма доріжками | [PlantUML і PNG](../01-matches-submit.md) |
| 1.2 Передача капітанства | [SPA](../../frontend/src/main.js), [Vitest](../../frontend/src/main.test.js) |
| 1.3 Граничні випадки | `RosterControllerTest.CaptainTransferErrors` |
| 1.4 Health і фоновий прогрів | `HealthController` і `HealthControllerTest` у кожному сервісі, [OpenAPI](../../open-api/openapi.yaml) |
| 2.1 Cloud Run, Neon і Firebase | [Хмарна інструкція](cloud.md) |
| 2.2 Еволюція меж сервісів | [ADR 04](../04-merge-rank-calculator.md) |

[Звіт Word](Звіт_КС-23.docx) · [Результати локальних перевірок](evidence/)

## Запустити локально

Потрібні Java 25, Node.js 24, npm, Docker Compose, curl і GNU Make. На Windows відкрийте MSYS2 UCRT64. За потреби використайте ASCII-шлях, наприклад `D:/vth`, і рядки LF.

```bash
npm --prefix frontend ci
make build
make test
make up-db
```

Gradle піднімає тимчасові тестові БД через Micronaut Test Resources і Docker. `make up-db` запускає окремі локальні БД сервісів. У чотирьох окремих терміналах:

```bash
make run-roster       # 8080
make run-analytics    # 8081
make run-rank         # 8082
make dev-frontend     # зазвичай 3000
```

```bash
bash scripts/lab02-health.sh
```

У демо: увійти як `p-001`, додати або перевірити учасника `p-002` у ростері DRAFT, вибрати його в «New captain» і натиснути «TRANSFER CAPTAIN». Після PUT/200 SPA виконає повторний GET за `_links.self`: у попереднього капітана форма зникне. Після входу як `p-002` відповідне посилання може бути доступним уже йому. Для демонстрації краще використовувати чисту локальну БД або заздалегідь підготувати DRAFT — LOCKED і ARCHIVED не дозволяють передачу.


За відсутності Docker можна використати дві **окремі тестові** БД у звичайному PostgreSQL. Установіть змінні `LAB02_ROSTER_TEST_JDBC` і `LAB02_ANALYTICS_TEST_JDBC` для двох БД, а також `LAB02_TEST_DB_USER` та `LAB02_TEST_DB_PASSWORD` для тестової ролі. Не вказуйте робочі або хмарні бази. Далі:

```bash
make build GRADLE_TEST_FLAGS="-I scripts/lab02-test-postgres.init.gradle"
make test GRADLE_TEST_FLAGS="-I scripts/lab02-test-postgres.init.gradle"
```

## Публікація у власному GitHub Валерії

Цільовий репозиторій: `Valeria305-web/vth-cnu-2026`. Початковий репозиторій Назарія використовується лише для читання. У новому порожньому репозиторії коміт першої роботи буде в `main` і `lab-01`, друга робота — у `lab-02/microservices`. Спершу потрібне підтвердження, що репозиторій належить потрібному акаунту і не містить іншої роботи. Без доступу це лише локальна Git-гілка.

Для самостійної публікації у **новому порожньому** репозиторії відкрийте розпаковану папку з прихованою `.git`:

```bash
git remote -v
git remote add publish https://github.com/Valeria305-web/vth-cnu-2026.git
git push publish main lab-01 lab-02/microservices
```

Якщо клонуєте Git bundle, використайте `git clone -b lab-02/microservices VTH_Lab02.bundle vth-lab02`, потім `git branch main origin/main` і `git branch lab-01 origin/lab-01` перед публікацією. Для існуючого непорожнього репозиторію не застосовуйте force push: збережіть його гілки та спочатку узгодьте спосіб інтеграції. Посилання для викладача копіюйте з GitHub лише після push і перевірки доступу.

Тести Analytics підміняють лише HTTP-інтерфейси. Для них використано Mockito Proxy Mock Maker, щоб запуск з Java 25 не залежав від динамічного приєднання агента до JVM.
