import { describe, it, expect } from 'vitest'
import { analyzeProgramIntelligence, type ProgramInsight } from './programIntelligence'
import type { ProgramDetailResponse, ExerciseResponse, WeekResponse, SessionResponse } from './programBuilder'

// Helper to create an exercise
function createExercise(overrides: Partial<ExerciseResponse> = {}): ExerciseResponse {
  return {
    id: 1,
    programSessionId: 1,
    name: 'Bench Press',
    exerciseType: 'resistance',
    order: 1,
    resistanceFields: { sets: 3, reps: 10 },
    ...overrides,
  }
}

// Helper to create a session
function createSession(exercises: ExerciseResponse[] = []): SessionResponse {
  return {
    id: 1,
    programWeekId: 1,
    name: 'Day 1',
    order: 1,
    exercises,
  }
}

// Helper to create a week
function createWeek(sessions: SessionResponse[] = []): WeekResponse {
  return {
    id: 1,
    programId: 1,
    weekNumber: 1,
    sessions,
  }
}

// Helper to create a program
function createProgram(weeks: WeekResponse[] = []): ProgramDetailResponse {
  return {
    id: 1,
    name: 'Test Program',
    isActive: true,
    weeks,
  }
}

describe('analyzeProgramIntelligence', () => {
  describe('empty program', () => {
    it('returns "Add Exercises" suggestion for empty program', () => {
      const program = createProgram([createWeek([createSession([])])])
      const insights = analyzeProgramIntelligence(program)

      expect(insights).toHaveLength(1)
      expect(insights[0].id).toBe('empty-program')
      expect(insights[0].type).toBe('suggestion')
      expect(insights[0].title).toBe('Add Exercises')
    })

    it('returns "Add Exercises" for program with no weeks', () => {
      const program = createProgram([])
      const insights = analyzeProgramIntelligence(program)

      expect(insights).toHaveLength(1)
      expect(insights[0].id).toBe('empty-program')
    })
  })

  describe('balance insights', () => {
    it('warns when push exercises exist but no pull', () => {
      const program = createProgram([
        createWeek([
          createSession([
            createExercise({ name: 'Bench Press', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Shoulder Press', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const warning = insights.find(i => i.id === 'no-pull')

      expect(warning).toBeDefined()
      expect(warning?.type).toBe('warning')
      expect(warning?.category).toBe('balance')
    })

    it('suggests when push volume > 1.5x pull volume', () => {
      const program = createProgram([
        createWeek([
          createSession([
            // Push: 4 * 4 = 16 sets
            createExercise({ name: 'Bench Press', resistanceFields: { sets: 4, reps: 10 } }),
            createExercise({ name: 'Incline Press', resistanceFields: { sets: 4, reps: 10 } }),
            createExercise({ name: 'Shoulder Press', resistanceFields: { sets: 4, reps: 10 } }),
            createExercise({ name: 'Chest Fly', resistanceFields: { sets: 4, reps: 10 } }),
            // Pull: 3 sets
            createExercise({ name: 'Barbell Row', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const suggestion = insights.find(i => i.id === 'push-heavy')

      expect(suggestion).toBeDefined()
      expect(suggestion?.type).toBe('suggestion')
    })

    it('warns when horizontal push exists but no rows', () => {
      const program = createProgram([
        createWeek([
          createSession([
            createExercise({ name: 'Bench Press', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Lat Pulldown', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const warning = insights.find(i => i.id === 'no-rows')

      expect(warning).toBeDefined()
      expect(warning?.type).toBe('warning')
    })

    it('suggests vertical pull when vertical push exists without it', () => {
      const program = createProgram([
        createWeek([
          createSession([
            createExercise({ name: 'Overhead Press', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Barbell Row', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const suggestion = insights.find(i => i.id === 'no-vertical-pull')

      expect(suggestion).toBeDefined()
      expect(suggestion?.type).toBe('suggestion')
    })

    it('warns when upper body exists but no legs', () => {
      const program = createProgram([
        createWeek([
          createSession([
            createExercise({ name: 'Bench Press', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Barbell Row', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const warning = insights.find(i => i.id === 'no-legs')

      expect(warning).toBeDefined()
      expect(warning?.type).toBe('warning')
    })

    it('suggests when leg volume > 2x upper body', () => {
      const program = createProgram([
        createWeek([
          createSession([
            // Legs: 5 * 4 = 20 sets
            createExercise({ name: 'Squat', resistanceFields: { sets: 5, reps: 5 } }),
            createExercise({ name: 'Leg Press', resistanceFields: { sets: 5, reps: 10 } }),
            createExercise({ name: 'Leg Curl', resistanceFields: { sets: 5, reps: 12 } }),
            createExercise({ name: 'Calf Raise', resistanceFields: { sets: 5, reps: 15 } }),
            // Upper: 3 sets
            createExercise({ name: 'Bench Press', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const suggestion = insights.find(i => i.id === 'leg-heavy')

      expect(suggestion).toBeDefined()
      expect(suggestion?.type).toBe('suggestion')
    })
  })

  describe('variety insights', () => {
    it('suggests hip hinge when squat pattern exists but no deadlift', () => {
      const program = createProgram([
        createWeek([
          createSession([
            createExercise({ name: 'Squat', resistanceFields: { sets: 3, reps: 5 } }),
            createExercise({ name: 'Leg Press', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Bench Press', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Barbell Row', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Pull-up', resistanceFields: { sets: 3, reps: 8 } }),
            createExercise({ name: 'Shoulder Press', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const suggestion = insights.find(i => i.id === 'no-hinge')

      expect(suggestion).toBeDefined()
      expect(suggestion?.type).toBe('suggestion')
      expect(suggestion?.category).toBe('variety')
    })

    it('suggests direct arm work when upper volume > 10 sets but no arms', () => {
      const program = createProgram([
        createWeek([
          createSession([
            createExercise({ name: 'Bench Press', resistanceFields: { sets: 4, reps: 10 } }),
            createExercise({ name: 'Incline Press', resistanceFields: { sets: 4, reps: 10 } }),
            createExercise({ name: 'Barbell Row', resistanceFields: { sets: 4, reps: 10 } }),
            createExercise({ name: 'Pull-up', resistanceFields: { sets: 3, reps: 8 } }),
            createExercise({ name: 'Squat', resistanceFields: { sets: 4, reps: 5 } }),
            createExercise({ name: 'Deadlift', resistanceFields: { sets: 3, reps: 5 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const suggestion = insights.find(i => i.id === 'no-arms')

      expect(suggestion).toBeDefined()
      expect(suggestion?.type).toBe('suggestion')
      expect(suggestion?.category).toBe('variety')
    })
  })

  describe('recovery insights', () => {
    it('warns when >= 6 sessions per week', () => {
      const program = createProgram([
        createWeek([
          createSession([createExercise({ name: 'Squat' })]),
          createSession([createExercise({ name: 'Bench' })]),
          createSession([createExercise({ name: 'Deadlift' })]),
          createSession([createExercise({ name: 'OHP' })]),
          createSession([createExercise({ name: 'Row' })]),
          createSession([createExercise({ name: 'Pullup' })]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const warning = insights.find(i => i.id === 'high-frequency')

      expect(warning).toBeDefined()
      expect(warning?.type).toBe('warning')
      expect(warning?.category).toBe('recovery')
    })

    it('gives positive feedback for 4-6 sessions per week', () => {
      const program = createProgram([
        createWeek([
          createSession([createExercise({ name: 'Squat' })]),
          createSession([createExercise({ name: 'Bench' })]),
          createSession([createExercise({ name: 'Deadlift' })]),
          createSession([createExercise({ name: 'OHP' })]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const positive = insights.find(i => i.id === 'good-frequency')

      expect(positive).toBeDefined()
      expect(positive?.type).toBe('positive')
    })
  })

  describe('volume insights', () => {
    it('suggests splitting when > 25 sets per session', () => {
      const program = createProgram([
        createWeek([
          createSession([
            ...Array.from({ length: 9 }, (_, i) =>
              createExercise({ id: i, name: `Exercise ${i}`, resistanceFields: { sets: 3, reps: 10 } })
            ),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const suggestion = insights.find(i => i.id === 'high-volume')

      expect(suggestion).toBeDefined()
      expect(suggestion?.type).toBe('suggestion')
      expect(suggestion?.category).toBe('volume')
    })
  })

  describe('positive feedback', () => {
    it('returns "Well-Balanced" when no warnings and >= 6 exercises', () => {
      const program = createProgram([
        createWeek([
          createSession([
            createExercise({ name: 'Squat', resistanceFields: { sets: 3, reps: 5 } }),
            createExercise({ name: 'Deadlift', resistanceFields: { sets: 3, reps: 5 } }),
            createExercise({ name: 'Bench Press', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Barbell Row', resistanceFields: { sets: 3, reps: 10 } }),
            createExercise({ name: 'Pull-up', resistanceFields: { sets: 3, reps: 8 } }),
            createExercise({ name: 'Overhead Press', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
          createSession([
            createExercise({ name: 'Leg Press', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
          createSession([
            createExercise({ name: 'Lat Pulldown', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
          createSession([
            createExercise({ name: 'Dumbbell Row', resistanceFields: { sets: 3, reps: 10 } }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)
      const wellBalanced = insights.find(i => i.id === 'well-balanced')

      expect(wellBalanced).toBeDefined()
      expect(wellBalanced?.type).toBe('positive')
      expect(wellBalanced?.category).toBe('balance')
    })
  })

  describe('insight structure', () => {
    it('each insight has required properties', () => {
      const program = createProgram([
        createWeek([
          createSession([
            createExercise({ name: 'Bench Press' }),
          ]),
        ]),
      ])

      const insights = analyzeProgramIntelligence(program)

      for (const insight of insights) {
        expect(insight).toHaveProperty('id')
        expect(insight).toHaveProperty('type')
        expect(insight).toHaveProperty('category')
        expect(insight).toHaveProperty('title')
        expect(insight).toHaveProperty('description')
        expect(['warning', 'suggestion', 'positive']).toContain(insight.type)
        expect(['balance', 'volume', 'recovery', 'variety']).toContain(insight.category)
      }
    })
  })
})
