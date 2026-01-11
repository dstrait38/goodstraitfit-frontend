import { useMemo, useState } from 'react';
import { Dumbbell, Flame, Trophy, Target, Star, Zap, Lock } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import styles from '../styles/Achievements.module.css';
import type { SessionLogResponse } from '../lib/sessionTracking';
import {
  calculateAchievements,
  getAchievementsByCategory,
  formatNumber,
  type AchievementWithProgress,
} from '../lib/achievements';

const ICON_MAP: Record<string, LucideIcon> = {
  dumbbell: Dumbbell,
  flame: Flame,
  trophy: Trophy,
  target: Target,
  star: Star,
  zap: Zap,
};

const CATEGORY_LABELS = {
  workout: 'Workouts',
  streak: 'Streaks',
  volume: 'Volume',
};

interface AchievementsProps {
  sessions: SessionLogResponse[];
}

/**
 * Achievements component displaying workout milestones, streaks, and volume goals.
 */
export default function Achievements({ sessions }: AchievementsProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'workout' | 'streak' | 'volume'>('all');

  const achievements = useMemo(() => calculateAchievements(sessions), [sessions]);
  const byCategory = useMemo(() => getAchievementsByCategory(achievements), [achievements]);

  // Count unlocked achievements
  const unlockedCount = achievements.filter(a => a.isUnlocked).length;
  const totalCount = achievements.length;

  // Filter achievements based on selected category
  const displayedAchievements = selectedCategory === 'all'
    ? achievements
    : byCategory[selectedCategory];

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>
            <Trophy size={22} />
            Achievements
          </h2>
          <span className={styles.progress}>
            {unlockedCount}/{totalCount}
          </span>
        </div>

        {/* Overall progress bar */}
        <div className={styles.overallProgress}>
          <div
            className={styles.overallProgressFill}
            style={{ width: `${(unlockedCount / totalCount) * 100}%` }}
          />
        </div>
      </header>

      {/* Category filter */}
      <div className={styles.categoryTabs}>
        <button
          className={`${styles.categoryTab} ${selectedCategory === 'all' ? styles.categoryTabActive : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          All
        </button>
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            className={`${styles.categoryTab} ${selectedCategory === key ? styles.categoryTabActive : ''}`}
            onClick={() => setSelectedCategory(key as 'workout' | 'streak' | 'volume')}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Achievement grid */}
      <div className={styles.grid}>
        {displayedAchievements.map(achievement => (
          <AchievementCard key={achievement.id} achievement={achievement} />
        ))}
      </div>
    </div>
  );
}

function AchievementCard({ achievement }: { achievement: AchievementWithProgress }) {
  const Icon = ICON_MAP[achievement.icon] || Trophy;
  const isUnlocked = achievement.isUnlocked;

  // Format current/target display
  const formatValue = (value: number, category: string) => {
    if (category === 'volume') {
      return formatNumber(value);
    }
    return value.toString();
  };

  return (
    <div className={`${styles.card} ${isUnlocked ? styles.cardUnlocked : styles.cardLocked}`}>
      <div className={`${styles.iconWrapper} ${isUnlocked ? styles.iconUnlocked : ''}`}>
        {isUnlocked ? (
          <Icon size={24} className={styles.icon} />
        ) : (
          <Lock size={20} className={styles.lockIcon} />
        )}
      </div>

      <div className={styles.cardContent}>
        <h3 className={styles.cardTitle}>{achievement.title}</h3>
        <p className={styles.cardDescription}>{achievement.description}</p>

        {/* Progress display */}
        <div className={styles.cardProgress}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${achievement.progress}%` }}
            />
          </div>
          <span className={styles.progressText}>
            {formatValue(achievement.current, achievement.category)}
            {' / '}
            {formatValue(achievement.threshold, achievement.category)}
          </span>
        </div>
      </div>

      {isUnlocked && <div className={styles.unlockedBadge}>Unlocked</div>}
    </div>
  );
}
