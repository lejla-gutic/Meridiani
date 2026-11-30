import { requestJson } from './api';
import type { GameResultData } from './types';

// Žeton prijavljenega uporabnika doda requestJson iz globalnih glav
export const saveGameResult = async (result: GameResultData): Promise<void> => {
  await requestJson('/results', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
  });
};
