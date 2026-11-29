# Tehnična analiza projekta Meridiani
## 1. Namen tehnične analize

Namen tehnične analize je pridobiti podrobnejše razumevanje arhitekture obstoječega sistema, uporabljenih tehnologij, podatkovne baze, komunikacije med odjemalcem in strežnikom ter implementacije sistema točkovanja.

Na podlagi analize želimo prepoznati tehnične omejitve obstoječega sistema in možnosti za implementacijo novih funkcionalnosti.

## 2. Uporabljene tehnologije

| Tehnologija | Namen uporabe |
| --- | --- |
| Next.js | Razvoj spletne aplikacije |
| React | Izdelava uporabniškega vmesnika |
| TypeScript | Tipizacija programske kode |
| Node.js | Izvajanje strežniške aplikacije |
| Express | Implementacija REST API-ja |
| PostgreSQL | Relacijska podatkovna baza |
| Drizzle ORM | Komunikacija s podatkovno bazo |
| MapLibre | Prikaz interaktivnega zemljevida |
| JWT | Avtentikacija uporabnikov |
| Docker Compose | Zagon in povezovanje storitev |
| Git in GitHub | Upravljanje različic izvorne kode |

## 3. Arhitektura sistema

Aplikacija Meridiani uporablja večplastno arhitekturo, ki je sestavljena iz treh glavnih delov:

- Odjemalski del (frontend).
- Strežniški del (backend).
- Podatkovna baza.

Odjemalski del je odgovoren za prikaz uporabniškega vmesnika, interaktivnega zemljevida, vprašanj in rezultatov igre.

Strežniški del sprejema zahteve odjemalca, pridobiva podatke iz podatkovne baze, preverja odgovore, izračunava točke in izvaja avtentikacijo uporabnikov.

Podatkovna baza omogoča trajno shranjevanje uporabnikov, geografskih vprašanj in podatkov o poteku igre Ugotovi državo.

### 3.1 Diagram arhitekture

```mermaid
flowchart TD
    U[Uporabnik] --> F[Frontend - Next.js in React]
    F <-->|REST API / JSON| B[Backend - Node.js in Express]
    B <-->|Drizzle ORM| D[(PostgreSQL)]
```

### 3.2 Struktura projekta

```text
Meridiani/
├── backend/
│   ├── drizzle/
│   └── src/
│       ├── db/
│       ├── routes/
│       ├── auth.ts
│       ├── countryGuess.ts
│       ├── countryShapes.ts
│       ├── scoring.ts
│       └── server.ts
├── frontend/
│   ├── components/
│   └── ui/
├── mock/
├── docker-compose.yml
└── README.md
```

Ločitev odjemalskega in strežniškega dela omogoča neodvisen razvoj posameznih delov aplikacije ter lažje vzdrževanje in nadgrajevanje sistema.

## 4. Analiza REST API-ja

Glavna konfiguracija strežnika je implementirana v datoteki `backend/src/server.ts`.

Strežnik uporablja ogrodje Express, ki omogoča sprejemanje HTTP-zahtev in vračanje odgovorov v obliki JSON.

API je razdeljen na štiri glavne skupine:

- `/api/auth`
- `/api/questions`
- `/api/leaderboard`
- `/api/country-guess`

### 4.1 Avtentikacija uporabnikov

Avtentikacija je implementirana v datotekah:

- `backend/src/auth.ts`
- `backend/src/routes/auth.ts`

| Metoda | Endpoint | Namen |
| --- | --- | --- |
| POST | `/api/auth/register` | Registracija uporabnika |
| POST | `/api/auth/login` | Prijava uporabnika |
| GET | `/api/auth/me` | Pridobivanje podatkov prijavljenega uporabnika |

Pri registraciji uporabnik vnese elektronski naslov, uporabniško ime in geslo.

Strežnik preveri veljavnost podatkov in preprečuje registracijo z že obstoječim elektronskim naslovom ali uporabniškim imenom.

Gesla se v podatkovni bazi ne shranjujejo v izvorni obliki, temveč v obliki zgoščene vrednosti (password hash).

Po uspešni registraciji ali prijavi strežnik uporabniku vrne JWT-žeton, ki omogoča dostop do zaščitenih endpointov.

### 4.2 Pridobivanje vprašanj in preverjanje odgovorov

Logika je implementirana v datoteki `backend/src/routes/questions.ts`.

| Metoda | Endpoint | Namen |
| --- | --- | --- |
| GET | `/api/questions?type=cities` | Pridobivanje vprašanj o glavnih mestih |
| GET | `/api/questions?type=countries` | Pridobivanje vprašanj o državah |
| POST | `/api/questions/check` | Preverjanje odgovora in izračun točk |

Strežnik iz podatkovne baze naključno izbere največ 10 vprašanj iz izbrane kategorije.

Pri pridobivanju vprašanj strežnik odjemalcu ne posreduje koordinat pravilnega odgovora.

Ko uporabnik označi lokacijo na zemljevidu, odjemalec strežniku posreduje identifikator vprašanja in geografske koordinate odgovora.

Primer zahteve:

```json
{
  "questionId": 1,
  "answer": {
    "lng": 14.5058,
    "lat": 46.0569
  }
}
```

Strežnik preveri veljavnost podatkov, pridobi pravilni odgovor iz podatkovne baze, izračuna oddaljenost in določi število doseženih točk.

Odgovor vsebuje:

- Koordinate pravilnega odgovora.
- Oddaljenost od pravilnega odgovora.
- Stopnjo pravilnosti odgovora.
- Število doseženih točk.

### 4.3 Lestvica najboljših igralcev

Lestvica je implementirana v datoteki `backend/src/routes/leaderboard.ts`.

| Metoda | Endpoint | Namen |
| --- | --- | --- |
| GET | `/api/leaderboard?gameModeId=1` | Pridobivanje lestvice za izbrani način igre |

Pri analizi smo ugotovile, da endpoint trenutno preveri veljavnost parametra `gameModeId`, nato pa vrne prazen seznam.

```json
[]
```

Razlog je, da obstoječi sistem še ne omogoča shranjevanja rezultatov uporabnikov.

Za implementacijo delujoče lestvice bo treba razširiti podatkovno bazo in implementirati shranjevanje ter pridobivanje rezultatov.

### 4.4 Način igre Ugotovi državo

Način igre je implementiran v datoteki `backend/src/routes/countryGuess.ts`.

Strežnik upravlja:

- Začetek igre.
- Preverjanje besedilnih odgovorov.
- Preskakovanje vprašanj.
- Začasno ustavitev igre.
- Nadaljevanje igre.
- Zaključek igre.
- Izračun porabljenega časa.
- Prikaz končnega rezultata.

Pri tem načinu igre se podatki o poteku igre shranjujejo v podatkovno bazo.

Strežnik pri izračunu končnega časa odšteje čas, ko je bila igra začasno ustavljena.

Za preprečevanje konfliktov pri sočasnih zahtevah se uporabljajo podatkovne transakcije in zaklepanje zapisov igre.

## 5. Analiza podatkovne baze

Aplikacija uporablja relacijsko podatkovno bazo PostgreSQL.

Struktura podatkovne baze je definirana v datoteki:

`backend/src/db/schema.ts`

Za upravljanje podatkovne baze se uporablja Drizzle ORM.

### 5.1 Obstoječe tabele

| Tabela | Namen |
| --- | --- |
| `users` | Shranjevanje uporabniških računov |
| `questions` | Shranjevanje geografskih vprašanj |
| `guess_countries` | Shranjevanje držav in sprejetih imen držav |
| `country_guess_games` | Shranjevanje podatkov o poteku in času igre Ugotovi državo |
| `country_guess_rounds` | Shranjevanje posameznih krogov igre in odgovorov |

### 5.2 Tabela users

Tabela vsebuje naslednje atribute:

| Atribut | Namen |
| --- | --- |
| `id` | Enolični identifikator uporabnika (UUID) |
| `email` | Elektronski naslov |
| `username` | Uporabniško ime |
| `password_hash` | Zgoščena vrednost gesla |
| `created_at` | Datum ustvarjanja računa |
| `updated_at` | Datum zadnje spremembe |

Elektronski naslov in uporabniško ime morata biti unikatna, pri čemer se velike in male črke ne razlikujejo.

### 5.3 Tabela questions

Tabela vsebuje geografska vprašanja, pravilne odgovore in dodatne informacije.

| Atribut | Namen |
| --- | --- |
| `id` | Identifikator vprašanja |
| `category` | Kategorija vprašanja |
| `prompt` | Besedilo vprašanja |
| `hint` | Namig |
| `fact` | Zanimivost |
| `answer` | Besedilni odgovor, kadar je potreben |
| `lng` | Geografska dolžina |
| `lat` | Geografska širina |
| `country` | Ime države, kadar je odgovor država |

Podatkovna baza podpira naslednje kategorije:

- capitals
- countries
- cities
- landforms
- seas
- islands
- lakes
- rivers
- basins
- guess_country

Kljub večjemu številu definiranih kategorij endpoint za pridobivanje vprašanj trenutno uporablja samo kategoriji `capitals` in `countries`.

To predstavlja dobro možnost za nadaljnjo vsebinsko nadgradnjo aplikacije.

### 5.4 Povezave med tabelami

Tabela `country_guess_rounds` je povezana s tabelama `country_guess_games` in `guess_countries`.

Posamezna igra lahko vsebuje več krogov, vsak krog pa se nanaša na določeno državo.

```mermaid
erDiagram
    COUNTRY_GUESS_GAMES ||--o{ COUNTRY_GUESS_ROUNDS : vsebuje
    GUESS_COUNTRIES ||--o{ COUNTRY_GUESS_ROUNDS : doloca

    USERS {
        uuid id PK
        varchar email
        varchar username
        text password_hash
    }

    QUESTIONS {
        integer id PK
        text category
        text prompt
        double lng
        double lat
    }

    COUNTRY_GUESS_GAMES {
        uuid id PK
        timestamp started_at
        timestamp finished_at
        integer paused_ms
    }

    COUNTRY_GUESS_ROUNDS {
        uuid game_id PK, FK
        integer position PK
        integer country_id FK
        text status
        text last_answer
    }

    GUESS_COUNTRIES {
        integer id PK
        text name
    }
```

Pri analizi smo ugotovile, da tabela uporabnikov trenutno ni povezana s tabelami, ki vsebujejo podatke o igrah.

Prav tako ne obstaja posebna tabela za shranjevanje rezultatov posameznega uporabnika.

## 6. Analiza sistema točkovanja

Sistem točkovanja je implementiran v datoteki:

`backend/src/scoring.ts`

Pri vprašanjih, kjer uporabnik označi geografsko lokacijo, se oddaljenost med uporabnikovim odgovorom in pravilnim odgovorom izračuna s Haversinovo formulo.

Formula omogoča izračun razdalje med dvema geografskima točkama na podlagi njune geografske širine in dolžine.

Pri izračunu se uporablja približni polmer Zemlje 6371 km.

### 6.1 Izračun točk

Največje število točk za posamezno vprašanje je 1000.

Če je odgovor od pravilne lokacije oddaljen največ 25 km, uporabnik prejme 1000 točk.

Pri večji oddaljenosti se število točk zmanjšuje po eksponentni funkciji:

```text
P(d) = 1000, če je d <= 25 km

P(d) = round(1000 * exp(-(d - 25) / 600)),
       če je d > 25 km
```

Pri tem:

- P(d) predstavlja število doseženih točk.
- d predstavlja oddaljenost v kilometrih.
- round predstavlja zaokroževanje na celo število.

Primeri izračuna:

| Oddaljenost | Število točk |
| --- | ---: |
| 0 km | 1000 |
| 25 km | 1000 |
| 50 km | 959 |
| 100 km | 882 |
| 250 km | 687 |
| 500 km | 453 |
| 1000 km | 197 |

### 6.2 Pravilnost odgovora

Poleg točk sistem določi tudi stopnjo pravilnosti odgovora.

| Oddaljenost | Pravilnost |
| --- | --- |
| Do vključno 50 km | Pravilen odgovor |
| Nad 50 do vključno 250 km | Delno pravilen odgovor |
| Nad 250 km | Napačen odgovor |

Stopnja pravilnosti in število točk sta ločena podatka. Uporabnik lahko zato prejme določeno število točk tudi pri napačnem odgovoru.

### 6.3 Točkovanje pri državah

Pri vprašanjih o državah sistem najprej preveri, ali se uporabnikov odgovor nahaja znotraj geografskih meja pravilne države.

Če je odgovor znotraj meja države, uporabnik prejme 1000 točk.

Če je odgovor zunaj meja države, se izračuna oddaljenost do najbližje meje pravilne države.

Na podlagi te oddaljenosti se določita število točk in stopnja pravilnosti odgovora.

Za obdelavo geografskih oblik držav se uporablja datoteka `backend/src/countryShapes.ts`.

### 6.4 Možnosti izboljšave točkovanja

Obstoječi sistem uporablja enake kriterije pravilnosti in točkovanja ne glede na znanje uporabnika.

Za prilagoditev srednješolcem predlagamo:

- Uvedbo različnih težavnostnih stopenj.
- Prilagoditev dovoljenega odstopanja pri odgovorih.
- Prilagoditev točkovanja glede na zahtevnost.
- Spremljanje natančnosti odgovorov.
- Shranjevanje rezultatov posameznih iger.

## 7. Zagon aplikacije v Dockerju

Projekt uporablja Docker Compose, ki omogoča zagon vseh potrebnih storitev v ločenih vsebnikih.

Konfiguracija je definirana v datoteki `docker-compose.yml`.

### 7.1 Storitve

| Storitev | Namen | Privzeta lokalna vrata |
| --- | --- | --- |
| db | PostgreSQL 17 | 5434 |
| backend | Express REST API | 8080 |
| frontend | Spletna aplikacija | 3000 |

Docker Compose določa tudi vrstni red zagona storitev.

Najprej se zažene podatkovna baza. Ko je pripravljena na sprejemanje povezav, se zažene backend. Frontend se zažene, ko backend uspešno prestane preverjanje delovanja.

Podatki PostgreSQL se shranjujejo v Docker volume `db-data`, kar omogoča ohranitev podatkov tudi po ustavitvi vsebnikov.

### 7.2 Postopek zagona

Za zagon aplikacije je treba imeti nameščen Docker Desktop.

V korenski mapi projekta izvedemo:

```bash
docker compose up --build -d
```

Stanje storitev preverimo z ukazom:

```bash
docker compose ps
```

Dnevnike delovanja preverimo z ukazom:

```bash
docker compose logs
```

Po uspešnem zagonu je aplikacija dostopna na naslovu:

http://localhost:3000

Backend je dostopen na naslovu:

http://localhost:8080/api

Za ustavitev aplikacije uporabimo:

```bash
docker compose down
```


### 7.3 Preverjanje zagona

Aplikacijo sem zagnala v lokalnem razvojnem okolju Windows
z uporabo Docker Desktop in Docker Compose.

Z ukazom `docker compose ps` sem preverila stanje
vseh treh storitev.

| Storitev | Status | Vrata |
| --- | --- | --- |
| Backend | Up (healthy) | 8080 |
| PostgreSQL | Up (healthy) | 5434 |
| Frontend | Up | 3000 |

Vse tri storitve so bile uspešno zagnane.
Strežniški del in podatkovna baza sta uspešno prestala
preverjanje delovanja (health check).

Rezultat potrjuje uspešen zagon vseh treh vsebnikov
v lokalnem razvojnem okolju.


## 8. Ugotovljene tehnične pomanjkljivosti

| Pomanjkljivost | Posledica | Predlagana rešitev |
| --- | --- | --- |
| Rezultati uporabnikov se ne shranjujejo | Ni zgodovine rezultatov | Nova tabela game_results |
| Lestvica vrača prazen seznam | Ni primerjave rezultatov | Implementacija leaderboard API-ja |
| Igre niso povezane z uporabniki | Ni individualnega spremljanja napredka | Povezava rezultatov z uporabniškim računom |
| Omejeno število aktivnih kategorij | Omejena učna vsebina | Aktivacija dodatnih kategorij |
| Enotni kriteriji točkovanja | Ni prilagajanja zahtevnosti | Različne težavnostne stopnje |
| Ni uporabniške statistike | Uporabnik nima pregleda nad napredkom | Profil in statistika uporabnika |
| Pravilni odgovor se preverja brez povezave z igralno sejo pri geografskih vprašanjih | Omejen nadzor nad potekom igre | Strežniško upravljanje igralnih sej |

## 9. Predlog razširitve podatkovne baze

Za implementacijo novih funkcionalnosti predlagamo uvedbo tabele `game_results`, ki bi omogočala shranjevanje rezultatov posameznega uporabnika.

Predlagani atributi:

| Atribut | Namen |
| --- | --- |
| id | Identifikator rezultata |
| user_id | Identifikator uporabnika |
| game_mode | Način igre |
| difficulty | Težavnostna stopnja |
| score | Dosežene točke |
| correct_answers | Število pravilnih odgovorov |
| total_questions | Skupno število vprašanj |
| duration | Trajanje igre |
| created_at | Datum zaključka igre |

Predlagana tabela bi bila povezana s tabelo `users`.

Za spremljanje napak po posameznih vprašanjih bi bilo treba dodatno shranjevati tudi posamezne odgovore uporabnikov.

Predlagana struktura predstavlja osnovo za nadaljnjo implementacijo in se lahko spremeni glede na dogovor članic skupine.

## 10. Zaključek

Tehnična analiza je pokazala, da ima projekt Meridiani dobro osnovo za nadaljnji razvoj.

Ločitev odjemalskega dela, strežniškega dela in podatkovne baze omogoča postopno implementacijo novih funkcionalnosti brez popolne spremembe obstoječe arhitekture.

Najpomembnejše možnosti nadgradnje predstavljajo shranjevanje rezultatov, povezovanje iger z uporabniškimi računi, implementacija lestvice, uporabniška statistika, razširitev geografskih kategorij in uvedba različnih težavnostnih stopenj.

## 11. Viri in pregledane datoteke

- Originalni repozitorij:
  https://github.com/trajkovskim/rups-rv4
- Repozitorij skupine LINS:
  https://github.com/lejla-gutic/Meridiani
- backend/src/server.ts
- backend/src/db/schema.ts
- backend/src/scoring.ts
- backend/src/routes/auth.ts
- backend/src/routes/questions.ts
- backend/src/routes/leaderboard.ts
- backend/src/routes/countryGuess.ts
- docker-compose.yml
