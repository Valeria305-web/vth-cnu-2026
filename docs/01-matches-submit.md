# 01. Діаграма діяльності: подання матчу

![Діаграма з п’ятьма доріжками відповідальності](01-matches-submit.png)

Точка входу: `POST /api/v1/matches/submit`. Діаграма поєднує бізнес-процес із попередньої роботи команди та **цільові** guard-умови з методички. У стартовому проєкті авторизація демонстраційна: перевірка заголовка Bearer не є криптографічною перевіркою JWT, а окрему перевірку прав на подання матчу (гілку 403) показано як вимогу, не як реалізовану функцію. 403 саме для передачі капітанства реалізовано доменним правилом і перевіряється тестом.

Порядок змін узгоджено зі структурою `MatchApplicationService`: архівація перед записом, щоб відхилена архівація не залишала хибного результату; якщо запис матчу не відбувся, виконується компенсувальний REST-запит. Він повертає ростер у DRAFT, а не LOCKED. У разі збою компенсації ростер може залишитися ARCHIVED; ця операція не є розподіленою транзакцією.

## Вихідний код PlantUML

```plantuml
@startuml
skinparam backgroundColor white
skinparam defaultFontName DejaVu Sans
skinparam defaultFontSize 13
skinparam activity {
  BackgroundColor #EDF4FC
  BorderColor #345374
  DiamondBackgroundColor #FFF2CA
}
title Valorant Tactical Hub · Подання результату матчу
|Frontend SPA (Client)|
start
:Заповнити результат;
:POST /api/v1/matches/submit\nBearer JWT + JSON;
|match-analytics-service|
:Перевірити токен;
if (Токен чинний?) then ([ні])
  :401 Unauthorized;
  |Frontend SPA (Client)|
  :Запросити авторизацію;
  stop
else ([так])
endif
|match-analytics-service|
if (Користувач має право подати матч?) then ([ні])
  :403 Forbidden;
  |Frontend SPA (Client)|
  :Повідомити про відсутність доступу;
  stop
else ([так])
endif
|match-analytics-service|
:GET /api/v1/rosters/{id};
|roster-service|
:Повернути статус ростеру або 404;
|match-analytics-service|
if (Статус ARCHIVED?) then ([так])
  :409 Conflict;
  |Frontend SPA (Client)|
  :Показати, що матч уже подано;
  stop
else ([ні])
endif
|match-analytics-service|
if (Статус LOCKED?) then ([ні: DRAFT / не знайдено])
  :400 Bad Request;
  |Frontend SPA (Client)|
  :Показати причину відмови;
  stop
else ([так])
endif
|match-analytics-service|
:POST /internal/v1/calculate-rating;
|rank-calculator-service|
:Обчислити deltaRR та tierStatus;
|match-analytics-service|
:POST /api/v1/rosters/{id}/archive;
|roster-service|
:Архівувати ростер;
|match-analytics-service|
if (Ростер архівовано?) then ([ні])
  :409 у разі повторного подання,\nінакше 400;
  |Frontend SPA (Client)|
  :Показати помилку архівації;
  stop
else ([так])
endif
|analytics_db|
:INSERT результату матчу;
if (Запис успішний?) then ([так])
  :COMMIT;
  |match-analytics-service|
  :200 OK\nmatchId, deltaRR, tierStatus;
  |Frontend SPA (Client)|
  :Відобразити результат і оновити ростер;
  stop
else ([ні])
  :Локальна транзакція не збережена;
  |match-analytics-service|
  :POST /api/v1/rosters/{id}/unarchive;
  |roster-service|
  :За успіху ARCHIVED → DRAFT;
  |match-analytics-service|
  :За збою компенсації записати попередження;\nповернути 500 Internal Server Error;
  |Frontend SPA (Client)|
  :Показати помилку збереження;
  stop
endif
@enduml

```
