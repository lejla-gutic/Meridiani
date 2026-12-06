import { getLocationRadius } from "./locationRadii.js";
import { isInsideCountry, nearestCountryBoundaryDistance } from "./countryShapes.js";
import { difficultySettings, type Difficulty } from "./difficulty.js";

export interface LngLat {
  lng: number;
  lat: number;
}

export type Correctness = "yes" | "partially" | "no";
export const MAX_POINTS = 1000;

const distanceInKilometers = (first: LngLat, second: LngLat) => {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(second.lat - first.lat);
  const longitudeDifference = radians(second.lng - first.lng);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(first.lat)) *
      Math.cos(radians(second.lat)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

// Izračun točk glede na razdaljo, radij in težavnost.
export const pointsForDistance = (
  distanceKm: number,
  radiusKm: number = 25,
  difficulty: Difficulty = "medium"
) => {
  const settings = difficultySettings[difficulty];
  const adjustedRadius = radiusKm * settings.radiusFactor;
  const decay = 600 * settings.decayFactor;

  return distanceKm <= adjustedRadius
    ? MAX_POINTS
    : Math.round(
        MAX_POINTS * Math.exp(-(distanceKm - adjustedRadius) / decay)
      );
};

// Preverjanje pravilnosti odgovora glede na težavnost.
const correctnessForDistance = (
  distanceKm: number,
  radiusKm: number = 25,
  difficulty: Difficulty = "medium"
): Correctness => {
  const factor = difficultySettings[difficulty].radiusFactor;

  return distanceKm <= (radiusKm + 25) * factor
    ? "yes"
    : distanceKm <= (radiusKm + 225) * factor
      ? "partially"
      : "no";
};

const resultForDistance = (
  distanceKm: number,
  radiusKm: number = 25,
  difficulty: Difficulty = "medium"
) => ({
  distanceKm,
  correctness: correctnessForDistance(distanceKm, radiusKm, difficulty),
  points: pointsForDistance(distanceKm, radiusKm, difficulty),
});

export const scoreAnswer = (
  answer: LngLat,
  correctAnswer: LngLat,
  radiusKm: number = 25,
  difficulty: Difficulty = "medium"
) =>
  resultForDistance(
    distanceInKilometers(answer, correctAnswer),
    radiusKm,
    difficulty
  );

export const scoreCountryAnswer = (
  answer: LngLat,
  _correctAnswer: LngLat,
  country: string,
  difficulty: Difficulty = "medium"
) => {
  if (isInsideCountry(answer, country)) {
    return { distanceKm: 0, correctness: "yes" as const, points: MAX_POINTS };
  }

  return resultForDistance(
    nearestCountryBoundaryDistance(answer, country),
    25,
    difficulty
  );
};

export const isLngLat = (value: unknown): value is LngLat => {
  const { lng, lat } = (value ?? {}) as Record<string, unknown>;
  return (
    typeof lng === "number" &&
    typeof lat === "number" &&
    Math.abs(lng) <= 180 &&
    Math.abs(lat) <= 90
  );
};

// Skupno točkovanje vprašanj na zemljevidu: pri državah šteje meja, drugje razdalja z radijem kraja
export const scoreQuestion = (
  questionId: number,
  answer: LngLat,
  question: LngLat & { country: string | null },
) => {
  const { country, ...correctAnswer } = question;
  const score = country
    ? scoreCountryAnswer(answer, correctAnswer, country)
    : scoreAnswer(answer, correctAnswer, getLocationRadius(questionId));
  return { correctAnswer, ...score };
};
