import type { ReactNode } from 'react';

export type LeaderboardEntry = {
  name: string;
  displayName?: ReactNode;
  score: number;
  rank: number;
};

export type LeaderboardContent = {
  eyebrow: ReactNode;
  title: ReactNode;
  subtitle: ReactNode;
  periodLabel: ReactNode;
  scoreNote: ReactNode;
  youLabel: ReactNode;
  pointsLabel: ReactNode;
  emptyState: ReactNode;
  currentPlayerSummary: (rank: number) => ReactNode;
  tabsLabel?: string;
  periodsLabel?: string;
};

export type LeaderboardTab = {
  id: string;
  label: ReactNode;
};

type LeaderboardsBaseProps = {
  entries: LeaderboardEntry[];
  currentPlayerName: string;
  content: LeaderboardContent;
  isLoading?: boolean;
  loadingLabel?: ReactNode;

  // Neobvezen preklop obdobja, ki nadomesti statično oznako periodLabel
  periods?: readonly LeaderboardTab[];
  activePeriodId?: string;
  onPeriodChange?: (periodId: string) => void;

  // Neobvezen preklop težavnostne stopnje
  difficulties?: readonly LeaderboardTab[];
  activeDifficultyId?: string;
  onDifficultyChange?: (difficultyId: string) => void;
};

export type LeaderboardsProps = LeaderboardsBaseProps &
  {
    difficulties?: { id: string; label: string }[];
    activeDifficultyId?: string;
    onDifficultyChange?: (difficultyId: string) => void;
  } &
  (
    | {
        tabs: readonly LeaderboardTab[];
        activeTabId: string;
        onTabChange: (tabId: string) => void;
      }
    | {
        tabs?: never;
        activeTabId?: never;
        onTabChange?: never;
      }
  );
