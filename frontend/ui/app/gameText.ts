import type { LngLat } from '@/api/types';

export const gameText = {
  metadata: {
    title: 'Meridiani | Geografski kviz o Evropi',
    description: 'Interaktivni geografski kviz: poišči države, mesta in naravne znamenitosti Evrope na zemljevidu.',
  },
  modes: {
    capitalCities: {
      name: 'Glavna mesta',
      description: 'Poišči prestolnice evropskih držav na zemljevidu.',
    },
    countriesAndRegions: {
      name: 'Države in regije',
      description: 'Določi lego evropskih držav in regij.',
    },
    guessCountry: {
      name: 'Ugotovi državo',
      description: 'Na zemljevidu je označena država. Čim hitreje vpiši njeno ime.',
    },
    towns: {
      name: 'Mesta',
      description: 'Poišči pomembna evropska mesta na zemljevidu.',
    },
    islands: {
      name: 'Otoki',
      description: 'Poišči evropske otoke na zemljevidu.',
    },
    lakes: {
      name: 'Jezera',
      description: 'Poišči evropska jezera na zemljevidu.',
    },
    timedChallenge: {
      name: 'Časovni izziv',
      description:
        'Imaš 60 sekund za čim več mešanih vprašanj iz vseh kategorij. Po oddanem odgovoru takoj sledi naslednje. Potrebna je prijava.',
    },
    startAction: 'Začni kviz',
    loadingAction: 'Nalaganje vprašanj…',
    actionArrow: '→',
  },
  leaderboard: {
    tabsLabel: 'Lestvice po načinu igre',
    loadingState: 'Nalaganje lestvice…',
    eyebrow: 'LESTVICA',
    title: 'Najboljši rezultati',
    subtitle: 'Primerjaj svoje rezultate z drugimi.',
    periodLabel: 'TEDENSKO',
    periodsLabel: 'Obdobje lestvice',
    periods: {
      weekly: 'TEDENSKO',
      allTime: 'VSEH ČASOV',
    },
    scoreNote: 'Uvrstitev določajo točke, pri enakem številu točk hitrejši čas.',
    youLabel: 'TI',
    pointsLabel: 'točk',
    emptyState: 'Rezultatov še ni. Odigraj kviz in postavi prvega.',
    currentPlayerSummary: (rank: number) => `Trenutno si na ${rank}. mestu.`,
  },
  map: {
    loadingState: 'Nalaganje zemljevida…',
  },
  results: {
    heading: 'Konec kviza',
    pointsLabel: (maximumPoints: number) => `od ${maximumPoints} točk`,
    resultMessage: (correctAnswers: number, totalQuestions: number, percentage: number) =>
      percentage === 100
        ? 'Vsi odgovori so pravilni.'
        : `Pravilni odgovori: ${correctAnswers} od ${totalQuestions}.`,
    correctLabel: 'Pravilno',
    partiallyCorrectLabel: 'Delno',
    incorrectLabel: 'Napačno',
    reviewLabel: 'Pregled',
    answersHeading: 'Pregled odgovorov',
    questionLabel: (questionNumber: number) => `Vprašanje ${questionNumber}`,
    correctAnswerLabel: (answer: string) => `Odgovor: ${answer}`,
    pointsUnit: 'točk',
    replayLabel: 'Igraj znova',
  },
  playerName: 'Gost',
  playerPointsLabel: 'Točke',
  question: {
    label: (questionNumber: number, totalQuestions: number) => `Vprašanje ${questionNumber} od ${totalQuestions}`,
    selectedAnswerLabel: 'Izbrano:',
    checkingAnswerLabel: 'Preverjanje odgovora…',
    submitLabel: 'Oddaj odgovor',
    nextLabel: 'Naslednje vprašanje',
  },
  countryGuess: {
    label: (questionNumber: number, totalQuestions: number) => `Država ${questionNumber} od ${totalQuestions}`,
    prompt: 'Katera država je označena?',
    inputLabel: 'Ime označene države',
    placeholder: 'Vpiši ime države',
    skipLabel: 'Preskoči',
    wrongAnswer: 'Napačno. Poskusi znova ali preskoči državo.',
    previousCorrect: (country: string) => `Pravilno: ${country}`,
    previousSkipped: (country: string) => `Prejšnji odgovor: ${country}`,
    skippedAnswer: 'Brez odgovora',
    submittedAnswer: (answer: string) => `Tvoj odgovor: ${answer}`,
    hitsLabel: 'Zadetki',
    timeLabel: 'Čas',
    results: {
      pointsLabel: (totalQuestions: number) => `od ${totalQuestions} zadetkov`,
      resultMessage: (correctAnswers: number, totalQuestions: number, percentage: number) =>
        percentage === 100
          ? 'Prepoznane so vse države.'
          : `Prepoznane države: ${correctAnswers} od ${totalQuestions}.`,
      pointsUnit: 'od 1',
    },
    // Lestvica tega načina šteje uganjene države, igra ima vedno 10 držav
    leaderboard: {
      scoreNote: 'Uvrstitev določa število uganjenih držav, pri enakem številu hitrejši čas.',
      pointsLabel: 'od 10 zadetkov',
    },
  },
  // Besedila načina Časovni izziv
  timedChallenge: {
    timerLabel: (seconds: number) => `Preostali čas: ${seconds} s`,
    timerValue: (seconds: number) => `${seconds} s`,
    questionLabel: (questionNumber: number, category: string) => `Vprašanje ${questionNumber} · ${category}`,
    categories: {
      cities: 'Glavna mesta',
      countries: 'Države in regije',
      towns: 'Mesta',
      islands: 'Otoki',
      lakes: 'Jezera',
    },
    checkingLabel: 'Preverjanje…',
    feedback: {
      yes: 'Pravilno',
      partially: 'Delno pravilno',
      no: 'Napačno',
    },
    feedbackDistance: (label: string, distance: string) => `${label} · ${distance}`,
    finishingLabel: 'Izziv je končan. Shranjevanje rezultata…',
    loginRequired: 'Za časovni izziv se prijavi, da se rezultat shrani na lestvico.',
    homeLabel: 'Domov',
    answeredLabel: 'Odgovorjena vprašanja',
    results: {
      heading: 'Konec časovnega izziva',
      pointsLabel: () => 'točk v 60 sekundah',
      resultMessage: (correctAnswers: number, totalQuestions: number) =>
        totalQuestions === 0
          ? 'Na nobeno vprašanje nisi odgovoril.'
          : `Pravilni odgovori: ${correctAnswers} od ${totalQuestions} odgovorjenih.`,
    },
    leaderboard: {
      scoreNote: 'Uvrstitev določajo točke, zbrane v 60 sekundah.',
    },
    errors: {
      start: (error: string) => `Časovnega izziva ni bilo mogoče začeti. ${error}`,
      finish: (error: string) => `Rezultata ni bilo mogoče pridobiti. Poskusi znova s Končaj igro. ${error}`,
      sessionExpired: 'Prijava je potekla. Prijavi se znova in začni nov izziv.',
    },
  },
  errors: {
    unknown: 'Prišlo je do napake. Poskusi znova.',
    mapApiFallback: (error: string) =>
      `Podatkov zemljevida ni bilo mogoče naložiti iz API-ja. Uporabljen bo priloženi zemljevid. ${error}`,
    leaderboardUnavailable: (error: string) => `Lestvica trenutno ni na voljo. ${error}`,
    noQuestions: 'Za ta način igre še ni na voljo vprašanj.',
    loadQuestions: (error: string) => `Vprašanj ni bilo mogoče naložiti. ${error}`,
    checkAnswer: (error: string) => `Odgovora ni bilo mogoče preveriti. ${error}`,
    updateGame: (error: string) => `Igre ni bilo mogoče posodobiti. ${error}`,
    saveResult: (error: string) => `Rezultata ni bilo mogoče shraniti. ${error}`,
  },
  feedback: {
    correct: 'Pravilno!',
    partiallyCorrect: 'Delno pravilno — odgovor je blizu.',
    correctLocation: (coordinates: string) => `Pravilna lokacija je ${coordinates}.`,
  },
  instructions: {
    backLabel: 'Nazaj',
    eyebrow: 'NAVODILA',
    title: 'Kako poteka kviz',
    description: 'Izberi način igre, poišči odgovore na zemljevidu in zbiraj točke.',
    steps: [
      {
        title: 'Izberi način igre.',
        description: 'Vsak kviz ima deset vprašanj.',
      },
      {
        title: 'Poišči odgovor.',
        description: 'Preberi vprašanje in namig ter na zemljevidu označi lokacijo.',
      },
      {
        title: 'Oddaj odgovor in zbiraj točke.',
        description: 'Bližje kot je odgovor pravi lokaciji, več točk prinese.',
      },
    ],
  },
  controls: {
    pause: 'Začasno ustavi igro',
    stop: 'Končaj igro',
    back: 'Nazaj',
    pausedEyebrow: 'PREMOR',
    readyEyebrow: 'NOV KVIZ',
    pausedTitle: 'Igra je začasno ustavljena',
    chooseModeTitle: 'Izberi način igre',
    pausedDescription: 'Nadaljuj trenutno igro ali začni novo.',
    chooseModeDescription: 'Preizkusi svoje znanje geografije Evrope.',
    resume: 'Nadaljuj igro',
    newGame: 'Začni novo igro',
  },
  auth: {
    eyebrow: 'MERIDIANI',
    openLabel: 'Prijava',
    logoutLabel: 'Odjava',
    closeLabel: 'Zapri',
    emailLabel: 'E-pošta',
    usernameLabel: 'Uporabniško ime',
    passwordLabel: 'Geslo',
    passwordHint: 'Vsaj 8 znakov',
    showPassword: 'Pokaži geslo',
    hidePassword: 'Skrij geslo',
    login: {
      title: 'Prijava',
      description: 'Prijavi se z e-pošto in geslom.',
      submit: 'Prijavi se',
      switchQuestion: 'Še nimaš računa?',
      switchAction: 'Registriraj se',
    },
    register: {
      title: 'Nov račun',
      description: 'Z računom se tvoji rezultati shranijo na lestvico.',
      submit: 'Ustvari račun',
      switchQuestion: 'Že imaš račun?',
      switchAction: 'Prijavi se',
    },
    errors: {
      email: 'Vpiši veljaven e-poštni naslov.',
      username: 'Uporabniško ime ima od 3 do 50 znakov: črke, številke, pike, vezaje in podčrtaje.',
      passwordRequired: 'Vpiši geslo.',
      passwordLength: 'Geslo mora imeti od 8 do 128 znakov.',
      unavailable: 'Strežnik trenutno ni dosegljiv. Poskusi znova.',
    },
  },
  footer: {
    name: 'Meridiani',
    description: 'Šolski projekt',
  },
} as const;

export const formatTime = (milliseconds: number) => {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
};

export const formatCoordinates = ({ lng, lat }: LngLat) => `${lat.toFixed(2)}, ${lng.toFixed(2)}`;

export const formatPlaceName = (city: string | undefined, country: string | undefined, coordinates: LngLat) =>
  city && country ? `${city}, ${country}` : (country ?? formatCoordinates(coordinates));
