# 📚 Book API – Web Services 2024–2025

Back-end API gebouwd met **Next.js (App Router)**, **MongoDB**, **NextAuth (Credentials)**, **Zod** en **Jest**.
Voldoet aan de opdrachtvereisten: datalaag met meerdere entiteiten/relaties, repository- & service-laag, REST-laag met validatie, auth + rollen, seeds, en hoge testcoverage.

---

## Inhoud

* [Architectuur & Projectstructuur](#architectuur--projectstructuur)
* [Data Model & Relaties](#data-model--relaties)
* [Authenticatie & Autorisatie](#authenticatie--autorisatie)
* [Installatie & Runnen](#installatie--runnen)
* [Environment variabelen](#environment-variabelen)
* [Seeds & Migraties](#seeds--migraties)
* [API Endpoints (overzicht)](#api-endpoints-overzicht)
* [Voorbeelden (curl / Postman)](#voorbeelden-curl--postman)
* [Testing & Coverage](#testing--coverage)
* [Deploy (Vercel)](#deploy-vercel)
* [Wat werd extra gedaan](#wat-werd-extra-gedaan)

---

## Architectuur & Projectstructuur

**Lagen**

* **Repository-laag** (`app/repositories/*`): alle DB-queries.
* **Service-laag** (`app/services/*`): domeinlogica (joinen/valideren van data tussen entiteiten, foutmapping).
* **REST-laag** (`app/api/*`): Next.js API routes, enkel request/response + validatie + auth checks.

**Belangrijk:** geen SQL/DB-code in REST-laag, geen domeinlogica in controllers.

**Structuur (relevant)**

```
app/
  api/
    auth/
      login/route.ts
      register/route.ts
      [...nextauth]/route.ts
    authors/route.ts
    authors/[authorid]/route.ts
    books/route.ts
    books/[bookid]/route.ts
    books/[bookid]/reviews/route.ts
    books/[bookid]/reviews/[reviewid]/route.ts
    genres/route.ts
    genres/[genreid]/route.ts
  services/
    author.service.ts
    book.service.ts
    genre.service.ts
    review.service.ts
  repositories/
    author.repo.ts
    book.repo.ts
    genre.repo.ts
    review.repo.ts
lib/
  mongodb.ts
  auth.ts
  security.ts    // API key + NextAuth guards
validation/
  author.ts
  book.ts
  genre.ts
  review.ts
  auth.ts
scripts/
  seed-users.ts
  seed-genres.ts
  seed-authors.ts
  seed-books.ts
  seed-reviews.ts
  migrate-user-indexes.ts
__tests__/
  ...            // Jest unit/integration tests voor REST-laag
```

---

## Data Model & Relaties

* **User** (`users`): { username, email, passwordHash, role, isActive, … }
* **Author** (`authors`) 1–N **Book** (`books`)
* **Book** ↔ **Genre** (`genres`) N–M (arrays van ObjectIds in Book)
* **User** 1–N **Review** (`reviews`)
  Unieke index: *(user, book)* per review.

**Indexen (belangrijkste)**

* `books.isbn` **unique** (sparse)
* `reviews` **unique compound** index `{ user: 1, book: 1 }`

---

## Authenticatie & Autorisatie

**Dubbele guard** op routes:

1. **API key** verplicht: header `x-api-key: <key>`
   (of `Authorization: ApiKey <key>`)
2. **User session** via **NextAuth (Credentials)**:

   * In development: via login formulier of programmatic signIn.
   * In Postman: gebruik de NextAuth credentials flow of login endpoint + je front-end; voor API-routes zelf is de **NextAuth sessie vereist**.

**Rollen**

* `USER`: mag **GET**-routes, reviews CRUD (eigen).
* `ADMIN`: mag ook **POST/PUT/DELETE** op authors/genres/books, en reviews beheren (moderatie).

---

## Installatie & Runnen

```bash
# 1) dependencies
npm i

# 2) env-file
cp .env.example .env  # of maak zelf .env aan, zie volgende sectie

# 3) seeds en indexen (optioneel maar handig)
npm run seed:users
npm run seed:genres
npm run seed:authors
npm run seed:books
npm run seed:reviews
npm run migrate:users

# 4) starten
npm run dev
# http://localhost:3000
```

---

## Environment variabelen

Voorbeeld `.env`:

```env
DATABASE_URL=<mongodb+srv://...>

NEXTAUTH_SECRET=<random 32+ char string>
NEXTAUTH_URL=http://localhost:3000

# meerdere toegestaan, comma-separated
API_KEYS=supersecret1,anothersecret2

# seeds
ADMIN_EMAIL=admin@example.com
ADMIN_USERNAME=admin
ADMIN_PASSWORD=Admin123!

USER_EMAIL=user@example.com
USER_USERNAME=user
USER_PASSWORD=User123!
```

**Production (Vercel)**

* Zet **alle** bovenstaande keys in Vercel project settings.
* `NEXTAUTH_URL` = je productie-URL.

---

## Seeds & Migraties

```bash
npm run seed:users
npm run seed:genres
npm run seed:authors
npm run seed:books
npm run seed:reviews
npm run migrate:users
```

Seeds maken o.a. een **admin** en **user** account aan met de credentials uit `.env`.
Migration script zet o.a. indexes (bv. unique email/username) correct.

---

## API Endpoints (overzicht)

> Alle routes (behalve login/register) vereisen **x-api-key** + **geldige NextAuth sessie**.

**Auth**

* `POST /api/auth/register` – account aanmaken (role=USER)
* `POST /api/auth/login` – login check (geeft user info terug; *echte sessie verkrijg je via NextAuth `signIn('credentials')`*)
* `GET|POST /api/auth/[...nextauth]` – NextAuth (credentials provider)

**Genres**

* `GET /api/genres` – lijst (USER+)
* `POST /api/genres` – create (ADMIN)
* `GET /api/genres/:genreid` – detail (USER+)
* `PUT /api/genres/:genreid` – update (ADMIN)
* `DELETE /api/genres/:genreid` – delete (ADMIN)

**Authors**

* `GET /api/authors` – lijst (USER+)
* `POST /api/authors` – create (ADMIN)
* `GET /api/authors/:authorid` – detail (USER+)
* `PUT /api/authors/:authorid` – update (ADMIN)
* `DELETE /api/authors/:authorid` – delete (ADMIN)

**Books**

* `GET /api/books` – lijst (USER+)
* `POST /api/books` – create (ADMIN)
  Fouten: `ISBN_DUPLICATE`, `AUTHOR_NOT_FOUND`, `GENRES_NOT_FOUND`
* `GET /api/books/:bookid` – detail (USER+)
* `PUT /api/books/:bookid` – update (ADMIN)
* `DELETE /api/books/:bookid` – delete (ADMIN)

**Reviews**

* `GET /api/books/:bookid/reviews` – lijst bij boek (USER+)
* `POST /api/books/:bookid/reviews` – aanmaken (USER)
* `GET /api/books/:bookid/reviews/:reviewid` – detail (USER+)
* `PUT /api/books/:bookid/reviews/:reviewid` – update (owner of ADMIN)
* `DELETE /api/books/:bookid/reviews/:reviewid` – delete (owner of ADMIN)

---

## Voorbeelden (curl / Postman)

**1) Inloggen via eigen login endpoint (controle)**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "content-type: application/json" \
  -d '{ "identifier":"admin@example.com", "password":"Admin123!" }'
```

→ geeft user info terug.
**Let op:** voor **protected** API-routes heb je daarnaast een **NextAuth sessie** nodig.

**2) NextAuth credentials sessie (Postman)**

1. `GET http://localhost:3000/api/auth/csrf` → haal `csrfToken`.
2. `POST http://localhost:3000/api/auth/callback/credentials`

   * Body (x-www-form-urlencoded):
     `csrfToken=<token>&username=admin@example.com&password=Admin123!`
3. Bewaar de cookies (`next-auth.session-token`), Postman doet dit automatisch per collectie.

**3) Admin: genre aanmaken**

```bash
curl -X POST http://localhost:3000/api/genres \
  -H "content-type: application/json" \
  -H "x-api-key: supersecret1" \
  --cookie "next-auth.session-token=<PASTE_JE_COOKIE_HIER>" \
  -d '{ "name":"Mystery", "description":"Whodunits" }'
```

**4) User: genres lijst ophalen**

```bash
curl -X GET http://localhost:3000/api/genres \
  -H "x-api-key: supersecret1" \
  --cookie "next-auth.session-token=<PASTE_JE_COOKIE_HIER>"
```

**Foutmapping (voorbeeld /api/books)**

* `409` → `{ "message": "ISBN bestaat al" }`
* `400` → `{ "message": "Auteur niet gevonden" }` of `{ "message": "Een of meer genres bestaan niet" }`
* `400` → `{ "message": "Validatiefout", "errors": ... }` (Zod)

---

## Testing & Coverage

* Runner: **Jest** met **@swc/jest** (snel)
* Tests mappen guards, validatie, services, en foutpaths.
* Coverage (doel): **≥90%** lines/statements per laag (genres/authors/books/reviews/auth).

**Run**

```bash
npm run test
npm run test:cov
```

---

## Deploy (Vercel)

* Push naar GitHub, link Vercel project.
* Zet **env vars** in Vercel (zie `.env`).
* Verzeker dat `NEXTAUTH_URL` de **productie-URL** is.
* Next.js API routes draaien server-side op Vercel functies.

---

## Wat werd extra gedaan

* **NextAuth (Credentials)** integratie
* **Zod** validatie op alle endpoints
* **API key** op alle routes + **rollen** (USER/ADMIN)
* **Jest** tests met hoge coverage
* **Seeds/migraties** scripts (ts-runner: `tsx`)
* **Deployed** op Vercel

---

## Scripts

```bash
# development / build
npm run dev
npm run build && npm start

# seeding & migratie
npm run seed:users
npm run seed:genres
npm run seed:authors
npm run seed:books
npm run seed:reviews
npm run migrate:users

# tests
npm run test
npm run test:cov
```

---

## Opmerkingen voor de lector

* Project wijkt inhoudelijk af van de voorbeeldapp (domein: boeken/authors/genres/reviews).
* Lagen strikt gescheiden: repo → service → REST.
* Validatie en foutmapping helder en consistent.
* **Beveiliging**: API key + NextAuth + Rollen, inclusief guards en unit tests.
* **Demo** toont CRUD, auth, foutcases, en testcoverage.