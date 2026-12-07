import { requestJson } from './api';
import type { AuthUser, Difficulty } from './types';

export interface ProfileStats {
  gamesPlayed: number;
  totalScore: number;
  averageScore: number | null;
  bestScore: number | null;
  totalCorrectAnswers: number;
  totalDurationMs: number;
  lastPlayedAt: string | null;
}

export interface ProfileGameMode {
  gameModeId: number;
  gameMode: string;
  name: string;
  maxScore: number;
  gamesPlayed: number;
  totalScore: number;
  averageScore: number | null;
  bestScore: number | null;
  totalCorrectAnswers: number;
  averageCorrectAnswers: number | null;
  bestCorrectAnswers: number | null;
  averageDurationMs: number | null;
}

export interface ProfileGame {
  id: string;
  gameModeId: number;
  gameMode: string;
  name: string;
  difficulty: Difficulty;
  score: number;
  correctAnswers: number;
  durationMs: number;
  createdAt: string;
}

export interface ProfileHistory {
  games: ProfileGame[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

export const getProfile = async () =>
  (await requestJson('/profile')) as { user: AuthUser };

export const getProfileStats = async () =>
  (await requestJson('/profile/stats')) as ProfileStats;

export const getProfileGameModes = async () =>
  (await requestJson('/profile/game-modes')) as {
    gameModes: ProfileGameMode[];
  };

export const getProfileGames = async (page = 1, pageSize = 10) =>
  (await requestJson(
    `/profile/games?page=${page}&pageSize=${pageSize}`
  )) as ProfileHistory;