/**
 * ExerciseTypeDropdown - Accessible pill button dropdown for selecting exercise type.
 * Uses shared config from exerciseTypeConfig.ts for consistent styling.
 */
import { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ExerciseType } from '../../lib/programBuilder';
import { EXERCISE_TYPE_CONFIG, EXERCISE_TYPES, getTypeClassSuffix } from '../../lib/exerciseTypeConfig';
import styles from '../../styles/SessionEditorModal.module.css';

interface ExerciseTypeDropdownProps {
  value: ExerciseType;
  onChange: (type: ExerciseType) => void;
}

export default function ExerciseTypeDropdown({ value, onChange }: ExerciseTypeDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const config = EXERCISE_TYPE_CONFIG[value];
  const Icon = config.icon;
  const pillClass = styles[`typePill${getTypeClassSuffix(value)}`];

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setFocusedIndex(-1);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Focus management
  useEffect(() => {
    if (isOpen && focusedIndex >= 0) {
      optionsRef.current[focusedIndex]?.focus();
    }
  }, [focusedIndex, isOpen]);

  function handleSelect(type: ExerciseType) {
    onChange(type);
    setIsOpen(false);
    setFocusedIndex(-1);
    buttonRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
        setFocusedIndex(0);
      }
      return;
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setFocusedIndex(-1);
        buttonRef.current?.focus();
        break;
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % EXERCISE_TYPES.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + EXERCISE_TYPES.length) % EXERCISE_TYPES.length);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (focusedIndex >= 0) {
          handleSelect(EXERCISE_TYPES[focusedIndex]);
        }
        break;
      case 'Home':
        e.preventDefault();
        setFocusedIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setFocusedIndex(EXERCISE_TYPES.length - 1);
        break;
    }
  }

  return (
    <div ref={containerRef} className={styles.dropdownContainer}>
      <button
        ref={buttonRef}
        type="button"
        className={`${styles.typePill} ${pillClass}`}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        aria-label="Exercise type"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <Icon size={16} aria-hidden="true" />
        <span>{config.label}</span>
        <ChevronDown size={14} style={{ marginLeft: 2, opacity: 0.7 }} aria-hidden="true" />
      </button>

      {isOpen && (
        <div className={styles.typeDropdown} role="listbox" aria-label="Exercise types">
          {EXERCISE_TYPES.map((type, index) => {
            const typeConfig = EXERCISE_TYPE_CONFIG[type];
            const TypeIcon = typeConfig.icon;
            const isSelected = type === value;

            return (
              <button
                key={type}
                ref={(el) => { optionsRef.current[index] = el; }}
                type="button"
                role="option"
                aria-selected={isSelected}
                tabIndex={index === focusedIndex ? 0 : -1}
                className={`${styles.typeOption} ${isSelected ? styles.typeOptionSelected : ''}`}
                onClick={() => handleSelect(type)}
                onKeyDown={handleKeyDown}
              >
                <span
                  className={styles.typeOptionIcon}
                  style={{ backgroundColor: typeConfig.backgroundColor, color: typeConfig.color }}
                  aria-hidden="true"
                >
                  <TypeIcon size={14} />
                </span>
                <span>{typeConfig.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
