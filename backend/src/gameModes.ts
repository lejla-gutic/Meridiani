import type { gameMode } from "./db/schema.js";
import { MAX_POINTS } from "./scoring.js";

const QUESTIONS_PER_GAME = 10;
// Igra Ugotovi državo da eno točko za vsako pravilno državo
const POINTS_PER_COUNTRY_HIT = 1;

type GameMode = (typeof gameMode.enumValues)[number];

// Način igre na frontendu in kategorija vprašanj, ki jo uporablja
export const gameModeCategories = {
  cities: "capitals",
  countries: "countries",
  towns: "cities",
  islands: "islands",
  lakes: "lakes",
} as const;

// Nastavitve časovnega izziva na enem mestu
export const TIMED_CHALLENGE = {
  // Čas za odgovore v milisekundah
  durationMs: 60_000,
  // Odgovor, ki zaradi omrežja pride malo po izteku časa, še velja
  graceMs: 1_000,
  // Iz vsake kategorije na zemljevidu toliko naključnih vprašanj, skupaj 40
  questionsPerCategory: 8,
} as const;

const TIMED_CHALLENGE_QUESTIONS =
  Object.keys(gameModeCategories).length * TIMED_CHALLENGE.questionsPerCategory;

// Številke načinov iger, kot jih uporablja frontend (GAME_MODES) in parameter gameModeId.
// serverOnly: rezultat shrani strežnik ob koncu igre, POST /api/results ga zavrne.
export const gameModes: Record<
  number,
  { mode: GameMode; maxScore: number; maxCorrectAnswers: number; serverOnly?: boolean }
> = {
  1: { mode: "cities", maxScore: QUESTIONS_PER_GAME * MAX_POINTS, maxCorrectAnswers: QUESTIONS_PER_GAME },
  2: { mode: "countries", maxScore: QUESTIONS_PER_GAME * MAX_POINTS, maxCorrectAnswers: QUESTIONS_PER_GAME },
  3: {
    mode: "guess_country",
    maxScore: QUESTIONS_PER_GAME * POINTS_PER_COUNTRY_HIT,
    maxCorrectAnswers: QUESTIONS_PER_GAME,
  },
  4: {
    mode: "towns",
    maxScore: QUESTIONS_PER_GAME * MAX_POINTS,
    maxCorrectAnswers: QUESTIONS_PER_GAME,
  },
  5: {
  mode: "islands",
  maxScore: QUESTIONS_PER_GAME * MAX_POINTS,
  maxCorrectAnswers: QUESTIONS_PER_GAME,
},
6: {
  mode: "lakes",
  maxScore: QUESTIONS_PER_GAME * MAX_POINTS,
  maxCorrectAnswers: QUESTIONS_PER_GAME,
},
  7: {
    mode: "timed_challenge",
    maxScore: TIMED_CHALLENGE_QUESTIONS * MAX_POINTS,
    maxCorrectAnswers: TIMED_CHALLENGE_QUESTIONS,
    serverOnly: true,
  },
};

export const TIMED_CHALLENGE_GAME_MODE_ID = 7;
