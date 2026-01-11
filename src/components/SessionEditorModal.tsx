import { useState, useRef, useCallback, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { SessionResponse, ExerciseResponse, UpdateExerciseRequest, ExerciseType, ExerciseVariant, ReorderItem } from '../lib/programBuilder';
import { getErrorMessage } from '../lib/api';
import type { ExerciseData } from '../lib/exerciseFields';
import { EXERCISE_TYPE_CONFIG } from '../lib/exerciseTypeConfig';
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
import { ExerciseAutocomplete } from './ExerciseAutocomplete';
import DragHandle from './DragHandle';
import styles from '../styles/SessionEditorModal.module.css';

interface SessionEditorModalProps {
  session: SessionResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateSession?: (sessionId: number, name: string) => Promise<void>;
  onUpdateExercise: (exerciseId: number, data: UpdateExerciseRequest) => Promise<void>;
  onDeleteExercise: (exerciseId: number) => Promise<void>;
  onAddExercise: (sessionId: number) => Promise<void>;
  onReorderExercises?: (items: ReorderItem[]) => Promise<void>;
}


/**
 * Extract ExerciseData from an ExerciseResponse.
 */
function extractExerciseData(exercise: ExerciseResponse): ExerciseData {
  const data: ExerciseData = exercise.data ? { ...exercise.data } : {};

  // Include notes and equipment
  if (exercise.notes) data.notes = exercise.notes;
  if (exercise.equipment) data.equipment = exercise.equipment;

  if (exercise.data) return data;

  // Fall back to legacy fields
  if (exercise.weight !== undefined) data.weight = exercise.weight;
  if (exercise.weightUnit) data.weightUnit = exercise.weightUnit as ExerciseData['weightUnit'];

  if (exercise.cardioFields) {
    if (exercise.cardioFields.distance !== undefined) data.distance = exercise.cardioFields.distance;
    if (exercise.cardioFields.distanceUnit) data.distanceUnit = exercise.cardioFields.distanceUnit as ExerciseData['distanceUnit'];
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

// Helper to format exercise summary
function formatExerciseSummary(exercise: ExerciseResponse): string {
  const data = extractExerciseData(exercise);
  const type = exercise.exerciseType;

  switch (type) {
    case 'resistance': {
      const reps = data.repsMax ? `${data.reps}-${data.repsMax}` : data.reps;
      const weight = data.weight ? ` @ ${data.weight} ${data.weightUnit || 'lbs'}` : '';
      if (data.sets && reps) return `${data.sets} x ${reps}${weight}`;
      if (data.sets) return `${data.sets} sets${weight}`;
      if (reps) return `${reps} reps${weight}`;
      return weight.trim() || '';
    }
    case 'cardio': {
      const parts: string[] = [];
      if (data.distance) parts.push(`${data.distance} ${data.distanceUnit || 'mi'}`);
      if (data.duration) {
        const mins = Math.floor((data.duration || 0) / 60);
        const secs = (data.duration || 0) % 60;
        parts.push(`${mins}:${secs.toString().padStart(2, '0')}`);
      }
      return parts.join(' ') || '';
    }
    case 'timed': {
      const dur = data.duration ? `${Math.floor(data.duration / 60)}:${(data.duration % 60).toString().padStart(2, '0')}` : '';
      const rounds = data.rounds ? `${data.rounds} x ` : '';
      return `${rounds}${dur}`.trim() || '';
    }
    case 'stretch': {
      const dur = data.duration ? `:${data.duration.toString().padStart(2, '0')}` : '';
      const perSide = data.perSide ? ' each side' : '';
      return `${dur}${perSide}`.trim() || '';
    }
    default:
      return '';
  }
}

// Sortable exercise item component
interface SortableExerciseItemProps {
  exercise: ExerciseResponse;
  isSelected: boolean;
  onSelect: (exerciseId: number) => void;
}

function SortableExerciseItem({ exercise, isSelected, onSelect }: SortableExerciseItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `exercise-${exercise.id}`,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const config = EXERCISE_TYPE_CONFIG[exercise.exerciseType];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${styles.exerciseItem} ${isSelected ? styles.exerciseItemSelected : ''} ${isDragging ? styles.exerciseItemDragging : ''}`}
      onClick={() => onSelect(exercise.id)}
    >
      <div className={styles.exerciseItemHeader}>
        <DragHandle listeners={listeners} attributes={attributes} className={styles.dragHandleVisible} />
        <span
          className={styles.typeBadge}
          style={{
            backgroundColor: config.backgroundColor,
            color: config.color
          }}
        >
          {config.label}
        </span>
      </div>
      <div className={styles.exerciseItemName}>{exercise.name}</div>
      <div className={styles.exerciseItemSummary}>
        {formatExerciseSummary(exercise)}
      </div>
    </div>
  );
}

// Exercise overlay for drag preview
function ExerciseOverlay({ exercise }: { exercise: ExerciseResponse }) {
  const config = EXERCISE_TYPE_CONFIG[exercise.exerciseType];

  return (
    <div className={styles.exerciseDragOverlay}>
      <span
        className={styles.typeBadge}
        style={{
          backgroundColor: config.backgroundColor,
          color: config.color
        }}
      >
        {config.label}
      </span>
      <div className={styles.exerciseItemName}>{exercise.name}</div>
    </div>
  );
}

export default function SessionEditorModal({
  session,
  isOpen,
  onClose,
  onUpdateSession,
  onUpdateExercise,
  onDeleteExercise,
  onAddExercise,
  onReorderExercises,
}: SessionEditorModalProps) {
  const [selectedExerciseId, setSelectedExerciseId] = useState<number | null>(null);
  const [activeExerciseId, setActiveExerciseId] = useState<number | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [sessionName, setSessionName] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);
  const isSavingRef = useRef(false);
  const pendingSelectionRef = useRef<number | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [exerciseType, setExerciseType] = useState<ExerciseType>('resistance');
  const [exerciseData, setExerciseData] = useState<ExerciseData>({});

  // Configure drag sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  // Get active exercise for drag overlay
  const activeExercise = activeExerciseId
    ? (session?.exercises || []).find(ex => ex.id === activeExerciseId) || null
    : null;

  // Get selected exercise
  const selectedExercise = (session?.exercises || []).find(ex => ex.id === selectedExerciseId) || null;

  // Initialize form from selected exercise
  const initializeForm = useCallback((exercise: ExerciseResponse) => {
    setName(exercise.name);
    setExerciseType(exercise.exerciseType);
    setExerciseData(extractExerciseData(exercise));
    setShowMore(false);
  }, []);

  // Initialize selected exercise and session name when session changes
  useEffect(() => {
    if (session) {
      setSessionName(session.name);
      const exercises = session.exercises || [];
      if (exercises.length > 0) {
        const firstExercise = exercises[0];
        setSelectedExerciseId(firstExercise.id);
        initializeForm(firstExercise);
      } else {
        setSelectedExerciseId(null);
      }
    }
  }, [session, initializeForm]);

  // Handle session name change
  const handleSessionNameBlur = async () => {
    if (!session || !onUpdateSession || sessionName === session.name) return;
    if (sessionName.trim()) {
      await onUpdateSession(session.id, sessionName.trim());
    } else {
      setSessionName(session.name); // Reset if empty
    }
  };

  // Save current exercise
  const saveCurrentExercise = useCallback(async () => {
    if (!selectedExercise || !session) return;

    const updates: UpdateExerciseRequest = {
      name,
      exerciseType,
      notes: exerciseData.notes || null,
      equipment: exerciseData.equipment || null,
      data: exerciseData,
    };

    await onUpdateExercise(selectedExercise.id, updates);
  }, [selectedExercise, session, name, exerciseType, exerciseData, onUpdateExercise]);

  // Initialize form data when exercise is selected (auto-save previous)
  const handleSelectExercise = useCallback(async (exerciseId: number) => {
    if (!session) return;

    // If already saving, queue this selection for after save completes
    if (isSavingRef.current) {
      pendingSelectionRef.current = exerciseId;
      return;
    }

    // Auto-save current exercise before switching
    if (selectedExercise && exerciseId !== selectedExercise.id) {
      isSavingRef.current = true;
      try {
        await saveCurrentExercise();
      } finally {
        isSavingRef.current = false;
      }

      // Check if user clicked another exercise while we were saving
      if (pendingSelectionRef.current !== null) {
        const pendingId = pendingSelectionRef.current;
        pendingSelectionRef.current = null;
        // Recursively handle the pending selection
        handleSelectExercise(pendingId);
        return;
      }
    }

    const exercises = session.exercises || [];
    const exercise = exercises.find(ex => ex.id === exerciseId);
    if (exercise) {
      setSelectedExerciseId(exerciseId);
      initializeForm(exercise);
    }
  }, [session, selectedExercise, saveCurrentExercise, initializeForm]);

  // Handle deleting exercise (skip auto-save since exercise is being deleted)
  const handleDelete = async () => {
    if (!selectedExercise || !session) return;

    const exercises = session.exercises || [];
    const currentIndex = exercises.findIndex(ex => ex.id === selectedExercise.id);

    // Clear selection first to prevent auto-save of deleted exercise
    setSelectedExerciseId(null);

    await onDeleteExercise(selectedExercise.id);

    // Select next exercise or previous (directly set state, don't use handleSelectExercise to avoid auto-save)
    if (exercises.length > 1) {
      const nextExercise = exercises[currentIndex + 1] || exercises[currentIndex - 1];
      if (nextExercise && nextExercise.id !== selectedExercise.id) {
        setSelectedExerciseId(nextExercise.id);
        initializeForm(nextExercise);
      }
    }
  };

  // Handle adding new exercise
  const handleAddExercise = async () => {
    if (!session) return;
    await onAddExercise(session.id);
  };

  // Handle autocomplete selection
  const handleSelectVariant = useCallback((variant: ExerciseVariant) => {
    setName(variant.name);
    setExerciseType(variant.exerciseType);
    setExerciseData(prev => ({
      ...prev,
      weight: variant.weight ?? undefined,
      weightUnit: (variant.weightUnit as ExerciseData['weightUnit']) || 'lbs',
      sets: variant.sets ?? undefined,
      reps: variant.reps ?? undefined,
    }));
  }, []);

  // Handle type change
  const handleTypeChange = (type: ExerciseType) => {
    setExerciseType(type);
    // Preserve notes and equipment when changing type
    setExerciseData(prev => ({
      notes: prev.notes,
      equipment: prev.equipment,
    }));
  };

  // Handle field change
  const handleFieldChange = (field: string, value: unknown) => {
    setExerciseData(prev => ({ ...prev, [field]: value }));
  };

  // Drag handlers
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const activeId = String(event.active.id);
    if (activeId.startsWith('exercise-')) {
      const exerciseId = parseInt(activeId.replace('exercise-', ''));
      setActiveExerciseId(exerciseId);
    }
  }, []);

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveExerciseId(null);

    if (!over || !session || !onReorderExercises) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId === overId) return;

    if (activeId.startsWith('exercise-') && overId.startsWith('exercise-')) {
      const activeExerciseId = parseInt(activeId.replace('exercise-', ''));
      const overExerciseId = parseInt(overId.replace('exercise-', ''));

      const exercises = [...(session.exercises || [])];
      const oldIndex = exercises.findIndex(ex => ex.id === activeExerciseId);
      const newIndex = exercises.findIndex(ex => ex.id === overExerciseId);

      if (oldIndex === -1 || newIndex === -1) return;

      // Reorder the array
      const [removed] = exercises.splice(oldIndex, 1);
      exercises.splice(newIndex, 0, removed);

      // Build reorder items
      const items: ReorderItem[] = exercises.map((ex, i) => ({
        id: ex.id,
        orderIndex: i,
      }));

      try {
        await onReorderExercises(items);
      } catch (err) {
        alert(getErrorMessage(err, 'Failed to reorder exercises'));
      }
    }
  }, [session, onReorderExercises]);

  const handleDragCancel = useCallback(() => {
    setActiveExerciseId(null);
  }, []);

  // Handle close with auto-save
  const handleClose = useCallback(async () => {
    await saveCurrentExercise();
    onClose();
  }, [saveCurrentExercise, onClose]);

  // Handle backdrop click
  const handleBackdropClick = async (e: React.MouseEvent) => {
    if (e.target === modalRef.current) {
      await handleClose();
    }
  };

  if (!isOpen || !session) return null;

  const exercises = session.exercises || [];
  const exerciseIds = exercises.map(ex => `exercise-${ex.id}`);
  const typeConfig = EXERCISE_TYPE_CONFIG[exerciseType];

  return (
    <div className={styles.backdrop} ref={modalRef} onClick={handleBackdropClick}>
      <div className={styles.modal}>
        {/* Left Panel - Exercise List */}
        <div className={styles.leftPanel}>
          <input
            type="text"
            className={styles.sessionNameInput}
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            onBlur={handleSessionNameBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
            placeholder="Session name"
          />
          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
          >
            <SortableContext items={exerciseIds} strategy={verticalListSortingStrategy}>
              <div className={styles.exerciseList}>
                {exercises.map((exercise) => (
                  <SortableExerciseItem
                    key={exercise.id}
                    exercise={exercise}
                    isSelected={exercise.id === selectedExerciseId}
                    onSelect={handleSelectExercise}
                  />
                ))}
              </div>
            </SortableContext>
            <DragOverlay>
              {activeExercise && <ExerciseOverlay exercise={activeExercise} />}
            </DragOverlay>
          </DndContext>

          {/* Add Exercise Button */}
          <button className={styles.addExerciseButton} onClick={handleAddExercise}>
            + Add Exercise
          </button>
        </div>

        {/* Right Panel - Exercise Editor */}
        <div className={styles.rightPanel}>
          <button className={styles.closeButton} onClick={handleClose}>&times;</button>

          {selectedExercise ? (
            <div className={styles.editorForm}>
              {/* Header Row: Name + Type Dropdown */}
              <div className={styles.headerRow}>
                <div className={styles.nameWrapper}>
                  <label className={styles.formLabel}>Exercise Name</label>
                  <ExerciseAutocomplete
                    value={name}
                    onChange={setName}
                    onSelectVariant={handleSelectVariant}
                    placeholder="e.g., Bench Press"
                  />
                </div>
                <div className={styles.typeWrapper}>
                  <label className={styles.formLabel}>Type</label>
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
                hint={typeConfig.moreHint}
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

              {/* Footer Actions */}
              <div className={styles.footer}>
                <button className={styles.deleteButton} onClick={handleDelete}>
                  Delete
                </button>
                <button className={styles.doneButton} onClick={handleClose}>
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className={styles.emptyState}>
              <p>No exercise selected. Click an exercise from the list or add a new one.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
