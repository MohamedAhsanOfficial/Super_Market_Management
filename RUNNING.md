# Running the project

Two tiers: a Spring Boot API (`server/`, port 8080) and an Angular SPA (`client/`, port 4200).

## Prerequisites

- **MySQL 8** running on `localhost:3306`
- **JDK 11** — Gradle 6.6.1 and Spring Boot 2.3 cannot build on a newer JDK.
  `server/gradle.properties` (gitignored, machine-local) pins `org.gradle.java.home` to a
  local JDK 11. Create it if it is missing:
  ```properties
  org.gradle.java.home=C:/path/to/jdk-11
  ```
- **Node** for the client.

## 1. Create the database

```bash
mysql -u root -p < database.sql
```

`database.sql` only defines the 16 auth/core tables (`user`, `role`, `usecase`, ...).
The 12 business tables (`item`, `sale`, `saleitem`, `purchase`, `customer`, `supplier`, ...)
exist only as JPA entities, so `spring.jpa.hibernate.ddl-auto=update` in
`application.properties` lets Hibernate create them on first boot. Without it the
`Seeder` and `TriggerInjector` both fail and the app starts up empty and unusable.

## 2. Start the server

The DB password is read from `DB_PASSWORD` (defaults to `1234`, the value the repo
originally hardcoded). Override it if your MySQL root password differs:

```bash
cd server
DB_PASSWORD='<your-mysql-root-password>' ./gradlew bootRun
```

Or against a prebuilt jar:

```bash
./gradlew bootJar
DB_PASSWORD='<your-mysql-root-password>' java -jar build/libs/server-0.0.1-SNAPSHOT.jar
```

Other overridable values: `DB_USERNAME` (default `root`), `MAIL_PASSWORD` (default empty —
password-reset emails will not send without it).

On startup the app seeds 46 usecases and installs 6 MySQL triggers that keep `item.qty`
in sync with sales and purchases.

`SKIP_SEED=true` skips seeding and trigger injection.

## 3. Start the client

```bash
cd client
npm install
npm start
```

Then open <http://localhost:4200>. The API base URL is hardcoded in
`client/src/app/shared/api-manager.ts`.

## First run

With no admin user in the database, `HEAD /configuration` returns `503` and the SPA routes
to the **Administrator Registration Form**. Set the admin password there; the account is
created with username `Administrator`. This is expected on a fresh database, not an error.
