import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Filter, ArrowUpDown } from 'lucide-react';
import styles from '../styles/SessionHistory.module.css';
import {
  getSessionLogs,
  deleteSessionLog,
  formatDuration,
  getRelativeTime,
  type SessionLogResponse,
} from '../lib/sessionTracking';
import SessionConditionsDisplay from '../components/SessionConditionsDisplay';

/**
 * Live duration display for session cards.
 * Shows elapsed time for active sessions, stored duration for completed ones.
 */
function LiveDuration({ session }: { session: SessionLogResponse }) {
  const isActive = !session.completedAt;

  const [elapsed, setElapsed] = useState(() => {
    const start = new Date(session.startedAt).getTime();
    return Math.floor((Date.now() - start) / 1000);
  });

  useEffect(() => {
    if (!isActive) return;

    const interval = setInterval(() => {
      const start = new Date(session.startedAt).getTime();
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [session.startedAt, isActive]);

  if (session.durationSeconds) {
    return <>{formatDuration(session.durationSeconds)}</>;
  }

  if (isActive) {
    return <>{formatDuration(elapsed)}</>;
  }

  return <>—</>;
}

type StatusFilter = 'all' | 'completed' | 'in-progress';
type SortOption = 'recent' | 'oldest' | 'duration' | 'volume' | 'sets';

/**
 * Page displaying session history with completed sessions.
 */
export default function SessionHistory() {
  const navigate = useNavigate();
  const location = useLocation();
  const [sessions, setSessions] = useState<SessionLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [showCompletedBanner, setShowCompletedBanner] = useState(false);

  // Filter and sort state
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

  // Show completion banner if navigated from completing a session
  useEffect(() => {
    if (location.state?.completed) {
      setShowCompletedBanner(true);
      // Clear the state so it doesn't show again on refresh
      window.history.replaceState({}, document.title);
      // Auto-hide after 5 seconds
      const timer = setTimeout(() => setShowCompletedBanner(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [location.state]);

  // Load sessions
  const loadSessions = useCallback(async (offset = 0) => {
    try {
      setError(null);
      const data = await getSessionLogs(20, offset);
      if (offset === 0) {
        setSessions(data);
      } else {
        setSessions(prev => [...prev, ...data]);
      }
      setHasMore(data.length === 20);
    } catch {
      setError('Failed to load session history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  // Load more sessions
  const handleLoadMore = () => {
    loadSessions(sessions.length);
  };

  // Delete a session
  const handleDelete = async (sessionId: number) => {
    if (!confirm('Are you sure you want to delete this session? This cannot be undone.')) {
      return;
    }

    try {
      await deleteSessionLog(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
    } catch {
      setError('Failed to delete session');
    }
  };

  // Resume an active session
  const handleResume = (sessionId: number) => {
    navigate(`/session/${sessionId}`);
  };

  // Filter and sort sessions
  const filteredAndSortedSessions = useMemo(() => {
    let result = [...sessions];

    // Apply status filter
    if (statusFilter === 'completed') {
      result = result.filter(s => s.completedAt !== null);
    } else if (statusFilter === 'in-progress') {
      result = result.filter(s => s.completedAt === null);
    }

    // Apply sorting
    switch (sortBy) {
      case 'recent':
        result.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
        break;
      case 'oldest':
        result.sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
        break;
      case 'duration':
        result.sort((a, b) => (b.durationSeconds || 0) - (a.durationSeconds || 0));
        break;
      case 'volume':
        result.sort((a, b) => b.totalVolume - a.totalVolume);
        break;
      case 'sets':
        result.sort((a, b) => b.totalSets - a.totalSets);
        break;
    }

    return result;
  }, [sessions, statusFilter, sortBy]);

  // Calculate aggregate stats for completed sessions
  const aggregateStats = useMemo(() => {
    const completed = sessions.filter(s => s.completedAt);
    const totalVolume = completed.reduce((sum, s) => sum + s.totalVolume, 0);
    const totalSets = completed.reduce((sum, s) => sum + s.totalSets, 0);
    const totalDuration = completed.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);

    return {
      count: completed.length,
      totalVolume,
      totalSets,
      totalDuration,
    };
  }, [sessions]);

  // Format large numbers for display
  const formatLargeNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <button
            onClick={() => navigate('/dashboard')}
            className={styles.backButton}
            aria-label="Back to dashboard"
          >
            ←
          </button>
          <h1 className={styles.title}>Session History</h1>
        </header>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button
          onClick={() => navigate('/dashboard')}
          className={styles.backButton}
          aria-label="Back to dashboard"
        >
          ←
        </button>
        <h1 className={styles.title}>Session History</h1>
      </header>

      {/* Completion banner */}
      {showCompletedBanner && (
        <div className={styles.completedBanner}>
          <span className={styles.completedIcon}>🎉</span>
          <span>Great session! Your log has been saved.</span>
          <button onClick={() => setShowCompletedBanner(false)} className={styles.bannerClose}>
            ×
          </button>
        </div>
      )}

      {/* Summary Stats */}
      {sessions.length > 0 && aggregateStats.count > 0 && (
        <div className={styles.statsBar}>
          <div className={styles.statItem}>
            <span className={styles.statItemValue}>{aggregateStats.count}</span>
            <span className={styles.statItemLabel}>Sessions</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statItemValue}>{formatLargeNumber(aggregateStats.totalVolume)}</span>
            <span className={styles.statItemLabel}>Volume (lbs)</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statItemValue}>{formatLargeNumber(aggregateStats.totalSets)}</span>
            <span className={styles.statItemLabel}>Sets</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statItemValue}>{formatDuration(aggregateStats.totalDuration)}</span>
            <span className={styles.statItemLabel}>Total Time</span>
          </div>
        </div>
      )}

      {/* Filter and Sort Controls */}
      {sessions.length > 0 && (
        <div className={styles.filterBar}>
          <div className={styles.filterGroup}>
            <Filter size={16} className={styles.filterIcon} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className={styles.filterSelect}
              aria-label="Filter by status"
            >
              <option value="all">All Sessions</option>
              <option value="completed">Completed</option>
              <option value="in-progress">In Progress</option>
            </select>
          </div>
          <div className={styles.filterGroup}>
            <ArrowUpDown size={16} className={styles.filterIcon} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className={styles.filterSelect}
              aria-label="Sort by"
            >
              <option value="recent">Most Recent</option>
              <option value="oldest">Oldest First</option>
              <option value="duration">Longest Duration</option>
              <option value="volume">Highest Volume</option>
              <option value="sets">Most Sets</option>
            </select>
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className={styles.errorBanner}>
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      <main className={styles.main}>
        {sessions.length === 0 ? (
          <div className={styles.emptyState}>
            <h2>No Sessions Yet</h2>
            <p>Start your first session to begin tracking your progress.</p>
            <button
              onClick={() => navigate('/session')}
              className={styles.startButton}
            >
              Start Session
            </button>
          </div>
        ) : filteredAndSortedSessions.length === 0 ? (
          <div className={styles.emptyState}>
            <h2>No Matching Sessions</h2>
            <p>
              {statusFilter === 'completed' && 'No completed sessions found.'}
              {statusFilter === 'in-progress' && 'No in-progress sessions found.'}
            </p>
            <button
              onClick={() => setStatusFilter('all')}
              className={styles.clearFilterButton}
            >
              Clear Filter
            </button>
          </div>
        ) : (
          <>
            <div className={styles.sessionList}>
              {filteredAndSortedSessions.map(session => (
                <SessionCard
                  key={session.id}
                  session={session}
                  onResume={() => handleResume(session.id)}
                  onDelete={() => handleDelete(session.id)}
                  onView={() => navigate(`/history/${session.id}`)}
                />
              ))}
            </div>

            {/* Summary */}
            <div className={styles.resultsSummary}>
              {filteredAndSortedSessions.length} session{filteredAndSortedSessions.length !== 1 ? 's' : ''}
              {statusFilter !== 'all' && ` (${statusFilter})`}
            </div>

            {hasMore && statusFilter === 'all' && sortBy === 'recent' && (
              <button
                onClick={handleLoadMore}
                className={styles.loadMoreButton}
              >
                Load More
              </button>
            )}
          </>
        )}
      </main>
    </div>
  );
}

interface SessionCardProps {
  session: SessionLogResponse;
  onResume: () => void;
  onDelete: () => void;
  onView: () => void;
}

function SessionCard({ session, onResume, onDelete, onView }: SessionCardProps) {
  const isActive = !session.completedAt;
  const displayName = session.name || 'Session';
  const displayDate = getRelativeTime(session.startedAt);
  const hasNoExercises = session.totalSets === 0 && session.exercisesCompleted === 0;

  return (
    <article
      className={`${styles.sessionCard} ${isActive ? styles.sessionActive : ''}`}
      onClick={onView}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onView()}
    >
      <div className={styles.sessionHeader}>
        <div className={styles.sessionInfo}>
          <h3 className={styles.sessionName}>{displayName}</h3>
          <span className={styles.sessionDate}>{displayDate}</span>
        </div>
        {isActive && (
          <span className={styles.activeBadge}>In Progress</span>
        )}
      </div>

      {hasNoExercises ? (
        <div className={styles.emptySessionMessage}>
          {isActive
            ? 'No exercises logged yet'
            : 'No exercises were logged in this session'}
        </div>
      ) : (
        <div className={styles.sessionStats}>
          <div className={styles.sessionStat}>
            <span className={styles.sessionStatValue}>
              <LiveDuration session={session} />
            </span>
            <span className={styles.sessionStatLabel}>Duration</span>
          </div>
          <div className={styles.sessionStat}>
            <span className={styles.sessionStatValue}>{session.totalSets}</span>
            <span className={styles.sessionStatLabel}>Sets</span>
          </div>
          <div className={styles.sessionStat}>
            <span className={styles.sessionStatValue}>{session.exercisesCompleted}</span>
            <span className={styles.sessionStatLabel}>Exercises</span>
          </div>
          <div className={styles.sessionStat}>
            <span className={styles.sessionStatValue}>
              {session.totalVolume > 1000
                ? `${(session.totalVolume / 1000).toFixed(1)}k`
                : session.totalVolume}
            </span>
            <span className={styles.sessionStatLabel}>Volume</span>
          </div>
        </div>
      )}

      {/* Rating and conditions row */}
      <div className={styles.sessionMeta}>
        {session.overallRating && (
          <div className={styles.sessionRating}>
            <span className={styles.ratingLabel}>Rating:</span>
            <span className={styles.ratingValue}>{session.overallRating}/10</span>
          </div>
        )}
        {session.conditions && (
          <SessionConditionsDisplay conditions={session.conditions} compact />
        )}
      </div>

      <div className={styles.sessionActions} onClick={e => e.stopPropagation()}>
        {isActive ? (
          <button onClick={onResume} className={styles.resumeButton}>
            Resume
          </button>
        ) : (
          <button onClick={onView} className={styles.viewButton}>
            View Details
          </button>
        )}
        <button
          onClick={onDelete}
          className={styles.deleteButton}
          aria-label="Delete session"
        >
          🗑️
        </button>
      </div>
    </article>
  );
}
