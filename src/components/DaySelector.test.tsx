import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DaySelector from './DaySelector'

describe('DaySelector', () => {
  describe('rendering', () => {
    it('renders all 7 day buttons', () => {
      render(<DaySelector selectedDays={[]} onChange={() => {}} />)

      const buttons = screen.getAllByRole('button')
      expect(buttons).toHaveLength(7)
    })

    it('renders day abbreviations', () => {
      render(<DaySelector selectedDays={[]} onChange={() => {}} />)

      // M T W T F S S
      expect(screen.getAllByText('M')).toHaveLength(1)
      expect(screen.getAllByText('T')).toHaveLength(2) // Tuesday and Thursday
      expect(screen.getAllByText('W')).toHaveLength(1)
      expect(screen.getAllByText('F')).toHaveLength(1)
      expect(screen.getAllByText('S')).toHaveLength(2) // Saturday and Sunday
    })

    it('has group role with aria-label', () => {
      render(<DaySelector selectedDays={[]} onChange={() => {}} />)

      expect(screen.getByRole('group')).toHaveAttribute('aria-label', 'Select workout days')
    })
  })

  describe('selection state', () => {
    it('marks selected days with aria-pressed=true', () => {
      render(<DaySelector selectedDays={[0, 2, 4]} onChange={() => {}} />)

      const buttons = screen.getAllByRole('button')

      expect(buttons[0]).toHaveAttribute('aria-pressed', 'true') // Monday
      expect(buttons[1]).toHaveAttribute('aria-pressed', 'false') // Tuesday
      expect(buttons[2]).toHaveAttribute('aria-pressed', 'true') // Wednesday
      expect(buttons[3]).toHaveAttribute('aria-pressed', 'false') // Thursday
      expect(buttons[4]).toHaveAttribute('aria-pressed', 'true') // Friday
      expect(buttons[5]).toHaveAttribute('aria-pressed', 'false') // Saturday
      expect(buttons[6]).toHaveAttribute('aria-pressed', 'false') // Sunday
    })
  })

  describe('interactions', () => {
    it('calls onChange with day added when clicking unselected', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()

      render(<DaySelector selectedDays={[0]} onChange={onChange} />)

      // Click Tuesday (index 1)
      await user.click(screen.getByRole('button', { name: 'Tuesday' }))

      expect(onChange).toHaveBeenCalledWith([0, 1])
    })

    it('calls onChange with day removed when clicking selected', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()

      render(<DaySelector selectedDays={[0, 1, 2]} onChange={onChange} />)

      // Click Tuesday (index 1) to remove
      await user.click(screen.getByRole('button', { name: 'Tuesday' }))

      expect(onChange).toHaveBeenCalledWith([0, 2])
    })

    it('maintains sorted order in onChange', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()

      // Start with Friday selected (index 4)
      render(<DaySelector selectedDays={[4]} onChange={onChange} />)

      // Click Monday (index 0) - should sort result
      await user.click(screen.getByRole('button', { name: 'Monday' }))

      expect(onChange).toHaveBeenCalledWith([0, 4])
    })
  })

  describe('disabled state', () => {
    it('disables all buttons when disabled=true', () => {
      render(<DaySelector selectedDays={[]} onChange={() => {}} disabled />)

      const buttons = screen.getAllByRole('button')
      buttons.forEach((button) => {
        expect(button).toBeDisabled()
      })
    })

    it('does not call onChange when disabled', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()

      render(<DaySelector selectedDays={[]} onChange={onChange} disabled />)

      await user.click(screen.getByRole('button', { name: 'Monday' }))

      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('accessibility', () => {
    it('has correct aria-labels for each day', () => {
      render(<DaySelector selectedDays={[]} onChange={() => {}} />)

      expect(screen.getByRole('button', { name: 'Monday' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Tuesday' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Wednesday' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Thursday' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Friday' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Saturday' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Sunday' })).toBeInTheDocument()
    })

    it('has title attribute for full day name', () => {
      render(<DaySelector selectedDays={[]} onChange={() => {}} />)

      const mondayButton = screen.getByRole('button', { name: 'Monday' })
      expect(mondayButton).toHaveAttribute('title', 'Monday')
    })
  })
})
