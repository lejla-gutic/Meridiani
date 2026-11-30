import { isInsideCountry, nearestCountryBoundaryDistance } from "./countryShapes.js";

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

// Privzeti radij je 25 km, za večje otoke in jezera pa je prilagodljiv.
export const pointsForDistance = (distanceKm: number, radiusKm: number = 25) =>
  distanceKm <= radiusKm
    ? MAX_POINTS
    : Math.round(MAX_POINTS * Math.exp(-(distanceKm - radiusKm) / 600));

const correctnessForDistance = (
  distanceKm: number,
  radiusKm: number = 25
): Correctness =>
  distanceKm <= radiusKm + 25
    ? "yes"
    : distanceKm <= radiusKm + 225
      ? "partially"
      : "no";

const resultForDistance = (distanceKm: number, radiusKm: number = 25) => ({
  distanceKm,
  correctness: correctnessForDistance(distanceKm, radiusKm),
  points: pointsForDistance(distanceKm, radiusKm),
});

export const scoreAnswer = (
  answer: LngLat,
  correctAnswer: LngLat,
  radiusKm: number = 25
) =>
  resultForDistance(
    distanceInKilometers(answer, correctAnswer),
    radiusKm
  );

export const scoreCountryAnswer = (answer: LngLat, _correctAnswer: LngLat, country: string) => {
  if (isInsideCountry(answer, country)) {
    return { distanceKm: 0, correctness: "yes" as const, points: MAX_POINTS };
  }

  return resultForDistance(nearestCountryBoundaryDistance(answer, country));
};