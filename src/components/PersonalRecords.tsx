import { useState, useEffect, useMemo } from 'react';
import { Trophy } from 'lucide-react';
import styles from '../styles/PersonalRecords.module.css';
import {
  getPersonalRecords,
  formatWeight,
  getPRTypeLabel,
  type PersonalRecordResponse,
} from '../lib/sessionTracking';

interface PersonalRecordsProps {
  /** Limit the number of PRs displayed */
  limit?: number;
  /** Show only specific PR types */
  prTypes?: string[];
  /** Callback when a PR is clicked */
  onPRClick?: (pr: PersonalRecordResponse) => void;
}

/**
 * Component displaying personal records.
 * Can be used standalone or embedded in other pages.
 */
export default function PersonalRecords({
  limit,
  prTypes,
  onPRClick,
}: PersonalRecordsProps) {
  const [prs, setPrs] = useState<PersonalRecordResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string | null>(null);

  useEffect(() => {
    async function loadPRs() {
      try {
        const data = await getPersonalRecords();
        setPrs(data);
      } catch {
        setError('Failed to load personal records');
      } finally {
        setLoading(false);
      }
    }
    loadPRs();
  }, []);

  // Filter and limit PRs
  const displayPRs = useMemo(() => {
    let filtered = prs;

    // Filter by allowed PR types
    if (prTypes && prTypes.length > 0) {
      filtered = filtered.filter(pr => prTypes.includes(pr.prType));
    }

    // Filter by selected type
    if (filterType) {
      filtered = filtered.filter(pr => pr.prType === filterType);
    }

    // Apply limit
    if (limit) {
      filtered = filtered.slice(0, limit);
    }

    return filtered;
  }, [prs, prTypes, filterType, limit]);

  // Get unique PR types for filter
  const availableTypes = useMemo(() => {
    const types = new Set(prs.map(pr => pr.prType));
    return Array.from(types);
  }, [prs]);

  // Group PRs by exercise
  const groupedPRs = useMemo(() => {
    const groups = new Map<string, PersonalRecordResponse[]>();
    for (const pr of displayPRs) {
      const existing = groups.get(pr.exerciseName) || [];
      existing.push(pr);
      groups.set(pr.exerciseName, existing);
    }
    return groups;
  }, [displayPRs]);

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorState}>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  if (prs.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <Trophy size={32} className={styles.emptyIcon} />
          <h3>No Personal Records Yet</h3>
          <p>Complete sessions to start tracking your PRs!</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Filter chips */}
      {availableTypes.length > 1 && !limit && (
        <div className={styles.filters}>
          <button
            onClick={() => setFilterType(null)}
            className={`${styles.filterChip} ${filterType === null ? styles.filterActive : ''}`}
          >
            All
          </button>
          {availableTypes.map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`${styles.filterChip} ${filterType === type ? styles.filterActive : ''}`}
            >
              {getPRTypeLabel(type)}
            </button>
          ))}
        </div>
      )}

      {/* PR list grouped by exercise */}
      <div className={styles.prList}>
        {Array.from(groupedPRs.entries()).map(([exerciseName, exercisePRs]) => (
          <div key={exerciseName} className={styles.exerciseGroup}>
            <h4 className={styles.exerciseName}>{exerciseName}</h4>
            <div className={styles.prCards}>
              {exercisePRs.map(pr => (
                <PRCard
                  key={pr.id}
                  pr={pr}
                  onClick={onPRClick ? () => onPRClick(pr) : undefined}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface PRCardProps {
  pr: PersonalRecordResponse;
  onClick?: () => void;
}

function PRCard({ pr, onClick }: PRCardProps) {
  const formattedValue = formatPRValue(pr);
  const dateStr = formatPRDate(pr.achievedAt);

  return (
    <article
      className={styles.prCard}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className={styles.prBadge}>PR</div>
      <div className={styles.prInfo}>
        <span className={styles.prType}>{getPRTypeLabel(pr.prType)}</span>
        <span className={styles.prValue}>{formattedValue}</span>
        <span className={styles.prDate}>{dateStr}</span>
      </div>
    </article>
  );
}

/**
 * Format PR value based on type.
 */
function formatPRValue(pr: PersonalRecordResponse): string {
  switch (pr.prType) {
    case '1rm':
    case 'e1rm':
    case '3rm':
    case '5rm':
    case '10rm':
      if (pr.weight) {
        return formatWeight(Number(pr.weight), pr.weightUnit || 'lbs');
      }
      // Bodyweight PR - show reps
      return pr.value ? `BW × ${pr.value} reps` : 'BW';

    case 'max_reps':
      return `${pr.value} reps`;

    case 'max_volume':
      return pr.value > 1000
        ? `${(Number(pr.value) / 1000).toFixed(1)}k ${pr.valueUnit || 'lbs'}`
        : `${pr.value} ${pr.valueUnit || 'lbs'}`;

    case 'max_distance':
      return `${pr.value} ${pr.valueUnit || 'mi'}`;

    default:
      return `${pr.value} ${pr.valueUnit || ''}`.trim();
  }
}

/**
 * Format PR date.
 */
function formatPRDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
