import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ProgramDetailResponse, SessionResponse } from '../lib/programBuilder';
import styles from '../styles/ProgramPreview.module.css';

interface ProgramPreviewProps {
  program: ProgramDetailResponse;
  onSelectSession?: (session: SessionResponse) => void;
  highlightedSessionId?: number;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function ProgramPreview({
  program,
  onSelectSession,
  highlightedSessionId,
}: ProgramPreviewProps) {
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(
    new Set(program.weeks?.map(w => w.id) || [])
  );
  const [viewMode, setViewMode] = useState<'structure' | 'calendar'>('structure');

  // Calculate stats
  const totalWeeks = program.weeks?.length || 0;
  const totalSessions = program.weeks?.reduce(
    (sum, week) => sum + (week.sessions?.length || 0),
    0
  ) || 0;
  const totalExercises = program.weeks?.reduce(
    (sum, week) =>
      sum +
      (week.sessions?.reduce(
        (sessionSum, session) => sessionSum + (session.exercises?.length || 0),
        0
      ) || 0),
    0
  ) || 0;


  // Get sessions by day for calendar view
  const getSessionsByDay = () => {
    const byDay: { [key: number]: SessionResponse[] } = {};
    for (let i = 0; i < 7; i++) byDay[i] = [];

    program.weeks?.forEach(week => {
      week.sessions?.forEach(session => {
        session.scheduledDays?.forEach(day => {
          if (!byDay[day].find(w => w.id === session.id)) {
            byDay[day].push(session);
          }
        });
      });
    });
    return byDay;
  };

  const toggleWeek = (weekId: number) => {
    setExpandedWeeks(prev => {
      const next = new Set(prev);
      if (next.has(weekId)) {
        next.delete(weekId);
      } else {
        next.add(weekId);
      }
      return next;
    });
  };

  const sessionsByDay = getSessionsByDay();

  if (!program.weeks || program.weeks.length === 0) {
    return (
      <div className={styles.previewEmpty}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={styles.emptyContent}
        >
          <p className={styles.emptyTitle}>Your program structure will appear here</p>
          <p className={styles.emptyHint}>Start by adding a week to see your progress</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={styles.previewContainer}>
      {/* Animated Stats */}
      <div className={styles.stats}>
        <AnimatedStat label="Weeks" value={totalWeeks} />
        <AnimatedStat label="Sessions" value={totalSessions} />
        <AnimatedStat label="Exercises" value={totalExercises} />
      </div>

      {/* View Mode Toggle */}
      <div className={styles.viewToggle}>
        <button
          className={`${styles.toggleButton} ${viewMode === 'structure' ? styles.active : ''}`}
          onClick={() => setViewMode('structure')}
        >
          Structure
        </button>
        <button
          className={`${styles.toggleButton} ${viewMode === 'calendar' ? styles.active : ''}`}
          onClick={() => setViewMode('calendar')}
        >
          Weekly
        </button>
      </div>

      {/* View Content */}
      <AnimatePresence mode="wait">
        {viewMode === 'structure' ? (
          <motion.div
            key="structure"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className={styles.structure}
          >
            {program.weeks.map(week => (
              <div key={week.id} className={styles.previewWeek}>
                <button
                  className={styles.weekHeader}
                  onClick={() => toggleWeek(week.id)}
                >
                  <span className={styles.weekLabel}>{week.label}</span>
                  <span className={styles.weekToggle}>
                    {expandedWeeks.has(week.id) ? '▼' : '▶'}
                  </span>
                </button>
                <AnimatePresence>
                  {expandedWeeks.has(week.id) && week.sessions && week.sessions.length > 0 && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className={styles.sessionsList}
                    >
                      {week.sessions.map(session => (
                        <div
                          key={session.id}
                          className={`${styles.previewSession} ${
                            highlightedSessionId === session.id ? styles.highlighted : ''
                          }`}
                          onClick={() => onSelectSession?.(session)}
                        >
                          <div className={styles.sessionName}>{session.name}</div>
                          {session.exercises && session.exercises.length > 0 && (
                            <div className={styles.exerciseCount}>
                              {session.exercises.length} exercise
                              {session.exercises.length !== 1 ? 's' : ''}
                            </div>
                          )}
                          {session.scheduledDays && session.scheduledDays.length > 0 && (
                            <div className={styles.scheduledDays}>
                              {session.scheduledDays.map(d => DAYS[d]).join(', ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="calendar"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className={styles.calendarView}
          >
            <div className={styles.calendarGrid}>
              {DAYS.map((day, idx) => (
                <div
                  key={day}
                  className={`${styles.calendarDay} ${
                    sessionsByDay[idx].length > 0 ? styles.hasSession : styles.restDay
                  }`}
                >
                  <span className={styles.dayLabel}>{day}</span>
                  <span className={styles.sessionCount}>
                    {sessionsByDay[idx].length > 0
                      ? sessionsByDay[idx].length
                      : '-'}
                  </span>
                </div>
              ))}
            </div>
            <div className={styles.calendarLegend}>
              <span className={styles.legendItem}>
                <span className={styles.legendDot + ' ' + styles.hasSessionDot} />
                Session day
              </span>
              <span className={styles.legendItem}>
                <span className={styles.legendDot + ' ' + styles.restDayDot} />
                Rest day
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

function AnimatedStat({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const duration = 300;
    const steps = 20;
    const increment = value / steps;
    let current = 0;

    const interval = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplayValue(value);
        clearInterval(interval);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(interval);
  }, [value]);

  return (
    <motion.div
      className={styles.stat}
      whileHover={{ scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 400 }}
    >
      <motion.span
        className={styles.statValue}
        key={value}
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        {displayValue}
      </motion.span>
      <span className={styles.statLabel}>{label}</span>
    </motion.div>
  );
}
