
# Backend

Zaledje igre Meridiani v Node.js in TypeScriptu. Podatki so v bazi PostgreSQL, do katere dostopamo z [Drizzle ORM](https://orm.drizzle.team). Vsebuje podatkovno bazo z uporabniki, vprašanji, igrami in rezultati ter API na vratih 8080.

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
| `POST /api/questions/check` | Preveri odgovor ter vrne pravilni odgovor in točke glede na izbrano težavnost |
| `GET /api/leaderboard?gameModeId=1&difficulty=medium` | Vrne lestvico shranjenih rezultatov za izbrani način igre in težavnost |
| `POST /api/results` | Shrani rezultat končane igre prijavljenega uporabnika in izbrano težavnost, potreben je žeton |
| `POST /api/country-guess/games` | Ustvari igro Ugotovi državo z 10 naključnimi državami in izbrano težavnostjo |
| `POST /api/country-guess/games/:id/guess` | Preveri odgovor, upošteva število preostalih poskusov in ob zaključku vprašanja razkrije pravilni odgovor |
| `POST /api/country-guess/games/:id/skip` | Preskoči trenutno državo in razkrije njeno ime |
| `POST /api/country-guess/games/:id/pause`, `/resume` | Ustavi in nadaljuje merjenje časa |
| `POST /api/country-guess/games/:id/finish` | Konča igro, tudi predčasno, in vrne zadetke, čas in odigrane države |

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

Pri mestih igralec pri srednji težavnosti prejme največ 1000 točk do 25 km od pravilne lokacije. Odgovor je pravilen do 50 km in delno pravilen do 250 km.

Pri večjih otokih in jezerih se uporablja prilagojen radij točkovanja glede na njihovo velikost. Približni radiji so določeni v datoteki `src/locationRadii.ts`. Privzeti radij pri srednji težavnosti ostaja 25 km. Meja za pravilen odgovor je pri srednji težavnosti radij + 25 km, za delno pravilen odgovor pa radij + 225 km.

Pri državah igralec prejme največ točk za klik znotraj meja države. Zunaj meja se točke izračunajo glede na oddaljenost od najbližje meje države.

## Težavnostne stopnje

V vseh načinih igre so na voljo tri težavnostne stopnje: lahka (`easy`), srednja (`medium`) in težka (`hard`). Privzeta težavnost je srednja.

Pri načinih igre z izbiranjem lokacije na zemljevidu se glede na težavnost prilagodita dovoljeno odstopanje in hitrost zmanjševanja števila točk.

| Težavnost | Faktor radija | Faktor parametra upadanja točk |
| --- | --- | --- |
| Lahka | 1,5 | 1,5 |
| Srednja | 1,0 | 1,0 |
| Težka | 0,5 | 0,5 |

Pri mestih s privzetim radijem veljajo naslednje meje:

| Težavnost | Največ točk | Pravilen odgovor | Delno pravilen odgovor |
| --- | --- | --- | --- |
| Lahka | do 37,5 km | do 75 km | nad 75 do 375 km |
| Srednja | do 25 km | do 50 km | nad 50 do 250 km |
| Težka | do 12,5 km | do 25 km | nad 25 do 125 km |

Z večanjem oddaljenosti od pravilne lokacije se število točk zmanjšuje. Pri višji težavnosti se točke zmanjšujejo hitreje.

Pri državah klik znotraj meja države ne glede na težavnost prinese največ točk. Pri otokih in jezerih se faktor težavnosti uporabi na prilagojenem radiju posamezne lokacije.

Nastavitve težavnosti so določene v `src/difficulty.ts`, izračun točk pa v `src/scoring.ts`.

Primer zahteve za preverjanje odgovora:

```http
POST /api/questions/check
Content-Type: application/json

{
  "questionId": 1035,
  "answer": {
    "lng": -0.1276,
    "lat": 52.0
  },
  "difficulty": "hard"
}
```

Rezultati se shranjujejo glede na izbrano težavnost. Lestvice so ločene po načinu igre, težavnosti in časovnem obdobju.

## Tabela `game_results`

Končani rezultati iger prijavljenih uporabnikov, osnova za lestvico.

| Stolpec | Tip | Opomba |
| --- | --- | --- |
| `id` | uuid | Ustvari ga baza |
| `user_id` | uuid | Uporabnik iz `users`, ob izbrisu uporabnika se izbrišejo tudi njegovi rezultati |
| `game_mode` | enum | `cities`, `countries`, `guess_country`, `towns`, `islands` ali `lakes` |
| `difficulty` | enum | `easy`, `medium` ali `hard`, privzeto `medium` |
| `score` | integer | Točke, najmanj 0 |
| `correct_answers` | integer | Število pravilnih odgovorov, najmanj 0 |
| `duration_ms` | integer | Čas igranja brez pavz v milisekundah, najmanj 0 |
| `created_at` | timestamptz | Čas shranjenega rezultata |

Rezultat shrani `POST /api/results`. Uporabnik je vedno tisti iz žetona, telo zahteve pa vsebuje:

```json
{
  "gameModeId": 1,
  "score": 7450,
  "correctAnswers": 6,
  "durationMs": 95300,
  "difficulty": "medium"
}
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

Številske vrednosti morajo biti nenegativna cela števila. Težavnost mora biti `easy`, `medium` ali `hard`. Če ni podana, se uporabi srednja težavnost.

Odgovori: `201` s shranjenim rezultatom, `400` pri neveljavnem vnosu, `401` brez veljavnega žetona.

Obstoječim rezultatom se ob migraciji podatkovne baze dodeli srednja težavnost.

## Igra Ugotovi državo

Strežnik vodi celotno igro: izbere države, preverja odgovore, šteje zadetke in meri čas brez pavz. Štoparica na frontendu je samo prikaz, končni čas pride iz `finish`.

| Tabela | Kaj hrani |
| --- | --- |
| `guess_countries` | Države za ugibanje: `name`, sprejeta druga imena `aliases` in imena v zemljevidu `map_countries`. Seznam je v `src/db/seedGuessCountries.ts` |
| `country_guess_games` | Ena igra: začetek, konec, čas pavz in izbrana težavnost (`difficulty`) |
| `country_guess_rounds` | Države posamezne igre po vrsti, njihov status (`pending`, `correct`, `skipped`), zadnji odgovor in število napačnih poskusov (`wrong_attempts`) |

Pri preverjanju se ne upoštevajo velike črke, strešice in odvečni presledki. Igralec lahko odgovarja samo na trenutno državo, drugače API vrne 409.

### Težavnost pri načinu Ugotovi državo

Težavnost določa največje število poskusov pri posameznem vprašanju.

| Težavnost | Število poskusov |
| --- | --- |
| Lahka | Neomejeno |
| Srednja | 3 |
| Težka | 1 |

Ko igralec porabi vse poskuse, se vprašanje zaključi in razkrije se pravilni odgovor. Število poskusov se pri vsakem novem vprašanju ponastavi.

Za vsak pravilen odgovor igralec prejme eno točko, največje število točk pa je 10 pri vseh težavnostih.

Primer zahteve za začetek igre:

```http
POST /api/country-guess/games
Content-Type: application/json

{ "difficulty": "medium" }
```

## Ponastavitev baze

Ta ukaz v korenu repozitorija ustavi bazo in **izbriše vse podatke**:

```bash
docker compose down -v
```

Po tem bazo znova zaženeš in izvedeš migracije, kot je opisano zgoraj.
