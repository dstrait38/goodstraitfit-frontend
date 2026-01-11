import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { AxiosError, AxiosHeaders } from 'axios'
import { useFormMessages } from './useFormMessages'

describe('useFormMessages', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('initialization', () => {
    it('initializes with success=null', () => {
      const { result } = renderHook(() => useFormMessages())
      expect(result.current.success).toBeNull()
    })

    it('initializes with error=null', () => {
      const { result } = renderHook(() => useFormMessages())
      expect(result.current.error).toBeNull()
    })
  })

  describe('setSuccess', () => {
    it('sets success message', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.setSuccess('Operation successful!')
      })

      expect(result.current.success).toBe('Operation successful!')
    })

    it('clears any existing error', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.setError('Some error')
      })

      expect(result.current.error).toBe('Some error')

      act(() => {
        result.current.setSuccess('Success!')
      })

      expect(result.current.success).toBe('Success!')
      expect(result.current.error).toBeNull()
    })

    it('auto-dismisses after timeout', () => {
      const { result } = renderHook(() =>
        useFormMessages({ autoDismissMs: 3000 })
      )

      act(() => {
        result.current.setSuccess('Success!')
      })

      expect(result.current.success).toBe('Success!')

      act(() => {
        vi.advanceTimersByTime(3000)
      })

      expect(result.current.success).toBeNull()
    })

    it('uses default 5000ms auto-dismiss', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.setSuccess('Success!')
      })

      act(() => {
        vi.advanceTimersByTime(4999)
      })

      expect(result.current.success).toBe('Success!')

      act(() => {
        vi.advanceTimersByTime(1)
      })

      expect(result.current.success).toBeNull()
    })
  })

  describe('setError', () => {
    it('sets error message', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.setError('Something went wrong')
      })

      expect(result.current.error).toBe('Something went wrong')
    })

    it('clears any existing success', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.setSuccess('Success!')
      })

      expect(result.current.success).toBe('Success!')

      act(() => {
        result.current.setError('Error occurred')
      })

      expect(result.current.error).toBe('Error occurred')
      expect(result.current.success).toBeNull()
    })

    it('auto-dismisses after timeout', () => {
      const { result } = renderHook(() =>
        useFormMessages({ autoDismissMs: 3000 })
      )

      act(() => {
        result.current.setError('Error!')
      })

      expect(result.current.error).toBe('Error!')

      act(() => {
        vi.advanceTimersByTime(3000)
      })

      expect(result.current.error).toBeNull()
    })
  })

  describe('clearMessages', () => {
    it('clears both success and error', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.setSuccess('Success!')
      })

      expect(result.current.success).toBe('Success!')

      act(() => {
        result.current.clearMessages()
      })

      expect(result.current.success).toBeNull()
      expect(result.current.error).toBeNull()
    })
  })

  describe('handleError', () => {
    it('extracts error message from AxiosError response', () => {
      const { result } = renderHook(() => useFormMessages())

      const axiosError = new AxiosError('Request failed', '400', undefined, undefined, {
        data: { error: 'Invalid input' },
        status: 400,
        statusText: 'Bad Request',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
      })

      act(() => {
        result.current.handleError(axiosError, 'Default error')
      })

      expect(result.current.error).toBe('Invalid input')
    })

    it('uses Error.message for regular errors', () => {
      const { result } = renderHook(() => useFormMessages())

      const error = new Error('Something broke')

      act(() => {
        result.current.handleError(error, 'Default error')
      })

      expect(result.current.error).toBe('Something broke')
    })

    it('falls back to provided message for unknown errors', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.handleError('unknown error type', 'Fallback message')
      })

      expect(result.current.error).toBe('Fallback message')
    })

    it('falls back for null/undefined errors', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.handleError(null, 'Null error fallback')
      })

      expect(result.current.error).toBe('Null error fallback')
    })
  })

  describe('autoDismiss option', () => {
    it('does not auto-dismiss when autoDismissMs=0', () => {
      const { result } = renderHook(() =>
        useFormMessages({ autoDismissMs: 0 })
      )

      act(() => {
        result.current.setSuccess('Persistent message')
      })

      act(() => {
        vi.advanceTimersByTime(10000)
      })

      expect(result.current.success).toBe('Persistent message')
    })

    it('uses custom timeout when provided', () => {
      const { result } = renderHook(() =>
        useFormMessages({ autoDismissMs: 1000 })
      )

      act(() => {
        result.current.setError('Quick dismiss')
      })

      act(() => {
        vi.advanceTimersByTime(999)
      })

      expect(result.current.error).toBe('Quick dismiss')

      act(() => {
        vi.advanceTimersByTime(1)
      })

      expect(result.current.error).toBeNull()
    })
  })

  describe('replacing messages', () => {
    it('replaces success with new success', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.setSuccess('First success')
      })

      act(() => {
        result.current.setSuccess('Second success')
      })

      expect(result.current.success).toBe('Second success')
    })

    it('replaces error with new error', () => {
      const { result } = renderHook(() => useFormMessages())

      act(() => {
        result.current.setError('First error')
      })

      act(() => {
        result.current.setError('Second error')
      })

      expect(result.current.error).toBe('Second error')
    })
  })
})
