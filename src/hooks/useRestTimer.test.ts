import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useRestTimer } from './useRestTimer'

describe('useRestTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // Mock navigator.vibrate
    Object.defineProperty(navigator, 'vibrate', {
      value: vi.fn(),
      writable: true,
      configurable: true,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('initialization', () => {
    it('initializes with isRunning=false', () => {
      const { result } = renderHook(() => useRestTimer())

      expect(result.current.isRunning).toBe(false)
    })

    it('initializes with secondsRemaining=0', () => {
      const { result } = renderHook(() => useRestTimer())

      expect(result.current.secondsRemaining).toBe(0)
    })

    it('initializes with default duration of 90', () => {
      const { result } = renderHook(() => useRestTimer())

      expect(result.current.totalDuration).toBe(90)
    })

    it('accepts custom default duration', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 120 })
      )

      expect(result.current.totalDuration).toBe(120)
    })
  })

  describe('start', () => {
    it('sets isRunning=true', () => {
      const { result } = renderHook(() => useRestTimer())

      act(() => {
        result.current.start()
      })

      expect(result.current.isRunning).toBe(true)
    })

    it('sets secondsRemaining to totalDuration', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 60 })
      )

      act(() => {
        result.current.start()
      })

      expect(result.current.secondsRemaining).toBe(60)
    })

    it('accepts custom duration parameter', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 60 })
      )

      act(() => {
        result.current.start(30)
      })

      expect(result.current.secondsRemaining).toBe(30)
      expect(result.current.totalDuration).toBe(30)
    })
  })

  describe('countdown', () => {
    it('decrements secondsRemaining each second', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 10 })
      )

      act(() => {
        result.current.start()
      })

      expect(result.current.secondsRemaining).toBe(10)

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      expect(result.current.secondsRemaining).toBe(9)

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      expect(result.current.secondsRemaining).toBe(8)
    })

    it('calls onComplete when reaching 0', () => {
      const onComplete = vi.fn()
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 3, onComplete })
      )

      act(() => {
        result.current.start()
      })

      act(() => {
        vi.advanceTimersByTime(3000)
      })

      expect(onComplete).toHaveBeenCalledTimes(1)
    })

    it('sets isRunning=false when complete', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 2 })
      )

      act(() => {
        result.current.start()
      })

      expect(result.current.isRunning).toBe(true)

      act(() => {
        vi.advanceTimersByTime(2000)
      })

      expect(result.current.isRunning).toBe(false)
      expect(result.current.secondsRemaining).toBe(0)
    })

    it('triggers vibration when complete', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 1, vibrate: true })
      )

      act(() => {
        result.current.start()
      })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      expect(navigator.vibrate).toHaveBeenCalledWith([200, 100, 200, 100, 200])
    })

    it('does not vibrate when vibrate=false', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 1, vibrate: false })
      )

      act(() => {
        result.current.start()
      })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      expect(navigator.vibrate).not.toHaveBeenCalled()
    })
  })

  describe('pause/resume', () => {
    it('pause sets isRunning=false without resetting seconds', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 10 })
      )

      act(() => {
        result.current.start()
      })

      act(() => {
        vi.advanceTimersByTime(3000)
      })

      expect(result.current.secondsRemaining).toBe(7)

      act(() => {
        result.current.pause()
      })

      expect(result.current.isRunning).toBe(false)
      expect(result.current.secondsRemaining).toBe(7)
    })

    it('resume sets isRunning=true if seconds > 0', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 10 })
      )

      act(() => {
        result.current.start()
        vi.advanceTimersByTime(3000)
        result.current.pause()
      })

      expect(result.current.isRunning).toBe(false)

      act(() => {
        result.current.resume()
      })

      expect(result.current.isRunning).toBe(true)
    })

    it('resume does nothing if seconds = 0', () => {
      const { result } = renderHook(() => useRestTimer())

      act(() => {
        result.current.resume()
      })

      expect(result.current.isRunning).toBe(false)
    })

    it('countdown continues after resume', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 10 })
      )

      act(() => {
        result.current.start()
      })

      act(() => {
        vi.advanceTimersByTime(3000)
      })

      act(() => {
        result.current.pause()
      })

      expect(result.current.secondsRemaining).toBe(7)

      act(() => {
        result.current.resume()
      })

      act(() => {
        vi.advanceTimersByTime(2000)
      })

      expect(result.current.secondsRemaining).toBe(5)
    })
  })

  describe('skip', () => {
    it('sets isRunning=false and secondsRemaining=0', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 60 })
      )

      act(() => {
        result.current.start()
      })

      act(() => {
        vi.advanceTimersByTime(10000)
      })

      expect(result.current.secondsRemaining).toBe(50)

      act(() => {
        result.current.skip()
      })

      expect(result.current.isRunning).toBe(false)
      expect(result.current.secondsRemaining).toBe(0)
    })
  })

  describe('reset', () => {
    it('sets secondsRemaining to totalDuration', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 60 })
      )

      act(() => {
        result.current.start()
      })

      act(() => {
        vi.advanceTimersByTime(30000)
      })

      expect(result.current.secondsRemaining).toBe(30)

      act(() => {
        result.current.reset()
      })

      expect(result.current.secondsRemaining).toBe(60)
    })

    it('sets isRunning=false', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 60 })
      )

      act(() => {
        result.current.start()
      })

      expect(result.current.isRunning).toBe(true)

      act(() => {
        result.current.reset()
      })

      expect(result.current.isRunning).toBe(false)
    })
  })

  describe('setDuration', () => {
    it('updates totalDuration', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 60 })
      )

      act(() => {
        result.current.setDuration(120)
      })

      expect(result.current.totalDuration).toBe(120)
    })

    it('updates secondsRemaining when not running', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 60 })
      )

      act(() => {
        result.current.setDuration(120)
      })

      expect(result.current.secondsRemaining).toBe(120)
    })

    it('does not update secondsRemaining when running', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 60 })
      )

      act(() => {
        result.current.start()
      })

      act(() => {
        vi.advanceTimersByTime(10000)
      })

      expect(result.current.secondsRemaining).toBe(50)

      act(() => {
        result.current.setDuration(120)
      })

      // Duration updated but remaining stays the same
      expect(result.current.totalDuration).toBe(120)
      expect(result.current.secondsRemaining).toBe(50)
    })
  })

  describe('progress', () => {
    it('calculates progress as (total - remaining) / total', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 10 })
      )

      act(() => {
        result.current.start()
      })

      expect(result.current.progress).toBe(0)

      act(() => {
        vi.advanceTimersByTime(5000)
      })

      expect(result.current.progress).toBe(0.5)

      act(() => {
        vi.advanceTimersByTime(5000)
      })

      expect(result.current.progress).toBe(1)
    })

    it('returns 0 when totalDuration is 0', () => {
      const { result } = renderHook(() =>
        useRestTimer({ defaultDuration: 0 })
      )

      expect(result.current.progress).toBe(0)
    })
  })
})
