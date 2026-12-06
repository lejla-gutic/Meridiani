import {
  answerTimedChallenge as answerApiTimedChallenge,
  finishTimedChallenge as finishApiTimedChallenge,
  getTimedChallenge as getApiTimedChallenge,
  startTimedChallenge as startApiTimedChallenge,
} from "../api/apiTimedChallengeService";

// Časovni izziv vodi strežnik, zato testne različice brez backenda ni
const useMock = process.env.NEXT_PUBLIC_USE_MOCK_QUESTIONS === "true";
const unavailable = () => Promise.reject(new Error("Časovni izziv potrebuje povezavo s strežnikom."));

export const startTimedChallenge: typeof startApiTimedChallenge = useMock ? unavailable : startApiTimedChallenge;
export const getTimedChallenge: typeof getApiTimedChallenge = useMock ? unavailable : getApiTimedChallenge;
export const answerTimedChallenge: typeof answerApiTimedChallenge = useMock ? unavailable : answerApiTimedChallenge;
export const finishTimedChallenge: typeof finishApiTimedChallenge = useMock ? unavailable : finishApiTimedChallenge;
