import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemeProvider, useTheme } from './ThemeContext'

// Test component that uses useTheme
function TestConsumer() {
  const { timeOfDay, greeting } = useTheme()

  return (
    <div>
      <div data-testid="time-of-day">{timeOfDay}</div>
      <div data-testid="greeting">{greeting}</div>
    </div>
  )
}

describe('ThemeContext', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('ThemeProvider greetings', () => {
    it('returns "Good morning" for hours 5-11', () => {
      vi.setSystemTime(new Date('2025-01-10T08:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('morning')
      expect(screen.getByTestId('greeting')).toHaveTextContent('Good morning')
    })

    it('returns "Good afternoon" for hours 12-16', () => {
      vi.setSystemTime(new Date('2025-01-10T14:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('afternoon')
      expect(screen.getByTestId('greeting')).toHaveTextContent('Good afternoon')
    })

    it('returns "Good evening" for hours 17-20', () => {
      vi.setSystemTime(new Date('2025-01-10T19:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('evening')
      expect(screen.getByTestId('greeting')).toHaveTextContent('Good evening')
    })

    it('returns "Hey" for hours 21-4', () => {
      vi.setSystemTime(new Date('2025-01-10T23:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('night')
      expect(screen.getByTestId('greeting')).toHaveTextContent('Hey')
    })

    it('returns "Hey" for early morning (3am)', () => {
      vi.setSystemTime(new Date('2025-01-10T03:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('night')
      expect(screen.getByTestId('greeting')).toHaveTextContent('Hey')
    })
  })

  describe('time boundary cases', () => {
    it('returns morning at exactly 5:00', () => {
      vi.setSystemTime(new Date('2025-01-10T05:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('morning')
    })

    it('returns afternoon at exactly 12:00', () => {
      vi.setSystemTime(new Date('2025-01-10T12:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('afternoon')
    })

    it('returns evening at exactly 17:00', () => {
      vi.setSystemTime(new Date('2025-01-10T17:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('evening')
    })

    it('returns night at exactly 21:00', () => {
      vi.setSystemTime(new Date('2025-01-10T21:00:00'))

      render(
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      )

      expect(screen.getByTestId('time-of-day')).toHaveTextContent('night')
    })
  })

  describe('useTheme', () => {
    it('throws error when used outside ThemeProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      expect(() => {
        render(<TestConsumer />)
      }).toThrow('useTheme must be used within ThemeProvider')

      consoleSpy.mockRestore()
    })
  })
})
