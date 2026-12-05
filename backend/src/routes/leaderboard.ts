import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.js";
import { gameResults, users } from "../db/schema.js";
import { gameModes } from "../gameModes.js";
import { isDifficulty } from "../difficulty.js";

const LEADERBOARD_SIZE = 10;
const PERIODS = ["weekly", "all-time"] as const;
// Teden se začne v ponedeljek ob polnoči po slovenskem času, ne glede na časovni pas baze
const WEEK_START = sql`date_trunc('week', now() at time zone 'Europe/Ljubljana') at time zone 'Europe/Ljubljana'`;

type Period = (typeof PERIODS)[number];

const isPeriod = (value: unknown): value is Period => PERIODS.includes(value as Period);

export const leaderboardRouter = Router();

// Najboljši rezultat vsakega igralca: več točk, pri enakih točkah krajši čas, nato prej doseženo
leaderboardRouter.get("/", async (req, res) => {
  const {
  gameModeId,
  period = "all-time",
  difficulty = "medium",
} = req.query;

if (!isDifficulty(difficulty)) {
  res.status(400).json({
    error: "Težavnost mora biti easy, medium ali hard",
  });
  return;
}
  if (!/^\d+$/.test(String(gameModeId)) || !gameModes[Number(gameModeId)]) {
    res.status(400).json({ error: `Parameter gameModeId mora biti eden od: ${Object.keys(gameModes).join(", ")}` });
    return;
  }
  if (!isPeriod(period)) {
    res.status(400).json({ error: `Parameter period mora biti eden od: ${PERIODS.join(", ")}` });
    return;
  }

  const bestResults = db
    .selectDistinctOn([gameResults.userId], {
      userId: gameResults.userId,
      score: gameResults.score,
      durationMs: gameResults.durationMs,
      createdAt: gameResults.createdAt,
    })
    .from(gameResults)
    .where(
      and(
       eq(gameResults.gameMode, gameModes[Number(gameModeId)].mode),
       eq(gameResults.difficulty, difficulty),
       period === "weekly" ? gte(gameResults.createdAt, WEEK_START) : undefined,
      ),
    )
    .orderBy(gameResults.userId, desc(gameResults.score), asc(gameResults.durationMs), asc(gameResults.createdAt))
    .as("best_results");

  const rows = await db
    .select({ name: users.username, score: bestResults.score, durationMs: bestResults.durationMs })
    .from(bestResults)
    .innerJoin(users, eq(users.id, bestResults.userId))
    .orderBy(desc(bestResults.score), asc(bestResults.durationMs), asc(bestResults.createdAt))
    .limit(LEADERBOARD_SIZE);

  res.json(rows.map((row, index) => ({ ...row, rank: index + 1 })));
});
