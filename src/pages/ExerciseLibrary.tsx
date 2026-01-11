import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2, ChevronLeft, ArrowUpDown } from 'lucide-react';
import {
  getUserExercises,
  updateUserExerciseName,
  deleteUserExercise,
  type UserExerciseResponse,
} from '../lib/programBuilder';
import { getExerciseTypeLabel } from '../utils/formatters';
import styles from '../styles/ExerciseLibrary.module.css';

type ExerciseType = 'all' | 'resistance' | 'cardio' | 'timed' | 'stretch';
type SortOption = 'recent' | 'oldest' | 'most-used' | 'name-az' | 'name-za';

/**
 * Format date as relative time or short date
 */
function formatLastUsed(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} week${weeks !== 1 ? 's' : ''} ago`;
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Exercise library page showing user's own exercises.
 */
export default function ExerciseLibrary() {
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

  // Filter and sort state
  const [typeFilter, setTypeFilter] = useState<ExerciseType>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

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

  // Filter and sort exercises
  const filteredExercises = useMemo(() => {
    let result = [...exercises];

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(ex => ex.name.toLowerCase().includes(query));
    }

    // Apply type filter
    if (typeFilter !== 'all') {
      result = result.filter(ex => ex.exerciseType === typeFilter);
    }

    // Apply sorting
    switch (sortBy) {
      case 'recent':
        result.sort((a, b) => new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime());
        break;
      case 'oldest':
        result.sort((a, b) => new Date(a.lastUsedAt).getTime() - new Date(b.lastUsedAt).getTime());
        break;
      case 'most-used':
        result.sort((a, b) => b.useCount - a.useCount);
        break;
      case 'name-az':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-za':
        result.sort((a, b) => b.name.localeCompare(a.name));
        break;
    }

    return result;
  }, [exercises, searchQuery, typeFilter, sortBy]);

  function startEditing(exercise: UserExerciseResponse, e: React.MouseEvent) {
    e.stopPropagation();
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

  function startDeleting(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    setDeletingId(id);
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
          <ChevronLeft size={20} />
        </button>
        <h1 className={styles.title}>My Exercises</h1>
      </header>

      <p className={styles.subtitle}>
        All exercises you've used in your programs. Edit names here to update them everywhere.
      </p>

      {/* Search bar */}
      <div className={styles.searchBar}>
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search your exercises..."
          className={styles.searchInput}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className={styles.clearButton}
          >
            Clear
          </button>
        )}
      </div>

      {/* Filters */}
      {exercises.length > 0 && (
        <div className={styles.filters}>
          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>Type</span>
            <div className={styles.filterChips}>
              {(['all', 'resistance', 'cardio', 'timed', 'stretch'] as ExerciseType[]).map(type => (
                <button
                  key={type}
                  onClick={() => setTypeFilter(type)}
                  className={`${styles.filterChip} ${typeFilter === type ? styles.filterActive : ''}`}
                >
                  {type === 'all' ? 'All' : getExerciseTypeLabel(type)}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>Sort by</span>
            <div className={styles.filterChips}>
              <ArrowUpDown size={14} style={{ color: 'var(--gray-400)', marginRight: '-0.25rem' }} />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className={styles.filterSelect}
                aria-label="Sort by"
              >
                <option value="recent">Most Recent</option>
                <option value="oldest">Oldest First</option>
                <option value="most-used">Most Used</option>
                <option value="name-az">Name (A-Z)</option>
                <option value="name-za">Name (Z-A)</option>
              </select>
            </div>
          </div>
        </div>
      )}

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
          {filteredExercises.length === 0 ? (
            <div className={styles.emptyState}>
              {exercises.length === 0 ? (
                <>
                  <h2>No Exercises Yet</h2>
                  <p>Exercises you add to your programs will appear here.</p>
                  <button
                    onClick={() => navigate('/dashboard')}
                    className={styles.emptyStateButton}
                  >
                    Go to Dashboard
                  </button>
                </>
              ) : (
                <>
                  <h2>No Matches</h2>
                  <p>
                    {searchQuery && typeFilter !== 'all'
                      ? `No ${getExerciseTypeLabel(typeFilter).toLowerCase()} exercises match "${searchQuery}"`
                      : searchQuery
                        ? `No exercises match "${searchQuery}"`
                        : `No ${getExerciseTypeLabel(typeFilter).toLowerCase()} exercises found`
                    }
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setTypeFilter('all');
                    }}
                    className={styles.emptyStateButton}
                    style={{ background: 'var(--gray-100)', color: 'var(--gray-700)', boxShadow: 'none' }}
                  >
                    Clear Filters
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              <div className={styles.exerciseList}>
                {filteredExercises.map(exercise => (
                  <ExerciseCard
                    key={exercise.id}
                    exercise={exercise}
                    isEditing={editingId === exercise.id}
                    isDeleting={deletingId === exercise.id}
                    editingName={editingName}
                    saving={saving}
                    onNavigate={() => navigate(`/exercises/${encodeURIComponent(exercise.name)}`)}
                    onStartEdit={(e) => startEditing(exercise, e)}
                    onCancelEdit={cancelEditing}
                    onSaveEdit={saveEdit}
                    onEditNameChange={setEditingName}
                    onStartDelete={(e) => startDeleting(exercise.id, e)}
                    onConfirmDelete={() => confirmDelete(exercise.id)}
                    onCancelDelete={() => setDeletingId(null)}
                  />
                ))}
              </div>

              {/* Summary */}
              <div className={styles.summary}>
                {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
                {typeFilter !== 'all' && ` (${getExerciseTypeLabel(typeFilter).toLowerCase()})`}
                {searchQuery && ` matching "${searchQuery}"`}
              </div>
            </>
          )}
        </main>
      )}
    </div>
  );
}

interface ExerciseCardProps {
  exercise: UserExerciseResponse;
  isEditing: boolean;
  isDeleting: boolean;
  editingName: string;
  saving: boolean;
  onNavigate: () => void;
  onStartEdit: (e: React.MouseEvent) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onEditNameChange: (name: string) => void;
  onStartDelete: (e: React.MouseEvent) => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}

function ExerciseCard({
  exercise,
  isEditing,
  isDeleting,
  editingName,
  saving,
  onNavigate,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onEditNameChange,
  onStartDelete,
  onConfirmDelete,
  onCancelDelete,
}: ExerciseCardProps) {
  const typeColors: Record<string, string> = {
    resistance: styles.typeResistance,
    cardio: styles.typeCardio,
    timed: styles.typeTimed,
    stretch: styles.typeStretch,
  };

  // Delete confirmation view
  if (isDeleting) {
    return (
      <article className={styles.exerciseCard}>
        <div className={styles.deleteConfirm}>
          <p className={styles.deleteMessage}>Delete "{exercise.name}" from your library?</p>
          <p className={styles.deleteNote}>
            This won't remove it from existing programs.
          </p>
          <div className={styles.deleteActions}>
            <button onClick={onConfirmDelete} className={styles.confirmDeleteButton}>
              Delete
            </button>
            <button onClick={onCancelDelete} className={styles.cancelButton}>
              Cancel
            </button>
          </div>
        </div>
      </article>
    );
  }

  // Edit mode view
  if (isEditing) {
    return (
      <article className={styles.exerciseCard}>
        <div className={styles.editForm}>
          <input
            type="text"
            value={editingName}
            onChange={e => onEditNameChange(e.target.value)}
            className={styles.editInput}
            autoFocus
            onKeyDown={e => {
              if (e.key === 'Enter') onSaveEdit();
              if (e.key === 'Escape') onCancelEdit();
            }}
            placeholder="Exercise name"
          />
          <div className={styles.editActions}>
            <button
              onClick={onSaveEdit}
              disabled={saving || !editingName.trim()}
              className={styles.saveButton}
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={onCancelEdit}
              disabled={saving}
              className={styles.cancelButton}
            >
              Cancel
            </button>
          </div>
        </div>
      </article>
    );
  }

  // Normal view - clicking navigates to detail page
  return (
    <article className={styles.exerciseCard}>
      <button
        onClick={onNavigate}
        className={styles.exerciseHeader}
      >
        <div className={styles.exerciseInfo}>
          <h3 className={styles.exerciseName}>{exercise.name}</h3>
          <div className={styles.exerciseMeta}>
            <span className={`${styles.typeBadge} ${typeColors[exercise.exerciseType] || ''}`}>
              {getExerciseTypeLabel(exercise.exerciseType)}
            </span>
            <span className={styles.usageInfo}>
              Used {exercise.useCount}x
            </span>
            <span className={styles.lastUsedInfo}>
              {formatLastUsed(exercise.lastUsedAt)}
            </span>
          </div>
        </div>
        <div className={styles.exerciseActions}>
          <button
            onClick={onStartEdit}
            className={styles.actionButton}
            aria-label={`Edit ${exercise.name}`}
          >
            <Pencil size={16} />
          </button>
          <button
            onClick={onStartDelete}
            className={styles.actionButton}
            aria-label={`Delete ${exercise.name}`}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </button>
    </article>
  );
}
