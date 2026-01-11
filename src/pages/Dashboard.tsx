import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { Calendar, Target, TrendingUp, Dumbbell } from 'lucide-react';
import styles from '../styles/Dashboard.module.css';
import { getActiveProgram } from '../lib/programs';
import { getSessionLogs, type SessionLogResponse } from '../lib/sessionTracking';
import type { ProgramDetailResponse, SessionResponse, WeekResponse } from '../lib/programBuilder';
import CreateProgramModal from '../components/CreateProgramModal';
import { useAuth } from '../context/AuthContext';
import {
  Greeting,
  TodayWorkoutCard,
  QuickActions,
  WeeklyGoalCard,
  ProgramProgressCard,
  RecentWorkoutsCard,
  MotivationalNudge,
} from '../components/dashboard';
import type { RecentWorkout } from '../components/dashboard';

/**
 * Convert SessionLogResponse to RecentWorkout format for display.
 * Only returns completed workouts with at least one set.
 */
function convertToRecentWorkouts(sessions: SessionLogResponse[]): RecentWorkout[] {
  return sessions
    .filter(session => session.completedAt && session.totalSets > 0)
    .map(session => ({
      id: session.id,
      name: session.name || 'Workout',
      completedAt: new Date(session.completedAt!),
      durationMinutes: session.durationSeconds
        ? Math.round(session.durationSeconds / 60)
        : 0,
    }));
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Get the start of the current week (Monday at midnight).
 */
function getStartOfWeek(): Date {
  const now = new Date();
  const jsDay = now.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

/**
 * Get day indices (0=Monday) for all completed sessions this week.
 */
function getCompletedDaysThisWeek(sessions: SessionLogResponse[]): number[] {
  const weekStart = getStartOfWeek();
  const completedDays = new Set<number>();

  sessions.forEach(session => {
    if (!session.completedAt) return;

    const completedDate = new Date(session.completedAt);
    if (completedDate >= weekStart) {
      const jsDay = completedDate.getDay();
      const dayIndex = jsDay === 0 ? 6 : jsDay - 1;
      completedDays.add(dayIndex);
    }
  });

  return Array.from(completedDays);
}

/**
 * Add days to a date
 */
function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Convert JavaScript's day index (0=Sunday) to our format (0=Monday)
 */
function getTodayIndex(): number {
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

/**
 * Calculate which week of the program we're currently in based on start date and week durations.
 * Returns the current week, or null if today is outside the program's date range.
 */
function getCurrentWeek(program: ProgramDetailResponse): { week: WeekResponse; status: 'active' } | { week: null; status: 'not_started' | 'ended'; date?: string } {
  // No weeks → return empty state
  if (!program.weeks.length) {
    return { week: null, status: 'ended' };
  }

  // Single week or no start date → always show first week
  if (program.weeks.length <= 1 || !program.startDate) {
    return { week: program.weeks[0], status: 'active' };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startDate = new Date(program.startDate);
  startDate.setHours(0, 0, 0, 0);
  const sortedWeeks = [...program.weeks].sort((a, b) => a.orderIndex - b.orderIndex);

  // Calculate total program duration in days
  const totalDays = sortedWeeks.reduce((sum, w) => sum + (w.durationWeeks || 1) * 7, 0);

  // Before start date
  if (today < startDate) {
    return { week: null, status: 'not_started', date: program.startDate };
  }

  // Calculate days since start
  const daysSinceStart = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

  // If program repeats, find effective day within cycle
  let effectiveDaysSinceStart = daysSinceStart;
  if (program.repeats) {
    effectiveDaysSinceStart = daysSinceStart % totalDays;
  } else if (daysSinceStart >= totalDays) {
    // Program ended and doesn't repeat
    const endDate = addDays(startDate, totalDays - 1);
    return { week: null, status: 'ended', date: endDate.toISOString().split('T')[0] };
  }

  // Find which week we're in based on accumulated durations
  let accumulatedDays = 0;
  for (const week of sortedWeeks) {
    const weekDuration = (week.durationWeeks || 1) * 7;
    if (effectiveDaysSinceStart < accumulatedDays + weekDuration) {
      return { week, status: 'active' };
    }
    accumulatedDays += weekDuration;
  }

  // Shouldn't reach here, but fallback to first week
  return { week: sortedWeeks[0], status: 'active' };
}

/**
 * Get all sessions scheduled for a specific day from a specific week
 */
function getSessionsForDayInWeek(
  week: WeekResponse,
  dayIndex: number
): SessionResponse[] {
  return (week.sessions || [])
    .filter(session => session.scheduledDays.includes(dayIndex))
    .sort((a, b) => a.orderIndex - b.orderIndex);
}

/**
 * Find the next session day from today within the current week (looking up to 7 days ahead)
 */
function getNextSessionInfoInWeek(
  week: WeekResponse,
  todayIndex: number
): { dayName: string; sessions: SessionResponse[] } | null {
  for (let offset = 1; offset <= 7; offset++) {
    const checkDay = (todayIndex + offset) % 7;
    const sessions = getSessionsForDayInWeek(week, checkDay);
    if (sessions.length > 0) {
      return { dayName: DAY_NAMES[checkDay], sessions };
    }
  }
  return null;
}

interface EmptyStateProps {
  onCreateProgram: () => void;
}

function EmptyState({ onCreateProgram }: EmptyStateProps) {
  return (
    <div className={styles.heroContainer}>
      <div className={styles.heroContent}>
        <div className={styles.heroIcon}>
          <Dumbbell size={48} strokeWidth={1.5} />
        </div>
        <h1 className={styles.heroHeadline}>
          Your fitness journey starts here.
        </h1>
        <p className={styles.heroSubheadline}>
          Build a personalized program that fits your schedule and goals.
          Track your progress and stay motivated every step of the way.
        </p>
        <ul className={styles.benefitsList}>
          <li><Calendar size={18} /> Customizable workout schedules</li>
          <li><Target size={18} /> Track exercises, sets, and progress</li>
          <li><TrendingUp size={18} /> Stay consistent with your training</li>
        </ul>
        <button className={styles.heroCta} onClick={onCreateProgram}>
          Create Your Program
        </button>
      </div>
    </div>
  );
}

interface TodaysSessionViewProps {
  session: SessionResponse;
  program: ProgramDetailResponse;
  currentWeek: WeekResponse;
  username: string;
  recentWorkouts: RecentWorkout[];
  allSessions: SessionLogResponse[];
}

function TodaysSessionView({ session, program, currentWeek, username, recentWorkouts, allSessions }: TodaysSessionViewProps) {
  const todayIndex = getTodayIndex();
  const completedDays = getCompletedDaysThisWeek(allSessions);

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.dashboardContent}>
        {/* Greeting Row - spans full width */}
        <div className={styles.greetingRow}>
          <Greeting
            username={username}
            sessions={allSessions}
            todaysWorkoutName={session.name}
          />
          <MotivationalNudge sessions={allSessions} />
        </div>

        {/* Left Column */}
        <div className={styles.leftColumn}>
          <TodayWorkoutCard
            session={session}
            program={program}
            currentWeek={currentWeek}
          />
          <QuickActions programId={program.id} />
        </div>

        {/* Right Column */}
        <div className={styles.rightColumn}>
          <WeeklyGoalCard
            currentWeek={currentWeek}
            todayIndex={todayIndex}
            completedDays={completedDays}
          />
          <ProgramProgressCard
            program={program}
            currentWeek={currentWeek}
          />
          <RecentWorkoutsCard workouts={recentWorkouts} />
        </div>
      </div>
    </div>
  );
}

interface MultipleTodaysSessionsViewProps {
  sessions: SessionResponse[];
  program: ProgramDetailResponse;
  currentWeek: WeekResponse;
  username: string;
  recentWorkouts: RecentWorkout[];
  allSessions: SessionLogResponse[];
}

function MultipleTodaysSessionsView({ sessions, program, currentWeek, username, recentWorkouts, allSessions }: MultipleTodaysSessionsViewProps) {
  const todayIndex = getTodayIndex();
  const completedDays = getCompletedDaysThisWeek(allSessions);
  // Use first session name for greeting
  const firstSessionName = sessions.length > 0 ? sessions[0].name : null;

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.dashboardContent}>
        {/* Greeting Row - spans full width */}
        <div className={styles.greetingRow}>
          <Greeting
            username={username}
            sessions={allSessions}
            todaysWorkoutName={firstSessionName}
          />
          <MotivationalNudge sessions={allSessions} />
        </div>

        {/* Left Column */}
        <div className={styles.leftColumn}>
          {/* Show multiple session cards */}
          {sessions.map((session) => (
            <TodayWorkoutCard
              key={session.id}
              session={session}
              program={program}
              currentWeek={currentWeek}
            />
          ))}
          <QuickActions programId={program.id} />
        </div>

        {/* Right Column */}
        <div className={styles.rightColumn}>
          <WeeklyGoalCard
            currentWeek={currentWeek}
            todayIndex={todayIndex}
            completedDays={completedDays}
          />
          <ProgramProgressCard
            program={program}
            currentWeek={currentWeek}
          />
          <RecentWorkoutsCard workouts={recentWorkouts} />
        </div>
      </div>
    </div>
  );
}

interface RestDayViewProps {
  program: ProgramDetailResponse;
  currentWeek: WeekResponse;
  nextSessionInfo: { dayName: string; sessions: SessionResponse[] } | null;
  username: string;
  recentWorkouts: RecentWorkout[];
  allSessions: SessionLogResponse[];
}

function RestDayView({ program, currentWeek, nextSessionInfo, username, recentWorkouts, allSessions }: RestDayViewProps) {
  const navigate = useNavigate();
  const todayIndex = getTodayIndex();
  const completedDays = getCompletedDaysThisWeek(allSessions);

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.dashboardContent}>
        {/* Greeting Row - spans full width */}
        <div className={styles.greetingRow}>
          <Greeting
            username={username}
            sessions={allSessions}
          />
          <MotivationalNudge sessions={allSessions} />
        </div>

        {/* Left Column */}
        <div className={styles.leftColumn}>
          {/* Rest day card */}
          <div className={styles.restDayCard}>
            <div className={styles.restDayCardIcon} aria-hidden="true">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="30" stroke="var(--brand-blue)" strokeWidth="4" fill="none" opacity="0.2"/>
                <path d="M24 32L29 37L42 24" stroke="var(--brand-blue)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <h2 className={styles.restDayCardTitle}>Rest Day</h2>
            <p className={styles.restDayCardMessage}>
              Recovery is just as important as training.
              Take it easy today and come back stronger.
            </p>

            {nextSessionInfo && (
              <div className={styles.nextWorkoutPreviewInline}>
                <span className={styles.nextWorkoutLabelSmall}>Next session</span>
                <span className={styles.nextWorkoutDaySmall}>{nextSessionInfo.dayName}</span>
                <span className={styles.nextWorkoutNamesSmall}>
                  {nextSessionInfo.sessions.map(w => w.name).join(', ')}
                </span>
              </div>
            )}

            <div className={styles.restDayCardActions}>
              <button
                className={styles.freestyleBtn}
                onClick={() => navigate('/log')}
              >
                Log Freestyle Session
              </button>
              <button
                className={styles.viewProgramBtn}
                onClick={() => navigate(`/program/${program.id}/edit`)}
              >
                View Full Program
              </button>
            </div>
          </div>

          <QuickActions programId={program.id} />
        </div>

        {/* Right Column */}
        <div className={styles.rightColumn}>
          <WeeklyGoalCard
            currentWeek={currentWeek}
            todayIndex={todayIndex}
            completedDays={completedDays}
          />
          <ProgramProgressCard
            program={program}
            currentWeek={currentWeek}
          />
          <RecentWorkoutsCard workouts={recentWorkouts} />
        </div>
      </div>
    </div>
  );
}

interface ProgramNotStartedViewProps {
  program: ProgramDetailResponse;
  startDate: string;
}

function ProgramNotStartedView({ program, startDate }: ProgramNotStartedViewProps) {
  const navigate = useNavigate();
  const formattedDate = new Date(startDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className={styles.fullScreenContainer}>
      <div className={styles.fullScreenContent}>
        <div className={styles.fullScreenIcon} aria-hidden="true">
          <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
            <circle cx="40" cy="40" r="38" stroke="var(--brand-blue)" strokeWidth="4" fill="none" opacity="0.2"/>
            <path d="M30 40L37 47L52 32" stroke="var(--brand-blue)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h1 className={styles.fullScreenHeadline}>Get Ready!</h1>
        <p className={styles.fullScreenMessage}>
          Your program begins on <strong>{formattedDate}</strong>.
          Use this time to prepare and rest up for the journey ahead.
        </p>
        <button
          className={styles.viewProgramBtnLarge}
          onClick={() => navigate(`/program/${program.id}/edit`)}
        >
          Preview Your Program
        </button>
      </div>
    </div>
  );
}

interface ProgramEndedViewProps {
  program: ProgramDetailResponse;
  endDate: string;
}

function ProgramEndedView({ program, endDate }: ProgramEndedViewProps) {
  const navigate = useNavigate();
  const formattedDate = new Date(endDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className={styles.fullScreenContainer}>
      <div className={styles.fullScreenContent}>
        <div className={styles.fullScreenIcon} aria-hidden="true">
          <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
            <circle cx="40" cy="40" r="38" stroke="var(--brand-green)" strokeWidth="4" fill="none" opacity="0.2"/>
            <path d="M30 40L37 47L52 32" stroke="var(--brand-green)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h1 className={styles.fullScreenHeadline}>Program Complete!</h1>
        <p className={styles.fullScreenMessage}>
          You finished your program on <strong>{formattedDate}</strong>.
          Congratulations on completing your training!
        </p>
        <div className={styles.fullScreenHint}>
          <p>Want to continue? Enable "Repeat program" in your settings, or create a new program.</p>
        </div>
        <button
          className={styles.viewProgramBtnLarge}
          onClick={() => navigate(`/program/${program.id}/edit`)}
        >
          Edit Program
        </button>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.dashboardContent}>
        {/* Greeting Row - spans full width */}
        <div className={styles.greetingRow}>
          <div className={styles.skeletonGreeting}>
            <div className={`${styles.skeletonLine} ${styles.skeletonMedium}`} />
            <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
          </div>
        </div>

        <div className={styles.leftColumn}>
          <div className={styles.skeletonCard}>
            <div className={styles.skeletonCardHeader} />
            <div className={`${styles.skeletonLine} ${styles.skeletonTitle}`} />
            <div className={`${styles.skeletonLine} ${styles.skeletonText}`} />
            <div className={`${styles.skeletonLine} ${styles.skeletonText}`} />
          </div>
        </div>
        <div className={styles.rightColumn}>
          <div className={styles.skeletonSideCard} />
          <div className={styles.skeletonSideCard} />
          <div className={styles.skeletonSideCard} />
        </div>
      </div>
    </div>
  );
}

interface ErrorStateProps {
  onRetry: () => void;
}

function ErrorState({ onRetry }: ErrorStateProps) {
  return (
    <div className={styles.fullScreenContainer}>
      <div className={styles.fullScreenContent}>
        <h2 className={styles.errorHeadline}>Something went wrong</h2>
        <p className={styles.errorMessage}>
          We couldn't load your program. Please try again.
        </p>
        <button className={styles.retryButton} onClick={onRetry}>
          Try Again
        </button>
      </div>
    </div>
  );
}

/**
 * Dashboard page component accessible only to authenticated users
 * Displays today's session, rest day celebration, or motivational empty state
 */
export default function Dashboard() {
  const { user } = useAuth();
  const [activeProgram, setActiveProgram] = useState<ProgramDetailResponse | null>(null);
  const [recentWorkouts, setRecentWorkouts] = useState<RecentWorkout[]>([]);
  const [allSessions, setAllSessions] = useState<SessionLogResponse[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [fetchingProgram, setFetchingProgram] = useState(true);
  const [hasError, setHasError] = useState(false);

  const fetchProgram = useCallback(async () => {
    setFetchingProgram(true);
    setHasError(false);
    try {
      const response = await getActiveProgram();
      setActiveProgram(response.data);
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 404) {
        // No active program - this is expected, not an error
        setActiveProgram(null);
      } else {
        setHasError(true);
      }
    } finally {
      setFetchingProgram(false);
    }
  }, []);

  const fetchRecentWorkouts = useCallback(async () => {
    try {
      const sessions = await getSessionLogs(50, 0);
      setAllSessions(sessions);
      setRecentWorkouts(convertToRecentWorkouts(sessions));
    } catch {
      // Silently fail - recent workouts is not critical
      setAllSessions([]);
      setRecentWorkouts([]);
    }
  }, []);

  useEffect(() => {
    fetchProgram();
    fetchRecentWorkouts();
  }, [fetchProgram, fetchRecentWorkouts]);

  const todayIndex = getTodayIndex();
  const username = user?.username || 'there';

  // Calculate which week we're in based on start date and week durations
  const currentWeekResult = useMemo(() => {
    if (!activeProgram) return null;
    return getCurrentWeek(activeProgram);
  }, [activeProgram]);

  // Get today's sessions from the current week only
  const todaysSessions = useMemo(() => {
    if (!currentWeekResult || currentWeekResult.status !== 'active' || !currentWeekResult.week) return [];
    return getSessionsForDayInWeek(currentWeekResult.week, todayIndex);
  }, [currentWeekResult, todayIndex]);

  // Get next session info from the current week
  const nextSessionInfo = useMemo(() => {
    if (!currentWeekResult || currentWeekResult.status !== 'active' || !currentWeekResult.week) return null;
    if (todaysSessions.length > 0) return null;
    return getNextSessionInfoInWeek(currentWeekResult.week, todayIndex);
  }, [currentWeekResult, todayIndex, todaysSessions.length]);

  if (fetchingProgram) {
    return <LoadingSkeleton />;
  }

  if (hasError) {
    return <ErrorState onRetry={fetchProgram} />;
  }

  if (!activeProgram) {
    return (
      <>
        <EmptyState onCreateProgram={() => setShowCreateModal(true)} />
        <CreateProgramModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          isFirstProgram={true}
        />
      </>
    );
  }

  // Handle program not started yet
  if (currentWeekResult?.status === 'not_started' && currentWeekResult.date) {
    return <ProgramNotStartedView program={activeProgram} startDate={currentWeekResult.date} />;
  }

  // Handle program ended (no repeat)
  if (currentWeekResult?.status === 'ended' && currentWeekResult.date) {
    return <ProgramEndedView program={activeProgram} endDate={currentWeekResult.date} />;
  }

  // Get current week for active program
  const currentWeek = currentWeekResult?.week;
  if (!currentWeek) {
    return <ErrorState onRetry={fetchProgram} />;
  }

  // Rest day view
  if (todaysSessions.length === 0) {
    return (
      <RestDayView
        program={activeProgram}
        currentWeek={currentWeek}
        nextSessionInfo={nextSessionInfo}
        username={username}
        recentWorkouts={recentWorkouts}
        allSessions={allSessions}
      />
    );
  }

  // Single session view
  if (todaysSessions.length === 1) {
    return (
      <TodaysSessionView
        session={todaysSessions[0]}
        program={activeProgram}
        currentWeek={currentWeek}
        username={username}
        recentWorkouts={recentWorkouts}
        allSessions={allSessions}
      />
    );
  }

  // Multiple sessions view
  return (
    <MultipleTodaysSessionsView
      sessions={todaysSessions}
      program={activeProgram}
      currentWeek={currentWeek}
      username={username}
      recentWorkouts={recentWorkouts}
      allSessions={allSessions}
    />
  );
}
