import type { FieldCategory } from '../../lib/exerciseFields';
import { FIELD_CATEGORIES } from '../../lib/exerciseFields';
import {
  Repeat,
  Weight,
  Route,
  Clock,
  RefreshCw,
  Flame,
  ArrowDownUp,
  Settings2,
  Maximize2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import styles from '../../styles/FieldCategoryToggle.module.css';

const CATEGORY_ICONS: Record<FieldCategory, LucideIcon> = {
  setsReps: Repeat,
  load: Weight,
  distance: Route,
  time: Clock,
  intervals: RefreshCw,
  intensity: Flame,
  tempo: ArrowDownUp,
  modifiers: Settings2,
  stretch: Maximize2,
};

interface FieldCategoryToggleProps {
  category: FieldCategory;
  enabled: boolean;
  onToggle: (category: FieldCategory) => void;
  hasData?: boolean;
}

/**
 * Toggle chip for a field category.
 * Shows the category icon and label, with visual states for enabled/disabled/has data.
 */
export default function FieldCategoryToggle({
  category,
  enabled,
  onToggle,
  hasData = false,
}: FieldCategoryToggleProps) {
  const categoryInfo = FIELD_CATEGORIES[category];
  const Icon = CATEGORY_ICONS[category];

  return (
    <button
      type="button"
      className={`${styles.toggle} ${enabled ? styles.enabled : ''} ${hasData ? styles.hasData : ''}`}
      onClick={() => onToggle(category)}
      title={categoryInfo.description}
    >
      <Icon className={styles.icon} size={14} />
      <span className={styles.label}>{categoryInfo.label}</span>
    </button>
  );
}

interface FieldCategoryTogglesProps {
  enabledCategories: FieldCategory[];
  onToggle: (category: FieldCategory) => void;
  categoriesWithData?: FieldCategory[];
  showAll?: boolean;
}

/**
 * Row of toggle chips for all field categories.
 * Used at the top of the exercise editor to enable/disable field groups.
 */
export function FieldCategoryToggles({
  enabledCategories,
  onToggle,
  categoriesWithData = [],
  showAll = false,
}: FieldCategoryTogglesProps) {
  // Show enabled categories first, then others if showAll is true
  const categories: FieldCategory[] = showAll
    ? (['setsReps', 'load', 'distance', 'time', 'intervals', 'intensity', 'tempo', 'modifiers'] as FieldCategory[])
    : enabledCategories;

  // If not showing all, also show categories with data that aren't enabled
  const additionalWithData = showAll
    ? []
    : categoriesWithData.filter(c => !enabledCategories.includes(c));

  const allToShow = [...new Set([...categories, ...additionalWithData])];

  return (
    <div className={styles.container}>
      {allToShow.map(category => (
        <FieldCategoryToggle
          key={category}
          category={category}
          enabled={enabledCategories.includes(category)}
          onToggle={onToggle}
          hasData={categoriesWithData.includes(category)}
        />
      ))}
      {!showAll && allToShow.length < 8 && (
        <button
          type="button"
          className={styles.moreButton}
          onClick={() => onToggle('modifiers')} // This will be handled by parent to show all
          title="Show more field categories"
        >
          +
        </button>
      )}
    </div>
  );
}
