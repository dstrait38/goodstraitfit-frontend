import { useState, useEffect, useRef, useCallback } from 'react';
import { searchExerciseVariants, type ExerciseVariant } from '../lib/programBuilder';
import styles from '../styles/ExerciseAutocomplete.module.css';

/**
 * ExerciseAutocomplete - Intelligent exercise name input with history-based suggestions.
 *
 * Features:
 * - Debounced search (300ms) to avoid API spam
 * - Dropdown showing exercise variants with weight/sets/reps
 * - Keyboard navigation (arrow keys, enter, escape)
 * - Click outside to close dropdown
 * - Selecting a variant auto-fills the form with historical values
 *
 * Example display: "Bench Press (225 lbs 4x10)"
 */

interface ExerciseAutocompleteProps {
  /** Current exercise name value */
  value: string;
  /** Called when the user types in the input (name only) */
  onChange: (name: string) => void;
  /** Called when the user selects a variant from the dropdown */
  onSelectVariant: (variant: ExerciseVariant) => void;
  /** Placeholder text for the input */
  placeholder?: string;
  /** Whether the input is disabled */
  disabled?: boolean;
}

/** Minimum characters required before searching */
const MIN_SEARCH_LENGTH = 2;
/** Debounce delay in milliseconds */
const DEBOUNCE_MS = 300;

export function ExerciseAutocomplete({
  value,
  onChange,
  onSelectVariant,
  placeholder = 'e.g., Bench Press',
  disabled = false,
}: ExerciseAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [variants, setVariants] = useState<ExerciseVariant[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<number | null>(null);

  /**
   * Performs the search API call with the given query.
   */
  const performSearch = useCallback(async (query: string) => {
    if (query.length < MIN_SEARCH_LENGTH) {
      setVariants([]);
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    try {
      const results = await searchExerciseVariants(query);
      setVariants(results);
      setIsOpen(results.length > 0);
      setHighlightedIndex(-1);
    } catch {
      // Silently fail - user can still type manually
      setVariants([]);
      setIsOpen(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Handles input change with debounced search.
   */
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    // Clear existing debounce timer
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }

    // Set new debounced search
    debounceRef.current = window.setTimeout(() => {
      performSearch(newValue);
    }, DEBOUNCE_MS);
  }, [onChange, performSearch]);

  /**
   * Handles selection of a variant from the dropdown.
   */
  const handleSelect = useCallback((variant: ExerciseVariant) => {
    onChange(variant.name);
    onSelectVariant(variant);
    setIsOpen(false);
    setHighlightedIndex(-1);
    inputRef.current?.blur();
  }, [onChange, onSelectVariant]);

  /**
   * Handles keyboard navigation in the dropdown.
   */
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!isOpen || variants.length === 0) {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev =>
          prev < variants.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev =>
          prev > 0 ? prev - 1 : variants.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < variants.length) {
          handleSelect(variants[highlightedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      case 'Tab':
        // Allow tab to close dropdown naturally
        setIsOpen(false);
        break;
    }
  }, [isOpen, variants, highlightedIndex, handleSelect]);

  /**
   * Handle focus to potentially re-open dropdown.
   */
  const handleFocus = useCallback(() => {
    if (value.length >= MIN_SEARCH_LENGTH && variants.length > 0) {
      setIsOpen(true);
    }
  }, [value, variants]);

  /**
   * Close dropdown when clicking outside.
   */
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Cleanup debounce timer on unmount.
   */
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  /**
   * Scroll highlighted item into view.
   */
  useEffect(() => {
    if (highlightedIndex >= 0 && dropdownRef.current) {
      const highlightedElement = dropdownRef.current.children[highlightedIndex] as HTMLElement;
      highlightedElement?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex]);

  return (
    <div className={styles.container}>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        placeholder={placeholder}
        disabled={disabled}
        className={styles.input}
        autoComplete="off"
        aria-expanded={isOpen}
        aria-autocomplete="list"
        aria-haspopup="listbox"
        role="combobox"
      />

      {isLoading && (
        <span className={styles.loadingIndicator} aria-hidden="true">
          ...
        </span>
      )}

      {isOpen && variants.length > 0 && (
        <div
          ref={dropdownRef}
          className={styles.dropdown}
          role="listbox"
          aria-label="Exercise suggestions"
        >
          {variants.map((variant, index) => (
            <button
              key={`${variant.name}-${variant.variantLabel}-${index}`}
              type="button"
              className={`${styles.option} ${index === highlightedIndex ? styles.highlighted : ''}`}
              onClick={() => handleSelect(variant)}
              onMouseEnter={() => setHighlightedIndex(index)}
              role="option"
              aria-selected={index === highlightedIndex}
            >
              <span className={styles.exerciseName}>{variant.name}</span>
              {variant.variantLabel && (
                <span className={styles.variantLabel}>({variant.variantLabel})</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
