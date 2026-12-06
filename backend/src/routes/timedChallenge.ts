import { randomInt } from "node:crypto";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import { db } from "../db/index.js";
import { gameResults, questions, timedChallengeGames, timedChallengeRounds } from "../db/schema.js";
import { gameModeCategories, TIMED_CHALLENGE, TIMED_CHALLENGE_GAME_MODE_ID } from "../gameModes.js";
import { isLngLat, scoreQuestion } from "../scoring.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Game = typeof timedChallengeGames.$inferSelect;
type QuestionType = keyof typeof gameModeCategories;

const httpError = (status: number, message: string) => Object.assign(new Error(message), { status });

// Kategorija vprašanja v bazi nazaj v način igre, ki ga pozna frontend (npr. capitals -> cities)
const questionTypes = Object.fromEntries(
  Object.entries(gameModeCategories).map(([type, category]) => [category, type]),
) as Record<(typeof gameModeCategories)[QuestionType], QuestionType>;

// Fisher-Yates, da so vprašanja iz različnih kategorij premešana med sabo
const shuffle = <T>(items: T[]) => {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};

// Po izteku roka in dodatnega časa za omrežje igra ne sprejema več odgovorov
const isPastDeadline = (game: Game, now: Date) =>
  now.getTime() > game.deadlineAt.getTime() + TIMED_CHALLENGE.graceMs;

const remainingMs = (game: Game, now: Date) =>
  game.finishedAt ? 0 : Math.max(0, game.deadlineAt.getTime() - now.getTime());

// Zaklene igro do konca transakcije, da se hkratni odgovori in zaključek ne prepletajo
const lockGame = async (tx: Transaction, gameId: string, userId: string) => {
  const [game] = UUID_PATTERN.test(gameId)
    ? await tx.select().from(timedChallengeGames).where(eq(timedChallengeGames.id, gameId)).for("update")
    : [];
  if (!game) {
    throw httpError(404, `Igra ${gameId} ne obstaja`);
  }
  if (game.userId !== userId) {
    throw httpError(403, "Igra pripada drugemu igralcu");
  }
  return game;
};

const currentQuestion = async (tx: Transaction, gameId: string) => {
  // Brez lng, lat in country, da pravilni odgovor ni viden pred oddajo
  const [round] = await tx
    .select({
      id: questions.id,
      position: timedChallengeRounds.position,
      category: questions.category,
      prompt: questions.prompt,
      hint: questions.hint,
      fact: questions.fact,
    })
    .from(timedChallengeRounds)
    .innerJoin(questions, eq(timedChallengeRounds.questionId, questions.id))
    .where(and(eq(timedChallengeRounds.gameId, gameId), isNull(timedChallengeRounds.answeredAt)))
    .orderBy(asc(timedChallengeRounds.position))
    .limit(1);
  if (!round) {
    return null;
  }
  const { category, ...question } = round;
  return { ...question, type: questionTypes[category as keyof typeof questionTypes] };
};

// Točke in pravilne odgovore vedno izračuna baza iz shranjenih odgovorov
const gameTotals = async (tx: Transaction, gameId: string) => {
  const [totals] = await tx
    .select({
      score: sql<number>`coalesce(sum(${timedChallengeRounds.points}), 0)`.mapWith(Number),
      correctAnswers: sql<number>`count(*) filter (where ${timedChallengeRounds.correctness} = 'yes')`.mapWith(
        Number,
      ),
      answeredQuestions: sql<number>`count(${timedChallengeRounds.answeredAt})`.mapWith(Number),
      totalQuestions: sql<number>`count(*)`.mapWith(Number),
    })
    .from(timedChallengeRounds)
    .where(eq(timedChallengeRounds.gameId, gameId));
  return totals;
};

// Konča igro in v isti transakciji shrani rezultat. Zaradi zaklepa igre in unikatnega result_id
// se rezultat shrani natanko enkrat, tudi če več zahtev hkrati ugotovi, da je igra končana.
const finishGame = async (tx: Transaction, game: Game, now: Date) => {
  if (game.finishedAt) {
    return game;
  }
  // Čas igranja nikoli ni daljši od časa izziva, tudi če je igra zaključena pozneje
  const endedAt = new Date(Math.min(now.getTime(), game.deadlineAt.getTime()));
  const { score, correctAnswers } = await gameTotals(tx, game.id);
  const [result] = await tx
    .insert(gameResults)
    .values({
      userId: game.userId,
      gameMode: "timed_challenge",
      score,
      correctAnswers,
      durationMs: endedAt.getTime() - game.startedAt.getTime(),
      // Tedenska lestvica šteje čas konca igre, ne čas, ko je bila igra zaključena na strežniku
      createdAt: endedAt,
    })
    .returning({ id: gameResults.id });
  const [finished] = await tx
    .update(timedChallengeGames)
    .set({ finishedAt: now, resultId: result.id })
    .where(eq(timedChallengeGames.id, game.id))
    .returning();
  return finished;
};

const savedResult = async (tx: Transaction, resultId: string | null) => {
  if (!resultId) {
    return null;
  }
  const [result] = await tx
    .select({
      id: gameResults.id,
      score: gameResults.score,
      correctAnswers: gameResults.correctAnswers,
      durationMs: gameResults.durationMs,
      createdAt: gameResults.createdAt,
    })
    .from(gameResults)
    .where(eq(gameResults.id, resultId));
  return result ? { ...result, gameModeId: TIMED_CHALLENGE_GAME_MODE_ID } : null;
};

// Stanje igre, ki ga vrnejo vsi endpointi; preostali čas vedno izračuna strežnik
const gameState = async (tx: Transaction, game: Game, now: Date) => ({
  id: game.id,
  gameModeId: TIMED_CHALLENGE_GAME_MODE_ID,
  status: game.finishedAt ? ("finished" as const) : ("active" as const),
  startedAt: game.startedAt,
  deadline: game.deadlineAt,
  durationMs: TIMED_CHALLENGE.durationMs,
  remainingMs: remainingMs(game, now),
  ...(await gameTotals(tx, game.id)),
  currentQuestion: game.finishedAt ? null : await currentQuestion(tx, game.id),
  result: await savedResult(tx, game.resultId),
});

const pickQuestionIds = async (tx: Transaction) => {
  const picked: number[] = [];
  for (const category of Object.values(gameModeCategories)) {
    const rows = await tx
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.category, category))
      .orderBy(sql`random()`)
      .limit(TIMED_CHALLENGE.questionsPerCategory);
    picked.push(...rows.map(({ id }) => id));
  }
  return shuffle(picked);
};

const isMissingUser = (error: unknown) =>
  (((error as Error).cause ?? {}) as { code?: string }).code === "23503";

export const timedChallengeRouter = Router();

timedChallengeRouter.use(requireAuth);

// Začne nov izziv. Prejšnje nedokončane igre istega igralca se zaključijo in shranijo,
// zato ima igralec vedno največ eno aktivno igro.
timedChallengeRouter.post("/games", async (_req, res) => {
  const userId: string = res.locals.userId;
  try {
    const state = await db.transaction(async (tx) => {
      const now = new Date();
      const openGames = await tx
        .select()
        .from(timedChallengeGames)
        .where(and(eq(timedChallengeGames.userId, userId), isNull(timedChallengeGames.finishedAt)))
        .for("update");
      for (const game of openGames) {
        await finishGame(tx, game, now);
      }

      const questionIds = await pickQuestionIds(tx);
      if (questionIds.length === 0) {
        throw httpError(503, "V bazi ni vprašanj. Poženi npm run db:seed.");
      }

      const [game] = await tx
        .insert(timedChallengeGames)
        .values({
          userId,
          startedAt: now,
          deadlineAt: new Date(now.getTime() + TIMED_CHALLENGE.durationMs),
        })
        .returning();
      await tx
        .insert(timedChallengeRounds)
        .values(questionIds.map((questionId, position) => ({ gameId: game.id, position, questionId })));

      return gameState(tx, game, now);
    });

    res.status(201).json(state);
  } catch (error) {
    // Žeton je veljaven, uporabnika pa medtem ni več v bazi
    if (isMissingUser(error)) {
      res.status(401).json({ error: "Prijava je potrebna" });
      return;
    }
    throw error;
  }
});

// Trenutno stanje, npr. po osvežitvi strani. Igro, ki ji je potekel čas, zaključi in shrani.
timedChallengeRouter.get("/games/:gameId", async (req, res) => {
  const state = await db.transaction(async (tx) => {
    const now = new Date();
    let game = await lockGame(tx, req.params.gameId, res.locals.userId);
    if (!game.finishedAt && isPastDeadline(game, now)) {
      game = await finishGame(tx, game, now);
    }
    return gameState(tx, game, now);
  });

  res.json(state);
});

timedChallengeRouter.post("/games/:gameId/answer", async (req, res) => {
  const { questionId, answer } = (req.body ?? {}) as Record<string, unknown>;
  if (!Number.isInteger(questionId) || !isLngLat(answer)) {
    res.status(400).json({ error: "Telo zahteve mora vsebovati questionId in answer z lng in lat" });
    return;
  }

  // Napake zaradi poteklega časa ne vržemo iz transakcije, ker bi s tem preklicali tudi
  // zaključek igre. Transakcija se potrdi, odgovor 409 pa pošljemo šele po njej.
  const outcome = await db.transaction(async (tx) => {
    const now = new Date();
    let game = await lockGame(tx, req.params.gameId, res.locals.userId);
    if (game.finishedAt) {
      throw httpError(409, "Igra je že končana");
    }
    if (isPastDeadline(game, now)) {
      game = await finishGame(tx, game, now);
      return { expired: true as const, game: await gameState(tx, game, now) };
    }

    // Odgovor velja samo za trenutno vprašanje, zato ga ni mogoče oddati dvakrat
    const [round] = await tx
      .select({
        position: timedChallengeRounds.position,
        questionId: timedChallengeRounds.questionId,
        lng: questions.lng,
        lat: questions.lat,
        country: questions.country,
      })
      .from(timedChallengeRounds)
      .innerJoin(questions, eq(timedChallengeRounds.questionId, questions.id))
      .where(and(eq(timedChallengeRounds.gameId, game.id), isNull(timedChallengeRounds.answeredAt)))
      .orderBy(asc(timedChallengeRounds.position))
      .limit(1);
    if (!round || round.questionId !== questionId) {
      throw httpError(409, `Vprašanje ${questionId} ni trenutno vprašanje te igre`);
    }

    const { lng, lat, country } = round;
    const checked = scoreQuestion(round.questionId, answer, { lng, lat, country });
    await tx
      .update(timedChallengeRounds)
      .set({
        answerLng: answer.lng,
        answerLat: answer.lat,
        points: checked.points,
        correctness: checked.correctness,
        answeredAt: now,
      })
      .where(and(eq(timedChallengeRounds.gameId, game.id), eq(timedChallengeRounds.position, round.position)));

    // Ko igralec odgovori na vsa vprašanja, se igra konča pred iztekom časa
    if (!(await currentQuestion(tx, game.id))) {
      game = await finishGame(tx, game, now);
    }

    return { expired: false as const, answer: { questionId, ...checked }, game: await gameState(tx, game, now) };
  });

  if (outcome.expired) {
    res.status(409).json({ error: "Čas za odgovore je potekel", game: outcome.game });
    return;
  }
  res.json({ ...outcome.answer, game: outcome.game });
});

// Konča igro, tudi predčasno, in vrne shranjen rezultat. Ob ponovnem klicu vrne isti rezultat.
timedChallengeRouter.post("/games/:gameId/finish", async (req, res) => {
  const state = await db.transaction(async (tx) => {
    const now = new Date();
    const game = await lockGame(tx, req.params.gameId, res.locals.userId);
    return gameState(tx, await finishGame(tx, game, now), now);
  });

  res.json(state);
});
