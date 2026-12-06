import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/api/api';
import type { LngLat, QuestionAnswerFeedback, TimedChallengeQuestion, TimedChallengeState } from '@/api/types';
import {
  answerTimedChallenge,
  finishTimedChallenge,
  getTimedChallenge,
  startTimedChallenge,
} from '@/service/timedChallengeService';
import { formatCoordinates, gameText } from './gameText';
import type { QuestionResult } from './useGame';

// Kako pogosto osvežimo prikaz odštevanja; čas vedno izračunamo iz roka, ne štejemo intervalov
const TICK_MS = 250;

export type TimedChallengePhase = 'idle' | 'starting' | 'playing' | 'finishing' | 'finished';

export type TimedChallengeFeedback = {
  // Ključ za ponovni prikaz animacije točk ob vsakem odgovoru
  key: number;
  correctness: QuestionAnswerFeedback['correctness'];
  points: number;
  distanceKm: number;
};

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : gameText.errors.unknown);

const qualityFor = (correctness: QuestionAnswerFeedback['correctness']): QuestionResult['quality'] =>
  correctness === 'yes' ? 'good' : correctness === 'partially' ? 'medium' : 'bad';

/**
 * Stanje časovnega izziva. Strežnik je edini vir časa in točk: po vsakem odgovoru strežnika
 * nastavimo lokalni rok na trenutek prejema + remainingMs, zato napačna ura na napravi ne vpliva
 * na odštevanje. Zamik omrežja rok kvečjemu podaljša, kar pokrije strežnikova 1 s tolerance.
 */
export function useTimedChallenge(onFinished: (state: TimedChallengeState) => void) {
  const [game, setGame] = useState<TimedChallengeState | null>(null);
  const [phase, setPhase] = useState<TimedChallengePhase>('idle');
  const [remainingMs, setRemainingMs] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [lastFeedback, setLastFeedback] = useState<TimedChallengeFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Vsaka nova igra ali ponastavitev poveča sejo, da odgovori starih zahtev ne spremenijo stanja
  const sessionRef = useRef(0);
  const gameIdRef = useRef<string | null>(null);
  const questionRef = useRef<TimedChallengeQuestion | null>(null);
  const deadlineRef = useRef(0);
  const pendingAnswer = useRef<Promise<boolean> | null>(null);
  const finishingRef = useRef(false);
  const finishedRef = useRef(false);
  // Osvežitev stanja (GET), ki se je začela pred odgovorom, ne sme povoziti novejšega stanja
  const syncRef = useRef(0);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  });

  const applyState = useCallback((state: TimedChallengeState, session: number) => {
    if (session !== sessionRef.current) return;
    gameIdRef.current = state.id;
    questionRef.current = state.currentQuestion;
    setGame(state);
    if (state.status === 'finished') {
      deadlineRef.current = 0;
      setRemainingMs(0);
      if (!finishedRef.current) {
        finishedRef.current = true;
        setPhase('finished');
        onFinishedRef.current(state);
      }
      return;
    }
    deadlineRef.current = Date.now() + state.remainingMs;
    setRemainingMs(state.remainingMs);
  }, []);

  const sync = useCallback(async () => {
    const gameId = gameIdRef.current;
    if (!gameId || pendingAnswer.current || finishedRef.current) return;
    const session = sessionRef.current;
    const syncId = ++syncRef.current;
    try {
      const state = await getTimedChallenge(gameId);
      if (syncId === syncRef.current) applyState(state, session);
    } catch (syncError) {
      if (session === sessionRef.current && syncId === syncRef.current) {
        setError(gameText.errors.updateGame(errorMessage(syncError)));
      }
    }
  }, [applyState]);

  const finish = useCallback(async () => {
    const gameId = gameIdRef.current;
    if (!gameId || finishedRef.current || finishingRef.current) return;
    finishingRef.current = true;
    const session = sessionRef.current;
    setPhase('finishing');
    setError(null);
    try {
      // Odgovor, ki je še na poti, počakamo, da se upošteva v rezultatu
      await pendingAnswer.current;
      if (session !== sessionRef.current || finishedRef.current) return;
      syncRef.current += 1;
      applyState(await finishTimedChallenge(gameId), session);
    } catch (finishError) {
      if (session === sessionRef.current) {
        setError(gameText.timedChallenge.errors.finish(errorMessage(finishError)));
      }
    } finally {
      if (session === sessionRef.current) finishingRef.current = false;
    }
  }, [applyState]);

  const reset = useCallback(() => {
    sessionRef.current += 1;
    gameIdRef.current = null;
    questionRef.current = null;
    deadlineRef.current = 0;
    pendingAnswer.current = null;
    finishingRef.current = false;
    finishedRef.current = false;
    setGame(null);
    setPhase('idle');
    setRemainingMs(0);
    setIsSubmitting(false);
    setResults([]);
    setLastFeedback(null);
    setError(null);
  }, []);

  // Vrne true, če se je igra začela; napako posreduje klicatelju
  const start = useCallback(async () => {
    reset();
    const session = sessionRef.current;
    setPhase('starting');
    try {
      const state = await startTimedChallenge();
      if (session !== sessionRef.current) return false;
      setPhase('playing');
      applyState(state, session);
      return true;
    } catch (startError) {
      if (session === sessionRef.current) setPhase('idle');
      throw startError;
    }
  }, [applyState, reset]);

  // Vrne true, ko je na vrsti drugo vprašanje (ali je igre konec), da lahko klicatelj počisti zemljevid
  const submit = useCallback(
    (answer: LngLat, submittedAnswer: string): Promise<boolean> => {
      const gameId = gameIdRef.current;
      const question = questionRef.current;
      // Dokler odgovor ni preverjen, drugega ne sprejmemo
      if (!gameId || !question || pendingAnswer.current || finishingRef.current || finishedRef.current) {
        return Promise.resolve(false);
      }
      const session = sessionRef.current;
      syncRef.current += 1;
      setIsSubmitting(true);
      setError(null);

      const request = (async () => {
        try {
          const outcome = await answerTimedChallenge({ gameId, questionId: question.id, answer });
          if (session !== sessionRef.current) return false;
          if (!outcome.expired) {
            setResults((previous) => [
              ...previous,
              {
                prompt: question.prompt,
                submittedAnswer,
                correctAnswer: formatCoordinates(outcome.correctAnswer),
                isCorrect: outcome.correctness === 'yes',
                pointsEarned: outcome.points,
                quality: qualityFor(outcome.correctness),
                distanceKm: outcome.distanceKm,
              },
            ]);
            setLastFeedback({
              key: question.id,
              correctness: outcome.correctness,
              points: outcome.points,
              distanceKm: outcome.distanceKm,
            });
          }
          applyState(outcome.game, session);
          return true;
        } catch (answerError) {
          if (session !== sessionRef.current) return false;
          if (answerError instanceof ApiError && answerError.status === 409) {
            // Igra je že končana ali vprašanje ni več trenutno: stanje vzamemo s strežnika
            try {
              applyState(await getTimedChallenge(gameId), session);
              return questionRef.current?.id !== question.id;
            } catch (syncError) {
              setError(gameText.errors.updateGame(errorMessage(syncError)));
              return false;
            }
          }
          setError(
            answerError instanceof ApiError && answerError.status === 401
              ? gameText.timedChallenge.errors.sessionExpired
              : gameText.errors.checkAnswer(errorMessage(answerError)),
          );
          return false;
        } finally {
          if (session === sessionRef.current) {
            pendingAnswer.current = null;
            setIsSubmitting(false);
          }
        }
      })();
      pendingAnswer.current = request;
      return request;
    },
    [applyState],
  );

  // Odštevanje: ob izteku roka igro zaključimo na strežniku, ki shrani rezultat
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = setInterval(() => {
      const left = Math.max(0, deadlineRef.current - Date.now());
      setRemainingMs(left);
      if (left === 0) void finish();
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [phase, finish]);

  // Ko se zavihek spet prikaže, preostali čas uskladimo s strežnikom
  useEffect(() => {
    if (phase !== 'playing') return;
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void sync();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [phase, sync]);

  // Ob odstranitvi komponente zavržemo odgovore zahtev, ki so še na poti
  useEffect(
    () => () => {
      sessionRef.current += 1;
    },
    [],
  );

  return {
    game,
    phase,
    remainingMs,
    isSubmitting,
    results,
    lastFeedback,
    error,
    start,
    submit,
    finish,
    reset,
  };
}
