import { useDroppable } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { SessionResponse, WeekResponse } from '../lib/programBuilder';
import DragHandle from './DragHandle';
import CopySessionPicker from './CopySessionPicker';
import { getExerciseTypeIcon } from '../utils/exerciseIcons';
import styles from '../styles/DayColumn.module.css';
import sessionStyles from '../styles/SessionCard.module.css';
import { useState, useEffect } from 'react';

interface DayColumnProps {
  dayIndex: number;
  dayLabel: string;
  dayDate?: string;
  sessions: SessionResponse[];
  weekId: number;
  allWeeks: WeekResponse[];
  onAddSession: (weekId: number, dayIndex: number) => Promise<void>;
  onUpdateSession: (sessionId: number, name: string) => Promise<void>;
  onDeleteSession: (sessionId: number) => Promise<void>;
  onCopySession: (sessionId: number, targetWeekId: number, targetDayIndex: number) => Promise<void>;
  onOpenSessionDetail: (sessionId: number) => void;
}

function TypeIcon({ type }: { type: string }) {
  const Icon = getExerciseTypeIcon(type);
  if (!Icon) return <span className={sessionStyles.typeIconFallback}>•</span>;
  return <Icon size={12} className={sessionStyles.typeIconSvg} />;
}

interface SortableSessionCardProps {
  session: SessionResponse;
  weekId: number;
  allWeeks: WeekResponse[];
  onUpdateSession: (sessionId: number, name: string) => Promise<void>;
  onDeleteSession: (sessionId: number) => Promise<void>;
  onCopySession: (sessionId: number, targetWeekId: number, targetDayIndex: number) => Promise<void>;
  onOpenSessionDetail: (sessionId: number) => void;
}

function SortableSessionCard({
  session,
  weekId,
  allWeeks,
  onUpdateSession,
  onDeleteSession,
  onCopySession,
  onOpenSessionDetail,
}: SortableSessionCardProps) {
  const [showCopyPicker, setShowCopyPicker] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [name, setName] = useState(session.name);

  // Sync local name state when session.name changes from outside (e.g., modal edit)
  useEffect(() => {
    setName(session.name);
  }, [session.name]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `session-${session.id}`,
    data: { weekId, session },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const exercises = session.exercises || [];
  const exerciseCount = exercises.length;
  const exerciseTypes = [...new Set(exercises.map(e => e.exerciseType))];

  const handleSaveName = async () => {
    if (name.trim() && name !== session.name) {
      await onUpdateSession(session.id, name.trim());
    }
    setIsEditingName(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveName();
    } else if (e.key === 'Escape') {
      setName(session.name);
      setIsEditingName(false);
    }
  };

  const handleCopy = (targetWeekId: number, targetDayIndex: number) => {
    onCopySession(session.id, targetWeekId, targetDayIndex);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${sessionStyles.sessionCard} ${isDragging ? sessionStyles.isDragging : ''}`}
    >
      <div className={sessionStyles.cardHeader}>
        <DragHandle listeners={listeners} attributes={attributes} className={sessionStyles.dragHandle} />
        {isEditingName ? (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={handleSaveName}
            onKeyDown={handleKeyDown}
            className={sessionStyles.nameInput}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span
            className={sessionStyles.sessionName}
            onClick={(e) => {
              e.stopPropagation();
              setIsEditingName(true);
            }}
            title="Click to edit name"
          >
            {session.name}
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowCopyPicker(true);
          }}
          className={sessionStyles.copyButton}
          title="Copy session"
        >
          ⧉
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDeleteSession(session.id);
          }}
          className={sessionStyles.deleteButton}
          title="Delete session"
        >
          ×
        </button>
      </div>

      <div
        className={sessionStyles.cardContent}
        onClick={() => onOpenSessionDetail(session.id)}
      >
        {exerciseCount > 0 ? (
          <>
            <div className={sessionStyles.exerciseTypes}>
              {exerciseTypes.map((type, i) => (
                <span key={i} className={sessionStyles.typeIcon} title={type}>
                  <TypeIcon type={type} />
                </span>
              ))}
            </div>
            <div className={sessionStyles.exerciseCount}>
              {exerciseCount} exercise{exerciseCount !== 1 ? 's' : ''}
            </div>
            <div className={sessionStyles.exercisePreview}>
              {exercises.map((ex) => (
                <div key={ex.id} className={sessionStyles.exerciseName}>
                  {ex.name}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className={sessionStyles.emptyState}>
            Click to add exercises
          </div>
        )}
      </div>

      {/* Copy session picker */}
      <CopySessionPicker
        isOpen={showCopyPicker}
        onClose={() => setShowCopyPicker(false)}
        sessionName={session.name}
        allWeeks={allWeeks}
        currentWeekId={weekId}
        onCopy={handleCopy}
      />
    </div>
  );
}

export default function DayColumn({
  dayIndex,
  dayLabel,
  dayDate,
  sessions,
  weekId,
  allWeeks,
  onAddSession,
  onUpdateSession,
  onDeleteSession,
  onCopySession,
  onOpenSessionDetail,
}: DayColumnProps) {
  // Make the day column a drop target
  const { setNodeRef, isOver } = useDroppable({
    id: `day-${weekId}-${dayIndex}`,
    data: { weekId, dayIndex },
  });

  // Sort sessions by dayOrderIndex if available
  const sortedSessions = [...sessions].sort((a, b) =>
    (a.dayOrderIndex || 0) - (b.dayOrderIndex || 0)
  );

  return (
    <div className={`${styles.dayColumn} ${isOver ? styles.isOver : ''}`}>
      <div className={styles.dayHeader}>
        <span className={styles.dayName}>{dayLabel}</span>
        {dayDate && <span className={styles.dayDate}>{dayDate}</span>}
      </div>
      <div ref={setNodeRef} className={styles.dayContent}>
        <div className={styles.dropIndicator}>Drop here</div>
        {sortedSessions.map((session) => (
          <SortableSessionCard
            key={session.id}
            session={session}
            weekId={weekId}
            allWeeks={allWeeks}
            onUpdateSession={onUpdateSession}
            onDeleteSession={onDeleteSession}
            onCopySession={onCopySession}
            onOpenSessionDetail={onOpenSessionDetail}
          />
        ))}
        <button
          className={styles.addSessionButton}
          onClick={() => onAddSession(weekId, dayIndex)}
        >
          + Add Session
        </button>
      </div>
    </div>
  );
}
