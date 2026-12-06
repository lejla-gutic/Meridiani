import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull(),
    username: varchar("username", { length: 50 }).notNull(),
    // Nikoli gesla, samo hash (bcrypt ali argon2), ki ga naredi API ob registraciji
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  // Unikatnost ne loči velikih in malih črk, da Luka@... in luka@... nista dva računa
  (t) => [
    uniqueIndex("users_email_lower_idx").on(sql`lower(${t.email})`),
    uniqueIndex("users_username_lower_idx").on(sql`lower(${t.username})`),
  ],
);

export const questionCategory = pgEnum("question_category", [
  "capitals",
  "countries",
  "cities",
  "landforms",
  "seas",
  "islands",
  "lakes",
  "rivers",
  "basins",
  "guess_country",
]);

export const questions = pgTable("questions", {
  // Brez samodejnega štetja, ker seed določi stalne številke vprašanj
  id: integer("id").primaryKey(),
  category: questionCategory("category").notNull(),
  prompt: text("prompt").notNull(),
  hint: text("hint").notNull(),
  fact: text("fact").notNull(),
  // Besedilni odgovor, samo pri vprašanjih iz kategorije guess_country
  answer: text("answer"),
  // Pravilni odgovor, ki ga API razkrije šele po oddanem odgovoru
  lng: doublePrecision("lng").notNull(),
  lat: doublePrecision("lat").notNull(),
  // Ime v europe.geo.json, nastavljeno samo, ko je odgovor država
  country: text("country"),
});

export const guessCountries = pgTable("guess_countries", {
  // Brez samodejnega štetja, ker seed določi stalne številke držav
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  // Imena v europe.geo.json, nekatere države so tam razdeljene na več delov
  mapCountries: text("map_countries").array().notNull(),
  // Druga sprejeta imena poleg name
  aliases: text("aliases").array().notNull().default(sql`'{}'::text[]`),
});

export const gameDifficulty = pgEnum("game_difficulty", [
  "easy",
  "medium",
  "hard",
]);

export const countryGuessGames = pgTable("country_guess_games", {
  id: uuid("id").primaryKey().defaultRandom(),
  difficulty: gameDifficulty("difficulty").notNull().default("medium"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  // Nastavljen, dokler je igra začasno ustavljena
  pausedAt: timestamp("paused_at", { withTimezone: true }),
  // Skupen čas prejšnjih pavz, ki se ne šteje v čas igre
  pausedMs: integer("paused_ms").notNull().default(0),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const countryGuessRoundStatus = pgEnum("country_guess_round_status", ["pending", "correct", "skipped"]);

export const countryGuessRounds = pgTable(
  "country_guess_rounds",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => countryGuessGames.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    countryId: integer("country_id")
      .notNull()
      .references(() => guessCountries.id, { onDelete: "cascade" }),
    status: countryGuessRoundStatus("status").notNull().default("pending"),
    // Pravilen ali zadnji napačen odgovor igralca
    lastAnswer: text("last_answer"),
    // Število napačnih poskusov v posameznem krogu
    wrongAttempts: integer("wrong_attempts").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.position] })],
);

// Načini igre, za katere shranjujemo rezultate
export const gameMode = pgEnum("game_mode", [
  "cities",
  "countries",
  "guess_country",
  "towns",
  "islands",
  "lakes",
  "timed_challenge",
]);

export const gameResults = pgTable(
  "game_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameMode: gameMode("game_mode").notNull(),
    difficulty: gameDifficulty("difficulty").notNull().default("medium"),
    score: integer("score").notNull(),
    correctAnswers: integer("correct_answers").notNull(),
    // Čas igranja brez pavz v milisekundah
    durationMs: integer("duration_ms").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("game_results_score_check", sql`${t.score} >= 0`),
    check("game_results_correct_answers_check", sql`${t.correctAnswers} >= 0`),
    check("game_results_duration_ms_check", sql`${t.durationMs} >= 0`),
    // Lestvica išče najboljši rezultat vsakega igralca v izbranem načinu igre
    index("game_results_leaderboard_idx").on(
      t.gameMode,
      t.difficulty,
      t.userId,
      t.score.desc().nullsFirst(),
      t.durationMs,
      t.createdAt,
    ),
  ],
);

// Časovni izziv: strežnik hrani začetek in rok, zato čas igre ne pride od odjemalca
export const timedChallengeGames = pgTable(
  "timed_challenge_games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    // Shranjen rezultat; unikaten, da se ena igra ne more shraniti dvakrat
    resultId: uuid("result_id")
      .unique("timed_challenge_games_result_id_unique")
      .references(() => gameResults.id, { onDelete: "set null" }),
  },
  // Ob začetku nove igre iščemo nedokončane igre igralca
  (t) => [index("timed_challenge_games_user_idx").on(t.userId, t.finishedAt)],
);

export const answerCorrectness = pgEnum("answer_correctness", ["yes", "partially", "no"]);

export const timedChallengeRounds = pgTable(
  "timed_challenge_rounds",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => timedChallengeGames.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    // Odgovor igralca in izračun strežnika, prazno dokler vprašanje ni odgovorjeno
    answerLng: doublePrecision("answer_lng"),
    answerLat: doublePrecision("answer_lat"),
    points: integer("points"),
    correctness: answerCorrectness("correctness"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.gameId, t.position] }),
    // Isto vprašanje se v eni igri ne more ponoviti
    uniqueIndex("timed_challenge_rounds_game_question_idx").on(t.gameId, t.questionId),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Question = typeof questions.$inferSelect;
export type NewQuestion = typeof questions.$inferInsert;
export type NewGuessCountry = typeof guessCountries.$inferInsert;
export type GameResult = typeof gameResults.$inferSelect;
export type NewGameResult = typeof gameResults.$inferInsert;
