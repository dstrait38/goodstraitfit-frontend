import { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from '../../../styles/SessionEditorModal.module.css';

interface UnitDropdownProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

export default function UnitDropdown({ value, options, onChange }: UnitDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (option: string) => {
    onChange(option);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={styles.unitDropdownContainer}>
      <button
        type="button"
        className={styles.unitDropdownPill}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {value}
        <ChevronDown size={14} />
      </button>
      {isOpen && (
        <div className={styles.unitDropdownMenu} role="listbox">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              className={`${styles.unitDropdownOption} ${option === value ? styles.unitDropdownOptionSelected : ''}`}
              onClick={() => handleSelect(option)}
              role="option"
              aria-selected={option === value}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
