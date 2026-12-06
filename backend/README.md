# Backend

Zaledje igre Meridiani v Node.js in TypeScriptu. Podatki so v bazi PostgreSQL, do katere dostopamo z [Drizzle ORM](https://orm.drizzle.team). Vsebuje bazo s tabelama uporabnikov in vprašanj ter API na vratih 8080.

## Zagon baze

Potrebuješ Docker Desktop in Node.js 20.9 ali novejši.

V korenu repozitorija zaženi bazo:

```bash
docker compose up -d db
```

Baza teče na vratih **5434**, ker so privzeta vrata 5432 pogosto zasedena z lokalno namestitvijo PostgreSQL. Če želiš druga vrata, jih nastavi z `DB_PORT` (npr. `DB_PORT=5440 docker compose up -d db`) in popravi `DATABASE_URL` v `.env`.

Nato v mapi `backend`:

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run db:check
```

V ukazni vrstici Windows (cmd) namesto `cp` uporabi `copy .env.example .env`.

Če je vse v redu, `db:check` izpiše:

```text
Povezava deluje: PostgreSQL 17.9
Tabela users obstaja, uporabnikov: 0
```

## Zagon API-ja

Ko baza teče in so migracije ter seed izvedeni, v mapi `backend` zaženi:

```bash
npm run dev
```

API je na voljo na `http://localhost:8080/api`.

| Endpoint | Kaj naredi |
| --- | --- |
| `POST /api/auth/register` | Ustvari račun in vrne žeton ter uporabnika |
| `POST /api/auth/login` | Preveri e-pošto in geslo ter vrne žeton in uporabnika |
| `GET /api/auth/me` | Vrne prijavljenega uporabnika, potreben je žeton |
| `GET /api/questions?type=cities\|countries\|towns\|islands\|lakes` | Vrne 10 naključnih vprašanj brez pravilnega odgovora |
| `POST /api/questions/check` | Preveri odgovor ter vrne pravilni odgovor in točke |
| `GET /api/leaderboard?gameModeId=1` | Vrne lestvico shranjenih rezultatov za izbrani način igre |
| `POST /api/results` | Shrani rezultat končane igre prijavljenega uporabnika, potreben je žeton |
| `POST /api/country-guess/games` | Ustvari igro Ugotovi državo z 10 naključnimi državami |
| `POST /api/country-guess/games/:id/guess` | Preveri odgovor za trenutno državo, ime razkrije šele pri pravilnem odgovoru |
| `POST /api/country-guess/games/:id/skip` | Preskoči trenutno državo in razkrije njeno ime |
| `POST /api/country-guess/games/:id/pause`, `/resume` | Ustavi in nadaljuje merjenje časa |
| `POST /api/country-guess/games/:id/finish` | Konča igro, tudi predčasno, in vrne zadetke, čas in odigrane države |
| `POST /api/timed-challenge/games` | Začne časovni izziv in vrne prvo vprašanje, potreben je žeton |
| `GET /api/timed-challenge/games/:id` | Vrne stanje izziva in preostali čas, potreben je žeton |
| `POST /api/timed-challenge/games/:id/answer` | Preveri odgovor na trenutno vprašanje in vrne naslednje, potreben je žeton |
| `POST /api/timed-challenge/games/:id/finish` | Konča izziv in vrne shranjen rezultat, potreben je žeton |
| `GET /api/profile` | Vrne podatke prijavljenega uporabnika, potreben je žeton |
| `GET /api/profile/stats` | Vrne splošno statistiko iger prijavljenega uporabnika, potreben je žeton |
| `GET /api/profile/game-modes` | Vrne statistiko po načinih igre, potreben je žeton |
| `GET /api/profile/games?page=1&pageSize=10` | Vrne zgodovino iger po straneh, od najnovejše, potreben je žeton |

Primeri zahtev so v `frontend/ui/api-examples.http`. Frontend lahko API kliče z naslova v `CORS_ORIGIN`, privzeto `http://localhost:3000`.

## Prijava in registracija

Registracija sprejme e-pošto, uporabniško ime in geslo:

```http
POST /api/auth/register
Content-Type: application/json

{ "email": "ucenec@primer.si", "username": "ucenec", "password": "dolgogeslo" }
```

Prijava sprejme samo `email` in `password`. Oba endpointa vrneta enak odgovor:

```json
{
  "token": "eyJhbGciOi...",
  "user": {
    "id": "6f1c1f0e-...",
    "email": "ucenec@primer.si",
    "username": "ucenec",
    "createdAt": "2026-11-05T10:00:00.000Z"
  }
}
```

Žeton velja 7 dni. Pri zaščitenih endpointih ga pošlješ v glavi, na frontendu za to skrbi `addAuthorization`:

```http
Authorization: Bearer eyJhbGciOi...
```

Zahteve za vnos:

- e-pošta mora biti veljavna, shrani se z malimi črkami,
- uporabniško ime ima od 3 do 50 znakov: črke, številke, pike, vezaji in podčrtaji,
- geslo ima od 8 do 128 znakov, v bazi je shranjen samo njegov hash (argon2).

| Status | Kdaj |
| --- | --- |
| `400` | Neveljaven vnos, opis je v polju `error` |
| `401` | Napačna e-pošta ali geslo, manjkajoč ali neveljaven žeton |
| `409` | E-pošta ali uporabniško ime že obstaja |

Nov endpoint zaščitiš z middlewarom `requireAuth` iz `src/auth.ts`, id uporabnika je nato v `res.locals.userId`.

Za podpisovanje žetonov je potrebna nastavitev `JWT_SECRET` z vsaj 32 znaki, brez nje se strežnik ne zažene. Vrednost za razvoj je v `.env.example`.

## Ukazi

| Ukaz | Kaj naredi |
| --- | --- |
| `npm run dev` | Zažene API in ga ob spremembi kode znova naloži |
| `npm start` | Zažene API brez samodejnega nalaganja |
| `npm run db:seed` | V bazo vnese vprašanja in obstoječa posodobi, zato ga lahko poženeš večkrat |
| `npm run db:migrate` | Izvede migracije, ki v bazi še niso izvedene |
| `npm run db:generate -- --name=opis` | Iz sprememb v `src/db/schema.ts` ustvari novo migracijo v mapi `drizzle` |
| `npm run db:studio` | Odpre Drizzle Studio, pregledovalnik baze v brskalniku |
| `npm run db:check` | Preveri povezavo z bazo in tabelo `users` |
| `npm run check:timed-challenge` | Preizkusi časovni izziv od začetka do konca prek zagnanega API-ja (glej spodaj) |
| `npm run check:profile` | Preizkusi API uporabniškega profila prek zagnanega API-ja (glej spodaj) |
| `npm run typecheck` | Preveri tipe v TypeScriptu |

## Sprememba sheme

1. Uredi `src/db/schema.ts`.
2. Ustvari migracijo, npr. `npm run db:generate -- --name=dodaj-vloge`.
3. Preglej nastali SQL v mapi `drizzle`.
4. Izvedi jo z `npm run db:migrate`.
5. Spremembo sheme in nove datoteke v `drizzle` commitaj skupaj, da imajo vsi enako bazo.

Že izvedenih migracij ne spreminjaj, vedno dodaj novo.

## Tabela `users`

| Stolpec | Tip | Opomba |
| --- | --- | --- |
| `id` | uuid | Ustvari ga baza |
| `email` | varchar(255) | Unikaten, ne glede na velike in male črke |
| `username` | varchar(50) | Unikaten, ne glede na velike in male črke |
| `password_hash` | text | Samo hash gesla, ki ga naredi API, nikoli geslo |
| `created_at` | timestamptz | Čas registracije |
| `updated_at` | timestamptz | Čas zadnje spremembe |

## Tabela `questions`

| Stolpec | Tip | Opomba |
| --- | --- | --- |
| `id` | integer | Stalna številka, ki jo določi seed |
| `category` | enum | Razdelek iz dokumenta z vprašanji, glej spodaj |
| `prompt` | text | Besedilo vprašanja |
| `hint` | text | Namig, lahko je prazen |
| `fact` | text | Zanimivost, prikazana po odgovoru, pri `guess_country` je prazna |
| `answer` | text | Besedilni odgovor, samo pri `guess_country` |
| `lng`, `lat` | double precision | Pravilni odgovor, API ga razkrije šele po oddaji |
| `country` | text | Ime v `src/data/europe.geo.json`, ko je odgovor država |

Vprašanja so v `src/db/seedQuestions.ts`. Igra uporablja kategorije `capitals` (način `cities`), `countries`, `cities` (način `towns`), `islands`, `lakes` in `guess_country`. Ostale kategorije so `landforms`, `seas`, `rivers` in `basins`. Pri rekah, gorstvih, morjih in povodjih so koordinate le približna točka, zato bodo te kategorije za točkovanje potrebovale prave oblike.
Pri mestih igralec prejme največ 1000 točk do 25 km od pravilne lokacije. Odgovor je pravilen do 50 km in delno pravilen do 250 km.

Pri večjih otokih in jezerih se uporablja prilagojen radij točkovanja glede na njihovo velikost. Približni radiji so določeni v datoteki `src/locationRadii.ts`. Privzeti radij ostaja 25 km. Meja za pravilen odgovor je radij + 25 km, za delno pravilen odgovor pa radij + 225 km.

Pri državah igralec prejme največ točk za klik znotraj meja države. Zunaj meja se točke izračunajo glede na oddaljenost od najbližje meje države.
## Tabela `game_results`

Končani rezultati iger prijavljenih uporabnikov, osnova za lestvico.

| Stolpec | Tip | Opomba |
| --- | --- | --- |
| `id` | uuid | Ustvari ga baza |
| `user_id` | uuid | Uporabnik iz `users`, ob izbrisu uporabnika se izbrišejo tudi njegovi rezultati |
| `game_mode` | enum | `cities`, `countries`, `guess_country`, `towns`, `islands`, `lakes` ali `timed_challenge` |
| `score` | integer | Točke, najmanj 0 |
| `correct_answers` | integer | Število pravilnih odgovorov, najmanj 0 |
| `duration_ms` | integer | Čas igranja brez pavz v milisekundah, najmanj 0 |
| `created_at` | timestamptz | Čas shranjenega rezultata |

Rezultat shrani `POST /api/results`. Uporabnik je vedno tisti iz žetona, telo zahteve pa vsebuje:

```json
{ "gameModeId": 1, "score": 7450, "correctAnswers": 6, "durationMs": 95300 }
```

`gameModeId` je številka načina iz frontenda (`GAME_MODES`), ki jo API pretvori v `game_mode`:

| `gameModeId` | `game_mode` | Največ točk | Največ pravilnih |
| --- | --- | --- | --- |
| 1 | `cities` | 10000 | 10 |
| 2 | `countries` | 10000 | 10 |
| 3 | `guess_country` | 10 | 10 |
| 4 | `towns` | 10000 | 10 |
| 5 | `islands` | 10000 | 10 |
| 6 | `lakes` | 10000 | 10 |
| 7 | `timed_challenge` | 40000 | 40 |

Vse vrednosti morajo biti nenegativna cela števila. Odgovori: `201` s shranjenim rezultatom, `400` pri neveljavnem vnosu, `401` brez veljavnega žetona.

Način 7 (časovni izziv) `POST /api/results` zavrne s `400`, ker rezultat izračuna in shrani strežnik ob koncu igre.

## Lestvica

`GET /api/leaderboard?gameModeId=1&period=weekly` vrne prvih 10 igralcev izbranega načina. `period` je `weekly` (od ponedeljka ob polnoči po slovenskem času) ali `all-time` (privzeto). Za vsakega igralca šteje njegov najboljši rezultat. Vrstni red: več točk, pri enakih točkah krajši čas, nato prej dosežen rezultat. Vsak način, tudi časovni izziv (`gameModeId=7`), ima svojo lestvico.

```json
[
  { "name": "ucenec", "score": 14230, "durationMs": 90000, "rank": 1 },
  { "name": "druga", "score": 11870, "durationMs": 90000, "rank": 2 }
]
```

## Igra Ugotovi državo

Strežnik vodi celotno igro: izbere države, preverja odgovore, šteje zadetke in meri čas brez pavz. Štoparica na frontendu je samo prikaz, končni čas pride iz `finish`.

| Tabela | Kaj hrani |
| --- | --- |
| `guess_countries` | Države za ugibanje: `name`, sprejeta druga imena `aliases` in imena v zemljevidu `map_countries`. Seznam je v `src/db/seedGuessCountries.ts` |
| `country_guess_games` | Ena igra: začetek, konec in čas pavz |
| `country_guess_rounds` | Države posamezne igre po vrsti, njihov status (`pending`, `correct`, `skipped`) in zadnji odgovor |

Pri preverjanju se ne upoštevajo velike črke, strešice in odvečni presledki. Igralec lahko odgovarja samo na trenutno državo, drugače API vrne 409.

## Časovni izziv

Igralec ima **60 sekund** za čim več mešanih vprašanj na zemljevidu. Strežnik vodi celotno igro: izbere vprašanja, meri čas, preverja odgovore, računa točke in na koncu sam shrani rezultat v `game_results` (`gameModeId` 7). Nastavitve so v `TIMED_CHALLENGE` v `src/gameModes.ts`.

Vsi endpointi potrebujejo žeton (`Authorization: Bearer ...`). Igro lahko bere in igra samo igralec, ki jo je začel.

### Pravila

- **Vprašanja:** ob začetku strežnik izbere po 8 naključnih vprašanj iz vsake kategorije na zemljevidu (`capitals`, `countries`, `cities`, `islands`, `lakes`), skupaj 40, in jih premeša. Vprašanje se v igri ne ponovi. Odjemalec vidi samo trenutno vprašanje, brez pravilnega odgovora.
- **Točke:** enako kot pri ostalih načinih, 0 do 1000 na vprašanje glede na oddaljenost (pri državah glede na mejo, pri otokih in jezerih s prilagojenim radijem). `score` je vsota točk, `correctAnswers` je število odgovorov s `correctness: "yes"`.
- **Čas:** začetek in rok shrani strežnik, `remainingMs` vedno izračuna strežnik. Časa od odjemalca strežnik ne upošteva. Odgovor, ki pride do 1 sekunde po roku, zaradi zakasnitve omrežja še velja, poznejši vrne `409`. Odštevalnik na frontendu naj se ravna po `remainingMs` ali `deadline` iz odgovora.
- **Konec igre:** igra se konča, ko igralec pokliče `finish`, ko odgovori na vseh 40 vprašanj ali ko poteče čas. Igro s poteklim časom strežnik zaključi in shrani ob prvi naslednji zahtevi zanjo (`GET`, `answer`, `finish`) ali ko isti igralec začne novo igro. Nova igra zaključi in shrani tudi prejšnjo nedokončano igro, zato ima igralec vedno največ eno aktivno igro.
- **Rezultat:** `durationMs` je čas od začetka do konca igre, največ 60000. Vsaka igra ima natanko en rezultat: zaključek in vnos v `game_results` se zgodita v isti transakciji z zaklenjeno igro, `result_id` pa je unikaten.
- **Lestvica:** `GET /api/leaderboard?gameModeId=7&period=weekly|all-time`, ločena od drugih načinov, z istim vrstnim redom kot ostale lestvice.

### Stanje igre

Vsi endpointi vrnejo stanje igre v enaki obliki (pri `answer` je v polju `game`):

```json
{
  "id": "0b8e6f4a-6a7e-4f0e-9a39-1f1d2b3c4d5e",
  "gameModeId": 7,
  "status": "active",
  "startedAt": "2026-12-06T10:00:00.000Z",
  "deadline": "2026-12-06T10:01:30.000Z",
  "durationMs": 60000,
  "remainingMs": 87412,
  "score": 1000,
  "correctAnswers": 1,
  "answeredQuestions": 1,
  "totalQuestions": 40,
  "currentQuestion": {
    "id": 6004,
    "position": 1,
    "type": "islands",
    "prompt": "Kje je Sicilija?",
    "hint": "...",
    "fact": "..."
  },
  "result": null
}
```

- `status` je `active` ali `finished`.
- `currentQuestion.type` pove, iz katerega načina je vprašanje (`cities`, `countries`, `towns`, `islands`, `lakes`), da frontend ve, kako ga prikazati. Pri končani igri je `currentQuestion` `null`.
- `result` je `null`, dokler igra ni končana, nato vsebuje shranjen rezultat:

```json
{ "id": "5c1d...", "gameModeId": 7, "score": 14230, "correctAnswers": 12, "durationMs": 60000, "createdAt": "2026-12-06T10:01:30.000Z" }
```

### Začetek

```http
POST /api/timed-challenge/games
Authorization: Bearer eyJhbGciOi...
```

Vrne `201` in stanje igre s prvim vprašanjem.

### Odgovor

```http
POST /api/timed-challenge/games/0b8e6f4a-6a7e-4f0e-9a39-1f1d2b3c4d5e/answer
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{ "questionId": 6004, "answer": { "lng": 14.2, "lat": 37.6 } }
```

Odgovor `200` vsebuje preverjen odgovor in posodobljeno stanje z naslednjim vprašanjem:

```json
{
  "questionId": 6004,
  "correctAnswer": { "lng": 14.15, "lat": 37.6 },
  "distanceKm": 4.4,
  "correctness": "yes",
  "points": 1000,
  "game": { "status": "active", "remainingMs": 81020, "score": 2000, "currentQuestion": { "id": 1012, "...": "..." }, "...": "..." }
}
```

Po odgovoru na zadnje vprašanje je `game.status` `finished` in `game.result` vsebuje shranjen rezultat.

Če je čas potekel, strežnik igro zaključi in shrani ter vrne `409` s končnim stanjem:

```json
{ "error": "Čas za odgovore je potekel", "game": { "status": "finished", "remainingMs": 0, "result": { "score": 14230, "...": "..." }, "...": "..." } }
```

### Stanje in konec

```http
GET /api/timed-challenge/games/0b8e6f4a-6a7e-4f0e-9a39-1f1d2b3c4d5e
POST /api/timed-challenge/games/0b8e6f4a-6a7e-4f0e-9a39-1f1d2b3c4d5e/finish
Authorization: Bearer eyJhbGciOi...
```

Oba vrneta `200` in stanje igre. `finish` igro konča, tudi predčasno, in vrne `result`. Ob ponovnem klicu vrne isti rezultat, nov se ne shrani.

### Napake

| Status | Kdaj |
| --- | --- |
| `400` | Telo `answer` nima celoštevilskega `questionId` in `answer` z veljavnima `lng` in `lat` |
| `401` | Manjkajoč ali neveljaven žeton |
| `403` | Igra pripada drugemu igralcu |
| `404` | Igra ne obstaja |
| `409` | Čas je potekel, igra je že končana ali `questionId` ni trenutno vprašanje (tudi ponoven odgovor na isto vprašanje) |
| `503` | V bazi ni vprašanj, poženi `npm run db:seed` |

### Tabele

| Tabela | Kaj hrani |
| --- | --- |
| `timed_challenge_games` | Igra: igralec, `started_at`, `deadline_at`, `finished_at` in `result_id` (shranjen rezultat, unikaten) |
| `timed_challenge_rounds` | Vprašanja igre po vrsti (`position`), odgovor igralca (`answer_lng`, `answer_lat`), `points`, `correctness` in `answered_at`. Par igra in vprašanje je unikaten |

### Preizkus

Ko API teče (`npm run dev`) in so migracije ter seed izvedeni, v drugem terminalu zaženi:

```bash
npm run check:timed-challenge
```

Preizkus ustvari dva testna uporabnika in preveri začetek igre, mešana vprašanja, pravilne in napačne odgovore, ponovne odgovore, dostop do tuje igre, odgovor po roku (rok premakne neposredno v bazi), podvojene rezultate, lestvico in obstoječe načine igre. Na koncu testne uporabnike izbriše skupaj z njihovimi rezultati. Drug naslov API-ja nastaviš z `API_URL`.

## Uporabniški profil

Endpointi vrnejo podatke **samo prijavljenega uporabnika**. Uporabnik je vedno tisti iz žetona, parametra za izbiro drugega uporabnika ni, zato do tujih podatkov ni mogoče priti. Vsi endpointi potrebujejo glavo `Authorization: Bearer ...`.

Statistika se računa iz tabele `game_results`, v kateri je ena vrstica za vsako **končano** igro (rezultat shrani `POST /api/results` ali strežnik ob koncu časovnega izziva). Nedokončane igre niso štete.

Vsi časi so v milisekundah (`...Ms`), datumi pa v obliki ISO 8601 v UTC (npr. `2026-12-06T10:01:30.000Z`). Pretvorbo v slovenski čas naredi frontend.

### Osnovni podatki

```http
GET /api/profile
Authorization: Bearer eyJhbGciOi...
```

```json
{
  "user": {
    "id": "6f1c1f0e-8a4b-4c55-9d43-0d5f0e3c2a11",
    "email": "ucenec@primer.si",
    "username": "ucenec",
    "createdAt": "2026-11-05T10:00:00.000Z"
  }
}
```

| Polje | Tip | Opis |
| --- | --- | --- |
| `user.id` | string (uuid) | Id uporabnika |
| `user.email` | string | E-pošta, z malimi črkami |
| `user.username` | string | Uporabniško ime |
| `user.createdAt` | string (datum) | Čas registracije |

Gesla in hasha gesla API nikoli ne vrne. Če uporabnik iz veljavnega žetona ne obstaja več, endpoint vrne `401`.

### Splošna statistika

```http
GET /api/profile/stats
Authorization: Bearer eyJhbGciOi...
```

```json
{
  "gamesPlayed": 5,
  "totalScore": 28008,
  "averageScore": 5601.6,
  "bestScore": 12000,
  "totalCorrectAnswers": 35,
  "totalDurationMs": 375000,
  "lastPlayedAt": "2026-12-06T10:01:30.000Z"
}
```

| Polje | Tip | Izračun | Brez iger |
| --- | --- | --- | --- |
| `gamesPlayed` | number | Število končanih iger | `0` |
| `totalScore` | number | Vsota `score` vseh iger | `0` |
| `averageScore` | number \| null | Povprečje `score`, zaokroženo na 1 decimalko | `null` |
| `bestScore` | number \| null | Največji `score` | `null` |
| `totalCorrectAnswers` | number | Vsota `correct_answers` | `0` |
| `totalDurationMs` | number | Vsota `duration_ms` (čas igranja brez pavz) | `0` |
| `lastPlayedAt` | string (datum) \| null | Čas zadnje končane igre | `null` |

Uporabnik brez iger dobi:

```json
{ "gamesPlayed": 0, "totalScore": 0, "averageScore": null, "bestScore": null, "totalCorrectAnswers": 0, "totalDurationMs": 0, "lastPlayedAt": null }
```

Pomembno pri prikazu:

- **Točke načinov niso na isti lestvici.** Ugotovi državo da 1 točko na državo (največ 10 na igro), ostali načini do 1000 točk na vprašanje (največ 10000, časovni izziv teoretično 40000). `totalScore`, `averageScore` in `bestScore` zato mešajo različne lestvice. Za primerjave uporabi statistiko po načinih.
- **Natančnosti (deleža pravilnih odgovorov) API ne vrne**, ker število vprašanj v igri ni shranjeno: časovni izziv ima v vsaki igri drugačno število odgovorjenih vprašanj, Ugotovi državo se lahko konča predčasno. Deleža zato ni mogoče zanesljivo izračunati in naj ga frontend ne računa iz `correctAnswers`.

### Statistika po načinih igre

```http
GET /api/profile/game-modes
Authorization: Bearer eyJhbGciOi...
```

```json
{
  "gameModes": [
    {
      "gameModeId": 1,
      "gameMode": "cities",
      "name": "Glavna mesta",
      "maxScore": 10000,
      "gamesPlayed": 2,
      "totalScore": 13000,
      "averageScore": 6500,
      "bestScore": 8000,
      "totalCorrectAnswers": 13,
      "averageCorrectAnswers": 6.5,
      "bestCorrectAnswers": 8,
      "averageDurationMs": 75000
    },
    {
      "gameModeId": 2,
      "gameMode": "countries",
      "name": "Države in regije",
      "maxScore": 10000,
      "gamesPlayed": 0,
      "totalScore": 0,
      "averageScore": null,
      "bestScore": null,
      "totalCorrectAnswers": 0,
      "averageCorrectAnswers": null,
      "bestCorrectAnswers": null,
      "averageDurationMs": null
    }
  ]
}
```

(V primeru sta prikazana samo prva dva od sedmih načinov.)

- Vedno vrne **vseh 7 načinov**, razvrščenih po `gameModeId` (1 Glavna mesta, 2 Države in regije, 3 Ugotovi državo, 4 Mesta, 5 Otoki, 6 Jezera, 7 Časovni izziv). Načini brez iger imajo `gamesPlayed: 0`, vsote `0`, povprečja in najboljše vrednosti pa `null`.
- **To so načini igre, ne kategorije vprašanj.** V `game_results` so shranjeni samo končni rezultati iger, ne posamezni odgovori, zato statistike po kategorijah vprašanj ni. Časovni izziv meša vprašanja iz vseh kategorij in je en način.
- Vse težavnosti (`easy`, `medium`, `hard`) istega načina so združene. Težavnost posamezne igre je v zgodovini.

| Polje | Tip | Izračun |
| --- | --- | --- |
| `gameModeId` | number | Številka načina, enaka kot v `GAME_MODES` na frontendu in pri lestvici |
| `gameMode` | string | Oznaka načina: `cities`, `countries`, `guess_country`, `towns`, `islands`, `lakes`, `timed_challenge` |
| `name` | string | Slovensko ime načina |
| `maxScore` | number | Največ točk v eni igri tega načina; uporabno za vrstico napredka (`bestScore / maxScore`). Pri časovnem izzivu (40000) je to teoretična meja vseh 40 vprašanj |
| `gamesPlayed` | number | Število končanih iger v načinu |
| `totalScore` | number | Vsota točk |
| `averageScore` | number \| null | Povprečje točk na igro, 1 decimalka |
| `bestScore` | number \| null | Največ točk v eni igri |
| `totalCorrectAnswers` | number | Vsota pravilnih odgovorov |
| `averageCorrectAnswers` | number \| null | Povprečje pravilnih odgovorov na igro, 1 decimalka |
| `bestCorrectAnswers` | number \| null | Največ pravilnih odgovorov v eni igri |
| `averageDurationMs` | number \| null | Povprečen čas igre, 1 decimalka |

### Zgodovina iger

```http
GET /api/profile/games?page=1&pageSize=2
Authorization: Bearer eyJhbGciOi...
```

```json
{
  "games": [
    {
      "id": "5c1d3e2a-0b4f-4a7e-9c11-2f3a4b5c6d7e",
      "gameModeId": 7,
      "gameMode": "timed_challenge",
      "name": "Časovni izziv",
      "difficulty": "medium",
      "score": 12000,
      "correctAnswers": 12,
      "durationMs": 60000,
      "createdAt": "2026-12-06T10:01:30.000Z"
    },
    {
      "id": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
      "gameModeId": 1,
      "gameMode": "cities",
      "name": "Glavna mesta",
      "difficulty": "hard",
      "score": 8000,
      "correctAnswers": 8,
      "durationMs": 90000,
      "createdAt": "2026-12-05T18:20:00.000Z"
    }
  ],
  "pagination": { "page": 1, "pageSize": 2, "totalItems": 5, "totalPages": 3, "hasNextPage": true }
}
```

| Parameter | Privzeto | Dovoljeno |
| --- | --- | --- |
| `page` | `1` | Celo število ≥ 1 |
| `pageSize` | `10` | Celo število od 1 do 50 |

| Polje | Tip | Opis |
| --- | --- | --- |
| `games[].id` | string (uuid) | Id shranjenega rezultata |
| `games[].gameModeId`, `gameMode`, `name` | number, string, string | Način igre, kot pri statistiki po načinih |
| `games[].difficulty` | string | `easy`, `medium` ali `hard`; časovni izziv je vedno `medium` |
| `games[].score` | number | Točke (pri Ugotovi državo število uganjenih držav) |
| `games[].correctAnswers` | number | Število pravilnih odgovorov |
| `games[].durationMs` | number | Čas igranja brez pavz |
| `games[].createdAt` | string (datum) | Čas konca igre |
| `pagination.page`, `pageSize` | number | Zahtevana stran in velikost strani |
| `pagination.totalItems` | number | Število vseh iger uporabnika |
| `pagination.totalPages` | number | `ceil(totalItems / pageSize)`, brez iger `0` |
| `pagination.hasNextPage` | boolean | Ali obstaja naslednja stran |

- Igre so razvrščene **od najnovejše proti najstarejši** (po `createdAt`, pri enakem času po `id`), zato je vrstni red med stranmi stalen.
- Stran za zadnjo vrne `200` s prazno tabelo `games` in pravilnimi podatki o straneh.
- Uporabnik brez iger dobi:

```json
{ "games": [], "pagination": { "page": 1, "pageSize": 10, "totalItems": 0, "totalPages": 0, "hasNextPage": false } }
```

### Napake

| Status | Kdaj |
| --- | --- |
| `400` | Pri `/profile/games`: `page` ali `pageSize` ni celo število v dovoljenem razponu (npr. `0`, `-1`, `abc`, `1.5`, `pageSize=51`) ali je parameter podan večkrat. Opis je v polju `error` |
| `401` | Manjkajoč ali neveljaven žeton ali uporabnik ne obstaja več |
| `500` | Napaka na strežniku |

Vse napake imajo obliko `{ "error": "..." }`.

### Preizkus

Ko API teče (`npm run dev`) in so migracije izvedene, v drugem terminalu zaženi:

```bash
npm run check:profile
```

Preizkus ustvari dva testna uporabnika in preveri zavrnitev brez žetona, osnovne podatke brez gesla, prazen profil, izračun statistike, združevanje po načinih (tudi časovni izziv), vrstni red in strani zgodovine, neveljavne parametre, ločenost podatkov med uporabnikoma ter delovanje `POST /api/results` in lestvice. Na koncu testna uporabnika izbriše skupaj z njunimi rezultati. Drug naslov API-ja nastaviš z `API_URL`.

Zgodovina uporablja filter po `user_id`. Za zelo veliko število rezultatov bi poizvedbe pospešil indeks na `(user_id, created_at desc)`, ki zdaj ni potreben in bi zahteval novo migracijo.

## Ponastavitev baze

Ta ukaz v korenu repozitorija ustavi bazo in **izbriše vse podatke**:

```bash
docker compose down -v
```

Po tem bazo znova zaženeš in izvedeš migracije, kot je opisano zgoraj.
