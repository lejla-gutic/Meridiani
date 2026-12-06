import { gameText } from './gameText';
import styles from './page.module.css';

// Zadnjih nekaj sekund odštevalnik obarvamo opozorilno
const WARNING_MS = 10_000;

type TimedChallengeTimerProps = {
  remainingMs: number;
};

const TimedChallengeTimer = ({ remainingMs }: TimedChallengeTimerProps) => {
  // Zaokrožimo navzgor, da 0 pokažemo šele, ko je čas res potekel
  const seconds = Math.ceil(remainingMs / 1000);
  const isWarning = remainingMs <= WARNING_MS;

  return (
    <span
      className={`${styles.stopwatch} ${styles.countdown} ${isWarning ? styles.countdownWarning : ''}`}
      role="timer"
      aria-label={gameText.timedChallenge.timerLabel(seconds)}
    >
      {gameText.timedChallenge.timerValue(seconds)}
    </span>
  );
};

export default TimedChallengeTimer;
