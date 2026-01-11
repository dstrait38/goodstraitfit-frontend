import { describe, it, expect } from 'vitest'
import { formatDuration, parseDuration, formatDurationHuman } from './durationUtils'

describe('formatDuration', () => {
  describe('with flexible format (default)', () => {
    it('returns empty string for null', () => {
      expect(formatDuration(null)).toBe('')
    })

    it('returns empty string for undefined', () => {
      expect(formatDuration(undefined)).toBe('')
    })

    it('returns empty string for 0', () => {
      expect(formatDuration(0)).toBe('')
    })

    it('formats seconds under 60 as :SS', () => {
      expect(formatDuration(30)).toBe(':30')
      expect(formatDuration(5)).toBe(':05')
      expect(formatDuration(59)).toBe(':59')
    })

    it('formats 60+ seconds as M:SS', () => {
      expect(formatDuration(60)).toBe('1:00')
      expect(formatDuration(90)).toBe('1:30')
      expect(formatDuration(300)).toBe('5:00')
      expect(formatDuration(3661)).toBe('61:01')
    })
  })

  describe('with seconds format', () => {
    it('always formats as :SS', () => {
      expect(formatDuration(30, 'seconds')).toBe(':30')
      expect(formatDuration(5, 'seconds')).toBe(':05')
    })
  })

  describe('with minutes format', () => {
    it('always formats as M:SS', () => {
      expect(formatDuration(30, 'minutes')).toBe('0:30')
      expect(formatDuration(90, 'minutes')).toBe('1:30')
      expect(formatDuration(3600, 'minutes')).toBe('60:00')
    })
  })
})

describe('parseDuration', () => {
  it('returns null for empty string', () => {
    expect(parseDuration('')).toBeNull()
  })

  it('returns null for whitespace', () => {
    expect(parseDuration('   ')).toBeNull()
  })

  it('parses :SS format', () => {
    expect(parseDuration(':30')).toBe(30)
    expect(parseDuration(':05')).toBe(5)
    expect(parseDuration(':00')).toBe(0)
  })

  it('returns null for invalid :SS format', () => {
    expect(parseDuration(':60')).toBeNull()
    expect(parseDuration(':-5')).toBeNull()
    expect(parseDuration(':abc')).toBeNull()
  })

  it('parses M:SS format', () => {
    expect(parseDuration('1:30')).toBe(90)
    expect(parseDuration('5:00')).toBe(300)
    expect(parseDuration('10:30')).toBe(630)
  })

  it('returns null for invalid M:SS format (seconds > 59)', () => {
    expect(parseDuration('1:60')).toBeNull()
    expect(parseDuration('1:99')).toBeNull()
  })

  it('parses plain number as seconds', () => {
    expect(parseDuration('60')).toBe(60)
    expect(parseDuration('300')).toBe(300)
    expect(parseDuration('3600')).toBe(3600)
  })

  it('returns null for invalid number', () => {
    expect(parseDuration('abc')).toBeNull()
  })

  it('trims whitespace before parsing', () => {
    expect(parseDuration('  :30  ')).toBe(30)
    expect(parseDuration('  1:30  ')).toBe(90)
  })
})

describe('formatDurationHuman', () => {
  it('returns 0s for zero or negative', () => {
    expect(formatDurationHuman(0)).toBe('0s')
    expect(formatDurationHuman(-5)).toBe('0s')
  })

  it('formats seconds only', () => {
    expect(formatDurationHuman(30)).toBe('30s')
    expect(formatDurationHuman(59)).toBe('59s')
  })

  it('formats minutes only', () => {
    expect(formatDurationHuman(60)).toBe('1m')
    expect(formatDurationHuman(120)).toBe('2m')
    expect(formatDurationHuman(3000)).toBe('50m')
  })

  it('formats minutes and seconds', () => {
    expect(formatDurationHuman(90)).toBe('1m 30s')
    expect(formatDurationHuman(125)).toBe('2m 5s')
  })

  it('formats hours only', () => {
    expect(formatDurationHuman(3600)).toBe('1h')
    expect(formatDurationHuman(7200)).toBe('2h')
  })

  it('formats hours and minutes', () => {
    expect(formatDurationHuman(3660)).toBe('1h 1m')
    expect(formatDurationHuman(5400)).toBe('1h 30m')
  })

  it('ignores seconds when hours present', () => {
    expect(formatDurationHuman(3661)).toBe('1h 1m')
    // Only shows hours when no remaining minutes
    expect(formatDurationHuman(3601)).toBe('1h')
  })
})
