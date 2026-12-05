export type Difficulty = "easy" | "medium" | "hard";

// Nastavitve glede na izbrano težavnost.
export const difficultySettings = {
  easy: {
    radiusFactor: 1.5,
    decayFactor: 1.5,
  },
  medium: {
    radiusFactor: 1,
    decayFactor: 1,
  },
  hard: {
    radiusFactor: 0.5,
    decayFactor: 0.5,
  },
} as const;

// Preverjanje veljavnosti težavnosti.
export const isDifficulty = (value: unknown): value is Difficulty =>
  value === "easy" || value === "medium" || value === "hard";

// Največje število napačnih poskusov pri ugibanju držav
export const countryGuessAttemptLimits: Record<Difficulty, number> = {
  easy: Infinity,
  medium: 3,
  hard: 1,
};