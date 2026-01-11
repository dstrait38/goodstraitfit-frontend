import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import styles from '../styles/ActiveSession.module.css';
import { type LogSetRequest, type CompleteSessionLogRequest } from '../lib/sessionTracking';
import { type ExerciseResponse, type UserExerciseResponse } from '../lib/programBuilder';
import SetLogForm from '../components/SetLogForm';
import ExerciseLogCard from '../components/ExerciseLogCard';
import CompleteSessionModal from '../components/CompleteSessionModal';
import ConfirmationModal from '../components/ConfirmationModal';
import PRCelebration from '../components/PRCelebration';
import RestTimerBar from '../components/RestTimerBar';
import ExerciseNav from '../components/ExerciseNav';
import ReadinessCheckIn, { type ReadinessResult } from '../components/ReadinessCheckIn';
import { useRestTimer } from '../hooks/useRestTimer';
import { useActiveSession } from '../hooks/useActiveSession';

/**
 * Calculate elapsed time since session start.
 */
function useElapsedTime(startedAt: string | null, pendingStartTime: string | null): string {
  const [elapsed, setElapsed] = useState('0:00');
  const effectiveStart = startedAt || pendingStartTime;

  useEffect(() => {
    if (!effectiveStart) return;

    const updateElapsed = () => {
      const start = new Date(effectiveStart).getTime();
      const now = Date.now();
      const diffSeconds = Math.floor((now - start) / 1000);
      const mins = Math.floor(diffSeconds / 60);
      const secs = diffSeconds % 60;
      setElapsed(`${mins}:${secs.toString().padStart(2, '0')}`);
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [effectiveStart]);

  return elapsed;
}

/**
 * Active session page for logging sets in real-time.
 * Can be started from a program/session template or as a freestyle session.
 *
 * Key behavior: Session is NOT created in the database until the first set is logged.
 * This prevents abandoned empty sessions.
 */
export default function ActiveSession() {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const navigate = useNavigate();

  // Core session state from custom hook
  const {
    sessionLog,
    pendingSession,
    loading,
    error,
    saving,
    setError,
    program,
    templateSession,
    existingActiveSession,
    showResumePrompt,
    handleResumeExisting,
    handleStartFresh,
    exerciseHistory,
    recentExercises,
    setsByExercise,
    handleLogSet,
    handleComplete,
    getNextSetNumber,
    displaySessionLog,
    sessionName,
    exercises,
  } = useActiveSession({ sessionId });

  // UI state - modal visibility
  const [activeExercise, setActiveExercise] = useState<ExerciseResponse | null>(null);
  const [showSetForm, setShowSetForm] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);

  // Readiness check-in state
  const [showReadinessCheck, setShowReadinessCheck] = useState(false);
  const [readinessResult, setReadinessResult] = useState<ReadinessResult | null>(null);
  const hasShownReadinessCheck = useRef(false);

  // PR celebration state
  const [prCelebration, setPrCelebration] = useState<{ exerciseName: string } | null>(null);

  // Rest timer with countdown
  const restTimer = useRestTimer({
    defaultDuration: 90,
    vibrate: true,
  });

  const elapsed = useElapsedTime(
    sessionLog?.startedAt || null,
    pendingSession?.localStartTime || null
  );

  // Show readiness check-in for new sessions
  useEffect(() => {
    if (
      !loading &&
      pendingSession &&
      !sessionLog &&
      !showResumePrompt &&
      !hasShownReadinessCheck.current
    ) {
      const timeout = setTimeout(() => {
        setShowReadinessCheck(true);
        hasShownReadinessCheck.current = true;
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [loading, pendingSession, sessionLog, showResumePrompt]);

  // Prepare exercise nav items
  const exerciseNavItems = useMemo(() => {
    if (!templateSession?.exercises) return [];
    return templateSession.exercises.map(exercise => ({
      id: exercise.id,
      name: exercise.name,
      setsCompleted: (setsByExercise.get(exercise.name) || []).length,
      setsTarget: exercise.resistanceFields?.sets,
    }));
  }, [templateSession?.exercises, setsByExercise]);

  // Format rest time for stats bar
  const formatRestTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle readiness check completion
  const handleReadinessComplete = useCallback((result: ReadinessResult) => {
    setReadinessResult(result);
    setShowReadinessCheck(false);
  }, []);

  // Handle readiness check skip
  const handleReadinessSkip = useCallback(() => {
    setShowReadinessCheck(false);
  }, []);

  // Handle logging a set (wrapper to trigger PR celebration and rest timer)
  const handleLogSetWithEffects = useCallback(async (request: LogSetRequest) => {
    const result = await handleLogSet(request);
    if (result) {
      setShowSetForm(false);
      restTimer.start();
      if (result.isPR && result.exerciseName) {
        setPrCelebration({ exerciseName: result.exerciseName });
      }
    }
  }, [handleLogSet, restTimer]);

  // Handle starting a set for an exercise
  const handleStartSet = useCallback((exercise: ExerciseResponse) => {
    setActiveExercise(exercise);
    setShowSetForm(true);
  }, []);

  // Handle quick-adding a recent exercise in freestyle mode
  const handleQuickAddExercise = useCallback((userExercise: UserExerciseResponse) => {
    const exercise: ExerciseResponse = {
      id: userExercise.id,
      name: userExercise.name,
      exerciseType: userExercise.exerciseType,
      equipment: userExercise.equipment,
      orderIndex: 0,
    };
    setActiveExercise(exercise);
    setShowSetForm(true);
  }, []);

  // Handle complete wrapper
  const handleCompleteSession = useCallback(async (request: CompleteSessionLogRequest) => {
    await handleComplete(request);
  }, [handleComplete]);

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>Starting session...</p>
        </div>
      </div>
    );
  }

  // Show resume prompt if there's an existing active session
  if (showResumePrompt && existingActiveSession) {
    return (
      <div className={styles.container}>
        <div className={styles.resumePrompt}>
          <h2>Session In Progress</h2>
          <p>
            You have an active session from earlier:
            <strong> {existingActiveSession.name || 'Workout'}</strong>
            {' '}with {existingActiveSession.totalSets} sets logged.
          </p>
          <div className={styles.resumeActions}>
            <button
              onClick={handleResumeExisting}
              className={styles.resumeButton}
            >
              Resume Session
            </button>
            <button
              onClick={handleStartFresh}
              className={styles.startFreshButton}
            >
              Start New Session
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (error && !sessionLog && !pendingSession) {
    return (
      <div className={styles.container}>
        <div className={styles.errorState}>
          <h2>Unable to Start Session</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/dashboard')} className={styles.backButton}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Need either a real session or a pending session to render
  if (!sessionLog && !pendingSession) {
    return null;
  }

  return (
    <div className={styles.container}>
      {/* Header with timer and complete button */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            onClick={() => {
              if (displaySessionLog.sets.length > 0) {
                setShowExitConfirm(true);
              } else {
                navigate('/dashboard');
              }
            }}
            className={styles.backButton}
            aria-label="Back to dashboard"
          >
            ←
          </button>
          <div className={styles.workoutInfo}>
            <h1 className={styles.workoutName}>{sessionName}</h1>
            {program && <span className={styles.routineName}>{program.name}</span>}
          </div>
        </div>
        <div className={styles.headerRight}>
          <div className={styles.timer}>
            <span className={styles.timerLabel}>Duration</span>
            <span className={styles.timerValue}>{elapsed}</span>
          </div>
          <button
            onClick={() => setShowFinishConfirm(true)}
            className={styles.completeButton}
            disabled={displaySessionLog.sets.length === 0}
          >
            Finish
          </button>
        </div>
      </header>

      {/* Stats bar */}
      <div className={styles.statsBar}>
        <div className={styles.stat}>
          <span className={styles.statValue}>{displaySessionLog.totalSets}</span>
          <span className={styles.statLabel}>Sets</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>{displaySessionLog.exercisesCompleted}</span>
          <span className={styles.statLabel}>Exercises</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>
            {displaySessionLog.totalVolume > 1000
              ? `${(displaySessionLog.totalVolume / 1000).toFixed(1)}k`
              : displaySessionLog.totalVolume}
          </span>
          <span className={styles.statLabel}>Volume</span>
        </div>
        {restTimer.isRunning && (
          <div className={`${styles.stat} ${styles.restStat}`}>
            <span className={styles.statValue}>{formatRestTime(restTimer.secondsRemaining)}</span>
            <span className={styles.statLabel}>Rest</span>
          </div>
        )}
        {readinessResult && (
          <div className={`${styles.stat} ${styles.readinessStat} ${styles[`readiness${readinessResult.level.charAt(0).toUpperCase() + readinessResult.level.slice(1)}`]}`}>
            <span className={styles.statValue}>{readinessResult.score}</span>
            <span className={styles.statLabel}>Ready</span>
          </div>
        )}
      </div>

      {/* Error toast */}
      {error && (
        <div className={styles.errorToast}>
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Exercise list */}
      <main className={styles.main}>
        {exercises.length > 0 ? (
          <div className={styles.exerciseList}>
            {exercises.map((exercise, index) => (
              <ExerciseLogCard
                key={exercise.id}
                exercise={exercise}
                sets={setsByExercise.get(exercise.name) || []}
                orderIndex={index + 1}
                onLogSet={() => handleStartSet(exercise)}
                lastSessionSets={exerciseHistory.get(exercise.name)}
              />
            ))}
          </div>
        ) : (
          <div className={styles.freestyleMode}>
            <h2>Freestyle Session</h2>
            <p>Add exercises as you go or pick from your recent exercises below.</p>

            {/* Recent exercises quick-add */}
            {recentExercises.length > 0 && (
              <div className={styles.recentExercises}>
                <span className={styles.recentLabel}>Recent:</span>
                <div className={styles.recentChips}>
                  {recentExercises.map(exercise => (
                    <button
                      key={exercise.id}
                      onClick={() => handleQuickAddExercise(exercise)}
                      className={styles.recentChip}
                    >
                      {exercise.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick add button for freestyle or additional exercises */}
        <button
          onClick={() => {
            setActiveExercise(null);
            setShowSetForm(true);
          }}
          className={styles.addExerciseButton}
        >
          + Add Exercise
        </button>
      </main>

      {/* Exercise navigation - horizontal scroll at bottom */}
      {exerciseNavItems.length > 0 && (
        <ExerciseNav
          exercises={exerciseNavItems}
          activeExerciseId={activeExercise?.id ?? null}
          onSelectExercise={(exerciseId) => {
            const exercise = exercises.find(e => e.id === exerciseId);
            if (exercise) {
              handleStartSet(exercise);
            }
          }}
        />
      )}

      {/* Set logging form modal */}
      {showSetForm && (
        <SetLogForm
          exercise={activeExercise}
          setNumber={activeExercise ? getNextSetNumber(activeExercise.name) : 1}
          orderInSession={exercises.findIndex(e => e.id === activeExercise?.id) + 1 || displaySessionLog.sets.length + 1}
          onSubmit={handleLogSetWithEffects}
          onCancel={() => {
            setShowSetForm(false);
            setActiveExercise(null);
          }}
          saving={saving}
        />
      )}

      {/* Complete session modal - only show when we have a real session */}
      {showCompleteModal && sessionLog && (
        <CompleteSessionModal
          sessionLog={sessionLog}
          onComplete={handleCompleteSession}
          onCancel={() => setShowCompleteModal(false)}
          saving={saving}
        />
      )}

      {/* Exit confirmation modal */}
      <ConfirmationModal
        isOpen={showExitConfirm}
        title="Exit Workout?"
        message="Your progress is saved. You can resume this workout from your history."
        confirmLabel="Exit"
        cancelLabel="Keep Going"
        onConfirm={() => {
          setShowExitConfirm(false);
          navigate('/dashboard');
        }}
        onCancel={() => setShowExitConfirm(false)}
      />

      {/* Finish confirmation modal */}
      <ConfirmationModal
        isOpen={showFinishConfirm}
        title="Finish Workout?"
        message={`Complete this session with ${displaySessionLog.totalSets} sets logged?`}
        confirmLabel="Finish"
        cancelLabel="Not Yet"
        onConfirm={() => {
          setShowFinishConfirm(false);
          setShowCompleteModal(true);
        }}
        onCancel={() => setShowFinishConfirm(false)}
      />

      {/* Rest Timer Bar - sticky at bottom */}
      {(restTimer.isRunning || restTimer.secondsRemaining > 0) && (
        <RestTimerBar
          isRunning={restTimer.isRunning}
          secondsRemaining={restTimer.secondsRemaining}
          progress={restTimer.progress}
          onPause={restTimer.pause}
          onResume={restTimer.resume}
          onSkip={restTimer.skip}
          onAdjust={(seconds) => {
            const newDuration = restTimer.secondsRemaining + seconds;
            if (newDuration > 0) {
              restTimer.setDuration(newDuration);
              restTimer.start(newDuration);
            }
          }}
        />
      )}

      {/* PR Celebration */}
      {prCelebration && (
        <PRCelebration
          exerciseName={prCelebration.exerciseName}
          onComplete={() => setPrCelebration(null)}
        />
      )}

      {/* Readiness Check-In */}
      {showReadinessCheck && (
        <ReadinessCheckIn
          onComplete={handleReadinessComplete}
          onSkip={handleReadinessSkip}
        />
      )}
    </div>
  );
}
