import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useCountUp, formatNumber, useCountUpFormatted } from './useCountUp'

describe('useCountUp', () => {
  let rafCallbacks: FrameRequestCallback[] = []
  let rafId = 0

  beforeEach(() => {
    rafCallbacks = []
    rafId = 0

    // Mock requestAnimationFrame
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb)
      return ++rafId
    })

    // Mock performance.now
    vi.spyOn(performance, 'now').mockReturnValue(0)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // Helper to run animation frames
  function runAnimationFrame(time: number) {
    vi.spyOn(performance, 'now').mockReturnValue(time)
    const callbacks = [...rafCallbacks]
    rafCallbacks = []
    callbacks.forEach((cb) => cb(time))
  }

  describe('initialization', () => {
    it('starts at 0 when startOnMount=true (default)', () => {
      const { result } = renderHook(() => useCountUp(100))

      expect(result.current).toBe(0)
    })

    it('starts at target when startOnMount=false', () => {
      const { result } = renderHook(() =>
        useCountUp(100, { startOnMount: false })
      )

      expect(result.current).toBe(100)
    })
  })

  describe('animation', () => {
    it('animates to target value over duration', () => {
      const { result } = renderHook(() =>
        useCountUp(100, { duration: 1000 })
      )

      expect(result.current).toBe(0)

      // Run halfway through animation
      act(() => {
        runAnimationFrame(500)
      })

      // Should be partway through (due to easing, not exactly 50)
      expect(result.current).toBeGreaterThan(0)
      expect(result.current).toBeLessThan(100)

      // Complete the animation
      act(() => {
        runAnimationFrame(1000)
      })

      expect(result.current).toBe(100)
    })

    it('handles decimal places via decimals option', () => {
      const { result } = renderHook(() =>
        useCountUp(10.5, { decimals: 1, startOnMount: false })
      )

      expect(result.current).toBe(10.5)
    })

    it('does not animate for 0 target', () => {
      const { result } = renderHook(() => useCountUp(0))

      expect(result.current).toBe(0)
    })

    it('does not animate for negative target', () => {
      const { result } = renderHook(() => useCountUp(-10))

      expect(result.current).toBe(-10)
    })
  })

  describe('target changes', () => {
    it('animates when target changes', () => {
      const { result, rerender } = renderHook(
        ({ target }) => useCountUp(target, { duration: 500, startOnMount: false }),
        { initialProps: { target: 50 } }
      )

      expect(result.current).toBe(50)

      rerender({ target: 100 })

      // Complete animation
      act(() => {
        runAnimationFrame(600)
      })

      expect(result.current).toBe(100)
    })
  })
})

describe('formatNumber', () => {
  it('formats with locale string (commas)', () => {
    expect(formatNumber(1000)).toBe('1,000')
    expect(formatNumber(1000000)).toBe('1,000,000')
  })

  it('handles small numbers', () => {
    expect(formatNumber(0)).toBe('0')
    expect(formatNumber(999)).toBe('999')
  })

  it('handles decimals', () => {
    const result = formatNumber(1234.56)
    expect(result).toContain('1,234')
  })
})

describe('useCountUpFormatted', () => {
  let rafCallbacks: FrameRequestCallback[] = []
  let rafId = 0

  beforeEach(() => {
    rafCallbacks = []
    rafId = 0

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb)
      return ++rafId
    })

    vi.spyOn(performance, 'now').mockReturnValue(0)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  function runAnimationFrame(time: number) {
    vi.spyOn(performance, 'now').mockReturnValue(time)
    const callbacks = [...rafCallbacks]
    rafCallbacks = []
    callbacks.forEach((cb) => cb(time))
  }

  it('returns formatted string', () => {
    const { result } = renderHook(() =>
      useCountUpFormatted(1000, { startOnMount: false })
    )

    expect(result.current).toBe('1,000')
  })

  it('formats during animation', () => {
    const { result } = renderHook(() =>
      useCountUpFormatted(10000, { duration: 1000 })
    )

    expect(result.current).toBe('0')

    // Complete animation
    act(() => {
      runAnimationFrame(1100)
    })

    expect(result.current).toBe('10,000')
  })
})
