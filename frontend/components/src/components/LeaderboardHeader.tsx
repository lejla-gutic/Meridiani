import type { LeaderboardContent, LeaderboardTab } from './leaderboardTypes';
import styles from './Leaderboards.module.css';

type LeaderboardHeaderProps = Pick<
  LeaderboardContent,
  'eyebrow' | 'title' | 'subtitle' | 'periodLabel'
> & {
  periods?: readonly LeaderboardTab[];
  activePeriodId?: string;
  periodsLabel: string;
  onPeriodChange?: (periodId: string) => void;
};

const LeaderboardHeader = ({
  eyebrow,
  title,
  subtitle,
  periodLabel,
  periods,
  activePeriodId,
  periodsLabel,
  onPeriodChange,
}: LeaderboardHeaderProps) => (
  <header className={styles.header}>
    <div>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.subtitle}>{subtitle}</p>
    </div>
    {periods && periods.length > 0 && onPeriodChange ? (
      <div className={styles.periods} role="group" aria-label={periodsLabel}>
        {periods.map((period) => (
          <button
            aria-pressed={period.id === activePeriodId}
            className={styles.period}
            key={period.id}
            onClick={() => onPeriodChange(period.id)}
            type="button"
          >
            {period.label}
          </button>
        ))}
      </div>
    ) : (
      <span className={styles.weekBadge}>{periodLabel}</span>
    )}
  </header>
);

export default LeaderboardHeader;
