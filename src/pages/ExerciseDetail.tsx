import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Activity, TrendingUp, Trophy, Flame, BarChart3, Timer, MapPin, Award } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceDot,
} from 'recharts';
import {
  getGroupedProgress,
  getExercisePRs,
  getExerciseHistory,
  getPRTypeLabel,
  formatDuration,
  type GroupedProgressResponse,
  type PersonalRecordResponse,
} from '../lib/sessionTracking';
import {
  calculateStats,
  transformForChart,
  filterByTimeRange,
  formatLargeNumber,
  formatPace,
  formatChartDuration,
  getLineLabel,
  TIME_RANGE_OPTIONS,
  type TimeRange,
} from '../lib/exerciseDetailLogic';
import { detectPlateau, type PlateauResult } from '../lib/plateauDetection';
import PlateauBreaker from '../components/PlateauBreaker';
import SessionHistoryList from '../components/SessionHistoryList';
import { getExerciseTypeLabel } from '../utils/formatters';
import styles from '../styles/ExerciseDetail.module.css';

// Chart line colors - accessible and distinct
const LINE_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
];

/**
 * Stat card for displaying a single metric
 */
interface StatCardProps {
  icon: React.ReactNode;
  colorClass: string;
  value: React.ReactNode;
  label: string;
}

function StatCard({ icon, colorClass, value, label }: StatCardProps) {
  return (
    <div className={styles.statCard}>
      <div className={`${styles.statIcon} ${colorClass}`}>
        {icon}
      </div>
      <div className={styles.statInfo}>
        <span className={styles.statValue}>{value}</span>
        <span className={styles.statLabel}>{label}</span>
      </div>
    </div>
  );
}

export default function ExerciseDetail() {
  const { exerciseName } = useParams<{ exerciseName: string }>();
  const navigate = useNavigate();
  const decodedName = exerciseName ? decodeURIComponent(exerciseName) : '';

  const [progressData, setProgressData] = useState<GroupedProgressResponse | null>(null);
  const [prData, setPrData] = useState<PersonalRecordResponse[]>([]);
  const [plateauResult, setPlateauResult] = useState<PlateauResult | null>(null);
  const [plateauDismissed, setPlateauDismissed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>('all');

  useEffect(() => {
    if (!decodedName) return;

    async function fetchData() {
      setLoading(true);
      setError(null);

      try {
        // Fetch progress, PRs, and history in parallel
        const [grouped, prs, history] = await Promise.all([
          getGroupedProgress(decodedName),
          getExercisePRs(decodedName).catch(() => []), // PRs are optional, don't fail if missing
          getExerciseHistory(decodedName, 100).catch(() => []), // History for plateau detection
        ]);
        setProgressData(grouped);
        setPrData(prs);

        // Detect plateau for resistance exercises
        if (grouped.exerciseType === 'resistance' && history.length > 0) {
          const plateau = detectPlateau(history);
          setPlateauResult(plateau);
        }
      } catch (err) {
        console.error('Failed to fetch exercise data:', err);
        setError('Failed to load exercise data. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [decodedName]);

  const stats = useMemo(() => calculateStats(progressData), [progressData]);
  const allChartData = useMemo(() => transformForChart(progressData), [progressData]);
  const chartData = useMemo(
    () => filterByTimeRange(allChartData, timeRange),
    [allChartData, timeRange]
  );
  const lineKeys = useMemo(() => {
    if (!progressData) return [];
    return Object.keys(progressData.groups).map(key => ({
      key,
      label: getLineLabel(key),
    }));
  }, [progressData]);

  // Filter current PRs (ones still held)
  const currentPRs = useMemo(() => {
    return prData.filter(pr => pr.isCurrent);
  }, [prData]);

  // Build PR markers for chart - match PRs to chart data points by date
  const prMarkers = useMemo(() => {
    if (!prData.length || !chartData.length) return [];

    const markers: Array<{
      x: string; // date label
      y: number; // value
      prType: string;
      fullDate: string;
    }> = [];

    for (const pr of prData) {
      // Find corresponding chart point
      const prDate = new Date(pr.achievedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });

      // Find the chart data point that matches this PR date
      const matchingPoint = chartData.find(point => point.date === prDate);

      if (matchingPoint) {
        // Determine the Y value based on the PR type
        const yValue = pr.weight || pr.value || 0;
        if (yValue > 0) {
          markers.push({
            x: prDate,
            y: yValue,
            prType: pr.prType,
            fullDate: pr.achievedAt,
          });
        }
      }
    }

    return markers;
  }, [prData, chartData]);

  const exerciseType = progressData?.exerciseType || 'resistance';

  // Loading state
  if (loading) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <button className={styles.backButton} onClick={() => navigate('/exercises')}>
            <ChevronLeft size={20} />
          </button>
          <div className={styles.headerContent}>
            <div className={styles.skeletonTitle} />
          </div>
        </header>
        <main className={styles.content}>
          <div className={styles.statsGrid}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} className={styles.statCardSkeleton} />
            ))}
          </div>
          <div className={styles.chartSection}>
            <div className={styles.chartSkeleton} />
          </div>
        </main>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <button className={styles.backButton} onClick={() => navigate('/exercises')}>
            <ChevronLeft size={20} />
          </button>
          <h1 className={styles.title}>{decodedName}</h1>
        </header>
        <main className={styles.content}>
          <div className={styles.errorState}>
            <p>{error}</p>
            <button
              className={styles.retryButton}
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Check if we have any data
  const hasData = progressData && Object.keys(progressData.groups).length > 0;

  // Empty state (no progress data)
  if (!hasData) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <button className={styles.backButton} onClick={() => navigate('/exercises')}>
            <ChevronLeft size={20} />
          </button>
          <div className={styles.headerContent}>
            <h1 className={styles.title}>{decodedName}</h1>
            <span className={`${styles.typeBadge} ${styles.typeResistance}`}>
              {getExerciseTypeLabel(progressData?.exerciseType || 'resistance')}
            </span>
          </div>
        </header>
        <main className={styles.content}>
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <BarChart3 size={48} />
            </div>
            <h2>No progress data yet</h2>
            <p>Start logging sessions to track your progress on this exercise.</p>
            <button
              className={styles.ctaButton}
              onClick={() => navigate('/session')}
            >
              Log a Session
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Main content
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button className={styles.backButton} onClick={() => navigate('/exercises')}>
          <ChevronLeft size={20} />
        </button>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>{decodedName}</h1>
          <span className={`${styles.typeBadge} ${styles[`type${exerciseType.charAt(0).toUpperCase() + exerciseType.slice(1)}`]}`}>
            {getExerciseTypeLabel(exerciseType)}
          </span>
        </div>
      </header>

      <main className={styles.content}>
        {/* Stats Grid - varies by exercise type */}
        <section className={styles.statsGrid}>
          <StatCard
            icon={<Activity size={20} />}
            colorClass={styles.statIconBlue}
            value={stats.totalSessions}
            label="Sessions"
          />

          {exerciseType === 'cardio' ? (
            <>
              <StatCard
                icon={<MapPin size={20} />}
                colorClass={styles.statIconGreen}
                value={<>{stats.totalDistance.toFixed(1)}<span className={styles.statUnit}> {stats.distanceUnit}</span></>}
                label="Total Distance"
              />
              <StatCard
                icon={<Trophy size={20} />}
                colorClass={styles.statIconAmber}
                value={<>{formatPace(stats.bestPace)}<span className={styles.statUnit}>/{stats.distanceUnit}</span></>}
                label="Best Pace"
              />
            </>
          ) : exerciseType === 'timed' ? (
            <>
              <StatCard
                icon={<Timer size={20} />}
                colorClass={styles.statIconGreen}
                value={formatDuration(stats.totalDuration)}
                label="Total Time"
              />
              <StatCard
                icon={<Trophy size={20} />}
                colorClass={styles.statIconAmber}
                value={formatDuration(stats.bestDuration)}
                label="Best Duration"
              />
            </>
          ) : (
            <>
              <StatCard
                icon={<TrendingUp size={20} />}
                colorClass={styles.statIconGreen}
                value={<>{formatLargeNumber(stats.totalVolume)}<span className={styles.statUnit}> {stats.bestWeightUnit}</span></>}
                label="Total Volume"
              />
              <StatCard
                icon={<Trophy size={20} />}
                colorClass={styles.statIconAmber}
                value={
                  <>
                    {stats.bestWeight}
                    <span className={styles.statUnit}> {stats.bestWeightUnit}</span>
                    {stats.bestWeightReps && (
                      <span className={styles.statReps}> × {stats.bestWeightReps}</span>
                    )}
                  </>
                }
                label="Best Weight"
              />
            </>
          )}

          <StatCard
            icon={<Flame size={20} />}
            colorClass={styles.statIconRed}
            value={<>{stats.currentStreak}<span className={styles.statUnit}> wk{stats.currentStreak !== 1 ? 's' : ''}</span></>}
            label="Streak"
          />
        </section>

        {/* Plateau Breaker Alert */}
        {plateauResult?.isPlateaued && !plateauDismissed && (
          <section className={styles.plateauSection}>
            <PlateauBreaker
              result={plateauResult}
              exerciseName={decodedName}
              onDismiss={() => setPlateauDismissed(true)}
            />
          </section>
        )}

        {/* Personal Records Section */}
        {currentPRs.length > 0 && (
          <section className={styles.prSection}>
            <div className={styles.prHeader}>
              <Award size={18} className={styles.prIcon} />
              <h2 className={styles.prTitle}>Personal Records</h2>
            </div>
            <div className={styles.prGrid}>
              {currentPRs.map(pr => (
                <div key={pr.id} className={styles.prCard}>
                  <div className={styles.prBadge}>
                    <Trophy size={14} />
                  </div>
                  <div className={styles.prInfo}>
                    <span className={styles.prValue}>
                      {pr.weight ? `${pr.weight} ${pr.weightUnit || 'lbs'}` : `${pr.value} ${pr.valueUnit || ''}`}
                      {pr.reps && pr.reps > 1 && <span className={styles.prReps}> × {pr.reps}</span>}
                    </span>
                    <span className={styles.prType}>{getPRTypeLabel(pr.prType)}</span>
                  </div>
                  <span className={styles.prDate}>
                    {new Date(pr.achievedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Progress Chart */}
        {allChartData.length > 0 && lineKeys.length > 0 && (
          <section className={styles.chartSection}>
            <div className={styles.chartHeader}>
              <div>
                <h2 className={styles.chartTitle}>
                  {exerciseType === 'cardio' || exerciseType === 'timed'
                    ? 'Duration Over Time'
                    : 'Weight Progress'}
                </h2>
                {exerciseType === 'cardio' && (
                  <p className={styles.chartSubtitle}>
                    Lower duration = faster pace. Grouped by distance.
                  </p>
                )}
              </div>

              {/* Time Range Filter */}
              <div className={styles.timeRangeFilter}>
                {TIME_RANGE_OPTIONS.map(option => (
                  <button
                    key={option.value}
                    onClick={() => setTimeRange(option.value)}
                    className={`${styles.timeRangeButton} ${
                      timeRange === option.value ? styles.timeRangeActive : ''
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className={styles.chartLegend}>
              {lineKeys.map((line, index) => (
                <div key={line.key} className={styles.legendItem}>
                  <span
                    className={styles.legendDot}
                    style={{ backgroundColor: LINE_COLORS[index % LINE_COLORS.length] }}
                  />
                  <span className={styles.legendLabel}>{line.label}</span>
                </div>
              ))}
              {prMarkers.length > 0 && (
                <div className={styles.legendItem}>
                  <span className={`${styles.legendDot} ${styles.legendDotPR}`} />
                  <span className={styles.legendLabel}>PR</span>
                </div>
              )}
            </div>

            {/* Chart or empty filtered message */}
            {chartData.length > 0 ? (
              <div className={styles.chartContainer}>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12, fill: 'var(--gray-500)' }}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--gray-200)' }}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: 'var(--gray-500)' }}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--gray-200)' }}
                      domain={['auto', 'auto']}
                      tickFormatter={(value) =>
                        exerciseType === 'cardio' || exerciseType === 'timed'
                          ? formatChartDuration(value)
                          : `${value}`
                      }
                      width={exerciseType === 'cardio' || exerciseType === 'timed' ? 55 : 45}
                      label={
                        exerciseType === 'cardio' || exerciseType === 'timed'
                          ? undefined
                          : {
                              value: stats.bestWeightUnit,
                              angle: -90,
                              position: 'insideLeft',
                              style: { fontSize: 11, fill: 'var(--gray-400)' },
                            }
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid var(--gray-200)',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        padding: '8px 12px',
                      }}
                      labelStyle={{ fontWeight: 600, marginBottom: '4px', color: 'var(--gray-900)' }}
                      formatter={(value, name) => {
                        if (typeof value !== 'number') return [String(value), name];
                        if (exerciseType === 'cardio' || exerciseType === 'timed') {
                          return [formatChartDuration(value), name];
                        }
                        return [`${value} ${stats.bestWeightUnit}`, name];
                      }}
                      labelFormatter={(label) => label}
                    />
                    {lineKeys.map((line, index) => (
                      <Line
                        key={line.key}
                        type="monotone"
                        dataKey={line.label}
                        stroke={LINE_COLORS[index % LINE_COLORS.length]}
                        strokeWidth={2}
                        dot={{ r: 4, fill: LINE_COLORS[index % LINE_COLORS.length] }}
                        activeDot={{ r: 6 }}
                        connectNulls
                      />
                    ))}
                    {/* PR Markers */}
                    {prMarkers.map((marker, index) => (
                      <ReferenceDot
                        key={`pr-${index}`}
                        x={marker.x}
                        y={marker.y}
                        r={8}
                        fill="#F59E0B"
                        stroke="#ffffff"
                        strokeWidth={2}
                        ifOverflow="extendDomain"
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className={styles.noChartData}>
                <p>No data in the selected time range.</p>
                <button
                  onClick={() => setTimeRange('all')}
                  className={styles.showAllButton}
                >
                  Show All Data
                </button>
              </div>
            )}
          </section>
        )}

        {/* No chart data message - shown when we have progress data but no chart-worthy data at all */}
        {allChartData.length === 0 && lineKeys.length === 0 && hasData && (
          <section className={styles.chartSection}>
            <h2 className={styles.chartTitle}>Progress Over Time</h2>
            <div className={styles.noChartData}>
              <p>No weight progression data to display yet.</p>
              <p className={styles.noChartHint}>
                Log sets with weights to see your progress charted over time.
              </p>
            </div>
          </section>
        )}

        {/* Session History List */}
        {hasData && (
          <SessionHistoryList
            progressData={progressData}
            exerciseType={exerciseType}
          />
        )}
      </main>
    </div>
  );
}
