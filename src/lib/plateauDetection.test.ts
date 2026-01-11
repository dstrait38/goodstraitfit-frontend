import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { detectPlateau, getPlateauStrategies, type PlateauResult } from './plateauDetection'
import type { SetLogResponse } from './sessionTracking'

// Helper to create a mock set
function createSet(overrides: Partial<SetLogResponse> = {}): SetLogResponse {
  return {
    id: 1,
    sessionLogId: 1,
    exerciseName: 'Bench Press',
    exerciseType: 'resistance',
    setNumber: 1,
    orderInSession: 1,
    performedAt: new Date().toISOString(),
    weight: 135,
    weightUnit: 'lbs',
    reps: 10,
    isPR: false,
    ...overrides,
  }
}

// Helper to create a date N weeks ago
function weeksAgo(weeks: number): string {
  const date = new Date()
  date.setDate(date.getDate() - weeks * 7)
  return date.toISOString()
}

// Helper to create a date N days ago
function daysAgo(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

describe('detectPlateau', () => {
  beforeEach(() => {
    // Mock Math.random for deterministic suggestion selection
    vi.spyOn(Math, 'random').mockReturnValue(0)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('insufficient history', () => {
    it('returns not plateaued when history is empty', () => {
      const result = detectPlateau([])

      expect(result.isPlateaued).toBe(false)
      expect(result.weeksSinceProgress).toBe(0)
      expect(result.lastProgressDate).toBeNull()
      expect(result.currentBest).toBeNull()
      expect(result.suggestion).toBeNull()
    })

    it('returns not plateaued when history has fewer than 6 sets', () => {
      const history = Array.from({ length: 5 }, (_, i) =>
        createSet({ id: i, performedAt: daysAgo(i) })
      )

      const result = detectPlateau(history)

      expect(result.isPlateaued).toBe(false)
      expect(result.currentBest).toBeNull()
    })

    it('returns not plateaued when fewer than 6 resistance sets after filtering', () => {
      const history = [
        // 5 resistance sets
        ...Array.from({ length: 5 }, (_, i) =>
          createSet({ id: i, performedAt: daysAgo(i) })
        ),
        // 3 cardio sets (no weight/reps)
        ...Array.from({ length: 3 }, (_, i) =>
          createSet({
            id: i + 5,
            exerciseType: 'cardio',
            weight: undefined,
            reps: undefined,
            performedAt: daysAgo(i),
          })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.isPlateaued).toBe(false)
    })
  })

  describe('warmup filtering', () => {
    it('filters out sets with "warmup" in notes', () => {
      const history = [
        // 3 warmup sets
        createSet({ id: 1, notes: 'warmup set', performedAt: daysAgo(1), weight: 95 }),
        createSet({ id: 2, notes: 'Warmup', performedAt: daysAgo(1), weight: 115 }),
        createSet({ id: 3, notes: 'WARMUP round', performedAt: daysAgo(1), weight: 125 }),
        // 5 working sets (not enough after filtering warmups)
        ...Array.from({ length: 5 }, (_, i) =>
          createSet({ id: i + 4, performedAt: daysAgo(i + 2), weight: 135 })
        ),
      ]

      const result = detectPlateau(history)

      // Should not be plateaued because only 5 working sets remain
      expect(result.isPlateaued).toBe(false)
    })
  })

  describe('plateau detection', () => {
    it('detects plateau when best e1RM was 3+ weeks ago', () => {
      const history = [
        // Best set from 4 weeks ago
        createSet({ id: 1, weight: 225, reps: 5, performedAt: weeksAgo(4) }),
        // Recent sets with lower e1RM
        ...Array.from({ length: 6 }, (_, i) =>
          createSet({ id: i + 2, weight: 185, reps: 5, performedAt: daysAgo(i) })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.isPlateaued).toBe(true)
      expect(result.weeksSinceProgress).toBeGreaterThanOrEqual(3)
      expect(result.suggestion).not.toBeNull()
    })

    it('returns not plateaued when recent progress exists', () => {
      const history = [
        // Best set from today
        createSet({ id: 1, weight: 225, reps: 5, performedAt: daysAgo(0) }),
        // Older sets with lower e1RM
        ...Array.from({ length: 6 }, (_, i) =>
          createSet({ id: i + 2, weight: 185, reps: 5, performedAt: weeksAgo(i + 1) })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.isPlateaued).toBe(false)
      expect(result.weeksSinceProgress).toBe(0)
      expect(result.suggestion).toBeNull()
    })

    it('returns not plateaued when best was 2 weeks ago', () => {
      const history = [
        // Best set from 2 weeks ago (not yet a plateau)
        createSet({ id: 1, weight: 225, reps: 5, performedAt: weeksAgo(2) }),
        ...Array.from({ length: 6 }, (_, i) =>
          createSet({ id: i + 2, weight: 185, reps: 5, performedAt: daysAgo(i) })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.isPlateaued).toBe(false)
      expect(result.weeksSinceProgress).toBe(2)
    })
  })

  describe('e1RM calculation', () => {
    it('uses Epley formula: weight * (1 + reps/30)', () => {
      // 225 lbs x 5 reps = 225 * (1 + 5/30) = 225 * 1.167 = 262.5
      // 205 lbs x 8 reps = 205 * (1 + 8/30) = 205 * 1.267 = 259.7
      // So 225x5 should be the best
      const history = [
        createSet({ id: 1, weight: 225, reps: 5, performedAt: daysAgo(0) }),
        createSet({ id: 2, weight: 205, reps: 8, performedAt: daysAgo(1) }),
        ...Array.from({ length: 5 }, (_, i) =>
          createSet({ id: i + 3, weight: 185, reps: 5, performedAt: daysAgo(i + 2) })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.currentBest).toEqual({ weight: 225, reps: 5 })
    })

    it('treats singles (1 rep) as their actual weight', () => {
      // For 1 rep: e1RM = weight (no formula applied)
      // 315x1 = 315 e1RM
      // 275x3 = 275 * (1 + 3/30) = 275 * 1.1 = 302.5 e1RM
      // So 315x1 should win
      const history = [
        createSet({ id: 1, weight: 315, reps: 1, performedAt: daysAgo(0) }),
        createSet({ id: 2, weight: 275, reps: 3, performedAt: daysAgo(1) }),
        ...Array.from({ length: 5 }, (_, i) =>
          createSet({ id: i + 3, weight: 225, reps: 5, performedAt: daysAgo(i + 2) })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.currentBest).toEqual({ weight: 315, reps: 1 })
    })
  })

  describe('result properties', () => {
    it('returns currentBest with weight and reps of best set', () => {
      const history = Array.from({ length: 7 }, (_, i) =>
        createSet({
          id: i,
          weight: i === 3 ? 315 : 225, // Make set #3 the best
          reps: 5,
          performedAt: daysAgo(i),
        })
      )

      const result = detectPlateau(history)

      expect(result.currentBest).toEqual({ weight: 315, reps: 5 })
    })

    it('returns lastProgressDate as the date of the best set', () => {
      const bestDate = daysAgo(5)
      const history = [
        createSet({ id: 1, weight: 315, reps: 5, performedAt: bestDate }),
        ...Array.from({ length: 6 }, (_, i) =>
          createSet({ id: i + 2, weight: 225, reps: 5, performedAt: daysAgo(i) })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.lastProgressDate).toBe(bestDate)
    })

    it('calculates weeksSinceProgress correctly', () => {
      const threeWeeksAgo = weeksAgo(3)
      const history = [
        createSet({ id: 1, weight: 315, reps: 5, performedAt: threeWeeksAgo }),
        ...Array.from({ length: 6 }, (_, i) =>
          createSet({ id: i + 2, weight: 225, reps: 5, performedAt: daysAgo(i) })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.weeksSinceProgress).toBe(3)
    })
  })

  describe('suggestions', () => {
    it('returns a suggestion when plateaued', () => {
      const history = [
        createSet({ id: 1, weight: 315, reps: 5, performedAt: weeksAgo(4) }),
        ...Array.from({ length: 6 }, (_, i) =>
          createSet({ id: i + 2, weight: 225, reps: 5, performedAt: daysAgo(i) })
        ),
      ]

      const result = detectPlateau(history)

      expect(result.isPlateaued).toBe(true)
      expect(result.suggestion).not.toBeNull()
      expect(result.suggestion).toHaveProperty('id')
      expect(result.suggestion).toHaveProperty('title')
      expect(result.suggestion).toHaveProperty('description')
      expect(result.suggestion).toHaveProperty('icon')
    })

    it('returns null suggestion when not plateaued', () => {
      const history = Array.from({ length: 7 }, (_, i) =>
        createSet({ id: i, weight: 225, reps: 5, performedAt: daysAgo(i) })
      )

      const result = detectPlateau(history)

      expect(result.isPlateaued).toBe(false)
      expect(result.suggestion).toBeNull()
    })
  })
})

describe('getPlateauStrategies', () => {
  it('returns all 4 strategies', () => {
    const strategies = getPlateauStrategies()

    expect(strategies).toHaveLength(4)
  })

  it('each strategy has required properties', () => {
    const strategies = getPlateauStrategies()

    for (const strategy of strategies) {
      expect(strategy).toHaveProperty('id')
      expect(strategy).toHaveProperty('title')
      expect(strategy).toHaveProperty('description')
      expect(strategy).toHaveProperty('icon')
      expect(typeof strategy.id).toBe('string')
      expect(typeof strategy.title).toBe('string')
      expect(typeof strategy.description).toBe('string')
      expect(['plus', 'layers', 'refresh', 'shuffle']).toContain(strategy.icon)
    }
  })

  it('includes expected strategy IDs', () => {
    const strategies = getPlateauStrategies()
    const ids = strategies.map(s => s.id)

    expect(ids).toContain('add_volume')
    expect(ids).toContain('drop_set')
    expect(ids).toContain('deload')
    expect(ids).toContain('variation')
  })
})
