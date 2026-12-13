# Хмарний запуск і демонстрація

## Фактичний стан та перешкоди (13.12.2026)

Хмарне розгортання не підтверджено. За повідомленням власниці проєкту, Google Cloud Billing закрито, баланс $0.00; повторні авторизаційні утримання $1.95 стали причиною відмови від повторної активації платіжного акаунта. Це повідомлення користувача, а не незалежно перевірений журнал GCP. Доступу до консолей GCP та Neon для цієї перевірки немає. Створення баз Neon, підключення JDBC, публікація образів та Cloud Run URL не підтверджені. Firebase Hosting не запускаємо за рішенням власниці. Наведені нижче команди — план, не протокол успішного виконання.

Для завершення доказів потрібні: скриншот стану Billing (без платіжних реквізитів), скриншот Neon з двома БД або фактична помилка створення/підключення, результати Cloud Run deploy та health або реальні повідомлення про помилки. Не публікувати паролі, токени чи повні connection strings.

Для backend-only запуску Firebase не потрібен: пропустити Firebase setup, firebasehosting.googleapis.com та make deploy-frontend. Після демонстрації видаляти лише створені для цієї роботи Cloud Run ресурси, не вимикати сторонні Hosting сайти.


Ця інструкція стосується окремого навчального проєкту. Не використовуйте реальні дані: у стартовій системі демонстраційна авторизація. Потрібні права на ваш проєкт Google Cloud, увімкнений Cloud Billing, Firebase Hosting і доступ до Neon. Бюджетні сповіщення не обмежують витрати; очищення після демонстрації обов’язкове.

## 1. Підготувати Google Cloud і Firebase

Додайте Firebase до **цього самого** GCP-проєкту. Для проєктів без автоматично створеного сайту спочатку [створіть default Hosting site](https://firebase.google.com/docs/hosting/default-site). Не перевикористовуйте спільний сайт, якщо там уже є інші роботи.

```bash
export PROJECT_ID='your-real-project-id'
export REGION='europe-west3'
gcloud auth login
gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com artifactregistry.googleapis.com firebasehosting.googleapis.com
# Виконати один раз, якщо cnu-repo ще не існує:
gcloud artifacts repositories create cnu-repo --repository-format=docker --location="$REGION"
gcloud auth configure-docker "$REGION-docker.pkg.dev"
npm --prefix frontend ci
npx --prefix frontend firebase login
```

Документація: [підготовка Cloud Run](https://docs.cloud.google.com/run/docs/setup), [Firebase у наявному Google Cloud-проєкті](https://firebase.google.com/docs/projects/use-firebase-with-existing-cloud-project), [Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart).

## 2. Підготувати Neon PostgreSQL

У Neon виберіть доступний регіон Frankfurt і виконайте створення двох баз: `roster_db` та `analytics_db`. З вікна Connect візьміть **direct**, а не pooled endpoint. Скопіюйте `.env.cloud.example` у `.env.cloud`; залиште різні імена БД у двох JDBC URL:

```bash
GCP_PROJECT_ID=your-real-project-id
GCP_REGION=europe-west3
ROSTER_JDBC_DATABASE_URL="jdbc:postgresql://YOUR_DIRECT_NEON_HOST/roster_db?sslmode=require&channelBinding=require"
ANALYTICS_JDBC_DATABASE_URL="jdbc:postgresql://YOUR_DIRECT_NEON_HOST/analytics_db?sslmode=require&channelBinding=require"
DB_USER='your-neon-role'
DB_PASSWORD='your-neon-password'
```

У PDF для URL Analytics помилково повторено `roster_db`: правильно `analytics_db`. Файл `.env.cloud` має залишитися локальним і не потрапляти до звіту або Git. Міграції Flyway запускаються кожним JDBC-сервісом для його БД. [Підключення до Neon](https://neon.com/docs/connect/connect-from-any-app).

## 3. Зібрати, розгорнути й перевірити

```bash
make check-cloud-env
make build-docker
make deploy-cloud
make deploy-frontend
```

`build-docker` публікує образи Jib в Artifact Registry. Деплой спочатку запускає Rank і Roster, далі Analytics з URL двох сервісів, після чого прописує URL Analytics у Roster. Firebase Hosting отримує Vite-бандл з адресами всіх трьох API.

```bash
roster=$(gcloud run services describe roster-service --region="$REGION" --format='value(status.url)')
analytics=$(gcloud run services describe match-analytics-service --region="$REGION" --format='value(status.url)')
rank=$(gcloud run services describe rank-calculator-service --region="$REGION" --format='value(status.url)')
bash scripts/lab02-health.sh "$roster" "$analytics" "$rank"
```

Під час демонстрації додайте справжні докази: URL Firebase Hosting, список трьох Cloud Run сервісів, три відповіді health і передачу капітанства в SPA. За можливості перевірте різницю між першим і повторним запитом за допомогою `curl -w '%{time_total}\n'`, не називаючи перший запит гарантованим cold start без підтвердження через логи.

## 4. Прибрати ресурси після демонстрації

`make teardown-cloud` видаляє застосунки Cloud Run та вимикає сайт Hosting, але залишає образи. Якщо в цьому Registry немає ресурсів інших робіт, після підтвердження очистіть і образи (`make clean-images`) та перевірте в консолі, що потрібні ресурси справді видалено. Neon прибирається окремо і тільки якщо дані більше не потрібні. Не запускайте очищення до демонстрації або у спільному проєкті без дозволу його власника.

## Фактична перевірка Neon — 13.12.2026

Створено проєкт `vth-lab02` на тарифі Free, PostgreSQL 16.16, гілка `main`, бази `roster_db` та `analytics_db`. Для кожної виконано `SELECT current_database() AS database_name, current_setting('server_version') AS postgres_version, 1 AS connection_ok`; обидва запити повернули відповідну назву БД та connection_ok=1. Початкова спроба налаштувати suspend interval повернула HTTP 412 (modifying the suspend interval is not permitted on this account); повторне створення зі стандартними параметрами успішне. Це підтверджує доступність баз через SQL API, але не JDBC-підключення застосунків, міграції чи Cloud Run. Google Cloud не активовано повторно. Скриншоти консолі ще не отримано.

## Перевірка вебконсолі Neon

Під час авторизації спочатку отримано повідомлення `Account is disabled, contact your administrator`. Згодом у звичайному браузері вдалося відкрити проєкт vth-lab02: Branch overview показав 2 databases, 1 compute; сторінка Computes показала ACTIVE, 0.25 CU. Повторний SQL-запит SELECT 1 AS connection_ok до roster_db повернув 1. Google Cloud Billing не активовано повторно через повідомлені користувачем повторні авторизаційні утримання коштів. Повне розгортання Cloud Run не виконано.
