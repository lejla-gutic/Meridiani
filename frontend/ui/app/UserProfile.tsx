'use client';

import { useEffect, useRef, useState } from 'react';
import type { AuthUser } from '@/api/types';
import {
  getProfile,
  getProfileStats,
  getProfileGameModes,
  getProfileGames,
} from '@/api/apiProfileService';

import type {
  ProfileStats,
  ProfileGameMode,
  ProfileHistory,
} from '@/api/apiProfileService';

import styles from './UserProfile.module.css';

type Props = {
  onClose: () => void;
};

const number = (value: number | null) =>
  value === null ? '—' : value.toLocaleString('sl-SI');

const date = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('sl-SI') : '—';

const duration = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  return hours > 0
    ? `${hours} h ${minutes} min`
    : `${minutes} min ${seconds % 60} s`;
};

const difficulties = {
  easy: 'Lahka',
  medium: 'Srednja',
  hard: 'Težka',
};

export default function UserProfile({ onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [modes, setModes] = useState<ProfileGameMode[]>([]);
  const [history, setHistory] = useState<ProfileHistory | null>(null);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([
      getProfile(),
      getProfileStats(),
      getProfileGameModes(),
    ])
      .then(([profile, statistics, gameModes]) => {
        if (!active) return;

        setUser(profile.user);
        setStats(statistics);
        setModes(gameModes.gameModes);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Napaka pri nalaganju profila.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setHistoryLoading(true);
    setHistoryError('');

    getProfileGames(page)
      .then((data) => {
        if (active) setHistory(data);
      })
      .catch(() => {
        if (active) {
          setHistoryError('Zgodovine iger ni bilo mogoče naložiti.');
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.profile}
      aria-labelledby="profile-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className={styles.top}>
        <span className={styles.eyebrow}>MOJ RAČUN</span>

        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Zapri profil"
        >
          ×
        </button>
      </div>

      <h1 id="profile-title" className={styles.title}>
        Moj profil
      </h1>

      {loading && <p>Nalaganje profila ...</p>}
      {error && <p className={styles.error}>{error}</p>}

      {user && stats && (
        <>
          <div className={styles.userCard}>
            <div className={styles.avatar}>
              {user.username.charAt(0).toUpperCase()}
            </div>

            <div>
              <h2>{user.username}</h2>
              <p>{user.email}</p>
              <small>
                Član od {date(user.createdAt)}
              </small>
            </div>
          </div>

          <h2 className={styles.sectionTitle}>
            Moja statistika
          </h2>

          <div className={styles.stats}>
            {[
              ['Odigrane igre', number(stats.gamesPlayed)],
              ['Skupne točke', number(stats.totalScore)],
              ['Pravilni odgovori', number(stats.totalCorrectAnswers)],
              ['Najboljši rezultat', number(stats.bestScore)],
              ['Povprečne točke', number(stats.averageScore)],
              ['Čas igranja', duration(stats.totalDurationMs)],
            ].map(([label, value]) => (
              <div className={styles.stat} key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <p className={styles.lastPlayed}>
            Zadnja odigrana igra: {date(stats.lastPlayedAt)}
          </p>

          <h2 className={styles.sectionTitle}>
            Uspešnost po načinih igre
          </h2>

          <div className={styles.modes}>
            {modes.map((mode) => (
              <article
                className={styles.mode}
                key={mode.gameModeId}
              >
                <h3>{mode.name}</h3>

                <span>
                  Odigrane igre: {mode.gamesPlayed}
                </span>

                <span>
                  Povprečni rezultat: {number(mode.averageScore)}
                </span>

                <span>
                  Najboljši rezultat: {number(mode.bestScore)}
                </span>

                <span>
                  Pravilni odgovori: {mode.totalCorrectAnswers}
                </span>

                {mode.gamesPlayed === 0 && (
                  <small>Način še ni bil odigran.</small>
                )}
              </article>
            ))}
          </div>

          <h2 className={styles.sectionTitle}>
            Zgodovina iger
          </h2>

          {historyLoading ? (
            <p>Nalaganje zgodovine ...</p>
          ) : historyError ? (
            <p className={styles.error}>{historyError}</p>
          ) : history?.games.length === 0 ? (
            <p className={styles.empty}>
              Še nimaš odigranih iger. Začni prvi kviz!
            </p>
          ) : (
            history && (
              <>
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Način igre</th>
                        <th>Težavnost</th>
                        <th>Točke</th>
                        <th>Pravilni</th>
                        <th>Čas</th>
                        <th>Datum</th>
                      </tr>
                    </thead>

                    <tbody>
                      {history.games.map((game) => (
                        <tr key={game.id}>
                          <td>{game.name}</td>
                          <td>
                            {game.gameMode === 'timed_challenge'
                              ? '—'
                              : difficulties[game.difficulty]}
                          </td>
                          <td>{number(game.score)}</td>
                          <td>{game.correctAnswers}</td>
                          <td>{duration(game.durationMs)}</td>
                          <td>{date(game.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className={styles.pagination}>
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Nazaj
                  </button>

                  <span>
                    {page} / {history.pagination.totalPages}
                  </span>

                  <button
                    disabled={!history.pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Naprej
                  </button>
                </div>
              </>
            )
          )}
        </>
      )}
    </dialog>
  );
}