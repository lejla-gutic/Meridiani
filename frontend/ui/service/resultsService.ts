import { saveGameResult as saveApiGameResult } from "../api/apiResultsService";
import type { GameResultData } from "../api/types";

// Testna vprašanja niso v bazi, zato njihovih rezultatov ne shranjujemo
export const saveGameResult = (result: GameResultData): Promise<void> =>
  process.env.NEXT_PUBLIC_USE_MOCK_QUESTIONS === "true" ? Promise.resolve() : saveApiGameResult(result);
