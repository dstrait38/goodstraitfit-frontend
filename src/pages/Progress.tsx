import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Trophy, Flame, Dumbbell, Calendar, TrendingUp, Target } from 'lucide-react';
import { useCountUp } from '../hooks/useCountUp';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import {
  getSessionLogs,
  getPersonalRecords,
  type SessionLogResponse,
  type PersonalRecordResponse,
} from '../lib/sessionTracking';
import { getUserExercises, type UserExerciseResponse } from '../lib/programBuilder';
import { calculateStreak } from '../lib/achievements';
import Achievements from '../components/Achievements';
import styles from '../styles/Progress.module.css';

/**
 * Get weekly volume data for the chart.
 */
function getWeeklyVolumeData(sessions: SessionLogResponse[]): { week: string; volume: number }[] {
  const completedSessions = sessions.filter(s => s.completedAt);
  const weeklyData = new Map<string, number>();

  // Get last 12 weeks
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() - (i * 7));
    const weekKey = weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    weeklyData.set(weekKey, 0);
  }

  // Sum volume by week
  completedSessions.forEach(session => {
    const sessionDate = new Date(session.startedAt);
    const weekStart = new Date(sessionDate);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekKey = weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    if (weeklyData.has(weekKey)) {
      weeklyData.set(weekKey, (weeklyData.get(weekKey) || 0) + session.totalVolume);
    }
  });

  return Array.from(weeklyData.entries()).map(([week, volume]) => ({ week, volume }));
}

/**
 * Get workout frequency by day of week.
 */
function getDayOfWeekData(sessions: SessionLogResponse[]): { day: string; count: number }[] {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const counts = new Array(7).fill(0);

  sessions
    .filter(s => s.completedAt)
    .forEach(session => {
      const day = new Date(session.startedAt).getDay();
      counts[day]++;
    });

  return days.map((day, i) => ({ day, count: counts[i] }));
}

/**
 * Format large numbers (e.g., 45230 → "45.2k")
 */
function formatVolume(volume: number): string {
  if (volume >= 1000000) {
    return `${(volume / 1000000).toFixed(1)}M`;
  }
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(1)}k`;
  }
  return volume.toString();
}

/**
 * Calculate estimated 1RM using Epley formula.
 * e1RM = weight × (1 + reps / 30)
 */
function calculateE1RM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight; // Actual 1RM
  return Math.round(weight * (1 + reps / 30));
}

/**
 * Main lift patterns to match exercise names.
 */
const MAIN_LIFTS = {
  squat: ['squat', 'back squat', 'barbell squat', 'bb squat'],
  bench: ['bench', 'bench press', 'barbell bench', 'bb bench', 'flat bench'],
  deadlift: ['deadlift', 'dead lift', 'conventional deadlift', 'sumo deadlift'],
};

/**
 * Find best e1RM for a lift category from personal records.
 */
function findBestE1RM(
  records: PersonalRecordResponse[],
  patterns: string[]
): { e1rm: number; exerciseName: string; weight: number; reps: number } | null {
  let best: { e1rm: number; exerciseName: string; weight: number; reps: number } | null = null;

  for (const pr of records) {
    if (!pr.isCurrent || !pr.weight || !pr.reps) continue;

    const nameLower = pr.exerciseName.toLowerCase();
    const matches = patterns.some(p => nameLower.includes(p));
    if (!matches) continue;

    const e1rm = calculateE1RM(pr.weight, pr.reps);
    if (!best || e1rm > best.e1rm) {
      best = {
        e1rm,
        exerciseName: pr.exerciseName,
        weight: pr.weight,
        reps: pr.reps,
      };
    }
  }

  return best;
}

interface EstimatedMaxes {
  squat: { e1rm: number; exerciseName: string; weight: number; reps: number } | null;
  bench: { e1rm: number; exerciseName: string; weight: number; reps: number } | null;
  deadlift: { e1rm: number; exerciseName: string; weight: number; reps: number } | null;
  total: number;
}

/**
 * Progress/Analytics page showing aggregate workout statistics.
 */
export default function Progress() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionLogResponse[]>([]);
  const [personalRecords, setPersonalRecords] = useState<PersonalRecordResponse[]>([]);
  const [topExercises, setTopExercises] = useState<UserExerciseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);

      try {
        // Fetch all data in parallel
        const [sessionsData, prsData, exercisesData] = await Promise.all([
          getSessionLogs(100, 0),
          getPersonalRecords(),
          getUserExercises(),
        ]);

        setSessions(sessionsData);
        setPersonalRecords(prsData);

        // Sort exercises by use count and take top 5
        const sorted = [...exercisesData].sort((a, b) => b.useCount - a.useCount);
        setTopExercises(sorted.slice(0, 5));
      } catch {
        setError('Failed to load progress data');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // Calculate stats
  const stats = useMemo(() => {
    const completedSessions = sessions.filter(s => s.completedAt);
    const totalVolume = completedSessions.reduce((sum, s) => sum + s.totalVolume, 0);
    const totalSets = completedSessions.reduce((sum, s) => sum + s.totalSets, 0);
    const streak = calculateStreak(sessions);

    // Recent PRs (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentPRs = personalRecords.filter(
      pr => pr.isCurrent && new Date(pr.achievedAt) >= thirtyDaysAgo
    );

    return {
      totalWorkouts: completedSessions.length,
      totalVolume,
      totalSets,
      streak,
      recentPRCount: recentPRs.length,
      recentPRs: recentPRs.slice(0, 5),
    };
  }, [sessions, personalRecords]);

  // Calculate estimated maxes for SBD
  const estimatedMaxes = useMemo((): EstimatedMaxes => {
    const squat = findBestE1RM(personalRecords, MAIN_LIFTS.squat);
    const bench = findBestE1RM(personalRecords, MAIN_LIFTS.bench);
    const deadlift = findBestE1RM(personalRecords, MAIN_LIFTS.deadlift);

    const total = (squat?.e1rm || 0) + (bench?.e1rm || 0) + (deadlift?.e1rm || 0);

    return { squat, bench, deadlift, total };
  }, [personalRecords]);

  const weeklyVolumeData = useMemo(() => getWeeklyVolumeData(sessions), [sessions]);
  const dayOfWeekData = useMemo(() => getDayOfWeekData(sessions), [sessions]);

  // Animated stat values
  const animatedWorkouts = useCountUp(stats.totalWorkouts, { duration: 800 });
  const animatedStreak = useCountUp(stats.streak, { duration: 800 });
  const animatedPRs = useCountUp(stats.recentPRCount, { duration: 800 });
  const animatedTotal = useCountUp(estimatedMaxes.total, { duration: 1000 });

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>Loading your progress...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorState}>
          <h2>Unable to Load Progress</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/dashboard')} className={styles.backButton}>
            Back to Dashboard
          </button>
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
          <ChevronLeft size={20} />
        </button>
        <h1 className={styles.title}>Your Progress</h1>
      </header>

      <main className={styles.main}>
        {/* Summary Stats */}
        <section className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <Calendar size={20} />
            </div>
            <div className={styles.statContent}>
              <span className={styles.statValue}>{animatedWorkouts}</span>
              <span className={styles.statLabel}>Workouts</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <Dumbbell size={20} />
            </div>
            <div className={styles.statContent}>
              <span className={styles.statValue}>{formatVolume(stats.totalVolume)}</span>
              <span className={styles.statLabel}>Total Volume</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <Flame size={20} />
            </div>
            <div className={styles.statContent}>
              <span className={styles.statValue}>{animatedStreak}</span>
              <span className={styles.statLabel}>Week Streak</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <Trophy size={20} />
            </div>
            <div className={styles.statContent}>
              <span className={styles.statValue}>{animatedPRs}</span>
              <span className={styles.statLabel}>PRs (30d)</span>
            </div>
          </div>
        </section>

        {/* Estimated Maxes (e1RM) */}
        {estimatedMaxes.total > 0 && (
          <section className={styles.estimatedMaxesSection}>
            <h2 className={styles.sectionTitle}>
              <Target size={18} />
              Estimated Maxes
            </h2>
            <div className={styles.estimatedMaxesGrid}>
              {estimatedMaxes.squat && (
                <div className={styles.maxCard}>
                  <span className={styles.maxLabel}>Squat</span>
                  <span className={styles.maxValue}>{estimatedMaxes.squat.e1rm}</span>
                  <span className={styles.maxUnit}>lbs</span>
                  <span className={styles.maxBasis}>
                    from {estimatedMaxes.squat.weight}×{estimatedMaxes.squat.reps}
                  </span>
                </div>
              )}
              {estimatedMaxes.bench && (
                <div className={styles.maxCard}>
                  <span className={styles.maxLabel}>Bench</span>
                  <span className={styles.maxValue}>{estimatedMaxes.bench.e1rm}</span>
                  <span className={styles.maxUnit}>lbs</span>
                  <span className={styles.maxBasis}>
                    from {estimatedMaxes.bench.weight}×{estimatedMaxes.bench.reps}
                  </span>
                </div>
              )}
              {estimatedMaxes.deadlift && (
                <div className={styles.maxCard}>
                  <span className={styles.maxLabel}>Deadlift</span>
                  <span className={styles.maxValue}>{estimatedMaxes.deadlift.e1rm}</span>
                  <span className={styles.maxUnit}>lbs</span>
                  <span className={styles.maxBasis}>
                    from {estimatedMaxes.deadlift.weight}×{estimatedMaxes.deadlift.reps}
                  </span>
                </div>
              )}
              <div className={`${styles.maxCard} ${styles.maxCardTotal}`}>
                <span className={styles.maxLabel}>Total</span>
                <span className={styles.maxValue}>{animatedTotal}</span>
                <span className={styles.maxUnit}>lbs</span>
                <span className={styles.maxBasis}>S+B+D</span>
              </div>
            </div>
          </section>
        )}

        {/* Charts Row - side by side on desktop */}
        <div className={styles.chartsRow}>
          {/* Weekly Volume Chart */}
          <section className={styles.chartSection}>
            <h2 className={styles.sectionTitle}>
              <TrendingUp size={18} />
              Weekly Volume
            </h2>
            <div className={styles.chartContainer}>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={weeklyVolumeData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 11, fill: 'var(--gray-500)' }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--gray-200)' }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--gray-500)' }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--gray-200)' }}
                    tickFormatter={(value) => formatVolume(value)}
                    width={45}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    }}
                    formatter={(value) => [formatVolume(Number(value)) + ' lbs', 'Volume']}
                  />
                  <Line
                    type="monotone"
                    dataKey="volume"
                    stroke="var(--brand-blue)"
                    strokeWidth={2}
                    dot={{ fill: 'var(--brand-blue)', strokeWidth: 0, r: 3 }}
                    activeDot={{ r: 5, fill: 'var(--brand-blue)' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Workout Frequency */}
          <section className={styles.chartSection}>
            <h2 className={styles.sectionTitle}>
              <Calendar size={18} />
              Workout Days
            </h2>
            <div className={styles.chartContainer}>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dayOfWeekData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 12, fill: 'var(--gray-500)' }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--gray-200)' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--gray-500)' }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--gray-200)' }}
                    width={30}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '8px',
                    }}
                    formatter={(value) => [value, 'Workouts']}
                  />
                  <Bar
                    dataKey="count"
                    fill="var(--brand-blue)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Recent PRs */}
        {stats.recentPRs.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <Trophy size={18} />
              Recent PRs
            </h2>
            <div className={styles.prList}>
              {stats.recentPRs.map(pr => (
                <button
                  key={pr.id}
                  onClick={() => navigate(`/exercises/${encodeURIComponent(pr.exerciseName)}`)}
                  className={styles.prCard}
                >
                  <div className={styles.prInfo}>
                    <span className={styles.prExercise}>{pr.exerciseName}</span>
                    <span className={styles.prDate}>
                      {new Date(pr.achievedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className={styles.prValue}>
                    {pr.weight && pr.reps
                      ? `${pr.weight} ${pr.weightUnit || 'lbs'} × ${pr.reps}`
                      : `${pr.value} ${pr.valueUnit || ''}`}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Content Row - Top Exercises and Achievements side by side */}
        <div className={styles.contentRow}>
          {/* Top Exercises */}
          {topExercises.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Dumbbell size={18} />
                Top Exercises
              </h2>
              <div className={styles.exerciseList}>
                {topExercises.map((exercise, index) => (
                  <button
                    key={exercise.id}
                    onClick={() => navigate(`/exercises/${encodeURIComponent(exercise.name)}`)}
                    className={styles.exerciseCard}
                  >
                    <span className={styles.exerciseRank}>#{index + 1}</span>
                    <span className={styles.exerciseName}>{exercise.name}</span>
                    <span className={styles.exerciseCount}>{exercise.useCount} sets</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Achievements */}
          <section className={styles.section}>
            <Achievements sessions={sessions} />
          </section>
        </div>

        {/* Empty State */}
        {stats.totalWorkouts === 0 && (
          <div className={styles.emptyState}>
            <TrendingUp size={48} strokeWidth={1.5} />
            <h2>No Workouts Yet</h2>
            <p>Complete your first workout to start tracking your progress.</p>
            <button
              onClick={() => navigate('/session')}
              className={styles.ctaButton}
            >
              Start Workout
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
