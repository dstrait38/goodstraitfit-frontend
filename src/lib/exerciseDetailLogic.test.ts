import { describe, it, expect } from 'vitest'
import {
  calculateStats,
  getLineLabel,
  transformForChart,
  filterByTimeRange,
  formatLargeNumber,
  formatPace,
  formatChartDuration,
  TIME_RANGE_OPTIONS,
  type ExerciseStats,
} from './exerciseDetailLogic'
import type { GroupedProgressResponse, ProgressDataPoint } from './sessionTracking'

// Helper to create a date N days ago
function daysAgo(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

// Helper to create a mock data point
function createPoint(overrides: Partial<ProgressDataPoint> = {}): ProgressDataPoint {
  return {
    id: 1,
    performedAt: new Date().toISOString(),
    weight: 135,
    weightUnit: 'lbs',
    ...overrides,
  }
}

// Helper to create grouped response
function createGroupedResponse(
  overrides: Partial<GroupedProgressResponse> = {}
): GroupedProgressResponse {
  return {
    exerciseName: 'Bench Press',
    exerciseType: 'resistance',
    groups: {},
    ...overrides,
  }
}

describe('calculateStats', () => {
  describe('edge cases', () => {
    it('returns default stats for null data', () => {
      const result = calculateStats(null)

      expect(result.totalSessions).toBe(0)
      expect(result.totalVolume).toBe(0)
      expect(result.bestWeight).toBe(0)
      expect(result.currentStreak).toBe(0)
    })

    it('returns default stats for empty groups', () => {
      const data = createGroupedResponse({ groups: {} })
      const result = calculateStats(data)

      expect(result.totalSessions).toBe(0)
    })
  })

  describe('totalSessions calculation', () => {
    it('calculates totalSessions from unique dates', () => {
      const data = createGroupedResponse({
        groups: {
          '3x10': [
            createPoint({ performedAt: daysAgo(0) }),
            createPoint({ performedAt: daysAgo(0) }), // Same day
            createPoint({ performedAt: daysAgo(1) }),
            createPoint({ performedAt: daysAgo(2) }),
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.totalSessions).toBe(3) // 3 unique days
    })
  })

  describe('streak calculation', () => {
    it('calculates streak for consecutive weeks', () => {
      const data = createGroupedResponse({
        groups: {
          '3x10': [
            createPoint({ performedAt: daysAgo(0) }),   // This week
            createPoint({ performedAt: daysAgo(7) }),   // Last week
            createPoint({ performedAt: daysAgo(14) }),  // 2 weeks ago
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.currentStreak).toBeGreaterThanOrEqual(2)
    })

    it('returns 0 streak if most recent workout > 14 days ago', () => {
      const data = createGroupedResponse({
        groups: {
          '3x10': [
            createPoint({ performedAt: daysAgo(15) }),
            createPoint({ performedAt: daysAgo(22) }),
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.currentStreak).toBe(0)
    })
  })

  describe('resistance stats', () => {
    it('calculates totalVolume (weight * sets * reps)', () => {
      const data = createGroupedResponse({
        exerciseType: 'resistance',
        groups: {
          '3x10': [
            createPoint({ weight: 100 }), // 100 * 3 * 10 = 3000
            createPoint({ weight: 110 }), // 110 * 3 * 10 = 3300
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.totalVolume).toBe(6300)
    })

    it('finds bestWeight and associated reps', () => {
      const data = createGroupedResponse({
        exerciseType: 'resistance',
        groups: {
          '3x10': [createPoint({ weight: 135 })],
          '5x5': [createPoint({ weight: 185 })],
        },
      })

      const result = calculateStats(data)

      expect(result.bestWeight).toBe(185)
      expect(result.bestWeightReps).toBe(5)
    })

    it('parses group key for sets/reps', () => {
      const data = createGroupedResponse({
        exerciseType: 'resistance',
        groups: {
          '4x8': [createPoint({ weight: 100 })], // 100 * 4 * 8 = 3200
        },
      })

      const result = calculateStats(data)

      expect(result.totalVolume).toBe(3200)
    })

    it('defaults to 1x1 for unparseable group key', () => {
      const data = createGroupedResponse({
        exerciseType: 'resistance',
        groups: {
          'custom': [createPoint({ weight: 100 })], // 100 * 1 * 1 = 100
        },
      })

      const result = calculateStats(data)

      expect(result.totalVolume).toBe(100)
    })
  })

  describe('cardio stats', () => {
    it('sums totalDistance', () => {
      const data = createGroupedResponse({
        exerciseType: 'cardio',
        groups: {
          default: [
            createPoint({ distance: 3, distanceUnit: 'mi', duration: 1800 }),
            createPoint({ distance: 5, distanceUnit: 'mi', duration: 3000 }),
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.totalDistance).toBe(8)
      expect(result.distanceUnit).toBe('mi')
    })

    it('sums totalDuration', () => {
      const data = createGroupedResponse({
        exerciseType: 'cardio',
        groups: {
          default: [
            createPoint({ distance: 3, duration: 1800 }),
            createPoint({ distance: 5, duration: 3000 }),
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.totalDuration).toBe(4800)
    })

    it('calculates bestPace (lowest duration/distance)', () => {
      const data = createGroupedResponse({
        exerciseType: 'cardio',
        groups: {
          default: [
            createPoint({ distance: 1, duration: 600 }),  // 600 sec/mi
            createPoint({ distance: 1, duration: 480 }),  // 480 sec/mi (best)
            createPoint({ distance: 1, duration: 540 }),  // 540 sec/mi
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.bestPace).toBe(480)
    })

    it('returns 0 bestPace when no valid pace data', () => {
      const data = createGroupedResponse({
        exerciseType: 'cardio',
        groups: {
          default: [
            createPoint({ distance: 0, duration: 600 }),
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.bestPace).toBe(0)
    })
  })

  describe('timed stats', () => {
    it('sums totalDuration', () => {
      const data = createGroupedResponse({
        exerciseType: 'timed',
        groups: {
          default: [
            createPoint({ duration: 60 }),
            createPoint({ duration: 90 }),
            createPoint({ duration: 120 }),
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.totalDuration).toBe(270)
    })

    it('finds bestDuration (highest)', () => {
      const data = createGroupedResponse({
        exerciseType: 'timed',
        groups: {
          default: [
            createPoint({ duration: 60 }),
            createPoint({ duration: 120 }),
            createPoint({ duration: 90 }),
          ],
        },
      })

      const result = calculateStats(data)

      expect(result.bestDuration).toBe(120)
    })
  })
})

describe('getLineLabel', () => {
  it('returns "Max (1RM)" for "1x1"', () => {
    expect(getLineLabel('1x1')).toBe('Max (1RM)')
  })

  it('returns key unchanged for other inputs', () => {
    expect(getLineLabel('3x10')).toBe('3x10')
    expect(getLineLabel('5x5')).toBe('5x5')
    expect(getLineLabel('custom')).toBe('custom')
  })
})

describe('transformForChart', () => {
  it('returns empty array for null data', () => {
    expect(transformForChart(null)).toEqual([])
  })

  it('returns empty array for empty groups', () => {
    const data = createGroupedResponse({ groups: {} })
    expect(transformForChart(data)).toEqual([])
  })

  it('groups by date with dateKey and fullDate', () => {
    const date = '2025-01-10T10:00:00.000Z'
    const data = createGroupedResponse({
      groups: {
        '3x10': [createPoint({ performedAt: date, weight: 135 })],
      },
    })

    const result = transformForChart(data)

    expect(result).toHaveLength(1)
    expect(result[0].fullDate).toBe(date)
    expect(result[0].date).toBeDefined()
  })

  it('handles resistance type (uses weight)', () => {
    const data = createGroupedResponse({
      exerciseType: 'resistance',
      groups: {
        '3x10': [createPoint({ weight: 135, performedAt: daysAgo(0) })],
      },
    })

    const result = transformForChart(data)

    expect(result[0]['3x10']).toBe(135)
  })

  it('handles cardio type (uses duration)', () => {
    const data = createGroupedResponse({
      exerciseType: 'cardio',
      groups: {
        default: [createPoint({ duration: 1800, performedAt: daysAgo(0) })],
      },
    })

    const result = transformForChart(data)

    expect(result[0]['default']).toBe(1800)
  })

  it('handles timed type (uses duration)', () => {
    const data = createGroupedResponse({
      exerciseType: 'timed',
      groups: {
        default: [createPoint({ duration: 120, performedAt: daysAgo(0) })],
      },
    })

    const result = transformForChart(data)

    expect(result[0]['default']).toBe(120)
  })

  it('sorts by date ascending', () => {
    const data = createGroupedResponse({
      groups: {
        '3x10': [
          createPoint({ weight: 135, performedAt: daysAgo(2) }),
          createPoint({ weight: 145, performedAt: daysAgo(0) }),
          createPoint({ weight: 140, performedAt: daysAgo(1) }),
        ],
      },
    })

    const result = transformForChart(data)

    // Earliest date should be first
    expect(result[0]['3x10']).toBe(135) // 2 days ago
    expect(result[1]['3x10']).toBe(140) // 1 day ago
    expect(result[2]['3x10']).toBe(145) // today
  })
})

describe('filterByTimeRange', () => {
  const testData = [
    { date: 'Jan 1', fullDate: daysAgo(10), value: 100 },
    { date: 'Jan 15', fullDate: daysAgo(50), value: 200 },
    { date: 'Feb 1', fullDate: daysAgo(100), value: 300 },
    { date: 'Mar 1', fullDate: daysAgo(200), value: 400 },
    { date: 'Jun 1', fullDate: daysAgo(400), value: 500 },
  ]

  it('returns all data for "all" range', () => {
    const result = filterByTimeRange(testData, 'all')
    expect(result).toHaveLength(5)
  })

  it('filters to last 30 days for "30d"', () => {
    const result = filterByTimeRange(testData, '30d')
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe(100)
  })

  it('filters to last 90 days for "90d"', () => {
    const result = filterByTimeRange(testData, '90d')
    expect(result).toHaveLength(2)
  })

  it('filters to last 180 days for "6m"', () => {
    const result = filterByTimeRange(testData, '6m')
    // daysAgo(10), daysAgo(50), daysAgo(100) are within 180 days
    // daysAgo(200) and daysAgo(400) are outside
    expect(result).toHaveLength(3)
  })

  it('filters to last 365 days for "1y"', () => {
    const result = filterByTimeRange(testData, '1y')
    expect(result).toHaveLength(4)
  })
})

describe('TIME_RANGE_OPTIONS', () => {
  it('has 5 options', () => {
    expect(TIME_RANGE_OPTIONS).toHaveLength(5)
  })

  it('includes expected values', () => {
    const values = TIME_RANGE_OPTIONS.map(o => o.value)
    expect(values).toContain('30d')
    expect(values).toContain('90d')
    expect(values).toContain('6m')
    expect(values).toContain('1y')
    expect(values).toContain('all')
  })

  it('"all" has null days', () => {
    const all = TIME_RANGE_OPTIONS.find(o => o.value === 'all')
    expect(all?.days).toBeNull()
  })
})

describe('formatLargeNumber', () => {
  it('formats millions with M suffix', () => {
    expect(formatLargeNumber(1000000)).toBe('1.0M')
    expect(formatLargeNumber(1500000)).toBe('1.5M')
    expect(formatLargeNumber(10000000)).toBe('10.0M')
  })

  it('formats thousands with k suffix', () => {
    expect(formatLargeNumber(1000)).toBe('1.0k')
    expect(formatLargeNumber(45200)).toBe('45.2k')
    expect(formatLargeNumber(999999)).toBe('1000.0k')
  })

  it('returns locale string for < 1000', () => {
    expect(formatLargeNumber(500)).toBe('500')
    expect(formatLargeNumber(999)).toBe('999')
    expect(formatLargeNumber(0)).toBe('0')
  })
})

describe('formatPace', () => {
  it('returns "--" for 0', () => {
    expect(formatPace(0)).toBe('--')
  })

  it('returns "--" for negative', () => {
    expect(formatPace(-60)).toBe('--')
  })

  it('formats as min:sec with padded seconds', () => {
    expect(formatPace(480)).toBe('8:00')
    expect(formatPace(510)).toBe('8:30')
    expect(formatPace(365)).toBe('6:05')
  })

  it('handles sub-minute paces', () => {
    expect(formatPace(45)).toBe('0:45')
  })
})

describe('formatChartDuration', () => {
  it('formats as mm:ss', () => {
    expect(formatChartDuration(0)).toBe('0:00')
    expect(formatChartDuration(30)).toBe('0:30')
    expect(formatChartDuration(60)).toBe('1:00')
    expect(formatChartDuration(90)).toBe('1:30')
    expect(formatChartDuration(3600)).toBe('60:00')
  })

  it('pads seconds with leading zero', () => {
    expect(formatChartDuration(65)).toBe('1:05')
    expect(formatChartDuration(601)).toBe('10:01')
  })
})
