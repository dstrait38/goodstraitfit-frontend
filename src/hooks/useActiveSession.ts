import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  startSessionLog,
  completeSessionLog,
  getSessionLog,
  getSessionLogs,
  logSet,
  getExerciseHistory,
  type SessionLogResponse,
  type SetLogResponse,
  type LogSetRequest,
  type CompleteSessionLogRequest,
} from '../lib/sessionTracking';
import {
  getProgram,
  getUserExercises,
  type ProgramDetailResponse,
  type SessionResponse,
  type UserExerciseResponse,
} from '../lib/programBuilder';

/**
 * Pending session info - stored until first set is logged.
 * This prevents creating abandoned empty sessions.
 */
export interface PendingSession {
  programId?: number;
  sessionId?: number;
  name?: string;
  localStartTime: string;
}

/**
 * Group sets by exercise name for display.
 */
function groupSetsByExercise(sets: SetLogResponse[]): Map<string, SetLogResponse[]> {
  const grouped = new Map<string, SetLogResponse[]>();
  for (const set of sets) {
    const existing = grouped.get(set.exerciseName) || [];
    existing.push(set);
    grouped.set(set.exerciseName, existing);
  }
  return grouped;
}

/**
 * Extract sets from the most recent session from exercise history.
 */
function extractLastSessionSets(history: SetLogResponse[]): SetLogResponse[] {
  if (history.length === 0) return [];

  const sorted = [...history].sort(
    (a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
  );

  const mostRecentDate = new Date(sorted[0].performedAt).toDateString();

  return sorted
    .filter(set => new Date(set.performedAt).toDateString() === mostRecentDate)
    .reverse();
}

interface UseActiveSessionOptions {
  sessionId?: string;
}

interface UseActiveSessionReturn {
  // Core state
  sessionLog: SessionLogResponse | null;
  pendingSession: PendingSession | null;
  loading: boolean;
  error: string | null;
  saving: boolean;
  setError: (error: string | null) => void;

  // Template state
  program: ProgramDetailResponse | null;
  templateSession: SessionResponse | null;

  // Resume state
  existingActiveSession: SessionLogResponse | null;
  showResumePrompt: boolean;
  handleResumeExisting: () => void;
  handleStartFresh: () => void;

  // Exercise data
  exerciseHistory: Map<string, SetLogResponse[]>;
  recentExercises: UserExerciseResponse[];
  setsByExercise: Map<string, SetLogResponse[]>;

  // Actions
  handleLogSet: (request: LogSetRequest) => Promise<{ isPR?: boolean; exerciseName?: string } | undefined>;
  handleComplete: (request: CompleteSessionLogRequest) => Promise<void>;
  getNextSetNumber: (exerciseName: string) => number;

  // Display helpers
  displaySessionLog: SessionLogResponse;
  sessionName: string;
  exercises: SessionResponse['exercises'];
}

/**
 * Custom hook for managing active session state and operations.
 * Handles lazy session creation, set logging, and completion.
 */
export function useActiveSession({ sessionId }: UseActiveSessionOptions): UseActiveSessionReturn {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Session state
  const [sessionLog, setSessionLog] = useState<SessionLogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingSession, setPendingSession] = useState<PendingSession | null>(null);
  const creatingSessionRef = useRef(false);

  // Template state
  const [program, setProgram] = useState<ProgramDetailResponse | null>(null);
  const [templateSession, setTemplateSession] = useState<SessionResponse | null>(null);

  // Resume state
  const [existingActiveSession, setExistingActiveSession] = useState<SessionLogResponse | null>(null);
  const [showResumePrompt, setShowResumePrompt] = useState(false);

  // Exercise data
  const [exerciseHistory, setExerciseHistory] = useState<Map<string, SetLogResponse[]>>(new Map());
  const [recentExercises, setRecentExercises] = useState<UserExerciseResponse[]>([]);

  // Auto-dismiss error after 5 seconds
  useEffect(() => {
    if (!error) return;
    const timeout = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(timeout);
  }, [error]);

  // Group logged sets by exercise
  const setsByExercise = useMemo(() => {
    return groupSetsByExercise(sessionLog?.sets || []);
  }, [sessionLog?.sets]);

  // Initialize session
  useEffect(() => {
    async function initSession() {
      setLoading(true);
      setError(null);

      try {
        if (sessionId) {
          // Resume existing session from URL
          const existingSession = await getSessionLog(parseInt(sessionId, 10));
          setSessionLog(existingSession);

          // Load template if session has a program/session ID
          if (existingSession.programId) {
            const programData = await getProgram(existingSession.programId);
            setProgram(programData);
            if (existingSession.sessionId) {
              const session = programData.weeks
                .flatMap(w => w.sessions)
                .find(w => w.id === existingSession.sessionId);
              setTemplateSession(session || null);
            }
          }
        } else {
          // Starting a new session - check for existing in-progress sessions first
          const recentSessions = await getSessionLogs(5, 0);
          const activeSession = recentSessions.find(s => !s.completedAt && s.sets.length > 0);

          if (activeSession) {
            setExistingActiveSession(activeSession);
            setShowResumePrompt(true);
          }

          // Prepare pending session info
          const programId = searchParams.get('programId');
          const sessionTemplateId = searchParams.get('sessionId');
          const urlName = searchParams.get('name');

          // Load template if provided
          let foundSession: SessionResponse | null = null;
          if (programId) {
            const programData = await getProgram(parseInt(programId, 10));
            setProgram(programData);
            if (sessionTemplateId) {
              foundSession = programData.weeks
                .flatMap(w => w.sessions)
                .find(w => w.id === parseInt(sessionTemplateId, 10)) || null;
              setTemplateSession(foundSession);
            }
          }

          // Generate session name
          const sessionName = urlName
            || foundSession?.name
            || `Freestyle - ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

          setPendingSession({
            programId: programId ? parseInt(programId, 10) : undefined,
            sessionId: sessionTemplateId ? parseInt(sessionTemplateId, 10) : undefined,
            name: sessionName,
            localStartTime: new Date().toISOString(),
          });
        }
      } catch {
        setError('Failed to load session. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    initSession();
  }, [sessionId, searchParams]);

  // Fetch exercise history for "last time" hints
  useEffect(() => {
    async function fetchExerciseHistory() {
      if (!templateSession?.exercises?.length) return;

      const historyMap = new Map<string, SetLogResponse[]>();

      const promises = templateSession.exercises.map(async (exercise) => {
        try {
          const history = await getExerciseHistory(exercise.name, 20);
          const lastSession = extractLastSessionSets(history);
          if (lastSession.length > 0) {
            historyMap.set(exercise.name, lastSession);
          }
        } catch {
          // Silently fail - history hints are not critical
        }
      });

      await Promise.all(promises);
      setExerciseHistory(historyMap);
    }

    fetchExerciseHistory();
  }, [templateSession?.exercises]);

  // Fetch recent exercises for freestyle mode
  useEffect(() => {
    async function fetchRecentExercises() {
      if (templateSession?.exercises?.length) return;

      try {
        const allExercises = await getUserExercises();
        const sorted = [...allExercises].sort(
          (a, b) => new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime()
        );
        setRecentExercises(sorted.slice(0, 6));
      } catch {
        // Silently fail - recent exercises are not critical
      }
    }

    fetchRecentExercises();
  }, [templateSession?.exercises?.length]);

  // Handle logging a set
  const handleLogSet = useCallback(async (request: LogSetRequest) => {
    setSaving(true);

    try {
      let currentSessionLog = sessionLog;

      // Create session on first set (deferred creation)
      if (!currentSessionLog && pendingSession) {
        if (creatingSessionRef.current) {
          return;
        }
        creatingSessionRef.current = true;

        try {
          const newSession = await startSessionLog({
            programId: pendingSession.programId,
            sessionId: pendingSession.sessionId,
            name: pendingSession.name,
          });
          currentSessionLog = newSession;
          setSessionLog(newSession);
          setPendingSession(null);

          navigate(`/session/${newSession.id}`, { replace: true });
        } finally {
          creatingSessionRef.current = false;
        }
      }

      if (!currentSessionLog) {
        setError('Unable to create session. Please try again.');
        return;
      }

      const newSet = await logSet(currentSessionLog.id, request);
      setSessionLog(prev => prev ? {
        ...prev,
        sets: [...prev.sets, newSet],
        totalSets: prev.totalSets + 1,
        totalVolume: prev.totalVolume + ((request.weight || 0) * (request.reps || 0)),
      } : null);

      return { isPR: newSet.isPR, exerciseName: newSet.exerciseName };
    } catch {
      setError('Failed to log set. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [sessionLog, pendingSession, navigate]);

  // Handle completing the session
  const handleComplete = useCallback(async (request: CompleteSessionLogRequest) => {
    if (!sessionLog) return;

    setSaving(true);
    try {
      await completeSessionLog(sessionLog.id, request);
      navigate('/history', { state: { completed: true } });
    } catch {
      setError('Failed to complete session. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [sessionLog, navigate]);

  // Get next set number for an exercise
  const getNextSetNumber = useCallback((exerciseName: string): number => {
    const sets = setsByExercise.get(exerciseName) || [];
    return sets.length + 1;
  }, [setsByExercise]);

  // Handle resuming existing session
  const handleResumeExisting = useCallback(() => {
    if (existingActiveSession) {
      navigate(`/session/${existingActiveSession.id}`, { replace: true });
    }
  }, [existingActiveSession, navigate]);

  // Handle starting fresh
  const handleStartFresh = useCallback(() => {
    setShowResumePrompt(false);
    setExistingActiveSession(null);
  }, []);

  // Display helpers
  const sessionName = sessionLog?.name || pendingSession?.name || templateSession?.name || 'Session';
  const exercises = templateSession?.exercises || [];

  const displaySessionLog: SessionLogResponse = sessionLog || {
    id: 0,
    userId: 0,
    startedAt: pendingSession?.localStartTime || new Date().toISOString(),
    totalVolume: 0,
    totalSets: 0,
    exercisesCompleted: 0,
    sets: [],
  };

  return {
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
  };
}
