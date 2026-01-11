import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import styles from '../styles/SessionLogDetail.module.css';
import {
  getSessionLog,
  deleteSessionLog,
  formatDuration,
  formatSessionDate,
  formatSetSummary,
  type SessionLogResponse,
  type SetLogResponse,
} from '../lib/sessionTracking';
import SessionConditionsDisplay from '../components/SessionConditionsDisplay';
import SessionReplay from '../components/SessionReplay';

/**
 * Duration display component that shows live elapsed time for active sessions.
 */
function DurationDisplay({ session }: { session: SessionLogResponse }) {
  const [elapsed, setElapsed] = useState(() => {
    const start = new Date(session.startedAt).getTime();
    return Math.floor((Date.now() - start) / 1000);
  });

  const isActive = !session.completedAt;

  useEffect(() => {
    if (!isActive) return;

    const interval = setInterval(() => {
      const start = new Date(session.startedAt).getTime();
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [session.startedAt, isActive]);

  // For completed sessions, use the stored duration
  if (session.durationSeconds) {
    return <>{formatDuration(session.durationSeconds)}</>;
  }

  // For active sessions, show live elapsed time
  if (isActive) {
    return <>{formatDuration(elapsed)}</>;
  }

  // No duration available
  return <>--</>;
}

/**
 * Detailed view of a completed session log.
 * Shows session summary, conditions, rating, notes, and all logged sets.
 */
export default function SessionLogDetail() {
  const { sessionLogId } = useParams<{ sessionLogId: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<SessionLogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function loadSession() {
      if (!sessionLogId) {
        setError('Session not found');
        setLoading(false);
        return;
      }

      try {
        const data = await getSessionLog(parseInt(sessionLogId, 10));
        setSession(data);
      } catch {
        setError('Failed to load session');
      } finally {
        setLoading(false);
      }
    }

    loadSession();
  }, [sessionLogId]);

  const handleDelete = async () => {
    if (!session) return;
    if (!confirm('Are you sure you want to delete this session? This cannot be undone.')) {
      return;
    }

    setDeleting(true);
    try {
      await deleteSessionLog(session.id);
      navigate('/history');
    } catch {
      setError('Failed to delete session');
      setDeleting(false);
    }
  };

  // Group sets by exercise name
  const groupSetsByExercise = (sets: SetLogResponse[]): Map<string, SetLogResponse[]> => {
    const grouped = new Map<string, SetLogResponse[]>();
    for (const set of sets) {
      const existing = grouped.get(set.exerciseName) || [];
      existing.push(set);
      grouped.set(set.exerciseName, existing);
    }
    return grouped;
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <button
            onClick={() => navigate('/history')}
            className={styles.backButton}
            aria-label="Back to history"
          >
            &larr;
          </button>
          <h1 className={styles.title}>Session Details</h1>
        </header>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>Loading session...</p>
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <button
            onClick={() => navigate('/history')}
            className={styles.backButton}
            aria-label="Back to history"
          >
            &larr;
          </button>
          <h1 className={styles.title}>Session Details</h1>
        </header>
        <div className={styles.errorState}>
          <h2>Unable to Load Session</h2>
          <p>{error || 'Session not found'}</p>
          <button onClick={() => navigate('/history')} className={styles.returnButton}>
            Back to History
          </button>
        </div>
      </div>
    );
  }

  const isActive = !session.completedAt;
  const groupedSets = groupSetsByExercise(session.sets);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button
          onClick={() => navigate('/history')}
          className={styles.backButton}
          aria-label="Back to history"
        >
          &larr;
        </button>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>{session.name || 'Session'}</h1>
          <span className={styles.date}>{formatSessionDate(session.startedAt)}</span>
        </div>
        {isActive && <span className={styles.activeBadge}>In Progress</span>}
      </header>

      <main className={styles.main}>
        {/* Summary stats */}
        <section className={styles.summarySection}>
          <div className={styles.summaryGrid}>
            <div className={styles.summaryItem}>
              <span className={styles.summaryValue}>
                <DurationDisplay session={session} />
              </span>
              <span className={styles.summaryLabel}>Duration</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryValue}>{session.totalSets}</span>
              <span className={styles.summaryLabel}>Sets</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryValue}>{session.exercisesCompleted}</span>
              <span className={styles.summaryLabel}>Exercises</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryValue}>
                {session.totalVolume > 1000
                  ? `${(session.totalVolume / 1000).toFixed(1)}k`
                  : session.totalVolume}
              </span>
              <span className={styles.summaryLabel}>Volume (lbs)</span>
            </div>
          </div>
        </section>

        {/* Rating */}
        {session.overallRating && (
          <section className={styles.ratingSection}>
            <div className={styles.ratingDisplay}>
              <span className={styles.ratingLabel}>Session Rating</span>
              <div className={styles.ratingValue}>
                <span className={styles.ratingNumber}>{session.overallRating}</span>
                <span className={styles.ratingMax}>/10</span>
              </div>
            </div>
          </section>
        )}

        {/* Conditions */}
        {session.conditions && (
          <section className={styles.section}>
            <SessionConditionsDisplay conditions={session.conditions} />
          </section>
        )}

        {/* Notes */}
        {session.notes && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Notes</h2>
            <p className={styles.notes}>{session.notes}</p>
          </section>
        )}

        {/* Session Replay - for completed sessions with sets */}
        {!isActive && session.sets.length > 0 && (
          <section className={styles.section}>
            <SessionReplay session={session} />
          </section>
        )}

        {/* Sets by exercise */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Exercises</h2>
          {groupedSets.size > 0 ? (
            <div className={styles.exerciseList}>
              {Array.from(groupedSets.entries()).map(([exerciseName, sets]) => (
                <ExerciseSetGroup
                  key={exerciseName}
                  exerciseName={exerciseName}
                  sets={sets}
                />
              ))}
            </div>
          ) : (
            <p className={styles.noSets}>No sets logged in this session.</p>
          )}
        </section>
      </main>

      {/* Actions */}
      <footer className={styles.footer}>
        {isActive ? (
          <button
            onClick={() => navigate(`/session/${session.id}`)}
            className={styles.resumeButton}
          >
            Resume Session
          </button>
        ) : (
          <button
            onClick={handleDelete}
            className={styles.deleteButton}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete Session'}
          </button>
        )}
      </footer>
    </div>
  );
}

interface ExerciseSetGroupProps {
  exerciseName: string;
  sets: SetLogResponse[];
}

function ExerciseSetGroup({ exerciseName, sets }: ExerciseSetGroupProps) {
  const exerciseType = sets[0]?.exerciseType || 'resistance';

  return (
    <div className={styles.exerciseGroup}>
      <div className={styles.exerciseHeader}>
        <h3 className={styles.exerciseName}>{exerciseName}</h3>
        <span className={styles.exerciseType}>{exerciseType}</span>
      </div>
      <div className={styles.setList}>
        {sets.map((set) => (
          <div key={set.id} className={styles.setItem}>
            <span className={styles.setNumber}>Set {set.setNumber}</span>
            <span className={styles.setDetails}>{formatSetSummary(set)}</span>
            {set.isPR && <span className={styles.prBadge}>PR</span>}
            {set.feelingRating && (
              <span className={`${styles.feelingBadge} ${styles[`feeling${capitalize(set.feelingRating)}`]}`}>
                {set.feelingRating}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
