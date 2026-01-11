import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProgram } from '../lib/createProgram';
import { getErrorMessage } from '../lib/api';
import styles from '../styles/CreateProgramModal.module.css';

interface CreateProgramModalProps {
  isOpen: boolean;
  onClose: () => void;
  isFirstProgram?: boolean;
}

export default function CreateProgramModal({ isOpen, onClose, isFirstProgram = false }: CreateProgramModalProps) {
  const [programName, setProgramName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await createProgram({
        name: programName,
        isActive: isFirstProgram
      });

      const programId = response.data.program.id;

      // Navigate to builder page
      navigate(`/program/${programId}/edit`);
    } catch (error) {
      setError(getErrorMessage(error, 'Failed to create program'));
      setLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={handleBackdropClick}>
      <div className={styles.modalContent}>
        <div className={styles.modalHeader}>
          <h2>Create New Program</h2>
          <button
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="programName" className={styles.label}>
              What would you like to call this program?
            </label>
            <input
              id="programName"
              type="text"
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              placeholder="e.g., Summer Training Program"
              className={styles.input}
              autoFocus
              required
            />
          </div>

          {error && (
            <div className={styles.errorMessage}>
              {error}
            </div>
          )}

          <div className={styles.buttonGroup}>
            <button
              type="button"
              onClick={onClose}
              className={styles.cancelButton}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.createButton}
              disabled={loading || !programName.trim()}
            >
              {loading ? 'Creating...' : 'Create & Build'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
