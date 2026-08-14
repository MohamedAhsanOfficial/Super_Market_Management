<h1 align="center">Supermarket Management System</h1>

<p align="center">
  A full-stack point-of-sale and inventory platform for a retail supermarket —<br>
  Angular 15 single-page app on a Spring Boot REST API, backed by MySQL 8.
</p>

<p align="center">
  <img alt="Angular" src="https://img.shields.io/badge/Angular-15-DD0031?logo=angular&logoColor=white">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-2.3.1-6DB33F?logo=springboot&logoColor=white">
  <img alt="Java" src="https://img.shields.io/badge/Java-11-007396?logo=openjdk&logoColor=white">
  <img alt="MySQL" src="https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white">
  <img alt="Gradle" src="https://img.shields.io/badge/Gradle-6.6.1-02303A?logo=gradle&logoColor=white">
</p>

---

## Table of contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [First run](#first-run)
- [Project structure](#project-structure)
- [Security model](#security-model)
- [API overview](#api-overview)
- [Documentation](#documentation)
- [Known limitations](#known-limitations)

---

## Overview

The system covers the daily operation of a supermarket branch: recording sales at the
counter, receiving stock from suppliers, tracking inventory levels, and managing the staff,
customers and suppliers behind it. Everything is guarded by a fine-grained,
role-and-privilege model — **46 individual privileges across 9 business modules** — so a
cashier, a stock keeper and a manager each see a different application.

Two independently runnable tiers:

| Tier | Path | Port | Runtime |
|------|------|------|---------|
| REST API | `server/` | `8080` | Spring Boot 2.3 on JDK 11 |
| Web client | `client/` | `4200` | Angular 15 SPA |

---

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="Screenshot%202022-11-03%2006561.png" alt="Sign in"><br><em>Sign in — JWT session with optional “remember me”</em></td>
    <td width="50%"><img src="Screenshot%202022-11-03%20065630.png" alt="Dashboard"><br><em>Dashboard — last-week KPIs and category overview</em></td>
  </tr>
  <tr>
    <td><img src="Screenshot%202022-11-03%20065722.png" alt="Customers"><br><em>Customers — filterable, paginated data table</em></td>
    <td><img src="Screenshot%202022-11-03%20065823.png" alt="Suppliers"><br><em>Suppliers — company and individual suppliers with logos</em></td>
  </tr>
  <tr>
    <td><img src="Screenshot%202022-11-03%20065824.png" alt="Role form"><br><em>Role form — toggle each of the 46 privileges per role</em></td>
    <td><img src="Screenshot%202022-11-03%20065741.png" alt="Salaries"><br><em>Salary management, in dark mode</em></td>
  </tr>
  <tr>
    <td><img src="Screenshot%202022-11-03%20065704.png" alt="User form"><br><em>User form — generated strong passwords and role assignment</em></td>
    <td><img src="Screenshot%202022-11-03%20065801.png" alt="Profile photo"><br><em>Self-service profile photo upload</em></td>
  </tr>
</table>

---

## Features

**Sales & purchasing**
- Record sales with multiple line items; stock is decremented automatically
- Record purchases from suppliers; stock is incremented automatically
- Stock movement is owned by **6 MySQL `AFTER` triggers** on `saleitem` / `purchaseitem`, so
  `item.qty` stays correct even if a row is edited or deleted
- Human-readable generated codes on every document (`SALE00001`, `SU22000001`, `EM220001`, …)

**Inventory**
- Items with categories, statuses, prices, photos and a **re-order point (ROP)**
- Nightly scheduled job (21:00 `Asia/Colombo`) scans for items that dropped below their ROP

**People**
- Employees, customers and suppliers with photos, contacts, statuses and reference data
  (gender, civil status, designation, name title, supplier type)
- Salary records per employee

**Access control**
- Users, roles, and 46 privileges toggled per role from the UI
- Privileges are enforced **twice**: the SPA hides what you cannot do, and every controller
  method re-checks the same privilege server-side
- `superAdmin` bypasses all checks

**Searching & paging**
- Every dropdown that picks a record — employee, item, supplier, customer, role — is
  **type-to-search**: type part of a code or name instead of scrolling the whole table
- Those searches run **server-side and paged** (25 at a time), so a form opens in one small
  request no matter how many records exist, and the panel loads the next page as you scroll
- Short reference lists (gender, civil status, statuses, categories) are loaded once and
  filtered in the browser; the search box hides itself on lists under 8 options
- Data tables keep their own filters and `mat-paginator`, unchanged

**Platform**
- JWT authentication with BCrypt password hashing
- Account lockout for 5 minutes after 3 failed sign-in attempts
- Session-timeout dialog driven by a `401`-aware HTTP interceptor
- Every request written to a `servicelog` audit table (URL, method, status, IP, token)
- Password-reset email over SMTP
- Image upload with server-side thumbnailing (14 MB limit)
- Light and dark theme

---

## Tech stack

**Client** — Angular 15 · Angular Material · Angular CDK · Bootstrap 4 · ng-bootstrap ·
Google Charts · RxJS · Lodash · TypeScript 4.9 · Karma/Jasmine · Protractor · TSLint

**Server** — Spring Boot 2.3.1 · Spring Data JPA / Hibernate · Spring Data REST ·
Spring Validation · Spring Mail · JJWT 0.9.1 · Lombok · MySQL Connector 8 · Gradle

**Database** — MySQL 8, plus stored triggers injected at application startup

---

## Architecture

![Architecture diagram](docs/Architecture.png)

<details>
<summary>Text version</summary>

```
                 Browser
        ┌──────────────────────────┐
        │  Angular 15 SPA  :4200   │
        │  views → services →      │
        │  ApiManager → interceptor│──── Authorization: <JWT> ────┐
        │  TokenManager (localStorage)                            │
        └──────────────────────────┘                              │
                                                                  ▼
                                            ┌─────────────────────────────────────┐
                                            │  Spring Boot API  :8080             │
                                            │                                     │
                                            │  RequestInterceptor  (CORS + audit) │
                                            │  24 REST controllers                │
                                            │  AccessControlManager (authn/authz) │
                                            │  Helpers (codes, paging, files)     │
                                            │  26 Spring Data JPA repositories    │
                                            │                                     │
                                            │  On boot: Seeder + TriggerInjector  │
                                            │  Scheduled: nightly ROP check       │
                                            └─────────────────────────────────────┘
                                                                  │
                                                                  ▼
                                            ┌─────────────────────────────────────┐
                                            │  MySQL 8 — sampleprodb              │
                                            │  16 auth/core tables (database.sql) │
                                            │  13 business tables (Hibernate DDL) │
                                            │  6 triggers own item.qty            │
                                            └─────────────────────────────────────┘
```

</details>

The PlantUML source behind the diagram above, plus two more covering login/request flow and cold
startup, live in [`docs/`](docs) — see [Documentation](#documentation).

---

## Getting started

### Prerequisites

| Requirement | Notes |
|---|---|
| **MySQL 8** | running on `localhost:3306` |
| **JDK 11** | required — Gradle 6.6.1 + Spring Boot 2.3 cannot build on a newer JDK |
| **Node.js + npm** | for the Angular client |

`server/gradle.properties` is machine-local (gitignored) and pins the JDK. Create it if missing:

```properties
org.gradle.java.home=C:/path/to/jdk-11
```

### 1. Create the database

```bash
mysql -u root -p < database.sql
```

`database.sql` defines only the 16 auth/core tables (`user`, `role`, `usecase`, `token`, …).
The business tables (`item`, `sale`, `saleitem`, `purchase`, `purchaseitem`, `customer`,
`supplier`, …) exist only as JPA entities, so `spring.jpa.hibernate.ddl-auto=update` lets
Hibernate create them on first boot. **Leave that setting on for the first run** — without
those tables the `Seeder` and `TriggerInjector` both fail and the app starts up empty.

### 2. Start the server

```bash
cd server
DB_PASSWORD='<your-mysql-root-password>' ./gradlew bootRun
```

Or from a built jar:

```bash
./gradlew bootJar
DB_PASSWORD='<your-mysql-root-password>' java -jar build/libs/server-0.0.1-SNAPSHOT.jar
```

On first boot the application seeds 46 privileges plus all reference data, and issues
`CREATE TRIGGER` for the 6 stock triggers. Set `SKIP_SEED=true` to skip both.

### 3. Start the client

```bash
cd client
npm install
npm start
```

Open <http://localhost:4200>.

---

## Configuration

Server settings live in `server/src/main/resources/application.properties` and are
overridable by environment variable:

| Variable | Default | Purpose |
|---|---|---|
| `DB_USERNAME` | `root` | MySQL user |
| `DB_PASSWORD` | value in `application.properties` | MySQL password — **override this; do not ship the committed default** |
| `MAIL_PASSWORD` | *(empty)* | SMTP app password; password-reset mail will not send without it |
| `SKIP_SEED` | `false` | Skip seeding and trigger injection on startup |

The API base URL used by the client is hardcoded in
[`client/src/app/shared/api-manager.ts`](client/src/app/shared/api-manager.ts) — change it
there when deploying anywhere other than `localhost:8080`.

---

## First run

With no administrator in the database, `HEAD /configuration` returns `503` and the SPA routes
you to the **Administrator Registration Form**. Set the password there; the account is created
with the username `Administrator` and full `superAdmin` rights. This is the expected first-run
flow on a fresh database, not an error.

---

## Project structure

```
supermarket-project-pro/
├── client/                       Angular 15 SPA
│   └── src/app/
│       ├── entities/             23 typed models mirroring the API
│       ├── services/             21 HTTP services, one per resource
│       ├── shared/               interceptor, TokenManager, LoggedUser,
│       │                         validators, reusable UI components,
│       │                         SearchableOptions + select-search (searchable dropdowns)
│       └── views/
│           ├── login/ dashboard/ main-window/ admin-configuration/
│           └── modules/          item · sale · purchase · customer · supplier
│                                 employee · salary · user · role
│                                 (table / form / update-form / detail per module)
├── server/                       Spring Boot API
│   └── src/main/java/bit/project/server/
│       ├── controller/           24 REST controllers
│       ├── dao/                  26 Spring Data JPA repositories
│       ├── entity/               26 JPA entities
│       ├── seed/                 reference-data seed classes
│       ├── trigger/              6 MySQL stock triggers as Java definitions
│       ├── schedule/             nightly re-order-point check
│       ├── util/security/        AccessControlManager, RequestInterceptor
│       ├── util/helper/          CodeGenerator, PageHelper, PersistHelper, image/file
│       └── UsecaseList.java      the 46 privileges, grouped by module
├── docs/                         PlantUML architecture diagrams
├── database.sql                  auth/core schema
└── er.mwb                        MySQL Workbench ER model
```

---

## Security model

1. **Authentication** — `POST /authentication` verifies the password with BCrypt and returns a
   signed JWT. A `token` row is persisted with status `ACTIVE` and a 6-hour expiry (extended
   when *remember me* is checked). Three consecutive failures lock the account for 5 minutes.
2. **Transport** — the Angular interceptor attaches the JWT to every request. On `401` it
   destroys the stored token and opens the session-timeout dialog.
3. **Authorisation** — `AccessControlManager.authorize(request, USECASE_ID)` resolves
   user → roles → privileges on every protected controller method. `superAdmin` short-circuits
   the check; anything else missing raises `403`.
4. **Audit** — `RequestInterceptor` writes one `servicelog` row per request with the URL,
   method, response status, client IP and token.

The client-side privilege checks (`LoggedUser.can()`) only hide menus and buttons. The
server-side check is the one that matters.

---

## API overview

All endpoints are plain REST under `http://localhost:8080/`. Spring Data REST auto-exposure is
disabled (`@RepositoryRestResource(exported = false)`), so the controllers are the only surface.

| Resource | Endpoints |
|---|---|
| `/authentication` | `POST` sign in · `GET` list sessions · `DELETE [/{id}]` sign out · `DELETE /all` |
| `/configuration` | `HEAD` first-run check · `POST` create the administrator |
| `/sales`, `/purchases` | `GET` (paged + filtered) · `GET /basic` · `GET /{id}` · `POST` · `PUT /{id}` · `DELETE /{id}` |
| `/items`, `/customers`, `/suppliers`, `/employees`, `/salaries`, `/users`, `/roles` | same CRUD shape |
| `/dashboard` | `/recent-sale-count` · `/recent-purchase-count` · `/recent-item-count` · `/recent-customer-count` |
| `/files`, `/notifications` | uploads with thumbnails · user notifications |
| `/users/nonuser/employees` | `GET` (paged + searchable) employees who do not have a login yet |
| `/categories`, `/genders`, `/designations`, `/civilstatuses`, `/nametitles`, `/itemstatuses`, `/supplierstatuses`, `/suppliertypes`, `/employeestatuses`, `/systemmodules` | reference data |

### Paging and search

List endpoints take `page`, `size` and a `query` of `label:value` pairs, comma separated:

```
GET /employees?page=0&size=20&query=callingname:john,employeestatus:1
```

The `/basic` endpoints — the trimmed projections that feed dropdowns — additionally accept the
reserved `searchText` label, which matches the record's code or name:

```
GET /items/basic?page=0&size=25&query=searchText:milk
```

Omit `searchText` and you get the first page of everything, which is what earlier callers did,
so the change is backward compatible. Supported on `/employees/basic`, `/items/basic`,
`/customers/basic`, `/suppliers/basic`, `/roles/basic` and `/users/nonuser/employees`.

---

## Documentation

| File | What it shows |
|---|---|
| [`RUNNING.md`](RUNNING.md) | Condensed setup and troubleshooting notes |
| [`docs/architecture.puml`](docs/architecture.puml) ([rendered](docs/Architecture.png)) | Every moving part of the system and how they connect |
| [`docs/request-lifecycle.puml`](docs/request-lifecycle.puml) | Login, a searchable dropdown, then a privileged `POST /sales`, down to the stock trigger |
| [`docs/startup.puml`](docs/startup.puml) | What happens between `main()` and a usable application |
| [`er.mwb`](er.mwb) | MySQL Workbench ER model |

`docs/Architecture.png` is a pre-rendered export of `architecture.puml`, embedded above; re-render
it after editing the source. Render the other two diagrams with any PlantUML tool, e.g.:

```bash
plantuml docs/*.puml
```

---

## Known limitations

- **MySQL only.** Stock quantities are maintained by database triggers, not by Java, so the
  application cannot run on H2 or another engine without porting them.
- **JDK 11 only.** The Gradle and Spring Boot versions predate the newer JDK module rules.
- The client's API base URL is compile-time, not environment-driven.
- Two dropdown rules — "active suppliers only" on the purchase forms and "in stock only" on the
  sale forms — are applied per option in the template rather than in SQL, so a page of 25 can
  render fewer than 25 rows. Pushing them into the query would be the tidier fix.
- `database.sql` and the JPA entities are not a single source of truth — Hibernate fills the gap.
- The default credentials committed in `application.properties` are development values.
  Override them with environment variables before deploying anywhere real.
