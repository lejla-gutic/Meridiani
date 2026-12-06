import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, pool } from "./index.js";
import {
  countryGuessGames,
  gameResults,
  questions,
  timedChallengeGames,
  timedChallengeRounds,
  users,
} from "./schema.js";
import { TIMED_CHALLENGE } from "../gameModes.js";
import { scoreQuestion } from "../scoring.js";

// Preizkus časovnega izziva od začetka do konca prek pravega API-ja.
// Potrebuje zagnan API (npm run dev) in bazo z migracijami in seedom.
// Ustvari dva testna uporabnika, ki ju na koncu izbriše skupaj z njunimi igrami in rezultati.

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
  return { token: body.token as string, id: body.user.id as string, username: name };
};

// Pravilni odgovor za preizkus vzamemo kar iz baze
const correctAnswerFor = async (questionId: number) => {
  const [question] = await db
    .select({ lng: questions.lng, lat: questions.lat })
    .from(questions)
    .where(eq(questions.id, questionId));
  return question;
};

// Pričakovane točke po istem pravilu, kot ga uporabljajo obstoječi načini
const expectedScore = async (questionId: number, answer: { lng: number; lat: number }) => {
  const [question] = await db
    .select({ lng: questions.lng, lat: questions.lat, country: questions.country })
    .from(questions)
    .where(eq(questions.id, questionId));
  return scoreQuestion(questionId, answer, question);
};

// Rok igre premaknemo v preteklost, da ni treba čakati 60 sekund
const moveDeadline = (gameId: string, deadlineAgoMs: number) =>
  db
    .update(timedChallengeGames)
    .set({
      startedAt: sql`now() - make_interval(secs => ${(TIMED_CHALLENGE.durationMs + deadlineAgoMs) / 1000})`,
      deadlineAt: sql`now() - make_interval(secs => ${deadlineAgoMs / 1000})`,
    })
    .where(eq(timedChallengeGames.id, gameId));

const timedResultCount = (userId: string) =>
  db.$count(gameResults, and(eq(gameResults.userId, userId), eq(gameResults.gameMode, "timed_challenge")));

const FAR_AWAY = { lng: -170, lat: -60 };

const createdUsers: string[] = [];
let countryGuessGameId: string | undefined;

try {
  const alice = await register();
  const bob = await register();
  createdUsers.push(alice.id, bob.id);

  console.log("\n— Začetek igre");
  check((await request("POST", "/timed-challenge/games")).status === 401, "brez žetona vrne 401");

  const started = await request("POST", "/timed-challenge/games", alice.token);
  const game = started.body;
  check(started.status === 201, "nova igra vrne 201");
  check(game.status === "active" && game.gameModeId === 7, "igra je aktivna, način 7");
  check(
    game.remainingMs > 0 && game.remainingMs <= TIMED_CHALLENGE.durationMs,
    `preostali čas izračuna strežnik (${game.remainingMs} ms)`,
  );
  check(
    new Date(game.deadline).getTime() - new Date(game.startedAt).getTime() === TIMED_CHALLENGE.durationMs,
    "rok je 60 sekund po začetku",
  );
  check(game.currentQuestion && !("lng" in game.currentQuestion) && !("lat" in game.currentQuestion) && !("country" in game.currentQuestion), "vprašanje ne razkrije pravilnega odgovora");

  console.log("\n— Mešana vprašanja");
  const rounds = await db
    .select({ questionId: timedChallengeRounds.questionId, category: questions.category })
    .from(timedChallengeRounds)
    .innerJoin(questions, eq(questions.id, timedChallengeRounds.questionId))
    .where(eq(timedChallengeRounds.gameId, game.id));
  const categories = new Set(rounds.map(({ category }) => category));
  check(rounds.length === game.totalQuestions && rounds.length === 40, `igra ima ${rounds.length} vprašanj`);
  check(new Set(rounds.map(({ questionId }) => questionId)).size === rounds.length, "vprašanja se ne ponavljajo");
  check(
    ["capitals", "countries", "cities", "islands", "lakes"].every((category) => categories.has(category as never)),
    `vprašanja so iz vseh petih kategorij (${[...categories].join(", ")})`,
  );

  console.log("\n— Pravilen in napačen odgovor");
  const first = game.currentQuestion;
  const firstAnswer = await correctAnswerFor(first.id);
  const expected = await expectedScore(first.id, firstAnswer);
  const correct = await request("POST", `/timed-challenge/games/${game.id}/answer`, alice.token, {
    questionId: first.id,
    answer: firstAnswer,
  });
  const firstPoints: number = correct.body.points;
  check(correct.status === 200, "pravilen odgovor vrne 200");
  check(
    correct.body.points === expected.points && correct.body.correctness === expected.correctness,
    `točke so enake kot pri obstoječih načinih (${correct.body.points}, ${correct.body.correctness})`,
  );
  check(correct.body.correctness === "yes" && correct.body.points > 0, "odgovor na pravilni lokaciji je pravilen");
  check(correct.body.correctAnswer && typeof correct.body.correctAnswer.lng === "number", "po oddaji vrne pravilni odgovor");
  check(
    correct.body.game.score === firstPoints && correct.body.game.correctAnswers === (expected.correctness === "yes" ? 1 : 0),
    "skupne točke so posodobljene",
  );
  check(correct.body.game.currentQuestion?.id !== first.id, "vrne naslednje vprašanje");

  const again = await request("POST", `/timed-challenge/games/${game.id}/answer`, alice.token, {
    questionId: first.id,
    answer: await correctAnswerFor(first.id),
  });
  check(again.status === 409, "ponovni odgovor na isto vprašanje vrne 409");

  const second = correct.body.game.currentQuestion;
  const wrong = await request("POST", `/timed-challenge/games/${game.id}/answer`, alice.token, {
    questionId: second.id,
    answer: FAR_AWAY,
  });
  check(wrong.status === 200 && wrong.body.correctness === "no" && wrong.body.points === 0, "napačen odgovor da 0 točk");
  check(wrong.body.game.score === firstPoints && wrong.body.game.answeredQuestions === 2, "napačen odgovor ne spremeni točk");

  const notCurrent = await request("POST", `/timed-challenge/games/${game.id}/answer`, alice.token, {
    questionId: rounds.find(({ questionId }) => questionId !== wrong.body.game.currentQuestion.id)!.questionId,
    answer: FAR_AWAY,
  });
  check(notCurrent.status === 409, "odgovor na vprašanje, ki ni trenutno, vrne 409");
  check(
    (await request("POST", `/timed-challenge/games/${game.id}/answer`, alice.token, { questionId: "x" })).status === 400,
    "neveljavno telo vrne 400",
  );
  check((await request("GET", `/timed-challenge/games/${randomUUID()}`, alice.token)).status === 404, "neznana igra vrne 404");

  console.log("\n— Tuja igra");
  check((await request("GET", `/timed-challenge/games/${game.id}`, bob.token)).status === 403, "branje tuje igre vrne 403");
  check(
    (
      await request("POST", `/timed-challenge/games/${game.id}/answer`, bob.token, {
        questionId: wrong.body.game.currentQuestion.id,
        answer: FAR_AWAY,
      })
    ).status === 403,
    "odgovor v tujo igro vrne 403",
  );
  check((await request("POST", `/timed-challenge/games/${game.id}/finish`, bob.token)).status === 403, "zaključek tuje igre vrne 403");

  console.log("\n— Odgovor po izteku časa");
  await moveDeadline(game.id, 5_000);
  const late = await request("POST", `/timed-challenge/games/${game.id}/answer`, alice.token, {
    questionId: wrong.body.game.currentQuestion.id,
    answer: FAR_AWAY,
  });
  check(late.status === 409 && late.body.error === "Čas za odgovore je potekel", "odgovor po roku vrne 409");
  check(late.body.game?.status === "finished" && late.body.game.result, "odgovor 409 vsebuje zaključeno igro in rezultat");
  const [stored] = await db.select().from(timedChallengeGames).where(eq(timedChallengeGames.id, game.id));
  check(stored.finishedAt && stored.resultId, "zaključek igre je v bazi potrjen kljub 409");
  check(
    late.body.game.result.score === firstPoints && late.body.game.result.correctAnswers === correct.body.game.correctAnswers,
    "rezultat izračuna strežnik iz shranjenih odgovorov",
  );
  check(late.body.game.result.durationMs === TIMED_CHALLENGE.durationMs, "čas igre je omejen na 60 sekund");

  console.log("\n— Brez podvojenih rezultatov");
  const finishes = await Promise.all(
    Array.from({ length: 5 }, () => request("POST", `/timed-challenge/games/${game.id}/finish`, alice.token)),
  );
  check(finishes.every(({ status }) => status === 200), "večkratni finish vrne 200");
  check(
    finishes.every(({ body }) => body.result.id === late.body.game.result.id),
    "večkratni finish vrne isti rezultat",
  );
  check(
    (await request("POST", `/timed-challenge/games/${game.id}/answer`, alice.token, { questionId: 1, answer: FAR_AWAY }))
      .status === 409,
    "odgovor v končano igro vrne 409",
  );
  check((await timedResultCount(alice.id)) === 1, "v game_results je natanko en rezultat");

  console.log("\n— Hkraten odgovor in zaključek");
  const raceGame = (await request("POST", "/timed-challenge/games", alice.token)).body;
  const [raceAnswer, ...raceFinishes] = await Promise.all([
    request("POST", `/timed-challenge/games/${raceGame.id}/answer`, alice.token, {
      questionId: raceGame.currentQuestion.id,
      answer: await correctAnswerFor(raceGame.currentQuestion.id),
    }),
    request("POST", `/timed-challenge/games/${raceGame.id}/finish`, alice.token),
    request("POST", `/timed-challenge/games/${raceGame.id}/finish`, alice.token),
  ]);
  check([200, 409].includes(raceAnswer.status), `hkraten odgovor je sprejet ali zavrnjen (${raceAnswer.status})`);
  check(raceFinishes[0].body.result.id === raceFinishes[1].body.result.id, "hkratna finish vrneta isti rezultat");
  const [raceSaved] = await db.select().from(gameResults).where(eq(gameResults.id, raceFinishes[0].body.result.id));
  const [raceRounds] = await db
    .select({ points: sql<number>`coalesce(sum(${timedChallengeRounds.points}), 0)`.mapWith(Number) })
    .from(timedChallengeRounds)
    .where(eq(timedChallengeRounds.gameId, raceGame.id));
  check(raceSaved.score === raceRounds.points, "shranjen rezultat vsebuje vse sprejete odgovore");
  check((await timedResultCount(alice.id)) === 2, "druga igra doda natanko en rezultat");

  console.log("\n— Dodatni čas za omrežje in opuščena igra");
  const graceGame = (await request("POST", "/timed-challenge/games", alice.token)).body;
  await moveDeadline(graceGame.id, TIMED_CHALLENGE.graceMs / 4);
  const inGrace = await request("POST", `/timed-challenge/games/${graceGame.id}/answer`, alice.token, {
    questionId: graceGame.currentQuestion.id,
    answer: await correctAnswerFor(graceGame.currentQuestion.id),
  });
  check(inGrace.status === 200, "odgovor v dodatni sekundi po roku še velja");
  check(inGrace.body.game.remainingMs === 0, "preostali čas je 0");

  // Igralec igro opusti in začne novo: prejšnja se zaključi in shrani
  const replacement = await request("POST", "/timed-challenge/games", alice.token);
  check(replacement.status === 201, "nova igra se začne");
  const [abandoned] = await db.select().from(timedChallengeGames).where(eq(timedChallengeGames.id, graceGame.id));
  check(abandoned.finishedAt && abandoned.resultId, "opuščena igra je zaključena in shranjena");
  const [abandonedResult] = await db.select().from(gameResults).where(eq(gameResults.id, abandoned.resultId!));
  check(abandonedResult.durationMs === TIMED_CHALLENGE.durationMs, "čas opuščene igre je omejen na 60 sekund");

  // Igra, ki ji je potekel čas, se zaključi tudi ob branju stanja
  await moveDeadline(replacement.body.id, 10_000);
  const expiredState = await request("GET", `/timed-challenge/games/${replacement.body.id}`, alice.token);
  check(expiredState.body.status === "finished" && expiredState.body.result, "branje potekle igre jo zaključi");
  check((await timedResultCount(alice.id)) === 4, "vsaka igra ima natanko en rezultat");

  console.log("\n— Shranjevanje prek /api/results");
  check(
    (await request("POST", "/results", alice.token, { gameModeId: 7, score: 40000, correctAnswers: 40, durationMs: 1 }))
      .status === 400,
    "odjemalec ne more poslati rezultata načina 7",
  );
  check(
    (await request("POST", "/results", bob.token, { gameModeId: 1, score: 5000, correctAnswers: 5, durationMs: 60000 }))
      .status === 201,
    "rezultat načina 1 se še vedno shrani",
  );

  console.log("\n— Lestvica");
  for (const period of ["weekly", "all-time"]) {
    const board = await request("GET", `/leaderboard?gameModeId=7&period=${period}`);
    check(board.status === 200, `lestvica načina 7 (${period}) vrne 200`);
    const row = board.body.find(({ name }: { name: string }) => name === alice.username);
    const best = await db
      .select({ score: sql<number>`max(${gameResults.score})`.mapWith(Number) })
      .from(gameResults)
      .where(and(eq(gameResults.userId, alice.id), eq(gameResults.gameMode, "timed_challenge")));
    check(
      !row || row.score === best[0].score,
      `lestvica (${period}) pokaže najboljši rezultat igralca${row ? "" : " (igralec ni med prvimi 10)"}`,
    );
    check(!board.body.some(({ name }: { name: string }) => name === bob.username), `lestvica (${period}) ne meša načinov`);
  }
  for (const gameModeId of [1, 2, 3, 4, 5, 6]) {
    check((await request("GET", `/leaderboard?gameModeId=${gameModeId}`)).status === 200, `lestvica načina ${gameModeId} deluje`);
  }
  check((await request("GET", "/leaderboard?gameModeId=8")).status === 400, "neznan način vrne 400");

  console.log("\n— Obstoječi načini igre");
  for (const type of ["cities", "countries", "towns", "islands", "lakes"]) {
    const list = await request("GET", `/questions?type=${type}`);
    check(list.status === 200 && list.body.length === 10 && !("lng" in list.body[0]), `vprašanja ${type} delujejo`);
  }
  const [anyQuestion] = (await request("GET", "/questions?type=cities")).body;
  const checked = await request("POST", "/questions/check", undefined, {
    questionId: anyQuestion.id,
    answer: await correctAnswerFor(anyQuestion.id),
  });
  check(checked.status === 200 && checked.body.points === 1000 && checked.body.correctAnswer, "preverjanje odgovora deluje");
  const countryGuess = await request("POST", "/country-guess/games");
  countryGuessGameId = countryGuess.body?.id;
  check(countryGuess.status === 201, "igra Ugotovi državo se začne");
} catch (error) {
  failures++;
  console.error("Preizkus se je ustavil:", error instanceof Error ? error.message : error);
  console.error("Ali API teče (npm run dev) in ali so migracije ter seed izvedeni?");
} finally {
  // Testni uporabniki se izbrišejo skupaj z igrami in rezultati
  if (createdUsers.length > 0) {
    await db.delete(users).where(inArray(users.id, createdUsers));
  }
  if (countryGuessGameId) {
    await db.delete(countryGuessGames).where(eq(countryGuessGames.id, countryGuessGameId));
  }
  await pool.end();
}

console.log(failures === 0 ? "\nVsi preizkusi so uspeli." : `\nNeuspelih preizkusov: ${failures}`);
process.exitCode = failures === 0 ? 0 : 1;
