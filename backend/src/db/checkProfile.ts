import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { db, pool } from "./index.js";
import { gameResults, users } from "./schema.js";

// Preizkus API-ja uporabniškega profila prek pravega API-ja.
// Potrebuje zagnan API (npm run dev) in bazo z migracijami.
// Ustvari dva testna uporabnika, ki ju na koncu izbriše skupaj z njunimi rezultati.

const API_URL = process.env.API_URL ?? "http://localhost:8080/api";

let failures = 0;
const check = (condition: unknown, description: string) => {
  console.log(`${condition ? "OK  " : "NAPAKA"} ${description}`);
  if (!condition) {
    failures++;
  }
};

const request = async (method: string, path: string, token?: string, body?: unknown) => {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
};

const register = async () => {
  const name = `preizkus_${randomUUID().slice(0, 8)}`;
  const { status, body } = await request("POST", "/auth/register", undefined, {
    email: `${name}@primer.si`,
    username: name,
    password: "dolgogeslo123",
  });
  if (status !== 201) {
    throw new Error(`Registracija ni uspela (${status}): ${JSON.stringify(body)}`);
  }
  return { token: body.token as string, id: body.user.id as string, username: name, email: `${name}@primer.si` };
};

const PROFILE_PATHS = ["/profile", "/profile/stats", "/profile/game-modes", "/profile/games"];

const createdUsers: string[] = [];

try {
  // Brez prijave
  for (const path of PROFILE_PATHS) {
    check((await request("GET", path)).status === 401, `${path} brez žetona vrne 401`);
    check((await request("GET", path, "neveljaven.zeton")).status === 401, `${path} z neveljavnim žetonom vrne 401`);
  }

  const first = await register();
  const second = await register();
  createdUsers.push(first.id, second.id);

  // Osnovni podatki
  const profile = await request("GET", "/profile", first.token);
  check(profile.status === 200, "GET /profile vrne 200");
  check(
    profile.body.user.id === first.id &&
      profile.body.user.username === first.username &&
      profile.body.user.email === first.email &&
      typeof profile.body.user.createdAt === "string",
    "profil vsebuje id, uporabniško ime, e-pošto in čas registracije",
  );
  check(
    Object.keys(profile.body.user).sort().join(",") === "createdAt,email,id,username",
    "profil ne vsebuje gesla ali drugih polj",
  );

  // Uporabnik brez iger
  const emptyStats = await request("GET", "/profile/stats", first.token);
  check(
    emptyStats.status === 200 &&
      emptyStats.body.gamesPlayed === 0 &&
      emptyStats.body.totalScore === 0 &&
      emptyStats.body.averageScore === null &&
      emptyStats.body.bestScore === null &&
      emptyStats.body.totalCorrectAnswers === 0 &&
      emptyStats.body.totalDurationMs === 0 &&
      emptyStats.body.lastPlayedAt === null,
    "statistika brez iger: ničle in null",
  );
  const emptyModes = await request("GET", "/profile/game-modes", first.token);
  check(
    emptyModes.status === 200 &&
      emptyModes.body.gameModes.length === 7 &&
      emptyModes.body.gameModes.every(
        (mode: { gamesPlayed: number; averageScore: unknown; bestScore: unknown }) =>
          mode.gamesPlayed === 0 && mode.averageScore === null && mode.bestScore === null,
      ),
    "načini brez iger: vseh 7 načinov z ničlami in null",
  );
  check(
    emptyModes.body.gameModes.map((mode: { gameModeId: number }) => mode.gameModeId).join(",") === "1,2,3,4,5,6,7",
    "načini so razvrščeni po gameModeId",
  );
  const emptyGames = await request("GET", "/profile/games", first.token);
  check(
    emptyGames.status === 200 &&
      emptyGames.body.games.length === 0 &&
      emptyGames.body.pagination.totalItems === 0 &&
      emptyGames.body.pagination.totalPages === 0 &&
      emptyGames.body.pagination.hasNextPage === false,
    "zgodovina brez iger je prazna",
  );

  // Rezultati z znanimi časi; časovni izziv vstavimo neposredno, ker ga POST /api/results zavrne
  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const seeded = [
    { gameMode: "cities", difficulty: "easy", score: 5000, correctAnswers: 5, durationMs: 60000, ago: 4 },
    { gameMode: "cities", difficulty: "hard", score: 8000, correctAnswers: 8, durationMs: 90000, ago: 3 },
    { gameMode: "guess_country", difficulty: "medium", score: 7, correctAnswers: 7, durationMs: 120000, ago: 2 },
    { gameMode: "timed_challenge", difficulty: "medium", score: 12000, correctAnswers: 12, durationMs: 60000, ago: 1 },
  ] as const;
  await db.insert(gameResults).values(
    seeded.map(({ ago, ...result }) => ({ ...result, userId: first.id, createdAt: new Date(now - ago * day) })),
  );
  // Zadnji rezultat shrani obstoječi endpoint, da preverimo združljivost
  const saved = await request("POST", "/results", first.token, {
    gameModeId: 5,
    score: 3001,
    correctAnswers: 3,
    durationMs: 45000,
  });
  check(saved.status === 201, "POST /api/results še vedno shrani rezultat");

  // Drugi uporabnik ima svoj rezultat, ki se ne sme pokazati prvemu
  await db.insert(gameResults).values({
    userId: second.id,
    gameMode: "countries",
    score: 9999,
    correctAnswers: 10,
    durationMs: 30000,
  });

  const all = [...seeded, { gameMode: "islands", score: 3001, correctAnswers: 3, durationMs: 45000 }];
  const totalScore = all.reduce((sum, game) => sum + game.score, 0);

  const stats = await request("GET", "/profile/stats", first.token);
  check(stats.body.gamesPlayed === 5, "gamesPlayed šteje vse igre uporabnika");
  check(stats.body.totalScore === totalScore, `totalScore je ${totalScore}`);
  check(stats.body.averageScore === Math.round((totalScore / 5) * 10) / 10, "averageScore je povprečje na 1 decimalko");
  check(stats.body.bestScore === 12000, "bestScore je najboljši rezultat");
  check(stats.body.totalCorrectAnswers === 35, "totalCorrectAnswers je vsota pravilnih odgovorov");
  check(stats.body.totalDurationMs === 375000, "totalDurationMs je vsota časov");
  check(
    typeof stats.body.lastPlayedAt === "string" && Date.parse(stats.body.lastPlayedAt) > now - day,
    "lastPlayedAt je čas zadnje igre",
  );

  const modes = await request("GET", "/profile/game-modes", first.token);
  const mode = (id: number) => modes.body.gameModes.find((entry: { gameModeId: number }) => entry.gameModeId === id);
  check(
    mode(1).gameMode === "cities" &&
      mode(1).name === "Glavna mesta" &&
      mode(1).maxScore === 10000 &&
      mode(1).gamesPlayed === 2 &&
      mode(1).totalScore === 13000 &&
      mode(1).averageScore === 6500 &&
      mode(1).bestScore === 8000 &&
      mode(1).totalCorrectAnswers === 13 &&
      mode(1).averageCorrectAnswers === 6.5 &&
      mode(1).bestCorrectAnswers === 8 &&
      mode(1).averageDurationMs === 75000,
    "Glavna mesta: obe težavnosti združeni v en način",
  );
  check(mode(3).gamesPlayed === 1 && mode(3).bestScore === 7 && mode(3).maxScore === 10, "Ugotovi državo ima svojo lestvico točk");
  check(mode(5).gamesPlayed === 1 && mode(5).totalScore === 3001, "rezultat iz POST /api/results je pri Otokih");
  check(mode(7).name === "Časovni izziv" && mode(7).gamesPlayed === 1 && mode(7).bestScore === 12000, "časovni izziv je vključen");
  check(mode(2).gamesPlayed === 0 && mode(2).bestScore === null, "rezultat drugega uporabnika ni štet (Države)");

  // Zgodovina in strani
  const pageOne = await request("GET", "/profile/games?page=1&pageSize=2", first.token);
  check(
    pageOne.status === 200 &&
      pageOne.body.games.length === 2 &&
      pageOne.body.games[0].gameMode === "islands" &&
      pageOne.body.games[1].gameMode === "timed_challenge",
    "zgodovina je razvrščena od najnovejše igre",
  );
  check(
    JSON.stringify(pageOne.body.pagination) ===
      JSON.stringify({ page: 1, pageSize: 2, totalItems: 5, totalPages: 3, hasNextPage: true }),
    "podatki o straneh na 1. strani",
  );
  const game = pageOne.body.games[1];
  check(
    typeof game.id === "string" &&
      game.gameModeId === 7 &&
      game.name === "Časovni izziv" &&
      game.difficulty === "medium" &&
      game.score === 12000 &&
      game.correctAnswers === 12 &&
      game.durationMs === 60000 &&
      typeof game.createdAt === "string" &&
      !("userId" in game),
    "igra v zgodovini ima vsa polja in ne vsebuje userId",
  );
  const pageThree = await request("GET", "/profile/games?page=3&pageSize=2", first.token);
  check(
    pageThree.body.games.length === 1 &&
      pageThree.body.games[0].gameMode === "cities" &&
      pageThree.body.games[0].difficulty === "easy" &&
      pageThree.body.pagination.hasNextPage === false,
    "zadnja stran vsebuje najstarejšo igro",
  );
  const pastEnd = await request("GET", "/profile/games?page=9&pageSize=2", first.token);
  check(
    pastEnd.status === 200 && pastEnd.body.games.length === 0 && pastEnd.body.pagination.totalItems === 5,
    "stran za koncem je prazna",
  );
  const defaults = await request("GET", "/profile/games", first.token);
  check(
    defaults.body.pagination.page === 1 && defaults.body.pagination.pageSize === 10 && defaults.body.games.length === 5,
    "privzeto page=1 in pageSize=10",
  );
  check((await request("GET", "/profile/games?pageSize=50", first.token)).status === 200, "pageSize=50 je dovoljen");

  for (const query of ["page=0", "page=-1", "page=abc", "page=1.5", "pageSize=0", "pageSize=51", "pageSize=x", "page=1&page=2"]) {
    const invalid = await request("GET", `/profile/games?${query}`, first.token);
    check(invalid.status === 400 && typeof invalid.body.error === "string", `neveljaven parameter ${query} vrne 400`);
  }

  // Ločenost podatkov
  const secondStats = await request("GET", "/profile/stats", second.token);
  check(secondStats.body.gamesPlayed === 1 && secondStats.body.totalScore === 9999, "drugi uporabnik vidi samo svoj rezultat");
  const secondGames = await request("GET", "/profile/games", second.token);
  check(
    secondGames.body.games.length === 1 && secondGames.body.games[0].gameMode === "countries",
    "zgodovina drugega uporabnika vsebuje samo njegovo igro",
  );
  const secondProfile = await request("GET", "/profile", second.token);
  check(secondProfile.body.user.id === second.id, "profil vrne uporabnika iz žetona");

  // Obstoječa lestvica deluje kot prej
  const leaderboard = await request("GET", "/leaderboard?gameModeId=1&period=all-time&difficulty=hard", first.token);
  check(
    leaderboard.status === 200 &&
      leaderboard.body.some((entry: { name: string; score: number }) => entry.name === first.username && entry.score === 8000),
    "lestvica še vedno vrne rezultate",
  );
} catch (error) {
  failures++;
  console.error("NAPAKA", error);
} finally {
  if (createdUsers.length > 0) {
    // Rezultati se izbrišejo skupaj z uporabnikoma (on delete cascade)
    await db.delete(users).where(inArray(users.id, createdUsers));
  }
  await pool.end();
}

console.log(failures === 0 ? "\nVsi preizkusi so uspeli." : `\nNeuspelih preizkusov: ${failures}`);
process.exitCode = failures === 0 ? 0 : 1;
