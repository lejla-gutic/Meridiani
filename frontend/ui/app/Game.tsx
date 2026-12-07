'use client';

import { useEffect, useRef, useState } from 'react';
import type {
  EuropeMapClickEvent,
  EuropeMapDisplay,
  EuropeMapRefHandle,
  QuestionFeedback,
} from '@meridiani/components';
import {
  Card,
  CardsModal,
  CountryGuessPanel,
  EuropeMap,
  FloatingPanel,
  GameButton,
  GameplayInstructions,
  Leaderboards,
  LoadingSpinner,
  Overlay,
  PlayerScore,
  QuestionPanel,
  ResultSummary,
} from '@meridiani/components';
import type {
  LeaderboardContent,
  LeaderboardEntry as ComponentLeaderboardEntry,
  ResultSummaryContent,
} from '@meridiani/components';
import { getBundledMapGeoData } from '@/api/apiGeoService';
import {
  checkCountryGuess,
  createCountryGuessGame,
  finishCountryGuessGame,
  pauseCountryGuessGame,
  resumeCountryGuessGame,
  skipCountry,
} from '@/service/countryGuessService';
import { getMapGeoData } from '@/service/geoService';
import { saveGameResult } from '@/service/resultsService';
import type { GameResultData, LeaderboardPeriod, Difficulty, TimedChallengeState } from '@/api/types';
import { checkQuestionAnswer, getLeaderboard, getQuestionsForType } from '@/service/questionsService';
import { formatCoordinates, formatPlaceName, formatTime, gameText } from './gameText';
import { GAME_MODES, type GameMode, type GamePhase, type QuestionResult, useGame } from './useGame';
import { useAuth } from './useAuth';
import { useTimedChallenge } from './useTimedChallenge';
import TimedChallengeTimer from './TimedChallengeTimer';
import AccountControls from './AccountControls';
import UserProfile from './UserProfile';
import AppLoadingSpinner from './AppLoadingSpinner';
import AuthDialog from './AuthDialog';
import ModeIcon from './ModeIcon';
import PointsAward from './PointsAward';
import styles from './page.module.css';

import { LngLat as MapLngLat, Marker, setWorkerUrl } from 'maplibre-gl';
setWorkerUrl('maplibre-gl-worker.mjs');

const LEADERBOARD_CONTENT: LeaderboardContent = {
  ...gameText.leaderboard,
};
const COUNTRY_GUESS_LEADERBOARD_CONTENT: LeaderboardContent = {
  ...LEADERBOARD_CONTENT,
  ...gameText.countryGuess.leaderboard,
};

const RESULT_SUMMARY_CONTENT: ResultSummaryContent = {
  ...gameText.results,
  correctAnswerLabel: (answer) => gameText.results.correctAnswerLabel(String(answer)),
};
const COUNTRY_GUESS_SUMMARY_CONTENT: ResultSummaryContent = {
  ...RESULT_SUMMARY_CONTENT,
  ...gameText.countryGuess.results,
};
const TIMED_CHALLENGE_SUMMARY_CONTENT: ResultSummaryContent = {
  ...RESULT_SUMMARY_CONTENT,
  ...gameText.timedChallenge.results,
};
const TIMED_CHALLENGE_LEADERBOARD_CONTENT: LeaderboardContent = {
  ...LEADERBOARD_CONTENT,
  ...gameText.timedChallenge.leaderboard,
};
const TIMED_CHALLENGE_MODE = GAME_MODES.find((mode) => mode.kind === 'timedChallenge');
// Rezultat časovnega izziva strežnik vedno shrani s privzeto težavnostjo
const TIMED_CHALLENGE_DIFFICULTY: Difficulty = 'medium';
const isTimedChallengeMode = (modeId: number) => modeId === TIMED_CHALLENGE_MODE?.id;
// Vsak način igre ima svojo lestvico, Ugotovi državo šteje zadetke namesto točk
const LEADERBOARD_TABS = GAME_MODES.map(({ id, name }) => ({
  id: String(id),
  label: name,
}));
const LEADERBOARD_PERIODS: { id: LeaderboardPeriod; label: string }[] = [
  { id: 'weekly', label: gameText.leaderboard.periods.weekly },
  { id: 'all-time', label: gameText.leaderboard.periods.allTime },
];
const isLeaderboardPeriod = (value: string): value is LeaderboardPeriod =>
  LEADERBOARD_PERIODS.some((period) => period.id === value);
// Vsaka kombinacija načina igre in obdobja je svoja lestvica
const leaderboardKeyFor = (
  modeId: number,
  period: LeaderboardPeriod,
  difficulty: Difficulty,
) => `${modeId}:${period}:${difficulty}`;


const LEADERBOARD_DIFFICULTIES = [
  { id: 'easy', label: 'Lahka' },
  { id: 'medium', label: 'Srednja' },
  { id: 'hard', label: 'Težka' },
];
const maxPointsPerQuestion = 1000;
const pointsPerCountryHit = 1;
const STOPWATCH_INTERVAL_MS = 100;
const DEFAULT_DISPLAY: EuropeMapDisplay = { country: true };

const formatDistance = (distanceKm: number) =>
  distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${Math.round(distanceKm)} km`;

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : gameText.errors.unknown);

function Game() {
  const [game, dispatch] = useGame();
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const auth = useAuth();
  const currentPlayer = auth.user?.username ?? gameText.playerName;
  const mapRef = useRef<EuropeMapRefHandle>(null);
  const gameStateRef = useRef(game.phase);
  const selectedMarker = useRef<Marker | null>(null);
  const checkingAnswer = useRef(false);
  const modeRequestId = useRef(0);
  const answerRequestId = useRef(0);
  // Prepreči, da bi se rezultat iste igre shranil večkrat
  const resultSaved = useRef(false);
  const [geojson, setGeojson] = useState(getBundledMapGeoData);
  const [mapDataVersion, setMapDataVersion] = useState(0);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState<{
    key: string;
    entries: ComponentLeaderboardEntry[];
  } | null>(null);
  const [leaderboardModeId, setLeaderboardModeId] = useState(GAME_MODES[0].id);
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<LeaderboardPeriod>('weekly');
  const [leaderboardDifficulty, setLeaderboardDifficulty] =
    useState<Difficulty>('medium');

  const leaderboardKey = leaderboardKeyFor(
    leaderboardModeId,
    leaderboardPeriod,
    leaderboardDifficulty
  );
  const [loadingLeaderboardKey, setLoadingLeaderboardKey] = useState<string | null>(leaderboardKey);
  const leaderboardRequestId = useRef(0);
  // Povečamo ga po shranjenem rezultatu, da se lestvica ponovno naloži
  const [leaderboardVersion, setLeaderboardVersion] = useState(0);
  const [mapError, setMapError] = useState<string | null>(null);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const gameState = game.phase;
  const display = game.activeMode?.display ?? DEFAULT_DISPLAY;
  const leaderboards =
    leaderboardData?.key === leaderboardKey
      ? leaderboardData.entries
      : [];
  const isLoadingLeaderboards =
    loadingLeaderboardKey === leaderboardKey;
  const activeLeaderboardError =
    loadingLeaderboardKey === null ? leaderboardError : null;
  const currentQuestion = game.questions[game.questionIndex];
  const isAnswerSubmitted = game.questionResults[game.questionIndex] !== undefined;
  const feedback = game.answerFeedbacks[game.questionIndex];
  const isQuizComplete = game.phase === 'completed';
  const isPaused = game.phase === 'paused';
  const isModalOpen = game.phase === 'selecting' || isPaused;
  const isCountryGuess = game.activeMode?.kind === 'countryGuess';
  const isGameRunning = game.phase === 'started';
  const isCountryGuessRunning = isCountryGuess && isGameRunning;
  const isTimedChallenge = game.activeMode?.kind === 'timedChallenge';
  const isTimedLeaderboard = isTimedChallengeMode(leaderboardModeId);

  useEffect(() => {
    setRemainingAttempts(
      difficulty === 'easy' ? null : difficulty === 'medium' ? 3 : 1
    );
  }, [difficulty, game.questionIndex, game.countryGuessGameId]);

  const highlightedCountries =
    (isCountryGuessRunning || (isCountryGuess && isPaused)) && currentQuestion && 'mapCountries' in currentQuestion
      ? currentQuestion.mapCountries
      : null;
  const lastResult = game.questionResults[game.questionResults.length - 1];

  useEffect(() => {
    gameStateRef.current = game.phase;
  }, [game.phase]);

  const clearMap = () => {
    selectedMarker.current = null;
    mapRef.current?.clear();
  };

  const selectLeaderboardMode = (tabId: string) => {
    const modeId = Number(tabId);
    if (modeId === leaderboardModeId) return;
    setLeaderboardModeId(modeId);
    // Lestvica časovnega izziva obstaja samo za privzeto težavnost
    const difficultyForMode = isTimedChallengeMode(modeId) ? TIMED_CHALLENGE_DIFFICULTY : leaderboardDifficulty;
    setLeaderboardDifficulty(difficultyForMode);
    setLoadingLeaderboardKey(
     leaderboardKeyFor(modeId, leaderboardPeriod, difficultyForMode));
    setLeaderboardError(null);
  };

  const selectLeaderboardDifficulty = (value: Difficulty) => {
   if (value === leaderboardDifficulty) return;

    setLeaderboardDifficulty(value);

    setLoadingLeaderboardKey(
      leaderboardKeyFor(
        leaderboardModeId,
        leaderboardPeriod,
        value
      )
    );

    setLeaderboardError(null);
  };

  const timed = useTimedChallenge((state: TimedChallengeState) => {
    // Rezultat je že shranil strežnik, tukaj samo prikažemo konec in osvežimo lestvico
    clearMap();
    dispatch({ type: 'phase', phase: 'completed' });
    if (TIMED_CHALLENGE_MODE) selectLeaderboardMode(String(TIMED_CHALLENGE_MODE.id));
    selectLeaderboardDifficulty(TIMED_CHALLENGE_DIFFICULTY);
    if (state.result) setLeaderboardVersion((version) => version + 1);
  });
  const timedQuestion = timed.phase === 'playing' ? timed.game?.currentQuestion ?? undefined : undefined;
  const notices = [mapError, activeLeaderboardError, game.error, isTimedChallenge ? timed.error : null].filter(
    (notice): notice is string => notice !== null,
  );

  const resetGame = (phase: GamePhase) => {
    modeRequestId.current += 1;
    answerRequestId.current += 1;
    checkingAnswer.current = false;
    resultSaved.current = false;
    clearMap();
    timed.reset();
    dispatch({ type: 'reset', phase });
  };

  const start = () => {
    dispatch({ type: 'error', message: null });
    dispatch({ type: 'phase', phase: 'selecting' });
  };

  const back = () => resetGame('ready');
  const stop = () => {
    // Časovni izziv se konča na strežniku, ki shrani rezultat
    if (isTimedChallenge) {
      void timed.finish();
      return;
    }
    if (isCountryGuess) {
      void finishCountryGuess();
      return;
    }
    resetGame('ready');
  };
  const newGame = () => resetGame('selecting');
  const pause = async () => {
    dispatch({ type: 'phase', phase: 'paused' });
    if (!game.countryGuessGameId) return;
    try {
      await pauseCountryGuessGame(game.countryGuessGameId);
    } catch (error) {
      dispatch({ type: 'error', message: gameText.errors.updateGame(errorMessage(error)) });
    }
  };
  const resume = async () => {
    try {
      if (game.countryGuessGameId) {
        await resumeCountryGuessGame(game.countryGuessGameId);
      }
      dispatch({ type: 'error', message: null });
      dispatch({ type: 'phase', phase: 'started' });
    } catch (error) {
      dispatch({ type: 'error', message: gameText.errors.updateGame(errorMessage(error)) });
    }
  };

  const startTimedChallenge = async (mode: GameMode) => {
    resetGame('selecting');
    // Rezultat izziva shrani strežnik za prijavljenega igralca, zato je prijava obvezna
    if (!auth.user) {
      dispatch({ type: 'error', message: gameText.timedChallenge.loginRequired });
      setIsAuthOpen(true);
      return;
    }
    const requestId = ++modeRequestId.current;
    dispatch({ type: 'loading', modeId: mode.id });
    try {
      const started = await timed.start();
      if (!started || requestId !== modeRequestId.current) return;
      dispatch({ type: 'modeLoaded', mode, questions: [] });
    } catch (error) {
      if (requestId === modeRequestId.current) {
        dispatch({ type: 'error', message: gameText.timedChallenge.errors.start(errorMessage(error)) });
      }
    } finally {
      if (requestId === modeRequestId.current) {
        dispatch({ type: 'loading', modeId: null });
      }
    }
  };

  const selectMode = async (mode: GameMode) => {
    if (mode.kind === 'timedChallenge') {
      await startTimedChallenge(mode);
      return;
    }
    resetGame('selecting');
    const requestId = ++modeRequestId.current;
    dispatch({ type: 'loading', modeId: mode.id });
    try {
      const countryGuessGame = mode.kind === 'countryGuess'
        ? await createCountryGuessGame(difficulty)
        : null;
      const questions = mode.kind === 'countryGuess' ? (countryGuessGame?.questions ?? []) : await getQuestionsForType(mode.type);
      if (requestId !== modeRequestId.current) return;
      if (questions.length === 0) {
        dispatch({ type: 'error', message: gameText.errors.noQuestions });
        return;
      }
      dispatch({ type: 'modeLoaded', mode, questions, countryGuessGameId: countryGuessGame?.id });
    } catch (error) {
      if (requestId === modeRequestId.current) {
        dispatch({
          type: 'error',
          message: gameText.errors.loadQuestions(errorMessage(error)),
        });
      }
    } finally {
      if (requestId === modeRequestId.current) {
        dispatch({ type: 'loading', modeId: null });
      }
    }
  };

  const selectMapLocation = (data: EuropeMapClickEvent) => {
    if (game.phase !== 'started' || isCountryGuess || isAnswerSubmitted || checkingAnswer.current) {
      return;
    }
    if (isTimedChallenge && (timed.phase !== 'playing' || timed.isSubmitting)) {
      return;
    }
    const coordinates = { lng: data.lngLat.lng, lat: data.lngLat.lat };
    const answer = formatPlaceName(data.city, data.country, coordinates);
    if (selectedMarker.current) {
      mapRef.current?.remove(selectedMarker.current);
    }
    selectedMarker.current = mapRef.current?.addMarker(data.lngLat) ?? null;
    dispatch({ type: 'selectAnswer', coordinates, answer });
  };

  const submitAnswer = async (answer: string) => {
    if (
      game.phase !== 'started' ||
      !currentQuestion ||
      !game.selectedCoordinates ||
      !answer ||
      isAnswerSubmitted ||
      checkingAnswer.current
    ) {
      return;
    }

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      const result = await checkQuestionAnswer({
        questionId: currentQuestion.id,
        answer: game.selectedCoordinates,
        difficulty,
      });
    if (requestId !== answerRequestId.current) return;

  const correctLocation = new MapLngLat(
    result.correctAnswer.lng,
    result.correctAnswer.lat,
  );

  const guessedLocation = selectedMarker.current?.getLngLat();

  if (guessedLocation) {
    mapRef.current?.addDottedLine(guessedLocation, correctLocation);
  }

  mapRef.current?.showAnswerLocation(correctLocation);
  mapRef.current?.addAnswerMarker(correctLocation);

  const distance = result.distanceKm;

  const distanceLabel =
    distance < 1
      ? `${Math.round(distance * 1000)} m`
      : `${Math.round(distance)} km`;

  const locationName =
    currentQuestion.locationName ??
    currentQuestion.prompt.replace(/^Poišči\s+/i, '').trim();

  mapRef.current?.addAnswerPopup(
    correctLocation,
    locationName,
    currentQuestion.fact,
    distanceLabel,
    result.correctness === 'yes'
      ? 'good'
      : result.correctness === 'partially'
        ? 'medium'
        : 'far',
  );

      const answerFeedback: QuestionFeedback =
        result.correctness === 'yes' ? 'correct' : result.correctness === 'partially' ? 'close' : 'incorrect';
      const feedbackMessage =
        result.correctness === 'yes'
          ? gameText.feedback.correct
          : result.correctness === 'partially'
            ? gameText.feedback.partiallyCorrect
            : gameText.feedback.correctLocation(formatCoordinates(result.correctAnswer));

      const questionResult: QuestionResult = {
        prompt: currentQuestion.prompt,
        submittedAnswer: answer,
        correctAnswer: formatCoordinates(result.correctAnswer),
        isCorrect: result.correctness === 'yes',
        pointsEarned: result.points,
        quality:
          result.correctness === 'yes'
            ? 'good'
            : result.correctness === 'partially'
              ? 'medium'
              : 'bad',
        distanceKm: result.distanceKm,
      };
      dispatch({
        type: 'submitAnswer',
        feedback: answerFeedback,
        result: questionResult,
      });
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({
          type: 'error',
          message: gameText.errors.checkAnswer(errorMessage(error)),
        });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  // Po odgovoru strežnik takoj vrne naslednje vprašanje, zato gumba za naprej ni
  const submitTimedAnswer = async () => {
    if (!game.selectedCoordinates || !game.selectedAnswer) return;
    const advanced = await timed.submit(game.selectedCoordinates, game.selectedAnswer);
    if (advanced) {
      clearMap();
      dispatch({ type: 'nextQuestion' });
    }
  };

  // Rezultat končane igre shranimo samo za prijavljenega uporabnika, enkrat na igro
  const saveResult = (result: Omit<GameResultData, 'gameModeId'>) => {
    // Časovni izziv shrani strežnik, POST /api/results ga zavrne
    if (resultSaved.current || !auth.user || !game.activeMode || isTimedChallenge) return;
    resultSaved.current = true;
    const requestId = modeRequestId.current;
    const gameModeId = game.activeMode.id;
    // Po koncu igre izberemo lestvico odigranega načina
    selectLeaderboardMode(String(gameModeId));
    const resultDifficulty = difficulty;

  selectLeaderboardDifficulty(resultDifficulty);

  saveGameResult({
    gameModeId,
    ...result,
    difficulty: resultDifficulty,  
  })
      .then(() => setLeaderboardVersion((version) => version + 1))
      .catch((error: unknown) => {
        if (requestId === modeRequestId.current) {
          dispatch({ type: 'error', message: gameText.errors.saveResult(errorMessage(error)) });
        }
      });
  };

  const nextQuestion = () => {
    if (!isAnswerSubmitted || checkingAnswer.current) return;
    if (game.questionIndex === game.questions.length - 1) {
      dispatch({ type: 'phase', phase: 'completed' });
      saveResult({
        score: game.points,
        correctAnswers: game.correctAnswers,
        durationMs: Math.round(game.elapsedMs),
      });
      return;
    }
    clearMap();
    dispatch({ type: 'nextQuestion' });
  };

  const showCountryGuessResult = async (gameId: string, requestId: number) => {
    const result = await finishCountryGuessGame(gameId);
    if (requestId !== answerRequestId.current) return;
    dispatch({
      type: 'countryGuessFinished',
      hits: result.hits,
      elapsedMs: result.elapsedMs,
      questionResults: result.rounds.map((round) => ({
        prompt: gameText.countryGuess.prompt,
        submittedAnswer: round.submittedAnswer
          ? gameText.countryGuess.submittedAnswer(round.submittedAnswer)
          : gameText.countryGuess.skippedAnswer,
        correctAnswer: round.correctAnswer,
        isCorrect: round.isCorrect,
        pointsEarned: round.isCorrect ? pointsPerCountryHit : 0,
        quality: round.isCorrect ? 'good' : 'bad',
      })),
    });
    saveResult({
      score: result.hits * pointsPerCountryHit,
      correctAnswers: result.hits,
      durationMs: Math.round(result.elapsedMs),
    });
  };

  // Brez odgovora je to preskok države
  const answerCountryGuess = async (answer?: string) => {
    const gameId = game.countryGuessGameId;
    if (!isCountryGuessRunning || !gameId || !currentQuestion || checkingAnswer.current) return;

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      const round = { gameId, questionId: currentQuestion.id };
      const result = answer ? await checkCountryGuess({ ...round, answer }) : await skipCountry(round);
      if (requestId !== answerRequestId.current) return;

      // Igralec lahko ponovno poskusi, dokler ima na voljo poskuse
      if (answer && !result.isCorrect && result.correctAnswer === null) {
        setRemainingAttempts(result.remainingAttempts ?? null);
        dispatch({ type: 'wrongGuess', answer });
        return;
      }

      dispatch({
        type: 'submitAnswer',
        feedback: result.isCorrect ? 'correct' : 'incorrect',
        result: {
          prompt: currentQuestion.prompt,
          submittedAnswer: answer ?? '',
          correctAnswer: result.correctAnswer ?? '',
          isCorrect: result.isCorrect,
          pointsEarned: result.isCorrect ? pointsPerCountryHit : 0,
          quality: result.isCorrect ? 'good' : 'bad',
        },
      });
      if (result.finished) {
        await showCountryGuessResult(gameId, requestId);
      } else {
        dispatch({ type: 'nextQuestion' });
      }
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({
          type: 'error',
          message: gameText.errors.checkAnswer(errorMessage(error)),
        });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  const finishCountryGuess = async () => {
    const gameId = game.countryGuessGameId;
    if (!gameId || checkingAnswer.current) return;

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      await showCountryGuessResult(gameId, requestId);
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({
          type: 'error',
          message: gameText.errors.updateGame(errorMessage(error)),
        });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  // Čas teče pri vseh načinih in se shrani z rezultatom, prikazan pa je samo pri Ugotovi državo
  useEffect(() => {
    if (!isGameRunning) return;
    let lastTick = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      dispatch({ type: 'tick', milliseconds: now - lastTick });
      lastTick = now;
    }, STOPWATCH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [isGameRunning, dispatch]);

  useEffect(() => {
    mapRef.current?.highlightCountries(highlightedCountries);
  }, [highlightedCountries]);

  useEffect(() => {
    const controller = new AbortController();
    void getMapGeoData(controller.signal)
      .then((mapData) => {
        if (gameStateRef.current !== 'ready') {
          return;
        }
        setIsMapLoaded(false);
        setGeojson(mapData);
        setMapDataVersion((version) => version + 1);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setMapError(gameText.errors.mapApiFallback(errorMessage(error)));
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const requestId = ++leaderboardRequestId.current;
    const key = leaderboardKeyFor(leaderboardModeId,leaderboardPeriod,leaderboardDifficulty);

    setLoadingLeaderboardKey(key);
    setLeaderboardError(null);

    void getLeaderboard(leaderboardModeId,leaderboardPeriod,leaderboardDifficulty)
      .then((entries) => {
        if (requestId === leaderboardRequestId.current) {
          setLeaderboardData({ key, entries });
        }
      })
      .catch((error: unknown) => {
        if (requestId === leaderboardRequestId.current) {
          setLeaderboardError(
            gameText.errors.leaderboardUnavailable(errorMessage(error)),
          );
        }
      })
      .finally(() => {
        if (requestId === leaderboardRequestId.current) {
          setLoadingLeaderboardKey(null);
        }
      });

    return () => {
      if (requestId === leaderboardRequestId.current) {
        leaderboardRequestId.current += 1;
      }
    };
  }, [leaderboardModeId, leaderboardPeriod, leaderboardDifficulty, leaderboardVersion,]);

  const selectLeaderboardPeriod = (periodId: string) => {
    if (!isLeaderboardPeriod(periodId) || periodId === leaderboardPeriod) return;
    setLeaderboardPeriod(periodId);
    setLoadingLeaderboardKey(
      leaderboardKeyFor(leaderboardModeId, periodId, leaderboardDifficulty)
    );
    setLeaderboardError(null);
  };

  return (
    <main className={styles.shell}>
      <div className={styles.map}>
        <EuropeMap
          key={mapDataVersion}
          ref={mapRef}
          geojson={geojson}
          display={display}
          style={{ width: '100vw', height: '100vh' }}
          onClick={selectMapLocation}
          onLoaded={() => setIsMapLoaded(true)}
        />
      </div>
      {gameState !== 'started' && (
        <Overlay blur className={styles.mapBlurOverlay}>
          {gameState === 'ready' && !isHelpOpen && (
            <section className={styles.hero}>
              <span className={styles.heroBadge}>ODKRIJ · RAZISKUJ · TEKMUJ</span>
              <h1 className={styles.heroTitle}>Meridiani</h1>
              <h2 className={styles.heroSubtitle}>Kako dobro poznaš Evropo?</h2>
              <p className={styles.heroDescription}>
                Preizkusi svoje znanje geografije, raziskuj Evropo,
                izboljšaj svoje rezultate in tekmuj z drugimi igralci.
              </p>
              <div className={styles.startButton}>
              <GameButton
                type="start"
                label="Začni igrati"
                disabled={!isMapLoaded}
                onClick={() => {
                  setIsHelpOpen(false);
                  start();
                }}
              />
              {!isMapLoaded && (
                <LoadingSpinner
                  className={styles.startSpinner}
                  role="status"
                  aria-label={gameText.map.loadingState}
                />
              )}
            </div>
              <div className={styles.heroFeatures}>
                <div className={styles.heroFeature}><strong>{GAME_MODES.length}</strong><span>Načinov igre</span></div>
                <div className={styles.heroFeature}><strong>3</strong><span>Težavnostne stopnje</span></div>
                <div className={styles.heroFeature}><strong>Izziv</strong><span>Na čas</span></div>
              </div>
            </section>
          )}
          {isQuizComplete && isTimedChallenge && (
            <ResultSummary
              points={timed.game?.result?.score ?? timed.game?.score ?? 0}
              correctAnswers={timed.game?.result?.correctAnswers ?? timed.game?.correctAnswers ?? 0}
              totalQuestions={timed.game?.answeredQuestions ?? 0}
              maxPointsPerQuestion={maxPointsPerQuestion}
              questionResults={timed.results}
              onReplay={() => {
                if (TIMED_CHALLENGE_MODE) void selectMode(TIMED_CHALLENGE_MODE);
              }}
              content={TIMED_CHALLENGE_SUMMARY_CONTENT}
              stat={{
                label: gameText.timedChallenge.answeredLabel,
                value: `${timed.game?.answeredQuestions ?? 0} / ${timed.game?.totalQuestions ?? 0}`,
              }}
            />
          )}
          {isQuizComplete && !isTimedChallenge && (
            <ResultSummary
              points={game.points}
              correctAnswers={game.correctAnswers}
              totalQuestions={game.questions.length}
              maxPointsPerQuestion={isCountryGuess ? pointsPerCountryHit : maxPointsPerQuestion}
              questionResults={game.questionResults}
              onReplay={newGame}
              content={isCountryGuess ? COUNTRY_GUESS_SUMMARY_CONTENT : RESULT_SUMMARY_CONTENT}
              stat={
                isCountryGuess
                  ? { label: gameText.countryGuess.timeLabel, value: formatTime(game.elapsedMs) }
                  : undefined
              }
            />
          )}
        </Overlay>
      )}
      <GameplayInstructions
        isOpen={gameState === 'ready' && isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        backLabel={gameText.instructions.backLabel}
        eyebrow={gameText.instructions.eyebrow}
        title={gameText.instructions.title}
        description={gameText.instructions.description}
        steps={[...gameText.instructions.steps]}
      />
      {notices.length > 0 && (
        <div className={styles.notices}>
          {notices.map((notice) => (
            <p key={notice}>{notice}</p>
          ))}
        </div>
      )}
      {gameState === 'ready' && !isHelpOpen && (
        <FloatingPanel position="top-left" priority="high" className={styles.readyControls}>
          <GameButton
            type="help"
            label={gameText.instructions.eyebrow}
            hover
            onClick={() => setIsHelpOpen(true)}
          />
          <AccountControls
            user={auth.user}
            onLogin={() => setIsAuthOpen(true)}
            onLogout={() => {
              setIsProfileOpen(false);
              auth.logout();
            }}
            onProfile={() => setIsProfileOpen(true)}
          />
        </FloatingPanel>
      )}
      {isQuizComplete && isTimedChallenge && (
        <FloatingPanel position="top-left" priority="high" className={styles.gameControls}>
          <GameButton type="back" label={gameText.timedChallenge.homeLabel} onClick={back} />
        </FloatingPanel>
      )}
      {gameState === 'started' && (
        <FloatingPanel position="top-left" priority="high" className={styles.gameControls}>
          <span className={styles.activeMode}>
            {game.activeMode?.name}
            {!isTimedChallenge && (
              <>
                {' · '}
                {difficulty === 'easy' ? 'Lahka' : difficulty === 'medium' ? 'Srednja' : 'Težka'}
              </>
            )}
          </span>
          {isTimedChallenge && <TimedChallengeTimer remainingMs={timed.remainingMs} />}
          {isTimedChallenge && timed.lastFeedback && (
            <span
              key={timed.lastFeedback.key}
              className={`${styles.timedFeedback} ${styles[`timedFeedback${timed.lastFeedback.correctness}`]}`}
              aria-live="polite"
            >
              {gameText.timedChallenge.feedbackDistance(
                gameText.timedChallenge.feedback[timed.lastFeedback.correctness],
                formatDistance(timed.lastFeedback.distanceKm),
              )}
            </span>
          )}
          {isCountryGuess && (
            <span className={styles.stopwatch} role="timer" aria-label={gameText.countryGuess.timeLabel}>
              {formatTime(game.elapsedMs)}
            </span>
          )}
          {/* Časovnega izziva ni mogoče ustaviti, ker čas teče na strežniku */}
          {!isTimedChallenge && (
            <GameButton type="pause" label={gameText.controls.pause} hover onClick={() => void pause()} />
          )}
          <GameButton type="stop" label={gameText.controls.stop} hover onClick={stop} />
        </FloatingPanel>
      )}
      {game.activeMode && (
        <>
          {!isQuizComplete && (
            <PlayerScore
              name={currentPlayer}
              points={isTimedChallenge ? (timed.game?.score ?? 0) : game.points}
              pointsLabel={isCountryGuess ? gameText.countryGuess.hitsLabel : gameText.playerPointsLabel}
            />
          )}
          {isTimedChallenge && isGameRunning && timed.lastFeedback && (
            <PointsAward key={timed.lastFeedback.key} points={timed.lastFeedback.points} />
          )}
          {isTimedChallenge && isGameRunning && (
            <FloatingPanel position="left-center" mobilePosition="bottom-center">
              <QuestionPanel
                question={timedQuestion}
                selectedAnswer={timed.isSubmitting ? undefined : (game.selectedAnswer ?? undefined)}
                onSubmit={() => void submitTimedAnswer()}
                submitLabel={timed.isSubmitting ? gameText.timedChallenge.checkingLabel : undefined}
                questionLabel={
                  timed.phase === 'playing' && timedQuestion
                    ? gameText.timedChallenge.questionLabel(
                        (timed.game?.answeredQuestions ?? 0) + 1,
                        gameText.timedChallenge.categories[timedQuestion.type],
                      )
                    : gameText.timedChallenge.finishingLabel
                }
              />
            </FloatingPanel>
          )}
          {isAnswerSubmitted && !isCountryGuess && (
            <PointsAward points={game.questionResults[game.questionIndex].pointsEarned} />
          )}
          {isCountryGuessRunning && currentQuestion && (
            <FloatingPanel position="left-center" mobilePosition="bottom-center">
              <CountryGuessPanel
                key={currentQuestion.id}
                prompt={currentQuestion.prompt}
                questionLabel={
  <>
    {gameText.countryGuess.label(
      game.questionIndex + 1,
      game.questions.length
    )}
    {' · '}
    {remainingAttempts === null
      ? 'Neomejeno poskusov'
      : `Preostali poskusi: ${remainingAttempts}`}
  </>
}
                inputLabel={gameText.countryGuess.inputLabel}
                placeholder={gameText.countryGuess.placeholder}
                skipLabel={gameText.countryGuess.skipLabel}
                wrongAnswer={game.selectedAnswer}
                wrongAnswerMessage={gameText.countryGuess.wrongAnswer}
                previousResult={
                  lastResult && {
                    isCorrect: lastResult.isCorrect,
                    message: lastResult.isCorrect
                      ? gameText.countryGuess.previousCorrect(String(lastResult.correctAnswer))
                      : gameText.countryGuess.previousSkipped(String(lastResult.correctAnswer)),
                  }
                }
                onSubmit={(answer) => void answerCountryGuess(answer)}
                onSkip={() => void answerCountryGuess()}
              />
            </FloatingPanel>
          )}
          {gameState === 'started' && !isCountryGuess && !isTimedChallenge && (
            <FloatingPanel position="left-center" mobilePosition="bottom-center">
              <QuestionPanel
                question={currentQuestion}
                selectedAnswer={game.selectedAnswer ?? undefined}
                onSubmit={submitAnswer}
                feedback={feedback}
                onNext={nextQuestion}
                questionLabel={gameText.question.label(game.questionIndex + 1, game.questions.length)}
              />
            </FloatingPanel>
          )}
        </>
      )}
      {(!game.activeMode || (isQuizComplete && !isCountryGuess)) && (
        <Leaderboards
          entries={leaderboards}
          currentPlayerName={currentPlayer}
          content={
            GAME_MODES.find((mode) => mode.id === leaderboardModeId)?.kind === 'countryGuess'
              ? COUNTRY_GUESS_LEADERBOARD_CONTENT
              : isTimedLeaderboard
                ? TIMED_CHALLENGE_LEADERBOARD_CONTENT
                : LEADERBOARD_CONTENT
          }
          tabs={LEADERBOARD_TABS}
          activeTabId={String(leaderboardModeId)}
          onTabChange={selectLeaderboardMode}
          periods={LEADERBOARD_PERIODS}
          activePeriodId={leaderboardPeriod}
          onPeriodChange={selectLeaderboardPeriod}
          difficulties={isTimedLeaderboard ? undefined : LEADERBOARD_DIFFICULTIES}
          activeDifficultyId={leaderboardDifficulty}
          onDifficultyChange={(value) => {
            if (value === 'easy' || value === 'medium' || value === 'hard') {
              selectLeaderboardDifficulty(value);
            }
          }}
          isLoading={isLoadingLeaderboards}
          loadingLabel={<AppLoadingSpinner label={gameText.leaderboard.loadingState} />}
        />
      )}
      <CardsModal
        isOpen={isModalOpen}
        backButton={
          gameState === 'selecting'
            ? {
                onClick: back,
                label: gameText.controls.back,
              }
            : undefined
        }
        eyebrow={isPaused ? gameText.controls.pausedEyebrow : gameText.controls.readyEyebrow}
        title={isPaused ? gameText.controls.pausedTitle : gameText.controls.chooseModeTitle}
        description={isPaused ? gameText.controls.pausedDescription : gameText.controls.chooseModeDescription}
        footer={
          game.activeMode && (
            <div className={styles.pauseActions}>
              <GameButton type="resume" label={gameText.controls.resume} onClick={() => void resume()} />
              <GameButton type="new-game" label={gameText.controls.newGame} onClick={newGame} />
            </div>
          )
        }
        >{!game.activeMode && (
          <div className={styles.difficultySelector}>
            <span>Izberi težavnost</span>

            <div className={styles.difficultyOptions}>
              {([
                ['easy', 'Lahka'],
                ['medium', 'Srednja'],
                ['hard', 'Težka'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  disabled={game.loadingModeId !== null}
                  aria-pressed={difficulty === value}
                  className={`${styles.difficultyButton} ${
                    difficulty === value ? styles.difficultyActive : ''
                  }` }
                  onClick={() => setDifficulty(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        {!game.activeMode &&
          GAME_MODES.map((mode) => (
            <Card key={mode.name} onClick={() => void selectMode(mode)}>
              <span className={styles.cardIcon}>
                <ModeIcon name={mode.icon} />
              </span>
              <span className={styles.cardTitle}>{mode.name}</span>
              <span className={styles.cardDescription}>{mode.description}</span>
              <span className={styles.cardAction}>
                {game.loadingModeId === mode.id ? gameText.modes.loadingAction : gameText.modes.startAction}
                {game.loadingModeId !== mode.id && <span> {gameText.modes.actionArrow}</span>}
              </span>
            </Card>
          ))}
      </CardsModal>
      {isAuthOpen && (
        <AuthDialog onClose={() => setIsAuthOpen(false)} onLogin={auth.login} onRegister={auth.register} />
      )}
      {isProfileOpen && auth.user && (
        <UserProfile onClose={() => setIsProfileOpen(false)} />
      )}
      <footer className={styles.projectFooter}>
        <strong>{gameText.footer.name}</strong>
        <span>{gameText.footer.description}</span>
      </footer>
    </main>
  );
}

export default Game;
