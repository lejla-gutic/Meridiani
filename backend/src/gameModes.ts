import type { gameMode } from "./db/schema.js";
import { MAX_POINTS } from "./scoring.js";

const QUESTIONS_PER_GAME = 10;
// Igra Ugotovi državo da eno točko za vsako pravilno državo
const POINTS_PER_COUNTRY_HIT = 1;

type GameMode = (typeof gameMode.enumValues)[number];

// Številke načinov iger, kot jih uporablja frontend (GAME_MODES) in parameter gameModeId
export const gameModes: Record<number, { mode: GameMode; maxScore: number; maxCorrectAnswers: number }> = {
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
};
