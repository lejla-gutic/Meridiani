import { ApiError, requestJson } from './api';
import {
  QuestionType,
  type LngLat,
  type QuestionAnswerFeedback,
  type TimedChallengeAnswer,
  type TimedChallengeAnswerOutcome,
  type TimedChallengeQuestion,
  type TimedChallengeResult,
  type TimedChallengeState,
} from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

const QUESTION_TYPES = Object.values(QuestionType) as string[];

const isLngLat = (value: unknown): value is LngLat => isRecord(value) && isNumber(value.lng) && isNumber(value.lat);

const isCorrectness = (value: unknown): value is QuestionAnswerFeedback['correctness'] =>
  value === 'yes' || value === 'no' || value === 'partially';

// Namig in zanimivost sta v bazi lahko prazna (null)
const isOptionalText = (value: unknown) => typeof value === 'string' || value === null || value === undefined;

const toQuestion = (value: unknown): TimedChallengeQuestion | null => {
  if (
    !isRecord(value) ||
    !isNumber(value.id) ||
    !isNumber(value.position) ||
    typeof value.prompt !== 'string' ||
    !isOptionalText(value.hint) ||
    !isOptionalText(value.fact) ||
    typeof value.type !== 'string' ||
    !QUESTION_TYPES.includes(value.type)
  ) {
    return null;
  }
  return {
    id: value.id,
    position: value.position,
    prompt: value.prompt,
    hint: typeof value.hint === 'string' ? value.hint : '',
    fact: typeof value.fact === 'string' ? value.fact : '',
    type: value.type as QuestionType,
  };
};

const isResult = (value: unknown): value is TimedChallengeResult =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  isNumber(value.gameModeId) &&
  isNumber(value.score) &&
  isNumber(value.correctAnswers) &&
  isNumber(value.durationMs) &&
  typeof value.createdAt === 'string';

const toState = (value: unknown): TimedChallengeState => {
  const currentQuestion = isRecord(value) && value.currentQuestion !== null ? toQuestion(value.currentQuestion) : null;
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !isNumber(value.gameModeId) ||
    (value.status !== 'active' && value.status !== 'finished') ||
    typeof value.startedAt !== 'string' ||
    typeof value.deadline !== 'string' ||
    !isNumber(value.durationMs) ||
    !isNumber(value.remainingMs) ||
    !isNumber(value.score) ||
    !isNumber(value.correctAnswers) ||
    !isNumber(value.answeredQuestions) ||
    !isNumber(value.totalQuestions) ||
    (value.currentQuestion !== null && currentQuestion === null) ||
    (value.result !== null && !isResult(value.result))
  ) {
    throw new TypeError('Invalid timed challenge state returned by the API');
  }
  return {
    id: value.id,
    gameModeId: value.gameModeId,
    status: value.status,
    startedAt: value.startedAt,
    deadline: value.deadline,
    durationMs: value.durationMs,
    remainingMs: value.remainingMs,
    score: value.score,
    correctAnswers: value.correctAnswers,
    answeredQuestions: value.answeredQuestions,
    totalQuestions: value.totalQuestions,
    currentQuestion,
    result: value.result as TimedChallengeResult | null,
  };
};

const gamePath = (gameId: string) => `/timed-challenge/games/${encodeURIComponent(gameId)}`;

const postJson = (path: string, body?: unknown) =>
  requestJson(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });

export const startTimedChallenge = async (): Promise<TimedChallengeState> =>
  toState(await postJson('/timed-challenge/games'));

export const getTimedChallenge = async (gameId: string): Promise<TimedChallengeState> =>
  toState(await requestJson(gamePath(gameId)));

export const finishTimedChallenge = async (gameId: string): Promise<TimedChallengeState> =>
  toState(await postJson(`${gamePath(gameId)}/finish`));

export const answerTimedChallenge = async ({
  gameId,
  questionId,
  answer,
}: TimedChallengeAnswer): Promise<TimedChallengeAnswerOutcome> => {
  let data: unknown;
  try {
    data = await postJson(`${gamePath(gameId)}/answer`, { questionId, answer });
  } catch (error) {
    // Pri poteklem času strežnik vrne 409 skupaj s končnim stanjem igre
    if (error instanceof ApiError && error.status === 409 && isRecord(error.body) && isRecord(error.body.game)) {
      return { expired: true, game: toState(error.body.game) };
    }
    throw error;
  }

  if (
    !isRecord(data) ||
    !isLngLat(data.correctAnswer) ||
    !isCorrectness(data.correctness) ||
    !isNumber(data.points) ||
    !isNumber(data.distanceKm)
  ) {
    throw new TypeError('Invalid timed challenge answer returned by the API');
  }

  return {
    expired: false,
    correctAnswer: data.correctAnswer,
    correctness: data.correctness,
    points: data.points,
    distanceKm: data.distanceKm,
    game: toState(data.game),
  };
};
