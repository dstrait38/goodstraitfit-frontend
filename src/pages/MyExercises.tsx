import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getUserExercises,
  updateUserExerciseName,
  deleteUserExercise,
  type UserExerciseResponse,
} from '../lib/programBuilder';
import { getExerciseTypeLabel, formatShortDate } from '../utils/formatters';
import styles from '../styles/MyExercises.module.css';

/**
 * User's personal exercise library page.
 * Shows all exercises the user has ever created, allows editing names and deleting.
 */
export default function MyExercises() {
  const navigate = useNavigate();
  const [exercises, setExercises] = useState<UserExerciseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    loadExercises();
  }, []);

  async function loadExercises() {
    setLoading(true);
    setError(null);
    try {
      const data = await getUserExercises();
      setExercises(data);
    } catch {
      setError('Failed to load exercises');
    } finally {
      setLoading(false);
    }
  }

  // Filter exercises by search query
  const filteredExercises = exercises.filter(ex =>
    ex.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group exercises by name (for showing variants)
  const groupedByName = filteredExercises.reduce((acc, ex) => {
    if (!acc[ex.name]) {
      acc[ex.name] = [];
    }
    acc[ex.name].push(ex);
    return acc;
  }, {} as Record<string, UserExerciseResponse[]>);

  // Sort names alphabetically
  const sortedNames = Object.keys(groupedByName).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );

  function startEditing(exercise: UserExerciseResponse) {
    setEditingId(exercise.id);
    setEditingName(exercise.name);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditingName('');
  }

  async function saveEdit() {
    if (!editingId || !editingName.trim()) return;

    setSaving(true);
    try {
      await updateUserExerciseName(editingId, editingName.trim());
      // Reload to get updated data
      await loadExercises();
      setEditingId(null);
      setEditingName('');
    } catch {
      setError('Failed to update exercise name');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete(id: number) {
    try {
      await deleteUserExercise(id);
      setExercises(prev => prev.filter(ex => ex.id !== id));
      setDeletingId(null);
    } catch {
      setError('Failed to delete exercise');
    }
  }


  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button
          onClick={() => navigate('/dashboard')}
          className={styles.backButton}
          aria-label="Back to dashboard"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h1 className={styles.title}>My Exercises</h1>
      </header>

      <p className={styles.subtitle}>
        All exercises you've created. Edit names here to update them everywhere.
      </p>

      {/* Search bar */}
      <div className={styles.searchBar}>
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search exercises..."
          className={styles.searchInput}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className={styles.clearButton}
            aria-label="Clear search"
          >
            x
          </button>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className={styles.errorBanner}>
          {error}
          <button onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
        </div>
      )}

      {/* Exercise list */}
      {!loading && (
        <main className={styles.main}>
          {sortedNames.length === 0 ? (
            <div className={styles.emptyState}>
              <h2>No Exercises Yet</h2>
              <p>
                {searchQuery
                  ? 'No exercises match your search.'
                  : 'Exercises you create in your programs will appear here.'}
              </p>
            </div>
          ) : (
            <div className={styles.exerciseList}>
              {sortedNames.map(name => {
                const exercisesWithName = groupedByName[name];
                const primaryExercise = exercisesWithName[0];

                return (
                  <div key={name} className={styles.exerciseCard}>
                    {editingId === primaryExercise.id ? (
                      // Edit mode
                      <div className={styles.editForm}>
                        <input
                          type="text"
                          value={editingName}
                          onChange={e => setEditingName(e.target.value)}
                          className={styles.editInput}
                          autoFocus
                          onKeyDown={e => {
                            if (e.key === 'Enter') saveEdit();
                            if (e.key === 'Escape') cancelEditing();
                          }}
                        />
                        <div className={styles.editActions}>
                          <button
                            onClick={saveEdit}
                            disabled={saving || !editingName.trim()}
                            className={styles.saveButton}
                          >
                            {saving ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            onClick={cancelEditing}
                            disabled={saving}
                            className={styles.cancelButton}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : deletingId === primaryExercise.id ? (
                      // Delete confirmation
                      <div className={styles.deleteConfirm}>
                        <p>Delete "{name}" from your library?</p>
                        <p className={styles.deleteNote}>
                          This won't remove it from existing programs.
                        </p>
                        <div className={styles.deleteActions}>
                          <button
                            onClick={() => confirmDelete(primaryExercise.id)}
                            className={styles.deleteButton}
                          >
                            Delete
                          </button>
                          <button
                            onClick={() => setDeletingId(null)}
                            className={styles.cancelButton}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      // Normal view
                      <>
                        <div className={styles.exerciseInfo}>
                          <h3 className={styles.exerciseName}>{name}</h3>
                          <div className={styles.exerciseMeta}>
                            <span className={`${styles.typeBadge} ${styles[`type${primaryExercise.exerciseType}`]}`}>
                              {getExerciseTypeLabel(primaryExercise.exerciseType)}
                            </span>
                            <span className={styles.useCount}>
                              Used {primaryExercise.useCount}x
                            </span>
                            <span className={styles.lastUsed}>
                              Last: {formatShortDate(primaryExercise.lastUsedAt)}
                            </span>
                          </div>
                        </div>
                        <div className={styles.exerciseActions}>
                          <button
                            onClick={() => startEditing(primaryExercise)}
                            className={styles.editButton}
                            aria-label={`Edit ${name}`}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path d="M11.5 2.5L13.5 4.5M2 14L2.5 11.5L11 3L13 5L4.5 13.5L2 14Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </button>
                          <button
                            onClick={() => setDeletingId(primaryExercise.id)}
                            className={styles.deleteIconButton}
                            aria-label={`Delete ${name}`}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path d="M2 4H14M5 4V3C5 2.44772 5.44772 2 6 2H10C10.5523 2 11 2.44772 11 3V4M6 7V11M10 7V11M3 4L4 13C4 13.5523 4.44772 14 5 14H11C11.5523 14 12 13.5523 12 13L13 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Summary */}
          {sortedNames.length > 0 && (
            <div className={styles.summary}>
              {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
              {searchQuery && ` matching "${searchQuery}"`}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
