import type { ExerciseType } from '../../lib/programBuilder';
import { EXERCISE_TYPE_ICONS } from '../../utils/exerciseIcons';
import styles from '../../styles/ExerciseFields.module.css';

interface ExerciseTypeSelectorProps {
  selectedType: ExerciseType | null;
  onSelectType: (type: ExerciseType) => void;
}

interface TypeOption {
  type: ExerciseType;
  label: string;
  description: string;
}

const typeOptions: TypeOption[] = [
  { type: 'resistance', label: 'Resistance', description: 'Sets and repetitions' },
  { type: 'cardio', label: 'Cardio', description: 'Distance-based exercises' },
  { type: 'timed', label: 'Timed', description: 'Duration-based holds' },
  { type: 'stretch', label: 'Stretch', description: 'Mobility and flexibility' },
];

export default function ExerciseTypeSelector({
  selectedType,
  onSelectType,
}: ExerciseTypeSelectorProps) {
  return (
    <div className={styles.typeSelectorContainer}>
      <h3 className={styles.typeSelectorTitle}>What type of exercise?</h3>
      <div className={styles.typeGrid}>
        {typeOptions.map((option) => {
          const Icon = EXERCISE_TYPE_ICONS[option.type];
          return (
            <button
              key={option.type}
              type="button"
              className={`${styles.typeCard} ${
                selectedType === option.type ? styles.typeCardSelected : ''
              }`}
              onClick={() => onSelectType(option.type)}
            >
              {Icon && <Icon className={styles.typeIcon} size={24} />}
              <div className={styles.typeLabel}>{option.label}</div>
              <div className={styles.typeDescription}>{option.description}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
