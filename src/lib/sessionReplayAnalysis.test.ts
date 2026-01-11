import { describe, it, expect } from 'vitest'
import { analyzeSessionReplay, formatTimeMinSec } from './sessionReplayAnalysis'
import type { SessionLogResponse, SetLogResponse } from './sessionTracking'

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

// Helper to create a timestamp offset from base
function timeOffset(baseTime: Date, offsetMs: number): string {
  return new Date(baseTime.getTime() + offsetMs).toISOString()
}

// Helper to create a session
function createSession(sets: SetLogResponse[] = []): SessionLogResponse {
  return {
    id: 1,
    userId: 1,
    name: 'Test Session',
    startedAt: new Date().toISOString(),
    totalVolume: 0,
    totalSets: sets.length,
    exercisesCompleted: 0,
    sets,
  }
}

describe('analyzeSessionReplay', () => {
  describe('empty session', () => {
    it('returns empty data for session with no sets', () => {
      const session = createSession([])
      const result = analyzeSessionReplay(session)

      expect(result.timeline).toEqual([])
      expect(result.exerciseBlocks).toEqual([])
      expect(result.rpeTrend).toEqual([])
      expect(result.restPeriods).toEqual([])
      expect(result.insights).toEqual([])
      expect(result.totalActiveTime).toBe(0)
      expect(result.totalRestTime).toBe(0)
    })
  })

  describe('exercise blocks', () => {
    it('builds exercise blocks in correct order', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 60000) }),
        createSet({ exerciseName: 'Bench Press', performedAt: timeOffset(baseTime, 300000) }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.exerciseBlocks).toHaveLength(2)
      expect(result.exerciseBlocks[0].exerciseName).toBe('Squat')
      expect(result.exerciseBlocks[0].order).toBe(0)
      expect(result.exerciseBlocks[1].exerciseName).toBe('Bench Press')
      expect(result.exerciseBlocks[1].order).toBe(1)
    })

    it('calculates duration with 60s adjustment for last set', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 60000) }), // 60s later
      ])

      const result = analyzeSessionReplay(session)
      const block = result.exerciseBlocks[0]

      // Duration should be (60s between sets + 60s adjustment) = 120s
      expect(block.duration).toBe(120)
    })

    it('calculates avgRPE per exercise block', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', rpe: 7, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Squat', rpe: 8, performedAt: timeOffset(baseTime, 60000) }),
        createSet({ exerciseName: 'Squat', rpe: 9, performedAt: timeOffset(baseTime, 120000) }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.exerciseBlocks[0].avgRPE).toBe(8) // (7+8+9)/3
    })

    it('returns null avgRPE when no RPE data', () => {
      const session = createSession([
        createSet({ exerciseName: 'Squat', rpe: undefined }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.exerciseBlocks[0].avgRPE).toBeNull()
    })

    it('calculates totalVolume per exercise block', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', weight: 200, reps: 5, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Squat', weight: 200, reps: 5, performedAt: timeOffset(baseTime, 60000) }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.exerciseBlocks[0].totalVolume).toBe(2000) // 200*5 + 200*5
    })
  })

  describe('rest periods', () => {
    it('identifies rest periods > 30 seconds between exercises', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 0) }),
        // 5 minute gap (exercise ends at +60s, next starts at +360s = 300s rest)
        createSet({ exerciseName: 'Bench Press', performedAt: timeOffset(baseTime, 360000) }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.restPeriods.length).toBeGreaterThanOrEqual(1)
      expect(result.restPeriods[0].afterExercise).toBe('Squat')
      expect(result.restPeriods[0].beforeExercise).toBe('Bench Press')
    })

    it('excludes rest periods < 30 seconds', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 0) }),
        // 70 seconds later (exercise block ends at +60s, so only 10s rest)
        createSet({ exerciseName: 'Bench Press', performedAt: timeOffset(baseTime, 70000) }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.restPeriods).toHaveLength(0)
    })
  })

  describe('RPE trend', () => {
    it('includes only blocks with RPE data', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', rpe: 7, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Bench Press', rpe: undefined, performedAt: timeOffset(baseTime, 300000) }),
        createSet({ exerciseName: 'Deadlift', rpe: 8, performedAt: timeOffset(baseTime, 600000) }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.rpeTrend).toHaveLength(2)
      expect(result.rpeTrend[0].exerciseName).toBe('Squat')
      expect(result.rpeTrend[1].exerciseName).toBe('Deadlift')
    })

    it('orders by exercise index', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Exercise1', rpe: 7, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Exercise2', rpe: 8, performedAt: timeOffset(baseTime, 300000) }),
        createSet({ exerciseName: 'Exercise3', rpe: 9, performedAt: timeOffset(baseTime, 600000) }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.rpeTrend[0].exerciseIndex).toBe(0)
      expect(result.rpeTrend[1].exerciseIndex).toBe(1)
      expect(result.rpeTrend[2].exerciseIndex).toBe(2)
    })
  })

  describe('insights', () => {
    it('detects fatigue accumulation (RPE increase >= 1.5)', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Ex1', rpe: 6, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Ex2', rpe: 6.5, performedAt: timeOffset(baseTime, 300000) }),
        createSet({ exerciseName: 'Ex3', rpe: 7, performedAt: timeOffset(baseTime, 600000) }),
        createSet({ exerciseName: 'Ex4', rpe: 8.5, performedAt: timeOffset(baseTime, 900000) }),
        createSet({ exerciseName: 'Ex5', rpe: 9, performedAt: timeOffset(baseTime, 1200000) }),
        createSet({ exerciseName: 'Ex6', rpe: 9.5, performedAt: timeOffset(baseTime, 1500000) }),
      ])

      const result = analyzeSessionReplay(session)
      const fatigueInsight = result.insights.find(i => i.id === 'fatigue-accumulation')

      expect(fatigueInsight).toBeDefined()
      expect(fatigueInsight?.type).toBe('fatigue')
      expect(fatigueInsight?.severity).toBe('warning')
    })

    it('reports high intensity (avg RPE >= 8.5)', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Ex1', rpe: 9, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Ex2', rpe: 9, performedAt: timeOffset(baseTime, 300000) }),
      ])

      const result = analyzeSessionReplay(session)
      const intensityInsight = result.insights.find(i => i.id === 'high-intensity')

      expect(intensityInsight).toBeDefined()
      expect(intensityInsight?.type).toBe('intensity')
    })

    it('reports low intensity (avg RPE <= 6)', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Ex1', rpe: 5, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Ex2', rpe: 6, performedAt: timeOffset(baseTime, 300000) }),
      ])

      const result = analyzeSessionReplay(session)
      const lowIntensityInsight = result.insights.find(i => i.id === 'low-intensity')

      expect(lowIntensityInsight).toBeDefined()
      expect(lowIntensityInsight?.severity).toBe('positive')
    })

    it('warns about long rest periods (> 5 minutes)', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 0) }),
        // 7 minutes later (exercise ends at +60s, so 360s rest)
        createSet({ exerciseName: 'Bench', performedAt: timeOffset(baseTime, 420000) }),
      ])

      const result = analyzeSessionReplay(session)
      const restInsight = result.insights.find(i => i.id === 'long-rests')

      expect(restInsight).toBeDefined()
      expect(restInsight?.type).toBe('pacing')
    })

    it('celebrates PR sessions', () => {
      const session = createSession([
        createSet({ exerciseName: 'Squat', isPR: true }),
        createSet({ exerciseName: 'Bench', isPR: true }),
      ])

      const result = analyzeSessionReplay(session)
      const prInsight = result.insights.find(i => i.id === 'pr-session')

      expect(prInsight).toBeDefined()
      expect(prInsight?.severity).toBe('positive')
      expect(prInsight?.message).toContain('2 personal records')
    })

    it('praises consistent pacing (low RPE variance)', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Ex1', rpe: 7, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Ex2', rpe: 7, performedAt: timeOffset(baseTime, 300000) }),
        createSet({ exerciseName: 'Ex3', rpe: 7, performedAt: timeOffset(baseTime, 600000) }),
      ])

      const result = analyzeSessionReplay(session)
      const pacingInsight = result.insights.find(i => i.id === 'consistent-pacing')

      expect(pacingInsight).toBeDefined()
      expect(pacingInsight?.severity).toBe('positive')
    })
  })

  describe('timeline', () => {
    it('generates timeline events for sets', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', setNumber: 1, performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Squat', setNumber: 2, performedAt: timeOffset(baseTime, 60000) }),
      ])

      const result = analyzeSessionReplay(session)
      const setEvents = result.timeline.filter(e => e.type === 'set')

      expect(setEvents).toHaveLength(2)
      expect(setEvents[0].setNumber).toBe(1)
      expect(setEvents[1].setNumber).toBe(2)
    })

    it('includes exercise_start and exercise_end events', () => {
      const session = createSession([
        createSet({ exerciseName: 'Squat' }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.timeline.some(e => e.type === 'exercise_start')).toBe(true)
      expect(result.timeline.some(e => e.type === 'exercise_end')).toBe(true)
    })
  })

  describe('totals', () => {
    it('calculates totalActiveTime', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 0) }),
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 60000) }),
      ])

      const result = analyzeSessionReplay(session)

      expect(result.totalActiveTime).toBe(120) // 60s + 60s adjustment
    })

    it('calculates totalRestTime', () => {
      const baseTime = new Date()
      const session = createSession([
        createSet({ exerciseName: 'Squat', performedAt: timeOffset(baseTime, 0) }),
        // 6 minute gap between first set and second
        createSet({ exerciseName: 'Bench', performedAt: timeOffset(baseTime, 360000) }),
      ])

      const result = analyzeSessionReplay(session)

      // Rest is from Squat end (first set + 60s adjustment) to Bench start
      // Squat ends at 0 + 60000ms, Bench starts at 360000ms = 300s rest
      expect(result.totalRestTime).toBe(300)
    })
  })
})

describe('formatTimeMinSec', () => {
  it('formats as mm:ss for < 1 hour', () => {
    expect(formatTimeMinSec(0)).toBe('0:00')
    expect(formatTimeMinSec(30)).toBe('0:30')
    expect(formatTimeMinSec(60)).toBe('1:00')
    expect(formatTimeMinSec(90)).toBe('1:30')
    expect(formatTimeMinSec(3599)).toBe('59:59')
  })

  it('formats as h:mm:ss for >= 1 hour', () => {
    expect(formatTimeMinSec(3600)).toBe('1:00:00')
    expect(formatTimeMinSec(3661)).toBe('1:01:01')
    expect(formatTimeMinSec(7200)).toBe('2:00:00')
    expect(formatTimeMinSec(7325)).toBe('2:02:05')
  })

  it('pads minutes and seconds with leading zeros', () => {
    expect(formatTimeMinSec(5)).toBe('0:05')
    expect(formatTimeMinSec(65)).toBe('1:05')
    expect(formatTimeMinSec(3665)).toBe('1:01:05')
  })
})
