import { count, desc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import { db } from "../db/index.js";
import { gameResults, users, type gameMode } from "../db/schema.js";
import { gameModes } from "../gameModes.js";
import { publicUser } from "./auth.js";

type GameMode = (typeof gameMode.enumValues)[number];

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

// Imena načinov, kot jih prikazuje frontend; baza hrani samo oznako načina
const gameModeNames: Record<GameMode, string> = {
  cities: "Glavna mesta",
  countries: "Države in regije",
  guess_country: "Ugotovi državo",
  towns: "Mesta",
  islands: "Otoki",
  lakes: "Jezera",
  timed_challenge: "Časovni izziv",
};

// Oznaka načina iz baze nazaj v številko načina, ki jo uporablja frontend
const gameModeIds = Object.fromEntries(
  Object.entries(gameModes).map(([id, { mode }]) => [mode, Number(id)]),
) as Record<GameMode, number>;

const describeMode = (mode: GameMode) => ({ gameModeId: gameModeIds[mode], gameMode: mode, name: gameModeNames[mode] });

// Vsota v PostgreSQL vrne bigint kot besedilo, brez iger pa null; oboje pretvorimo v število
const sumOf = (column: typeof gameResults.score | typeof gameResults.correctAnswers | typeof gameResults.durationMs) =>
  sql<number>`coalesce(sum(${column}), 0)`.mapWith(Number);

// Povprečje brez iger ostane null, zato deljenja z nič ni
const averageOf = (column: typeof gameResults.score | typeof gameResults.correctAnswers | typeof gameResults.durationMs) =>
  sql<number | null>`round(avg(${column})::numeric, 1)`.mapWith(Number);

// Pozitivno celo število iz parametra poizvedbe, privzeta vrednost, če parametra ni
const positiveInteger = (value: unknown, fallback: number) => {
  if (value === undefined) {
    return fallback;
  }
  return typeof value === "string" && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
};

export const profileRouter = Router();

// Vse poti profila veljajo samo za prijavljenega uporabnika iz žetona
profileRouter.use(requireAuth);

profileRouter.get("/", async (_req, res) => {
  const [user] = await db.select().from(users).where(eq(users.id, res.locals.userId));
  if (!user) {
    res.status(401).json({ error: "Prijava je potrebna" });
    return;
  }

  res.json({ user: publicUser(user) });
});

profileRouter.get("/stats", async (_req, res) => {
  const [stats] = await db
    .select({
      gamesPlayed: count(),
      totalScore: sumOf(gameResults.score),
      averageScore: averageOf(gameResults.score),
      bestScore: sql<number | null>`max(${gameResults.score})`.mapWith(Number),
      totalCorrectAnswers: sumOf(gameResults.correctAnswers),
      totalDurationMs: sumOf(gameResults.durationMs),
      lastPlayedAt: sql<Date | null>`max(${gameResults.createdAt})`.mapWith(gameResults.createdAt),
    })
    .from(gameResults)
    .where(eq(gameResults.userId, res.locals.userId));

  res.json(stats);
});

// Statistika po načinih igre. Posamezni odgovori v game_results niso shranjeni,
// zato statistike po kategorijah vprašanj ni mogoče izračunati.
profileRouter.get("/game-modes", async (_req, res) => {
  const rows = await db
    .select({
      gameMode: gameResults.gameMode,
      gamesPlayed: count(),
      totalScore: sumOf(gameResults.score),
      averageScore: averageOf(gameResults.score),
      bestScore: sql<number>`max(${gameResults.score})`.mapWith(Number),
      totalCorrectAnswers: sumOf(gameResults.correctAnswers),
      averageCorrectAnswers: averageOf(gameResults.correctAnswers),
      bestCorrectAnswers: sql<number>`max(${gameResults.correctAnswers})`.mapWith(Number),
      averageDurationMs: averageOf(gameResults.durationMs),
    })
    .from(gameResults)
    .where(eq(gameResults.userId, res.locals.userId))
    .groupBy(gameResults.gameMode);

  const byMode = new Map(rows.map(({ gameMode, ...stats }) => [gameMode, stats]));

  // Vedno vrnemo vse načine; tisti brez iger imajo ničle in null namesto povprečij
  const result = Object.entries(gameModes)
    .sort(([first], [second]) => Number(first) - Number(second))
    .map(([, { mode, maxScore }]) => ({
      ...describeMode(mode),
      maxScore,
      ...(byMode.get(mode) ?? {
        gamesPlayed: 0,
        totalScore: 0,
        averageScore: null,
        bestScore: null,
        totalCorrectAnswers: 0,
        averageCorrectAnswers: null,
        bestCorrectAnswers: null,
        averageDurationMs: null,
      }),
    }));

  res.json({ gameModes: result });
});

profileRouter.get("/games", async (req, res) => {
  const page = positiveInteger(req.query.page, 1);
  const pageSize = positiveInteger(req.query.pageSize, DEFAULT_PAGE_SIZE);
  if (page === null) {
    res.status(400).json({ error: "Parameter page mora biti pozitivno celo število" });
    return;
  }
  if (pageSize === null || pageSize > MAX_PAGE_SIZE) {
    res.status(400).json({ error: `Parameter pageSize mora biti celo število od 1 do ${MAX_PAGE_SIZE}` });
    return;
  }

  const ownResults = eq(gameResults.userId, res.locals.userId);
  const [[{ totalItems }], rows] = await Promise.all([
    db.select({ totalItems: count() }).from(gameResults).where(ownResults),
    // Najnovejše najprej; id loči rezultate z enakim časom, da je vrstni red med stranmi stalen
    db
      .select({
        id: gameResults.id,
        gameMode: gameResults.gameMode,
        difficulty: gameResults.difficulty,
        score: gameResults.score,
        correctAnswers: gameResults.correctAnswers,
        durationMs: gameResults.durationMs,
        createdAt: gameResults.createdAt,
      })
      .from(gameResults)
      .where(ownResults)
      .orderBy(desc(gameResults.createdAt), desc(gameResults.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const totalPages = Math.ceil(totalItems / pageSize);
  res.json({
    games: rows.map(({ id, gameMode, ...game }) => ({ id, ...describeMode(gameMode), ...game })),
    pagination: { page, pageSize, totalItems, totalPages, hasNextPage: page < totalPages },
  });
});
