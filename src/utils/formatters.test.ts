import { describe, it, expect } from 'vitest'
import {
  getExerciseTypeLabel,
  getExerciseTypeInfo,
  formatShortDate,
  formatExerciseDisplaySimple,
} from './formatters'
import type { ExerciseResponse } from '../lib/programBuilder'

// Helper to create a mock exercise
function createExercise(overrides: Partial<ExerciseResponse> = {}): ExerciseResponse {
  return {
    id: 1,
    programSessionId: 1,
    name: 'Test Exercise',
    exerciseType: 'resistance',
    order: 1,
    ...overrides,
  }
}

describe('getExerciseTypeLabel', () => {
  it('returns "Strength" for "resistance"', () => {
    expect(getExerciseTypeLabel('resistance')).toBe('Strength')
  })

  it('returns "Cardio" for "cardio"', () => {
    expect(getExerciseTypeLabel('cardio')).toBe('Cardio')
  })

  it('returns "Timed" for "timed"', () => {
    expect(getExerciseTypeLabel('timed')).toBe('Timed')
  })

  it('returns "Stretch" for "stretch"', () => {
    expect(getExerciseTypeLabel('stretch')).toBe('Stretch')
  })

  it('returns raw value for unknown type', () => {
    expect(getExerciseTypeLabel('custom')).toBe('custom')
    expect(getExerciseTypeLabel('unknown')).toBe('unknown')
  })
})

describe('getExerciseTypeInfo', () => {
  it('returns object with label for known types', () => {
    expect(getExerciseTypeInfo('resistance')).toEqual({ label: 'Strength' })
    expect(getExerciseTypeInfo('cardio')).toEqual({ label: 'Cardio' })
  })

  it('returns raw value as label for unknown types', () => {
    expect(getExerciseTypeInfo('custom')).toEqual({ label: 'custom' })
  })
})

describe('formatShortDate', () => {
  it('formats ISO date string correctly', () => {
    // Using a fixed date to avoid locale issues
    const result = formatShortDate('2025-12-25T10:00:00.000Z')

    // Check that it contains expected parts (locale-independent)
    expect(result).toMatch(/Dec/)
    expect(result).toMatch(/25/)
    expect(result).toMatch(/2025/)
  })

  it('handles different date strings', () => {
    // Use a date with time that won't be affected by timezone
    const result = formatShortDate('2025-06-20T12:00:00.000Z')

    expect(result).toMatch(/Jun/)
    expect(result).toMatch(/20/)
  })
})

describe('formatExerciseDisplaySimple', () => {
  describe('resistance exercises', () => {
    it('formats as "sets x reps @ weight unit"', () => {
      const exercise = createExercise({
        exerciseType: 'resistance',
        resistanceFields: { sets: 3, reps: 10 },
        weight: 135,
        weightUnit: 'lbs',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('3 x 10 @ 135 lbs')
    })

    it('shows (BW) when no weight specified', () => {
      const exercise = createExercise({
        exerciseType: 'resistance',
        resistanceFields: { sets: 3, reps: 10 },
        weight: undefined,
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('3 x 10 (BW)')
    })

    it('handles rep ranges with repsMax', () => {
      const exercise = createExercise({
        exerciseType: 'resistance',
        resistanceFields: { sets: 3, reps: 8, repsMax: 12 },
        weight: 100,
        weightUnit: 'kg',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('3 x 8-12 @ 100 kg')
    })

    it('shows just sets when no reps', () => {
      const exercise = createExercise({
        exerciseType: 'resistance',
        resistanceFields: { sets: 5 },
        weight: 200,
        weightUnit: 'lbs',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('5 sets @ 200 lbs')
    })

    it('shows just reps when no sets', () => {
      const exercise = createExercise({
        exerciseType: 'resistance',
        resistanceFields: { reps: 15 },
        weight: 50,
        weightUnit: 'lbs',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('15 reps @ 50 lbs')
    })

    it('shows just weight when no sets or reps', () => {
      const exercise = createExercise({
        exerciseType: 'resistance',
        weight: 225,
        weightUnit: 'lbs',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('225 lbs')
    })

    it('returns "Bodyweight" when no data at all', () => {
      const exercise = createExercise({
        exerciseType: 'resistance',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('Bodyweight')
    })

    it('uses data field when present', () => {
      const exercise = createExercise({
        exerciseType: 'resistance',
        data: {
          sets: 4,
          reps: 6,
          weight: 315,
          weightUnit: 'lbs',
        },
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('4 x 6 @ 315 lbs')
    })
  })

  describe('cardio exercises', () => {
    it('formats distance and duration', () => {
      const exercise = createExercise({
        exerciseType: 'cardio',
        cardioFields: {
          distance: 5,
          distanceUnit: 'mi',
          targetDuration: 1800, // 30 min
        },
      })

      const result = formatExerciseDisplaySimple(exercise)
      expect(result).toContain('5 mi')
    })

    it('includes pace when available', () => {
      const exercise = createExercise({
        exerciseType: 'cardio',
        cardioFields: {
          distance: 5,
          distanceUnit: 'mi',
          targetPace: '8:00',
        },
      })

      const result = formatExerciseDisplaySimple(exercise)
      expect(result).toContain('@ 8:00/mi')
    })

    it('returns "Cardio" when no data', () => {
      const exercise = createExercise({
        exerciseType: 'cardio',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('Cardio')
    })
  })

  describe('timed exercises', () => {
    it('formats rounds and duration', () => {
      const exercise = createExercise({
        exerciseType: 'timed',
        timedFields: {
          rounds: 3,
          duration: 60,
        },
      })

      const result = formatExerciseDisplaySimple(exercise)
      expect(result).toContain('3 x')
      expect(result).toContain('1:00')
    })

    it('includes weight when specified', () => {
      const exercise = createExercise({
        exerciseType: 'timed',
        timedFields: {
          rounds: 4,
          duration: 30,
        },
        weight: 50,
        weightUnit: 'lbs',
      })

      const result = formatExerciseDisplaySimple(exercise)
      expect(result).toContain('@ 50 lbs')
    })

    it('returns "Timed" when no data', () => {
      const exercise = createExercise({
        exerciseType: 'timed',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('Timed')
    })
  })

  describe('stretch exercises', () => {
    it('formats hold duration', () => {
      const exercise = createExercise({
        exerciseType: 'stretch',
        data: {
          duration: 30,
        },
      })

      const result = formatExerciseDisplaySimple(exercise)
      expect(result).toContain(':30')
    })

    it('includes "each side" when perSide is true', () => {
      const exercise = createExercise({
        exerciseType: 'stretch',
        data: {
          duration: 30,
          perSide: true,
        },
      })

      const result = formatExerciseDisplaySimple(exercise)
      expect(result).toContain('each side')
    })

    it('returns "Stretch" when no data', () => {
      const exercise = createExercise({
        exerciseType: 'stretch',
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('Stretch')
    })
  })

  describe('unknown exercise type', () => {
    it('returns type name for unknown types', () => {
      const exercise = createExercise({
        exerciseType: 'custom' as never,
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('custom')
    })

    it('returns "Exercise" for undefined type', () => {
      const exercise = createExercise({
        exerciseType: undefined as never,
      })

      expect(formatExerciseDisplaySimple(exercise)).toBe('Exercise')
    })
  })
})
