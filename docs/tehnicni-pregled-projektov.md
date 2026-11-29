
# Tehnični pregled projektov

## 1. Namen pregleda

Namen tehničnega pregleda je primerjati obstoječe programske projekte drugih skupin ter ugotoviti njihovo primernost za nadaljnjo nadgradnjo in prilagoditev srednješolcem.

Pri pregledu smo se osredotočili na uporabljene tehnologije, strukturo projektov, kakovost dokumentacije, zahtevnost zagona in možnosti nadaljnjega razvoja.

## 2. Merila tehničnega pregleda

Pri tehničnem pregledu projektov so bila uporabljena naslednja merila:

- Uporabljeni programski jeziki in tehnologije.
- Arhitektura in organizacija izvorne kode.
- Uporaba podatkovne baze.
- Preglednost tehnične dokumentacije.
- Zahteve za vzpostavitev razvojnega okolja.
- Zahtevnost zagona aplikacije.
- Možnosti nadaljnje nadgradnje in vzdrževanja.

Pregled temelji na javno dostopnih GitHub repozitorijih, dokumentaciji README, strukturi projektov in izbranih konfiguracijskih datotekah.

## 3. Tehnični pregled posameznih projektov

### 3.1 Matko

Matko je namizna izobraževalna aplikacija, namenjena učenju matematike za učence četrtega in petega razreda osnovne šole.

Projekt uporablja igralno okolje Godot.

Struktura projekta vključuje:

- Assets – grafični in drugi večpredstavnostni elementi.
- Scenes – scene aplikacije.
- Scripts – programska logika.
- project.godot – konfiguracija projekta.

V korenski mapi repozitorija ni datoteke README.md, zato postopek zagona ni podrobno dokumentiran.

Predvideni način zagona je uvoz datoteke project.godot v razvojno okolje Godot.

**Prednosti:**

- Ločitev grafičnih elementov, scen in programske logike.
- Uporaba namenskega okolja za razvoj iger.
- Možnost dodajanja novih matematičnih nalog.

**Omejitve:**

- Pomanjkljiva dokumentacija v korenski mapi.
- Potrebno poznavanje okolja Godot.
- Za prilagoditev srednješolcem je potrebna večja vsebinska nadgradnja.

### 3.2 SuperZnalci

SuperZnalci je mobilna izobraževalna aplikacija za Android, ki vključuje učilnice, vprašanja, točkovanje in tekmovanje med učenci.

Uporabljene tehnologije:

- Kotlin.
- Android Studio.
- XML in ViewBinding.
- MVVM in Clean Architecture.
- Node.js in Express.
- MongoDB Atlas in Mongoose.
- JWT in bcrypt.
- Retrofit in Hilt.

Projekt je razdeljen na odjemalski del, strežniški del in dokumentacijo.

Dokumentacija vsebuje navodila za namestitev odvisnosti, konfiguracijo okolja, povezovanje s podatkovno bazo, zagon strežnika in zagon mobilne aplikacije.

Za zagon strežniškega dela sta predvidena ukaza:

    npm install
    npm run dev

Za mobilni del je potrebno razvojno okolje Android Studio.

**Prednosti:**

- Jasno ločena odjemalska in strežniška arhitektura.
- Podrobna tehnična dokumentacija.
- Implementirani uporabniški računi in različne uporabniške vloge.
- Dober potencial za nadaljnje izobraževalne funkcionalnosti.

**Omejitve:**

- Zahtevnejša priprava razvojnega okolja.
- Potrebna konfiguracija MongoDB Atlas.
- Potrebna konfiguracija okoljskih spremenljivk.
- Sočasno vzdrževanje mobilne in strežniške aplikacije.

### 3.3 Atomics

Atomics je spletna izobraževalna igra, namenjena učenju kemije.

Na podlagi pregleda datoteke package.json so bile identificirane naslednje tehnologije:

- JavaScript.
- React.
- Vite.
- React Router.
- Dnd Kit.
- Oxlint.

Repozitorij vsebuje izvorno kodo, dokumentacijo, javne datoteke in pomožne skripte.

Dokumentacija določa naslednji postopek zagona:

    npm install
    npm run dev

Aplikacija je predvidoma dostopna na naslovu http://localhost:5173.

Konfiguracija projekta vključuje tudi ukaze za gradnjo aplikacije, testiranje in preverjanje kakovosti kode.

**Prednosti:**

- Preprost dokumentiran postopek zagona.
- Uporaba sodobnih spletnih tehnologij.
- Možnost razširitve kemijskih vsebin.
- Podpora interaktivnim elementom uporabniškega vmesnika.

**Omejitve:**

- Kratka navodila v datoteki README.
- Uporaba ločene strežniške podatkovne baze ni bila potrjena.
- Zahtevnejše kemijske vsebine bi zahtevale dodatno načrtovanje igralne logike.

### 3.4 SingLearn

SingLearn je projekt za učenje jezikov s pomočjo karaoke vsebin.

V korenski mapi repozitorija se nahaja podmapa:

- karaoke-language-learning-app

V korenski mapi ni datoteke README.md.

Ker pri pregledu ni bilo mogoče pridobiti vsebine notranje mape projekta, uporabljenih programskih jezikov, ogrodij, odvisnosti in natančnega postopka zagona ni bilo mogoče zanesljivo določiti.

**Prednosti:**

- Interaktiven koncept učenja jezikov.
- Možnost vključitve zahtevnejših jezikovnih vsebin.

**Omejitve:**

- Pomanjkljiva dokumentacija v korenski mapi.
- Nepotrjene tehnične zahteve.
- Potreben dodaten pregled izvorne kode in konfiguracijskih datotek.

### 3.5 MatFab

MatFab je izobraževalna igra, ki matematične naloge povezuje s simulacijo proizvodnih procesov.

Projekt uporablja naslednje tehnologije in orodja:

- Godot 4.4 ali novejši.
- GDScript.
- GUT za avtomatizirano testiranje.
- Android export templates za pripravo mobilne različice.

Projekt ima modularno strukturo, ki ločuje podatke, simulacijsko logiko, uporabniški vmesnik, grafične elemente in testiranje.

Dokumentacija vsebuje navodila za zagon, izvajanje testov in pripravo Android aplikacije.

Za zagon je treba datoteko project.godot odpreti v okolju Godot.

**Prednosti:**

- Modularna organizacija izvorne kode.
- Podpora avtomatiziranemu testiranju.
- Dokumentiran postopek zagona in izvoza aplikacije.
- Možnost dodajanja novih matematičnih nalog in stopenj.

**Omejitve:**

- Potrebno poznavanje igralnega okolja Godot.
- Zahtevnejša nadgradnja simulacijske logike.
- Za pripravo mobilne različice so potrebna dodatna razvojna orodja.

### 3.6 Meridiani

Meridiani je spletna izobraževalna igra, namenjena učenju geografije in zgodovine z uporabo interaktivnega zemljevida Evrope.

Uporabljene tehnologije:

- Next.js.
- React.
- TypeScript.
- Node.js.
- Express.
- PostgreSQL.
- Drizzle ORM.
- Docker Compose.

Projekt je razdeljen na tri glavne dele:

- frontend – uporabniški vmesnik.
- backend – strežniška logika in podatkovna baza.
- mock – začetni prototip aplikacije.

Dokumentacija vsebuje navodila za zagon, konfiguriranje aplikacije in upravljanje Docker vsebnikov.

Celotno aplikacijo je mogoče zagnati z ukazom:

    docker compose up --build -d

Docker Compose omogoča usklajen zagon odjemalskega dela, strežniškega dela in podatkovne baze. Migracije in začetno polnjenje podatkovne baze se po dokumentaciji izvajajo samodejno.

**Prednosti:**

- Jasna ločitev posameznih delov sistema.
- Uporaba sodobnih spletnih tehnologij.
- Relacijska podatkovna baza.
- Preprost dokumentiran postopek zagona.
- Možnost neodvisne nadgradnje odjemalskega in strežniškega dela.
- Dober potencial za razširitev geografskih vsebin.

**Omejitve:**

- Potrebno poznavanje več različnih tehnologij.
- Za razvojni zagon je potrebno okolje Docker.
- Nekatere načrtovane funkcionalnosti zahtevajo razširitev podatkovne baze in API-ja.

### 3.7 Stress

Stress je spletna izobraževalna aplikacija, namenjena učenju angleškega jezika.

Uporabljene tehnologije:

- React.
- Vite.
- TypeScript.
- CSS.
- Firebase Authentication.
- Cloud Firestore.

Projekt uporablja Firebase za avtentikacijo in shranjevanje podatkov.

Dokumentacija predvideva lokalni razvoj z uporabo Firebase emulatorjev.

Za zagon aplikacije so po dokumentaciji potrebni Node.js 24, npm 11 in Java 21.

Predvidena ukaza za zagon sta:

    npm ci
    npm run dev

**Prednosti:**

- Podrobna dokumentacija.
- Uporaba sodobnih spletnih tehnologij.
- Integrirana avtentikacija uporabnikov.
- Podpora lokalnemu razvoju s Firebase emulatorji.
- Možnost razširitve jezikovnih vsebin.

**Omejitve:**

- Odvisnost od tehnologije Firebase.
- Potrebna namestitev več razvojnih orodij.
- Priprava novih zvočnih vsebin lahko zahteva dodatno delo.

### 3.8 Učko

Učko je mobilna izobraževalna aplikacija za Android, namenjena učenju matematike, angleščine in naravoslovja.

Uporabljene tehnologije:

- Kotlin.
- Jetpack Compose.
- Firebase.
- Gradle.
- JSON.

Repozitorij vsebuje ločeno mapo za aplikacijo, učne vsebine, konfiguracijo Gradle in GitHub Workflows.

Datoteka README predstavlja uporabljene tehnologije, organizacijo skupinskega dela in pravila uporabe sistema Git.

Podroben postopek namestitve in zagona aplikacije v pregledanem README ni naveden.

Predvideno razvojno okolje je Android Studio, za delovanje funkcionalnosti Firebase pa je treba preveriti ustrezno konfiguracijo.

**Prednosti:**

- Uporaba sodobnih tehnologij za razvoj Android aplikacij.
- Ločeno shranjevanje učnih vsebin v datotekah JSON.
- Organizirana pravila skupinskega razvoja.
- Možnost razširitve učnih predmetov in nalog.

**Omejitve:**

- Potrebno poznavanje mobilnega razvoja.
- Manjkajo podrobnejša navodila za zagon.
- Potrebno preverjanje konfiguracije Firebase.

## 4. Primerjalna analiza projektov

| Projekt | Glavne tehnologije | Podatkovna baza oziroma shranjevanje | Dokumentacija | Predvideni način zagona |
| --- | --- | --- | --- | --- |
| Matko | Godot | Ni preverjeno | Omejena | Godot Editor |
| SuperZnalci | Kotlin, Express, Node.js | MongoDB Atlas | Podrobna | npm, Android Studio |
| Atomics | React, JavaScript, Vite | Ni preverjeno | Osnovna | npm |
| SingLearn | Ni preverjeno | Ni preverjeno | Omejena | Ni preverjeno |
| MatFab | Godot, GDScript, GUT | Lokalno shranjevanje napredka | Podrobna | Godot Editor |
| Meridiani | Next.js, Express, TypeScript | PostgreSQL | Podrobna | Docker Compose |
| Stress | React, TypeScript, Vite | Cloud Firestore | Podrobna | npm, Firebase emulatorji |
| Učko | Kotlin, Jetpack Compose, Gradle | Firebase | Osnovna | Android razvojno okolje |

## 5. Ocena zahtevnosti zagona

Zahtevnost zagona je bila okvirno ocenjena na podlagi števila potrebnih razvojnih orodij, zunanjih storitev, konfiguracijskih korakov in razpoložljivih navodil.

| Projekt | Ocenjena zahtevnost zagona | Utemeljitev |
| --- | --- | --- |
| Matko | Srednja | Potrebna namestitev Godot, pomanjkljiva navodila. |
| SuperZnalci | Visoka | Potrebna konfiguracija strežnika, baze in Android okolja. |
| Atomics | Nizka | Namestitev odvisnosti in zagon z npm. |
| SingLearn | Ni ocenjena | Premalo dostopnih tehničnih podatkov. |
| MatFab | Nizka | Zagon v okolju Godot z dokumentiranim postopkom. |
| Meridiani | Nizka | Usklajen zagon storitev z Docker Compose. |
| Stress | Srednja | Potrebni Node.js, Java in Firebase emulatorji. |
| Učko | Srednja | Potrebno Android okolje in preverjanje konfiguracije Firebase. |

Ocene predstavljajo kvalitativno presojo na podlagi dostopne dokumentacije in ne rezultatov dejanskega zagona vseh projektov.

## 6. Utemeljitev izbire projekta Meridiani

Na podlagi tehničnega pregleda je bil projekt Meridiani prepoznan kot primerna osnova za nadaljnjo nadgradnjo.

Projekt uporablja večplastno arhitekturo, ki omogoča ločen razvoj uporabniškega vmesnika, strežniške logike in podatkovne baze.

Pomembno prednost predstavlja uporaba Docker Compose, saj omogoča vzpostavitev enotnega razvojnega okolja za vse članice skupine.

V primerjavi s projekti, ki zahtevajo ločeno konfiguracijo mobilnega razvojnega okolja ali zunanjih podatkovnih storitev, je postopek zagona Meridiani bolj poenoten.

Obstoječa arhitektura omogoča implementacijo naslednjih nadgradenj:

- Razširitev geografskih kategorij.
- Dodajanje težavnostnih stopenj.
- Shranjevanje rezultatov uporabnikov.
- Implementacijo lestvice najboljših igralcev.
- Spremljanje uporabniškega napredka.
- Prikaz uporabniške statistike.
- Ponavljanje napačno odgovorjenih vprašanj.
- Izboljšanje uporabniškega vmesnika.

Projekt je primeren tudi z vsebinskega vidika, saj je mogoče geografske vsebine prilagoditi gimnazijskemu učnemu načrtu in maturitetnemu katalogu.

## 7. Preverjanje zagona izbranega projekta

Za izbrani projekt Meridiani je bilo dodatno izvedeno preverjanje zagona v lokalnem okolju Windows z uporabo Docker Desktop.

Z ukazom:

    docker compose ps

je bilo potrjeno delovanje naslednjih storitev:

| Storitev | Status | Lokalna vrata |
| --- | --- | --- |
| Frontend | Up | 3000 |
| Backend | Up (healthy) | 8080 |
| PostgreSQL | Up (healthy) | 5434 |

Rezultat potrjuje zagon vseh treh vsebnikov ter uspešno izvedbo preverjanja delovanja strežniškega dela in podatkovne baze.

Podrobno funkcionalno testiranje aplikacije ni bilo predmet tega preverjanja.

## 8. Zaključek

Tehnični pregled osmih projektov je pokazal, da se projekti razlikujejo glede uporabljenih tehnologij, zahtevnosti razvojnega okolja, dokumentacije in možnosti nadaljnje nadgradnje.

Projekt Meridiani predstavlja ustrezno izbiro zaradi pregledne arhitekture, sodobnih spletnih tehnologij, uporabe relacijske podatkovne baze in dokumentiranega postopka zagona z Docker Compose.

Njegova tehnična zasnova omogoča postopno implementacijo novih funkcionalnosti brez popolne spremembe obstoječega sistema.

Pri drugih projektih je bila možnost zagona ocenjena na podlagi dostopne dokumentacije, dejanski zagon pa ni bil izveden.

## 9. Viri

1. Matko:
   https://github.com/laraerzar/Matko

2. SuperZnalci:
   https://github.com/aleksandra0611/SuperZnalci

3. Atomics:
   https://github.com/NikKrnjovsek/Atomics

4. SingLearn:
   https://github.com/natasadju/SingLearn

5. MatFab:
   https://github.com/Maksim3l/MatFab

6. Meridiani:
   https://github.com/trajkovskim/rups-rv4

7. Stress:
   https://github.com/filipotocnik/stress/

8. Učko:
   https://github.com/Nikitajo123/UckoRUPS

9. Repozitorij skupine LINS:
   https://github.com/lejla-gutic/Meridiani
