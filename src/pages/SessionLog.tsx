import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import styles from '../styles/SessionLog.module.css';
import {
  startSessionLog,
  completeSessionLog,
  logSet,
  type SessionLogResponse,
  type LogSetRequest,
  type CompleteSessionLogRequest,
} from '../lib/sessionTracking';
import { getProgram, type ProgramDetailResponse, type SessionResponse, type ExerciseResponse } from '../lib/programBuilder';
import { feelingRatings } from '../schema/WorkoutSchema';
import type { FeelingRating } from '../lib/sessionTracking';

interface ExerciseLog {
  exerciseId: number;
  exerciseName: string;
  exerciseType: string;
  weight?: number;
  weightUnit: string;
  reps?: number;
  feelingRating?: FeelingRating;
  notes?: string;
  completed: boolean;
}

/**
 * Post-session logging page.
 * Users log how their session went after returning home - not real-time tracking.
 */
export default function SessionLog() {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // State
  const [sessionLog, setSessionLog] = useState<SessionLogResponse | null>(null);
  const [, setProgram] = useState<ProgramDetailResponse | null>(null);
  const [templateSession, setTemplateSession] = useState<SessionResponse | null>(null);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [overallRating, setOverallRating] = useState<number | null>(null);
  const [overallNotes, setOverallNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load session template and create session
  useEffect(() => {
    async function init() {
      setLoading(true);
      setError(null);

      try {
        const programId = searchParams.get('programId');
        const sessionTemplateId = searchParams.get('sessionId');
        const name = searchParams.get('name');

        // Load template if provided
        if (programId) {
          const programData = await getProgram(parseInt(programId, 10));
          setProgram(programData);
          if (sessionTemplateId) {
            const session = programData.weeks
              .flatMap(w => w.sessions)
              .find(w => w.id === parseInt(sessionTemplateId, 10));
            setTemplateSession(session || null);

            // Initialize exercise logs from template
            if (session) {
              setExerciseLogs(session.exercises.map(ex => ({
                exerciseId: ex.id,
                exerciseName: ex.name,
                exerciseType: ex.exerciseType,
                weight: ex.weight ?? undefined,
                weightUnit: ex.weightUnit || 'lbs',
                reps: ex.resistanceFields?.reps ?? undefined,
                completed: false,
              })));
            }
          }
        }

        // Create session
        const newSession = await startSessionLog({
          programId: programId ? parseInt(programId, 10) : undefined,
          sessionId: sessionTemplateId ? parseInt(sessionTemplateId, 10) : undefined,
          name: name || undefined,
        });
        setSessionLog(newSession);

        // Update URL
        navigate(`/log/${newSession.id}`, { replace: true });
      } catch {
        setError('Failed to load session. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    if (!sessionId) {
      init();
    }
  }, [sessionId, searchParams, navigate]);

  // Update an exercise log
  const updateExerciseLog = useCallback((index: number, updates: Partial<ExerciseLog>) => {
    setExerciseLogs(prev => {
      const newLogs = [...prev];
      newLogs[index] = { ...newLogs[index], ...updates };
      return newLogs;
    });
  }, []);

  // Save session log
  const handleSave = useCallback(async () => {
    if (!sessionLog) return;

    setSaving(true);
    setError(null);

    try {
      // Log each completed exercise
      for (let i = 0; i < exerciseLogs.length; i++) {
        const log = exerciseLogs[i];
        if (log.completed) {
          const request: LogSetRequest = {
            exerciseId: log.exerciseId,
            exerciseName: log.exerciseName,
            exerciseType: log.exerciseType,
            setNumber: 1,
            orderInSession: i + 1,
            weight: log.weight,
            weightUnit: log.weightUnit,
            reps: log.reps,
            feelingRating: log.feelingRating,
            notes: log.notes,
          };
          await logSet(sessionLog.id, request);
        }
      }

      // Complete the session
      const completeRequest: CompleteSessionLogRequest = {
        overallRating: overallRating || undefined,
        notes: overallNotes || undefined,
      };
      await completeSessionLog(sessionLog.id, completeRequest);

      navigate('/history', { state: { completed: true } });
    } catch {
      setError('Failed to save session log. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [sessionLog, exerciseLogs, overallRating, overallNotes, navigate]);

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>Loading session...</p>
        </div>
      </div>
    );
  }

  if (error && !sessionLog) {
    return (
      <div className={styles.container}>
        <div className={styles.errorState}>
          <h2>Unable to Load Session</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/dashboard')} className={styles.backButton}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const sessionName = templateSession?.name || 'Session';
  const completedCount = exerciseLogs.filter(e => e.completed).length;

  return (
    <div className={styles.container}>
      {/* Header */}
      <header className={styles.header}>
        <button
          onClick={() => navigate('/dashboard')}
          className={styles.backButton}
          aria-label="Back to dashboard"
        >
          ←
        </button>
        <div className={styles.headerInfo}>
          <h1 className={styles.title}>Log Session</h1>
          <p className={styles.subtitle}>{sessionName}</p>
        </div>
      </header>

      {/* Error banner */}
      {error && (
        <div className={styles.errorBanner}>
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      <main className={styles.main}>
        {/* Exercises */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>How did each exercise go?</h2>
          <div className={styles.exerciseList}>
            {exerciseLogs.map((log, index) => (
              <ExerciseLogCard
                key={log.exerciseId}
                log={log}
                template={templateSession?.exercises[index]}
                onChange={(updates) => updateExerciseLog(index, updates)}
              />
            ))}
          </div>
        </section>

        {/* Overall Rating */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Overall, how was the session?</h2>
          <div className={styles.ratingSection}>
            <div className={styles.ratingButtons}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(rating => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setOverallRating(rating)}
                  className={`${styles.ratingButton} ${
                    overallRating === rating ? styles.ratingActive : ''
                  } ${rating <= 3 ? styles.ratingLow : rating >= 8 ? styles.ratingHigh : ''}`}
                >
                  {rating}
                </button>
              ))}
            </div>
            {overallRating && (
              <p className={styles.ratingLabel}>
                {getRatingLabel(overallRating)}
              </p>
            )}
          </div>
        </section>

        {/* Notes */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Any notes?</h2>
          <textarea
            value={overallNotes}
            onChange={(e) => setOverallNotes(e.target.value)}
            className={styles.notesTextarea}
            placeholder="How you felt, what went well, what to improve..."
            rows={4}
          />
        </section>
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInfo}>
          <span className={styles.completedCount}>
            {completedCount} of {exerciseLogs.length} exercises logged
          </span>
        </div>
        <button
          onClick={handleSave}
          className={styles.saveButton}
          disabled={saving || completedCount === 0}
        >
          {saving ? 'Saving...' : 'Save Session Log'}
        </button>
      </footer>
    </div>
  );
}

interface ExerciseLogCardProps {
  log: ExerciseLog;
  template?: ExerciseResponse;
  onChange: (updates: Partial<ExerciseLog>) => void;
}

function ExerciseLogCard({ log, template, onChange }: ExerciseLogCardProps) {
  const targetText = template ? formatTarget(template) : null;

  return (
    <div className={`${styles.exerciseCard} ${log.completed ? styles.exerciseCompleted : ''}`}>
      <div className={styles.exerciseHeader}>
        <label className={styles.exerciseCheckbox}>
          <input
            type="checkbox"
            checked={log.completed}
            onChange={(e) => onChange({ completed: e.target.checked })}
          />
          <span className={styles.checkmark} />
        </label>
        <div className={styles.exerciseInfo}>
          <h3 className={styles.exerciseName}>{log.exerciseName}</h3>
          {targetText && <p className={styles.exerciseTarget}>Target: {targetText}</p>}
        </div>
      </div>

      {log.completed && (
        <div className={styles.exerciseDetails}>
          {/* What you did */}
          <div className={styles.performanceRow}>
            <div className={styles.performanceField}>
              <label>Weight</label>
              <div className={styles.inputGroup}>
                <input
                  type="number"
                  value={log.weight || ''}
                  onChange={(e) => onChange({ weight: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="0"
                />
                <select
                  value={log.weightUnit}
                  onChange={(e) => onChange({ weightUnit: e.target.value })}
                >
                  <option value="lbs">lbs</option>
                  <option value="kg">kg</option>
                </select>
              </div>
            </div>
            <div className={styles.performanceField}>
              <label>Reps</label>
              <input
                type="number"
                value={log.reps || ''}
                onChange={(e) => onChange({ reps: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="0"
              />
            </div>
          </div>

          {/* How it felt */}
          <div className={styles.feelingRow}>
            <label>How did it feel?</label>
            <div className={styles.feelingButtons}>
              {feelingRatings.map(rating => (
                <button
                  key={rating.value}
                  type="button"
                  onClick={() => onChange({
                    feelingRating: log.feelingRating === rating.value ? undefined : rating.value as FeelingRating
                  })}
                  className={`${styles.feelingButton} ${
                    log.feelingRating === rating.value ? styles.feelingActive : ''
                  }`}
                  style={{ '--feeling-color': rating.color } as React.CSSProperties}
                >
                  {rating.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className={styles.notesRow}>
            <input
              type="text"
              value={log.notes || ''}
              onChange={(e) => onChange({ notes: e.target.value })}
              placeholder="Any notes about this exercise..."
              className={styles.exerciseNotes}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function formatTarget(exercise: ExerciseResponse): string {
  if (exercise.exerciseType === 'resistance' && exercise.resistanceFields) {
    const parts = [];
    if (exercise.resistanceFields.sets && exercise.resistanceFields.reps) {
      parts.push(`${exercise.resistanceFields.sets} × ${exercise.resistanceFields.reps}`);
    }
    if (exercise.weight) {
      parts.push(`@ ${exercise.weight} ${exercise.weightUnit || 'lbs'}`);
    }
    return parts.join(' ') || '';
  }
  if (exercise.exerciseType === 'cardio' && exercise.cardioFields) {
    return `${exercise.cardioFields.distance || ''} ${exercise.cardioFields.distanceUnit || 'miles'}`.trim();
  }
  if (exercise.exerciseType === 'timed' && exercise.timedFields) {
    const mins = Math.floor((exercise.timedFields.duration || 0) / 60);
    const secs = (exercise.timedFields.duration || 0) % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  return '';
}

function getRatingLabel(rating: number): string {
  const labels: Record<number, string> = {
    1: 'Terrible',
    2: 'Very Bad',
    3: 'Bad',
    4: 'Below Average',
    5: 'Average',
    6: 'Above Average',
    7: 'Good',
    8: 'Great',
    9: 'Excellent',
    10: 'Perfect!',
  };
  return labels[rating] || '';
}
