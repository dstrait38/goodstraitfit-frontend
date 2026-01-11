import { useState, useMemo, forwardRef, useImperativeHandle, useCallback, useEffect } from 'react';
import type { ExerciseResponse, UpdateExerciseRequest, ExerciseType, ExerciseVariant } from '../lib/programBuilder';
import type { ExerciseData } from '../lib/exerciseFields';
import ExerciseTypeDropdown from './exercise/ExerciseTypeDropdown';
import MoreToggle from './exercise/MoreToggle';
import MorePanel from './exercise/MorePanel';
import {
  ResistanceFields,
  CardioFields,
  TimedFields,
  StretchFields,
  ResistanceMoreFields,
  CardioMoreFields,
  TimedMoreFields,
  StretchMoreFields,
} from './exercise/inline';
import ReorderContextMenu, { type MoveTarget, type DayCopyGroup } from './ReorderContextMenu';
import { ExerciseAutocomplete } from './ExerciseAutocomplete';
import { formatExerciseDisplaySimple } from '../utils/formatters';
import styles from '../styles/ExerciseEditor.module.css';

// Type badge info with colors
const TYPE_INFO: Record<ExerciseType, { label: string; className: string; moreHint: string }> = {
  resistance: {
    label: 'Resistance',
    className: styles.typeBadgeResistance,
    moreHint: 'tempo, rest, RPE, equipment',
  },
  cardio: {
    label: 'Cardio',
    className: styles.typeBadgeCardio,
    moreHint: 'HR zone, watts, calories',
  },
  timed: {
    label: 'Timed',
    className: styles.typeBadgeTimed,
    moreHint: 'rest between rounds, target reps',
  },
  stretch: {
    label: 'Stretch',
    className: styles.typeBadgeStretch,
    moreHint: 'hold type, equipment, notes',
  },
};

/**
 * ExerciseEditorRef - Handle exposed by ExerciseEditor for parent components
 * to trigger saves. Used by SessionDetailModal to auto-save on close.
 */
export interface ExerciseEditorRef {
  saveIfDirty: () => Promise<boolean>;
}

export interface SessionInfo {
  weekId: number;
  weekLabel: string;
  sessionId: number;
  sessionName: string;
  scheduledDays: number[];
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function groupSessionsByDay(allSessions: SessionInfo[]): DayCopyGroup[] {
  const dayMap = new Map<number, DayCopyGroup>();

  for (let i = 0; i < 7; i++) {
    dayMap.set(i, { dayIndex: i, dayName: DAY_NAMES[i], workouts: [] });
  }
  dayMap.set(-1, { dayIndex: -1, dayName: 'Unscheduled', workouts: [] });

  for (const session of allSessions) {
    const sessionEntry = {
      id: session.sessionId,
      name: session.sessionName,
      weekLabel: session.weekLabel,
    };

    if (!session.scheduledDays || session.scheduledDays.length === 0) {
      dayMap.get(-1)!.workouts.push(sessionEntry);
    } else {
      for (const day of session.scheduledDays) {
        dayMap.get(day)?.workouts.push(sessionEntry);
      }
    }
  }

  return Array.from(dayMap.values())
    .filter((group) => group.workouts.length > 0)
    .sort((a, b) => {
      if (a.dayIndex === -1) return 1;
      if (b.dayIndex === -1) return -1;
      return a.dayIndex - b.dayIndex;
    });
}

interface ExerciseEditorProps {
  exercise: ExerciseResponse;
  exerciseIndex: number;
  totalExercises: number;
  sessionId: number;
  allSessions: SessionInfo[];
  onUpdateExercise: (exerciseId: number, data: UpdateExerciseRequest) => Promise<void>;
  onDeleteExercise: (exerciseId: number) => Promise<void>;
  onMoveExerciseUp: (exerciseId: number, sessionId: number) => Promise<void>;
  onMoveExerciseDown: (exerciseId: number, sessionId: number) => Promise<void>;
  onMoveExerciseToSession: (
    exerciseId: number,
    sourceSessionId: number,
    targetSessionId: number,
    position: number
  ) => Promise<void>;
  onCopyExerciseToSession: (exerciseId: number, targetSessionId: number) => Promise<void>;
}

/**
 * Extract flat data from exercise response (handles both legacy and new format)
 */
function extractExerciseData(exercise: ExerciseResponse): ExerciseData {
  const data: ExerciseData = exercise.data ? { ...exercise.data } : {};

  // Always include notes and equipment from exercise-level fields
  if (exercise.notes) data.notes = exercise.notes;
  if (exercise.equipment) data.equipment = exercise.equipment;

  if (exercise.data) {
    return data;
  }

  // Extract legacy fields if no unified data

  if (exercise.weight !== undefined) data.weight = exercise.weight;
  if (exercise.weightUnit) data.weightUnit = exercise.weightUnit as ExerciseData['weightUnit'];

  if (exercise.cardioFields) {
    if (exercise.cardioFields.distance !== undefined) data.distance = exercise.cardioFields.distance;
    if (exercise.cardioFields.distanceUnit)
      data.distanceUnit = exercise.cardioFields.distanceUnit as ExerciseData['distanceUnit'];
    if (exercise.cardioFields.targetPace) data.pace = exercise.cardioFields.targetPace;
    if (exercise.cardioFields.targetDuration !== undefined) data.duration = exercise.cardioFields.targetDuration;
    if (exercise.cardioFields.targetHeartRateZone !== undefined) data.hrZone = exercise.cardioFields.targetHeartRateZone;
    if (exercise.cardioFields.strokeRate !== undefined) data.strokeRate = exercise.cardioFields.strokeRate;
  }

  if (exercise.timedFields) {
    if (exercise.timedFields.duration !== undefined) data.duration = exercise.timedFields.duration;
    if (exercise.timedFields.targetReps !== undefined) data.targetReps = exercise.timedFields.targetReps;
    if (exercise.timedFields.rounds !== undefined) data.rounds = exercise.timedFields.rounds;
    if (exercise.timedFields.restBetweenRounds !== undefined) data.restBetweenRounds = exercise.timedFields.restBetweenRounds;
  }

  if (exercise.resistanceFields) {
    if (exercise.resistanceFields.sets !== undefined) data.sets = exercise.resistanceFields.sets;
    if (exercise.resistanceFields.reps !== undefined) data.reps = exercise.resistanceFields.reps;
    if (exercise.resistanceFields.repsMax !== undefined) data.repsMax = exercise.resistanceFields.repsMax;
    if (exercise.resistanceFields.restBetweenSets !== undefined) data.restBetweenSets = exercise.resistanceFields.restBetweenSets;
    if (exercise.resistanceFields.tempoDown !== undefined) data.tempoDown = exercise.resistanceFields.tempoDown;
    if (exercise.resistanceFields.tempoUp !== undefined) data.tempoUp = exercise.resistanceFields.tempoUp;
    if (exercise.resistanceFields.tempoHold !== undefined) data.tempoHold = exercise.resistanceFields.tempoHold;
    if (exercise.resistanceFields.rpe !== undefined) data.rpe = exercise.resistanceFields.rpe;
  }

  return data;
}

/**
 * ExerciseEditor - Simplified inline exercise editor.
 *
 * Features:
 * - Display mode: Shows exercise summary
 * - Edit mode: Inline fields with "More" toggle for advanced options
 * - Auto-save: Exposes saveIfDirty() via ref
 */
const ExerciseEditor = forwardRef<ExerciseEditorRef, ExerciseEditorProps>(function ExerciseEditor(
  {
    exercise,
    exerciseIndex,
    totalExercises,
    sessionId,
    allSessions,
    onUpdateExercise,
    onDeleteExercise,
    onMoveExerciseUp,
    onMoveExerciseDown,
    onMoveExerciseToSession,
    onCopyExerciseToSession,
  },
  ref
) {
  const [isEditing, setIsEditing] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(false);

  // Form state
  const [name, setName] = useState(exercise.name);
  const [exerciseType, setExerciseType] = useState<ExerciseType>(exercise.exerciseType);
  const [exerciseData, setExerciseData] = useState<ExerciseData>(() => extractExerciseData(exercise));

  const resetForm = useCallback(() => {
    setName(exercise.name);
    setExerciseType(exercise.exerciseType);
    setExerciseData(extractExerciseData(exercise));
    setShowMore(false);
  }, [exercise]);

  // Sync local state when exercise changes from outside (only when not editing)
  useEffect(() => {
    if (!isEditing) {
      resetForm();
    }
  }, [exercise.id, exercise.name, exercise.exerciseType, isEditing, resetForm]);

  const checkIsDirty = useCallback(() => {
    if (!isEditing) return false;
    if (name !== exercise.name) return true;
    if (exerciseType !== exercise.exerciseType) return true;

    const originalData = extractExerciseData(exercise);
    if (JSON.stringify(exerciseData) !== JSON.stringify(originalData)) return true;

    return false;
  }, [isEditing, name, exerciseType, exerciseData, exercise]);

  const performSave = useCallback(async (): Promise<boolean> => {
    if (!isEditing) return false;
    if (!checkIsDirty()) {
      setIsEditing(false);
      return false;
    }

    const updates: UpdateExerciseRequest = {
      name,
      exerciseType,
      notes: exerciseData.notes || null,
      equipment: exerciseData.equipment || null,
      data: exerciseData,
    };

    await onUpdateExercise(exercise.id, updates);
    setIsEditing(false);
    return true;
  }, [isEditing, checkIsDirty, name, exerciseType, exerciseData, onUpdateExercise, exercise.id]);

  useImperativeHandle(
    ref,
    () => ({
      saveIfDirty: performSave,
    }),
    [performSave]
  );

  const handleSave = async () => {
    await performSave();
  };

  const handleCancel = () => {
    resetForm();
    setIsEditing(false);
  };

  const handleTypeChange = (type: ExerciseType) => {
    setExerciseType(type);
    // Preserve notes and equipment when changing type, reset type-specific fields
    setExerciseData((prev) => ({
      notes: prev.notes,
      equipment: prev.equipment,
    }));
  };

  const handleFieldChange = (field: string, value: unknown) => {
    setExerciseData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectVariant = useCallback((variant: ExerciseVariant) => {
    setName(variant.name);
    setExerciseType(variant.exerciseType);
    setExerciseData((prev) => ({
      ...prev,
      weight: variant.weight ?? undefined,
      weightUnit: (variant.weightUnit as ExerciseData['weightUnit']) || 'lbs',
      sets: variant.sets ?? undefined,
      reps: variant.reps ?? undefined,
    }));
  }, []);

  const moveTargets: MoveTarget[] = allSessions
    .filter((s) => s.sessionId !== sessionId)
    .map((s) => ({ id: s.sessionId, label: `${s.weekLabel} / ${s.sessionName}` }));

  const copyTargetsGrouped = useMemo(() => groupSessionsByDay(allSessions), [allSessions]);

  // Edit mode
  if (isEditing) {
    return (
      <div className={styles.exerciseEditor}>
        {/* Header Row: Name + Type Dropdown */}
        <div className={styles.headerRow}>
          <div className={styles.nameWrapper}>
            <label className={styles.inputLabel}>Exercise Name</label>
            <ExerciseAutocomplete
              value={name}
              onChange={setName}
              onSelectVariant={handleSelectVariant}
              placeholder="e.g., Bench Press"
            />
          </div>
          <div className={styles.typeWrapper}>
            <label className={styles.inputLabel}>Type</label>
            <ExerciseTypeDropdown value={exerciseType} onChange={handleTypeChange} />
          </div>
        </div>

        {/* Inline Fields Row (type-specific) */}
        <div className={styles.fieldsRow}>
          {exerciseType === 'resistance' && (
            <ResistanceFields data={exerciseData} onChange={handleFieldChange} />
          )}
          {exerciseType === 'cardio' && (
            <CardioFields data={exerciseData} onChange={handleFieldChange} />
          )}
          {exerciseType === 'timed' && (
            <TimedFields data={exerciseData} onChange={handleFieldChange} />
          )}
          {exerciseType === 'stretch' && (
            <StretchFields data={exerciseData} onChange={handleFieldChange} />
          )}
        </div>

        {/* More Toggle */}
        <MoreToggle
          expanded={showMore}
          onToggle={() => setShowMore(!showMore)}
          hint={TYPE_INFO[exerciseType]?.moreHint}
        />

        {/* More Panel */}
        {showMore && (
          <MorePanel>
            {exerciseType === 'resistance' && (
              <ResistanceMoreFields data={exerciseData} onChange={handleFieldChange} />
            )}
            {exerciseType === 'cardio' && (
              <CardioMoreFields data={exerciseData} onChange={handleFieldChange} />
            )}
            {exerciseType === 'timed' && (
              <TimedMoreFields data={exerciseData} onChange={handleFieldChange} />
            )}
            {exerciseType === 'stretch' && (
              <StretchMoreFields data={exerciseData} onChange={handleFieldChange} />
            )}
          </MorePanel>
        )}

        {/* Actions */}
        <div className={styles.formActions}>
          <button onClick={handleSave} className={styles.saveButton}>
            Save
          </button>
          <button onClick={handleCancel} className={styles.cancelButton}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // Display mode
  const typeInfo = TYPE_INFO[exercise.exerciseType] || TYPE_INFO.resistance;
  const summary = formatExerciseDisplaySimple(exercise);
  const displayData = extractExerciseData(exercise);

  return (
    <div className={styles.exerciseCard} onClick={() => setIsEditing(true)}>
      <div className={styles.exerciseHeader}>
        <div className={styles.headerLeft}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowContextMenu(true);
            }}
            className={styles.menuButton}
            title="Reorder options"
          >
            &#8942;
          </button>
          <span className={`${styles.typeBadge} ${typeInfo.className}`}>
            {typeInfo.label}
          </span>
          <span className={styles.exerciseName}>{exercise.name}</span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDeleteExercise(exercise.id);
          }}
          className={styles.deleteButton}
          title="Delete Exercise"
        >
          &times;
        </button>
      </div>

      <div className={styles.exerciseSummary}>{summary}</div>

      <div className={styles.exerciseDetails}>
        {displayData.equipment && <span className={styles.detail}>{displayData.equipment}</span>}
        {displayData.restBetweenSets && <span className={styles.detail}>{displayData.restBetweenSets}s rest</span>}
        {displayData.rpe && <span className={styles.detail}>RPE {displayData.rpe}</span>}
      </div>

      {exercise.notes && <div className={styles.exerciseNotes}>{exercise.notes}</div>}

      <ReorderContextMenu
        isOpen={showContextMenu}
        onClose={() => setShowContextMenu(false)}
        itemLabel={exercise.name}
        canMoveUp={exerciseIndex > 0}
        canMoveDown={exerciseIndex < totalExercises - 1}
        onMoveUp={() => onMoveExerciseUp(exercise.id, sessionId)}
        onMoveDown={() => onMoveExerciseDown(exercise.id, sessionId)}
        onDuplicate={() => onCopyExerciseToSession(exercise.id, sessionId)}
        moveTargets={moveTargets}
        copyTargetsGrouped={copyTargetsGrouped}
        onMoveTo={(targetSessionId) => onMoveExerciseToSession(exercise.id, sessionId, targetSessionId, 0)}
        onCopyTo={(targetSessionId) => onCopyExerciseToSession(exercise.id, targetSessionId)}
        moveToLabel="Move to session..."
        copyToLabel="Copy to day..."
      />
    </div>
  );
});

export default ExerciseEditor;
