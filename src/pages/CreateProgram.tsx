import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import styles from '../styles/Login.module.css';
import { createProgram } from '../lib/createProgram';
import { getErrorMessage } from '../lib/api';

const createProgramSchema = z.object({
  name: z.string().min(2, 'Program name is required'),
  activityType: z.string().min(2, 'Activity type is required'),
});

type CreateProgramFormData = z.infer<typeof createProgramSchema>;

export default function CreateProgramPage() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateProgramFormData>({
    resolver: zodResolver(createProgramSchema),
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();

  const onSubmit = async (data: CreateProgramFormData) => {
    setErrorMessage(null);
    try {
      await createProgram({ ...data, isActive: true });
      navigate('/dashboard');
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to create program. Please try again.'));
    }
  };

  return (
    <section className={styles.login}>
      <div className={`container ${styles.loginContainer}`}>
        <div className={styles.loginCard}>
          <h1 className={styles.headline}>Create Program</h1>
          <p className={styles.subheadline}>Set up your new fitness program.</p>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
            <div className={styles.inputGroup}>
              <label htmlFor="name" className={styles.label}>Program Name</label>
              <input
                id="name"
                type="text"
                placeholder="Program name"
                {...register('name')}
                className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
                autoComplete="off"
              />
              {errors.name && <p className={styles.error}>{errors.name.message}</p>}
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="activityType" className={styles.label}>Activity Type</label>
              <input
                id="activityType"
                type="text"
                placeholder="e.g. Running, Yoga"
                {...register('activityType')}
                className={`${styles.input} ${errors.activityType ? styles.inputError : ''}`}
                autoComplete="off"
              />
              {errors.activityType && <p className={styles.error}>{errors.activityType.message}</p>}
            </div>

            {errorMessage && (
              <div className={styles.errorContainer}>
                <p className={styles.error}>{errorMessage}</p>
              </div>
            )}

            <button type="submit" className={styles.ctaButton} disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create Program'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
